import "server-only";
import type { NextRequest } from "next/server";
import { apiError, paid, preflight } from "./guard";
import { operation } from "./services";

// Builds the REST routes in app/api/v1 from the operations list (lib/api/services.ts): GET routes read the query
// string, POST routes a JSON body. Names the operation doesn't know are refused, so a typo doesn't pass silently.

function known(tool: string) {
  const op = operation(tool);
  if (!op) throw new Error(`No API operation called ${tool}`);
  return op;
}

function checkNames(input: Record<string, unknown>, allowed: string[]) {
  const unknown = Object.keys(input).filter((name) => !allowed.includes(name));
  if (unknown.length) {
    throw apiError(400, "unknown_parameter", `Unknown parameter${unknown.length > 1 ? "s" : ""}: ${unknown.join(", ")}. This endpoint takes: ${allowed.join(", ") || "nothing"}.`);
  }
}

export function getRoute(tool: string) {
  const op = known(tool);
  const names = Object.keys(op.input.properties);
  return {
    GET: (request: NextRequest) =>
      paid(request, op.units, async () => {
        const input = Object.fromEntries(request.nextUrl.searchParams);
        checkNames(input, names);
        return op.run(input);
      }),
    OPTIONS: preflight,
  };
}

export function postRoute(tool: string) {
  const op = known(tool);
  const names = Object.keys(op.input.properties);
  return {
    POST: (request: NextRequest) =>
      paid(request, op.units, async () => {
        let input: unknown;
        try {
          const raw = await request.text();
          if (raw.length > 20_000) throw apiError(413, "too_large", "The request body can be at most 20 KB.");
          input = raw ? JSON.parse(raw) : {};
        } catch (error) {
          if (error instanceof Error && "status" in error) throw error;
          throw apiError(400, "bad_json", "Send a JSON body, e.g. {\"text\": \"…\"}, with 'Content-Type: application/json'.");
        }
        if (!input || typeof input !== "object" || Array.isArray(input)) throw apiError(400, "bad_json", "The body must be a JSON object.");
        checkNames(input as Record<string, unknown>, names);
        return op.run(input as Record<string, unknown>);
      }),
    OPTIONS: preflight,
  };
}
