import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { AI_MODELS, AI_TASKS, type AiModelId, type AiTaskId } from "./ai-models";

// The Futels AI chat on /futels-ai, server side. Padma, Meghna and Teesta are Claude models (Anthropic's API,
// key ANTHROPIC_API_KEY); Shapla is our own Futels LM, served by futels-lm/scripts/serve.py (FUTELS_LM_URL and
// FUTELS_LM_API_KEY). A model is offered only when its keys are set. Keys stay on the server.

const CLAUDE: Record<Exclude<AiModelId, "shapla">, { model: string; effort: "low" | "medium"; fallback: boolean }> = {
  padma: { model: "claude-opus-5-5", effort: "medium", fallback: true },
  meghna: { model: "claude-sonnet-5-5", effort: "low", fallback: true },
  // Haiku has no server-side fallback: a refusal is shown as one.
  teesta: { model: "claude-haiku-5-5", effort: "low", fallback: false },
};

/** Longest reply, in tokens. Chat answers are short; this also caps the cost of one message. */
const MAX_REPLY_TOKENS = 8000;

export const LIMITS = {
  messages: 40,
  messageChars: 8000,
  totalChars: 40_000,
};

/** Which models have their keys set. */
export function availableModels(): Set<AiModelId> {
  const on = new Set<AiModelId>();
  if (process.env.ANTHROPIC_API_KEY) for (const id of ["padma", "meghna", "teesta"] as const) on.add(id);
  if (process.env.FUTELS_LM_URL) on.add("shapla");
  return on;
}

const ChatRequest = z.object({
  model: z.enum(AI_MODELS.map((m) => m.id) as [AiModelId, ...AiModelId[]]),
  task: z.enum(AI_TASKS.map((t) => t.id) as [AiTaskId, ...AiTaskId[]]).default("chat"),
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().trim().min(1).max(LIMITS.messageChars) }))
    .min(1)
    .max(LIMITS.messages),
});

export type ChatRequest = z.output<typeof ChatRequest>;

export { systemPrompt as systemPromptFor };

/** Checks a request body: known model, turns alternating from the user's first to the user's last, within the limits. */
export function parseChatRequest(body: unknown): ChatRequest | { error: string } {
  const parsed = ChatRequest.safeParse(body);
  if (!parsed.success) return { error: "That message couldn’t be read. Check its length and try again." };
  const { messages } = parsed.data;
  if (messages.some((m, i) => m.role !== (i % 2 === 0 ? "user" : "assistant")) || messages.length % 2 === 0) {
    return { error: "The conversation is out of order. Start a new chat." };
  }
  if (messages.reduce((n, m) => n + m.content.length, 0) > LIMITS.totalChars) {
    return { error: "This chat is too long. Start a new chat." };
  }
  return parsed.data;
}

const TASK_PROMPT: Record<AiTaskId, string> = {
  chat: "",
  write:
    "The person wants something written for them: a business message, social media post, notice or letter. Write it ready to send, in the language and tone they ask for (polite and warm if they don't say). Give the text itself first, with no long introduction. If an important detail is missing, such as a date, amount or name, leave a clear blank like [তারিখ] or [date].",
  todo:
    "The person will paste a client chat, email or meeting notes. Turn it into a clear to-do list: one action per line, starting with a verb, with who does it and by when where the text says so. Group items by person or topic if that helps. After the list, add a short 'To ask' list for anything vague or missing. Don't invent tasks, names or dates.",
  exam:
    "The person wants exam or practice questions for students in Bangladesh (the NCTB curriculum where it fits). Follow the class, subject, number and type of questions they ask for; if they don't say, make 5 multiple-choice questions with 4 options each. Put the answers in a separate list at the end. Keep the language right for the class, and make sure every answer is correct.",
};

function systemPrompt(id: AiModelId, task: AiTaskId = "chat"): string {
  const model = AI_MODELS.find((m) => m.id === id)!;
  return [
    `You are ${model.name.en} (${model.name.bn}), one of the assistants in Futels AI, made available by Futels, a software company in Bangladesh.`,
    `Underneath, you are ${model.engine}, a model made by Anthropic. If someone asks which model or company is behind you, say so plainly.`,
    "Most people using you are in Bangladesh: shop owners, office staff, teachers, students and small businesses.",
    "Reply in the language the person writes in: Bangla (বাংলা) for Bangla, English for English, and match their mix if they mix. Write Bangla the way people talk, with everyday words.",
    "Keep answers clear and practical. Use short lists when they help, such as for to-do lists, steps and exam questions.",
    "Use Bangladeshi context where it fits: taka (৳), bKash and Nagad, local dates and holidays, the Bangladesh curriculum.",
    "You can’t browse the internet, see live prices or remember other chats. Say so when it matters instead of guessing.",
    TASK_PROMPT[task],
  ]
    .filter(Boolean)
    .join("\n");
}

let client: Anthropic | null = null;
const anthropic = () => (client ??= new Anthropic());

/** The reply as text pieces, in order. Throws on failure; the caller turns that into a short message. */
export async function* replyStream(req: ChatRequest, signal: AbortSignal): AsyncGenerator<string> {
  if (req.model === "shapla") {
    yield await futelsLmReply(req, signal);
    return;
  }
  const cfg = CLAUDE[req.model];
  const stream = anthropic().beta.messages.stream(
    {
      model: cfg.model,
      max_tokens: MAX_REPLY_TOKENS,
      system: systemPrompt(req.model, req.task),
      messages: req.messages,
      output_config: { effort: cfg.effort },
      ...(cfg.fallback ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const } : {}),
    },
    { signal },
  );
  let wrote = false;
  for await (const event of stream) {
    if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
      wrote = true;
      yield event.delta.text;
    } else if (event.type === "message_delta" && event.delta.stop_reason === "refusal") {
      yield `${wrote ? "\n\n" : ""}[দুঃখিত, এতে সাহায্য করতে পারছি না। / Sorry, I can’t help with that.]`;
    } else if (event.type === "message_delta" && event.delta.stop_reason === "max_tokens") {
      yield "\n\n[উত্তর অনেক বড় হওয়ায় থেমে গেছে, “চালিয়ে যাও” লিখুন। / The answer was too long and stopped. Ask me to continue.]";
    }
  }
}

async function futelsLmReply(req: ChatRequest, signal: AbortSignal): Promise<string> {
  const url = `${process.env.FUTELS_LM_URL!.replace(/\/$/, "")}/v1/chat`;
  const key = process.env.FUTELS_LM_API_KEY;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(key ? { Authorization: `Bearer ${key}` } : {}) },
    body: JSON.stringify({ messages: req.messages, max_tokens: 300, temperature: 0.7 }),
    signal: AbortSignal.any([signal, AbortSignal.timeout(60_000)]),
  });
  if (!res.ok) throw new Error(`Futels LM answered ${res.status}`);
  const data = (await res.json()) as { reply?: unknown };
  if (typeof data.reply !== "string") throw new Error("Futels LM sent no reply");
  return data.reply.trim() || "…";
}
