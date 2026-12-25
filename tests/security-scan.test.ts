import { EventEmitter } from "node:events";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ScanError, scanWebsite } from "@/lib/security-scan";

// The scanner on a pretend network. What matters here: one bad moment on the way must never cost a healthy site its grade.

type Try = "ok" | "cut" | "slow" | "silent";
const net = vi.hoisted(() => ({ https: [] as string[], asked: 0, redirects: true, dns: "" }));

/** A request that goes as the next word in `net.https` says. http:// sends people to https://, or shows a page of its own. */
function pretend(secure: boolean) {
  return (url: URL, _options: unknown, answer: (res: unknown) => void) => {
    const req = Object.assign(new EventEmitter(), { end: () => {}, destroy: (error: Error) => req.emit("error", error) });
    const page = secure && url.pathname === "/";
    const how = (page ? net.https[Math.min(net.asked++, net.https.length - 1)] : "ok") as Try;
    const socket = Object.assign(new EventEmitter(), {
      authorized: true, getProtocol: () => "TLSv1.3", getPeerCertificate: () => ({ valid_to: "Jan 1 2099 00:00:00 GMT", issuer: { O: "Test" }, subjectaltname: "DNS:shop.com" }),
    });
    setTimeout(() => {
      req.emit("socket", socket);
      if (how === "cut") return req.emit("error", Object.assign(new Error("read ECONNRESET"), { code: "ECONNRESET" }));
      if (how === "slow") socket.emit("secureConnect");
      if (how !== "ok") return req.emit("timeout");
      const moved = !secure && net.redirects;
      answer(Object.assign(new EventEmitter(), {
        statusCode: moved ? 301 : secure && !page ? 404 : 200, headers: moved ? { location: `https://${url.hostname}/` } : {}, socket, destroy: () => {},
      }));
    }, 0);
    return req;
  };
}
vi.mock("node:https", () => ({ default: { request: pretend(true) } }));
vi.mock("node:http", () => ({ default: { request: pretend(false) } }));
vi.mock("node:dns", () => {
  const records = async () => { throw Object.assign(new Error(net.dns), { code: net.dns }); };
  return { promises: { lookup: async () => [{ address: "93.184.216.34", family: 4 }], resolveTxt: records, resolveCaa: records } };
});

const status = (result: Awaited<ReturnType<typeof scanWebsite>>, id: string) => result.checks.find((c) => c.id === id)?.status;
beforeEach(() => Object.assign(net, { https: ["ok"], asked: 0, redirects: true, dns: "ENODATA" }));

describe("a bad moment on the network", () => {
  it("a cut connection is tried again, and the grade stays the same", async () => {
    const calm = await scanWebsite("shop.com");
    for (const https of [["cut", "ok"], ["cut", "cut", "ok"]]) {
      Object.assign(net, { https, asked: 0 });
      const result = await scanWebsite("shop.com");
      expect([result.grade, result.score, status(result, "https")]).toEqual([calm.grade, calm.score, "pass"]);
    }
  });
  it("a site that never lets anyone in over HTTPS is still an F", async () => {
    for (const [how, times] of [["cut", 3], ["silent", 1]] as const) {
      Object.assign(net, { https: [how], asked: 0, redirects: false });
      const result = await scanWebsite("shop.com");
      expect([result.grade, status(result, "https"), net.asked]).toEqual(["F", "fail", times]);
    }
  });
  it("a site that opens neither way isn’t graded at all", async () => {
    net.https = ["cut"];
    await expect(scanWebsite("shop.com")).rejects.toMatchObject({ code: "unreachable" });
  });
  it("a slow page isn’t called a page without HTTPS", async () => {
    Object.assign(net, { https: ["slow"], redirects: false });
    const error = await scanWebsite("shop.com").catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ScanError);
    expect((error as ScanError).code).toBe("timeout");
  });
  it("no answer from the name servers isn’t the same as having no record", async () => {
    const none = await scanWebsite("shop.com");
    expect([status(none, "caa"), status(none, "spf"), status(none, "dns")]).toEqual(["info", "warn", undefined]);
    net.dns = "ESERVFAIL";
    const silent = await scanWebsite("shop.com");
    expect([status(silent, "caa"), status(silent, "spf"), status(silent, "dns")]).toEqual([undefined, undefined, "info"]);
  });
});
