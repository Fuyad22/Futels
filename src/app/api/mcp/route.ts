import { NextResponse, type NextRequest } from "next/server";
import { CORS, guard, identify, isApiError, preflight } from "@/lib/api/guard";
import { keyFromHeaders } from "@/lib/api/keys";
import { wwwAuthenticate } from "@/lib/api/oauth";
import { usageDay } from "@/lib/api/plans";
import { OPERATIONS, operation } from "@/lib/api/services";
import { returnUsage } from "@/lib/api/store";

// The Futels AI connector: a Model Context Protocol (MCP) server over "Streamable HTTP", without sessions. AI apps that
// take a remote MCP server with a header (Claude Code, Claude Desktop, Cursor, VS Code, custom agents) add
//   https://www.futels.com/api/mcp   with   Authorization: Bearer ftl_live_…
// and can then use the same operations as the REST API (lib/api/services.ts), at the same cost in units.
// ChatGPT, claude.ai and other apps that can't send a header sign in with OAuth instead (lib/api/oauth.ts): a
// request with no key, or with a sign-in token that has run out, gets 401 and a WWW-Authenticate header that
// tells the app where to sign in.

export const maxDuration = 60;

const VERSIONS = ["2025-06-18", "2025-03-26", "2024-11-05"];
const LATEST = VERSIONS[0];

type Rpc = { jsonrpc?: string; id?: string | number | null; method?: string; params?: Record<string, unknown> };

const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { ...CORS, "Cache-Control": "no-store" } });
const reply = (id: Rpc["id"], result: unknown) => ({ jsonrpc: "2.0", id: id ?? null, result });
const fail = (id: Rpc["id"], code: number, message: string) => ({ jsonrpc: "2.0", id: id ?? null, error: { code, message } });
const toolText = (value: unknown, isError = false) => ({ content: [{ type: "text", text: typeof value === "string" ? value : JSON.stringify(value, null, 2) }], ...(isError ? { isError: true } : {}) });

const INSTRUCTIONS =
  "Futels tools for Bangladesh: weather and warnings for every union, air quality for all 64 districts, a scam check for SMS and links (Futels Shield), a website security check (Futels Security), book and research search (Futels Library) and today's Dhaka food prices (Futels Agriculture). Answer in the user's language; the tools can give reasons in Bangla (lang: 'bn').";

async function handle(message: Rpc, headers: Headers): Promise<object | null> {
  const { id, method, params } = message;
  if (message.jsonrpc !== "2.0" || typeof method !== "string") return fail(id, -32600, "Invalid request");
  const isNotification = id === undefined;

  switch (method) {
    case "initialize": {
      const asked = typeof params?.protocolVersion === "string" ? params.protocolVersion : LATEST;
      return reply(id, {
        protocolVersion: VERSIONS.includes(asked) ? asked : LATEST,
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: "futels", title: "Futels", version: "1.0.0", websiteUrl: "https://www.futels.com/developers" },
        instructions: INSTRUCTIONS,
      });
    }
    case "ping":
      return reply(id, {});
    case "tools/list":
      return reply(id, {
        tools: OPERATIONS.map((op) => ({
          name: op.tool,
          title: op.title,
          description: `${op.description} (${op.units} unit${op.units === 1 ? "" : "s"})`,
          inputSchema: op.input,
          annotations: { readOnlyHint: true, openWorldHint: true },
        })),
      });
    case "tools/call": {
      const op = typeof params?.name === "string" ? operation(params.name) : undefined;
      if (!op) return fail(id, -32602, `Unknown tool: ${String(params?.name)}`);
      const args = params?.arguments ?? {};
      if (typeof args !== "object" || Array.isArray(args)) return fail(id, -32602, "Tool arguments must be an object");
      const allowed = await guard(headers, op.units);
      if ("error" in allowed) return reply(id, toolText(`Futels API: ${allowed.error.message} (${allowed.error.code})`, true));
      try {
        return reply(id, toolText(await op.run(args as Record<string, unknown>)));
      } catch (error) {
        await returnUsage(allowed.key.id, usageDay(), op.units).catch(() => {});
        if (isApiError(error)) return reply(id, toolText(error.message, true));
        console.error("[mcp] tool failed", op.tool, error);
        return reply(id, toolText("Something went wrong getting that answer. Please try again.", true));
      }
    }
    default:
      if (isNotification) return null; // notifications/initialized, notifications/cancelled, …
      return fail(id, -32601, `Method not found: ${method}`);
  }
}

function unauthorized(request: NextRequest, message: string, expired: boolean) {
  return NextResponse.json(fail(null, -32001, message), {
    status: 401,
    headers: { ...CORS, "Cache-Control": "no-store", "WWW-Authenticate": wwwAuthenticate(request.nextUrl.origin, expired ? "invalid_token" : undefined) },
  });
}

export async function POST(request: NextRequest) {
  if (!keyFromHeaders(request.headers)) return unauthorized(request, "Sign in with Futels, or send 'Authorization: Bearer ftl_live_…'.", false);
  const who = await identify(request.headers);
  if ("error" in who && who.error.status === 401) return unauthorized(request, who.error.message, who.error.code === "invalid_token");

  let body: unknown;
  try {
    const raw = await request.text();
    if (raw.length > 50_000) return json(fail(null, -32600, "Request too large"), 413);
    body = JSON.parse(raw);
  } catch {
    return json(fail(null, -32700, "Parse error"), 400);
  }
  const messages = Array.isArray(body) ? body : [body];
  if (!messages.length || messages.length > 20) return json(fail(null, -32600, "Invalid request"), 400);
  const answers = (await Promise.all(messages.map((m) => handle((m ?? {}) as Rpc, request.headers)))).filter((a) => a !== null);
  if (!answers.length) return new NextResponse(null, { status: 202, headers: CORS });
  return json(Array.isArray(body) ? answers : answers[0]);
}

// No server-to-client stream: this server only answers requests.
export function GET() {
  return new NextResponse("This MCP server answers POST requests only.", { status: 405, headers: { ...CORS, Allow: "POST, OPTIONS" } });
}

export function DELETE() {
  return new NextResponse(null, { status: 405, headers: { ...CORS, Allow: "POST, OPTIONS" } });
}

export const OPTIONS = preflight;
