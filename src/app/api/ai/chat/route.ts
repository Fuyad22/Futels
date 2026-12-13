import { auth } from "@clerk/nextjs/server";
import { availableModels, parseChatRequest, replyStream } from "@/lib/ai-chat";
import { isRateLimited } from "@/lib/rate-limit";

// POST /api/ai/chat: one reply in the Futels AI chat (/futels-ai), streamed as plain text.
// Only for signed-in Futels accounts, and limited per account, because every message costs money.
// Body: { model: "padma" | "meghna" | "teesta" | "shapla", messages: [{ role: "user" | "assistant", content }] }.

export const maxDuration = 120;

const MAX_BODY = 100_000;
const PER_10_MIN = 20;
const PER_DAY = 150;

const fail = (status: number, error: string) => Response.json({ error }, { status });

export async function POST(request: Request) {
  // Only from our own pages (a form on another site can't use a visitor's login).
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) return fail(403, "Not allowed.");

  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) return fail(401, "Log in to chat.");
  const { userId } = await auth();
  if (!userId) return fail(401, "Log in to chat.");

  const text = await request.text();
  if (text.length > MAX_BODY) return fail(413, "This chat is too long. Start a new chat.");
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return fail(400, "That message couldn’t be read.");
  }
  const req = parseChatRequest(body);
  if ("error" in req) return fail(400, req.error);
  if (!availableModels().has(req.model)) return fail(400, "This model isn’t switched on yet. Choose another one.");

  if (isRateLimited(`ai-chat:10m:${userId}`, PER_10_MIN, 10 * 60_000) || isRateLimited(`ai-chat:day:${userId}`, PER_DAY, 24 * 60 * 60_000)) {
    return fail(429, "You’ve sent a lot of messages. Wait a little and try again.");
  }

  const pieces = replyStream(req, request.signal);
  // Start the reply before answering, so a failure at the start is a clear error instead of an empty answer.
  let first: IteratorResult<string>;
  try {
    first = await pieces.next();
  } catch (error) {
    console.error("[ai-chat] reply failed:", req.model, error instanceof Error ? error.name : "error");
    return fail(502, "The AI couldn’t answer just now. Try again, or choose another model.");
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      if (!first.done) controller.enqueue(encoder.encode(first.value));
      if (first.done) controller.close();
    },
    async pull(controller) {
      try {
        const { value, done } = await pieces.next();
        if (done) controller.close();
        else controller.enqueue(encoder.encode(value));
      } catch {
        controller.enqueue(encoder.encode("\n\n[উত্তর মাঝপথে থেমে গেছে। / The answer stopped. Try again.]"));
        controller.close();
      }
    },
    cancel() {
      void pieces.return(undefined);
    },
  });
  return new Response(stream, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" },
  });
}
