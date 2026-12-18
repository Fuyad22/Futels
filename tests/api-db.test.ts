import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

// The paid API and the AI connector against a real MongoDB. Runs only when TEST_MONGODB_URI points at a throwaway
// database (see news-admin-db.test.ts). Never a real one: it deletes what it finds.
const uri = process.env.TEST_MONGODB_URI;

vi.mock("@/lib/admin", () => ({ signedInAdmin: async () => ({ id: "u" }), assertAdmin: async () => ({ id: "u" }) }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

describe.skipIf(!uri)("paid API with a database", async () => {
  process.env.MONGODB_URI = uri;
  process.env.MONGODB_DB = "futels_api_test";
  const { getDb } = await import("@/lib/mongodb");
  const { makeKeyAction, setKeyActiveAction, changePlanAction } = await import("@/lib/api/admin-actions");
  const shield = await import("@/app/api/v1/shield/check/route");
  const usage = await import("@/app/api/v1/usage/route");
  const districts = await import("@/app/api/v1/climate/districts/route");
  const mcp = await import("@/app/api/mcp/route");
  const { allKeys } = await import("@/lib/api/store");

  let key = "";
  const make = async (fields: Record<string, string>) => {
    const form = new FormData();
    for (const [k, v] of Object.entries({ name: "Test Co", email: "dev@test.example", plan: "starter", months: "1", ...fields })) form.set(k, v);
    return makeKeyAction({ status: "idle" }, form);
  };
  const post = (path: string, body: unknown, auth = key) =>
    new NextRequest(`https://www.futels.com${path}`, { method: "POST", body: JSON.stringify(body), headers: { "content-type": "application/json", ...(auth ? { authorization: `Bearer ${auth}` } : {}) } });
  const get = (path: string, auth = key) => new NextRequest(`https://www.futels.com${path}`, { headers: auth ? { "x-api-key": auth } : {} });

  // Each plan also allows only a few calls a second (Starter: 5), so the tests pause between groups of calls.
  const breathe = () => new Promise((resolve) => setTimeout(resolve, 1100));

  beforeAll(async () => {
    await (await getDb()).dropDatabase();
    const made = await make({});
    if (made.status !== "made") throw new Error(JSON.stringify(made));
    key = made.key;
  });
  afterAll(async () => {
    await (await getDb()).dropDatabase();
  });

  it("only the hash is stored", async () => {
    const docs = await (await getDb()).collection("api_keys").find().toArray();
    expect(docs).toHaveLength(1);
    expect(JSON.stringify(docs)).not.toContain(key);
    expect(docs[0].shown).toBe(`${key.slice(0, 13)}…`);
  });

  it("refuses calls without a good key", async () => {
    expect((await shield.POST(post("/api/v1/shield/check", { text: "hi" }, ""))).status).toBe(401);
    const wrong = await shield.POST(post("/api/v1/shield/check", { text: "hi" }, `ftl_live_${"A".repeat(32)}`));
    expect(wrong.status).toBe(401);
    expect((await wrong.json()).error.code).toBe("invalid_key");
  });

  it("answers a scam check and counts it", async () => {
    const response = await shield.POST(post("/api/v1/shield/check", { text: "Send your OTP now to bkash-verify.xyz", lang: "bn" }));
    expect(response.status).toBe(200);
    expect(response.headers.get("x-ratelimit-limit")).toBe("2000");
    expect(response.headers.get("x-ratelimit-remaining")).toBe("1999");
    expect(response.headers.get("access-control-allow-origin")).toBe("*");
    const body = await response.json();
    expect(body.verdict).toBe("dangerous");
    expect(body.reasons[0].title).toMatch(/[ঀ-৿]/);
  });

  it("bad input is refused and costs nothing", async () => {
    const unknown = await shield.POST(post("/api/v1/shield/check", { txt: "hi" }));
    expect(unknown.status).toBe(400);
    expect((await unknown.json()).error.code).toBe("unknown_parameter");
    expect((await shield.POST(post("/api/v1/shield/check", { text: "" }))).status).toBe(400);
    const u = await (await usage.GET(get("/api/v1/usage"))).json();
    expect(u.today.units).toBe(1);
    expect(u.plan.id).toBe("starter");
  });

  it("a GET endpoint reads the query string", async () => {
    await breathe();
    const response = await districts.GET(get("/api/v1/climate/districts"));
    expect(response.status).toBe(200);
    expect((await response.json()).districts).toHaveLength(64);
    expect((await districts.GET(get("/api/v1/climate/districts?foo=1"))).status).toBe(400);
  });

  it("stops at the daily limit without counting the refused call", async () => {
    const db = await getDb();
    const [{ id }] = await allKeys();
    const { usageDay } = await import("@/lib/api/plans");
    await breathe();
    await db.collection("api_usage").updateOne({ _id: `${id}:${usageDay()}` as never }, { $set: { units: 2000 } });
    const response = await shield.POST(post("/api/v1/shield/check", { text: "hello" }));
    expect(response.status).toBe(429);
    expect((await response.json()).error.code).toBe("daily_limit");
    expect(response.headers.get("retry-after")).toBeTruthy();
    const doc = await db.collection("api_usage").findOne({ _id: `${id}:${usageDay()}` as never });
    expect(doc?.units).toBe(2000);
    // A bigger plan lets it through again (after the key cache, a minute, so here a fresh key is made).
    await changePlanAction(id, "growth");
  });

  it("too many calls in one second are slowed down", async () => {
    await breathe();
    const codes = [];
    for (let i = 0; i < 7; i++) codes.push((await usage.GET(get("/api/v1/usage"))).status);
    expect(codes.slice(0, 5).every((c) => c === 200)).toBe(true);
    expect(codes.at(-1)).toBe(429);
  });

  it("a turned-off key is refused", async () => {
    const made = await make({ name: "Off Co" });
    if (made.status !== "made") throw new Error("not made");
    const [{ id }] = (await allKeys()).filter((k) => k.name === "Off Co");
    await setKeyActiveAction(id, false);
    const response = await shield.POST(post("/api/v1/shield/check", { text: "hi" }, made.key));
    expect(response.status).toBe(403);
    expect((await response.json()).error.code).toBe("key_disabled");
  });

  it("the AI connector asks for sign-in without a key and runs tools with one", async () => {
    // No key: 401 with WWW-Authenticate, which is what makes ChatGPT and claude.ai start "Sign in with Futels".
    const anon = await mcp.POST(post("/api/mcp", { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "t", version: "1" } } }, ""));
    expect(anon.status).toBe(401);
    expect(anon.headers.get("www-authenticate")).toContain("resource_metadata=");
    const badKey = await mcp.POST(post("/api/mcp", { jsonrpc: "2.0", id: 1, method: "tools/list" }, "ftl_live_" + "x".repeat(32)));
    expect(badKey.status).toBe(401);

    const made = await make({ name: "MCP Co" });
    if (made.status !== "made") throw new Error("not made");
    const init = await (await mcp.POST(post("/api/mcp", { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "t", version: "1" } } }, made.key))).json();
    expect(init.result.serverInfo.name).toBe("futels");
    expect((await mcp.POST(post("/api/mcp", { jsonrpc: "2.0", method: "notifications/initialized" }, made.key))).status).toBe(202);
    const list = await (await mcp.POST(post("/api/mcp", { jsonrpc: "2.0", id: 2, method: "tools/list" }, made.key))).json();
    expect(list.result.tools.map((t: { name: string }) => t.name)).toContain("check_scam");
    const call = await (await mcp.POST(post("/api/mcp", { jsonrpc: "2.0", id: 4, method: "tools/call", params: { name: "check_scam", arguments: { text: "আপনার পিন দিন bkash-help.top" } } }, made.key))).json();
    expect(call.result.isError).toBeUndefined();
    expect(JSON.parse(call.result.content[0].text).verdict).toBe("dangerous");

    const bad = await (await mcp.POST(post("/api/mcp", { jsonrpc: "2.0", id: 5, method: "tools/call", params: { name: "nope", arguments: {} } }, made.key))).json();
    expect(bad.error.code).toBe(-32602);
  });
});
