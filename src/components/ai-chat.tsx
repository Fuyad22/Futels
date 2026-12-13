"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent, type KeyboardEvent } from "react";
import type { AiModelId, AiTaskId } from "@/lib/ai-models";
import type { Lang } from "@/lib/i18n-paths";

/** One model card, already translated on the server (components/pages/futels-ai.tsx). */
export type AiChatModel = {
  id: AiModelId;
  name: string;
  engine: string;
  maker: string;
  tagline: string;
  goodFor: string[];
  speed: number;
  depth: number;
  available: boolean;
};

/** One task tab, already translated. */
export type AiChatTask = { id: AiTaskId; label: string; hint: string; placeholder: string; examples: string[] };

export type AiChatLabels = {
  chooseTask: string;
  chooseModel: string;
  speed: string;
  depth: string;
  soon: string;
  runsOn: string;
  send: string;
  stop: string;
  newChat: string;
  you: string;
  thinking: string;
  tryOne: string;
  loginTitle: string;
  loginBody: string;
  login: string;
  error: string;
  rateLimited: string;
  tooLong: string;
  noModels: string;
  note: string;
};

type Turn = { role: "user" | "assistant"; content: string; model?: AiModelId };

const MODEL_KEY = "futels-ai-model";

// The last model chosen is remembered in this browser only (read after the page loads, never on the server).
const noSubscribe = () => () => {};
function savedModel(): string | null {
  try {
    return localStorage.getItem(MODEL_KEY);
  } catch {
    return null;
  }
}

function Dots({ value, label }: { value: number; label: string }) {
  return (
    <span className="ai-meter" aria-label={`${label}: ${value}/3`}>
      <span className="ai-meter-label" aria-hidden="true">{label}</span>
      {[1, 2, 3].map((i) => <span key={i} className={`ai-dot${i <= value ? " is-on" : ""}`} aria-hidden="true" />)}
    </span>
  );
}

export function AiChat({ lang, models, tasks, defaultModel, labels }: { lang: Lang; models: AiChatModel[]; tasks: AiChatTask[]; defaultModel: AiModelId; labels: AiChatLabels }) {
  const firstAvailable = models.find((m) => m.id === defaultModel && m.available)?.id ?? models.find((m) => m.available)?.id;
  const saved = useSyncExternalStore(noSubscribe, savedModel, () => null);
  const [chosen, setChosen] = useState<AiModelId | undefined>();
  const model = chosen ?? models.find((m) => m.id === saved && m.available)?.id ?? firstAvailable;
  const [taskId, setTaskId] = useState<AiTaskId>(tasks[0].id);
  const task = tasks.find((t) => t.id === taskId) ?? tasks[0];
  const [turns, setTurns] = useState<Turn[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsLogin, setNeedsLogin] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [turns]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const choose = (id: AiModelId) => {
    setChosen(id);
    try {
      localStorage.setItem(MODEL_KEY, id);
    } catch {}
  };

  async function send(text: string) {
    const content = text.trim();
    if (!content || busy || !model) return;
    setError(null);
    const history: Turn[] = [...turns, { role: "user", content }];
    setTurns([...history, { role: "assistant", content: "", model }]);
    setInput("");
    setBusy(true);
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model, task: taskId, messages: history.map(({ role, content }) => ({ role, content })) }),
        signal: controller.signal,
      });
      if (!res.ok || !res.body) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        if (res.status === 401) setNeedsLogin(true);
        setTurns(history.slice(0, -1));
        setInput(content);
        // Our own words in the page’s language; the server’s English text only on the English page.
        const message = res.status === 429 ? labels.rateLimited : res.status === 413 ? labels.tooLong : lang === "en" && data.error ? data.error : labels.error;
        setError(res.status === 401 ? null : message);
        return;
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let reply = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        reply += decoder.decode(value, { stream: true });
        setTurns([...history, { role: "assistant", content: reply, model }]);
      }
      reply += decoder.decode();
      setTurns([...history, { role: "assistant", content: reply || "…", model }]);
    } catch (e) {
      if ((e as Error).name !== "AbortError") setError(labels.error);
      // A stopped reply keeps what arrived. If nothing arrived, the question goes back in the box to send again.
      setTurns((now) => {
        const last = now.at(-1);
        if (last?.role === "assistant" && !last.content) {
          setInput(content);
          return now.slice(0, -2);
        }
        return now;
      });
    } finally {
      setBusy(false);
      abortRef.current = null;
      inputRef.current?.focus();
    }
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    void send(input);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void send(input);
    }
  };

  const current = models.find((m) => m.id === model);
  const nameOf = (id?: AiModelId) => models.find((m) => m.id === id)?.name ?? "";
  const loginHref = `/login?redirect_url=${encodeURIComponent(lang === "en" ? "/en/futels-ai" : "/futels-ai")}`;

  return (
    <div className="ai-app">
      <div className="ai-tasks" role="tablist" aria-label={labels.chooseTask}>
        {tasks.map((t) => (
          <button
            key={t.id} type="button" role="tab" aria-selected={t.id === taskId}
            className={`ai-task${t.id === taskId ? " is-on" : ""}`}
            onClick={() => { setTaskId(t.id); inputRef.current?.focus(); }}
          >
            <span className="ai-task-label">{t.label}</span>
            <span className="ai-task-hint">{t.hint}</span>
          </button>
        ))}
      </div>

      <fieldset className="ai-models" disabled={busy}>
        <legend className="ai-models-title">{labels.chooseModel}</legend>
        <div className="ai-model-grid">
          {models.map((m) => (
            <label key={m.id} className={`ai-model${m.id === model ? " is-on" : ""}${m.available ? "" : " is-off"}`} data-model={m.id}>
              <input type="radio" name="ai-model" value={m.id} checked={m.id === model} disabled={!m.available} onChange={() => choose(m.id)} />
              <span className="ai-model-head">
                <span className="ai-model-name">{m.name}</span>
                {!m.available && <span className="tool-chip chip-planned">{labels.soon}</span>}
              </span>
              <span className="ai-model-engine">{labels.runsOn.replace("{engine}", m.engine)} · {m.maker}</span>
              <span className="ai-model-tagline">{m.tagline}</span>
              <span className="ai-model-tags">{m.goodFor.map((g) => <span key={g}>{g}</span>)}</span>
              <span className="ai-model-meters">
                <Dots value={m.speed} label={labels.speed} />
                <Dots value={m.depth} label={labels.depth} />
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <section className="ai-chat" aria-label={current ? current.name : labels.chooseModel}>
        <header className="ai-chat-head">
          <span className="ai-chat-model">
            <span className={`ai-chat-badge is-${model ?? "none"}`} aria-hidden="true" />
            {current ? <><strong>{current.name}</strong> <span>{current.engine}</span></> : labels.noModels}
          </span>
          {turns.length > 0 && (
            <button type="button" className="ai-ghost" onClick={() => { abortRef.current?.abort(); setTurns([]); setError(null); }}>
              {labels.newChat}
            </button>
          )}
        </header>

        <div className="ai-log" ref={logRef} aria-live="polite">
          {turns.length === 0 ? (
            <div className="ai-empty">
              <p>{task.hint} {labels.tryOne}</p>
              <div className="ai-examples">
                {task.examples.map((ex) => (
                  <button key={ex} type="button" className="ai-example" disabled={!model || busy} onClick={() => void send(ex)}>{ex}</button>
                ))}
              </div>
            </div>
          ) : (
            turns.map((t, i) => (
              <div key={i} className={`ai-turn ai-turn-${t.role}`}>
                <span className="ai-turn-who">{t.role === "user" ? labels.you : nameOf(t.model)}</span>
                <div className="ai-bubble">{t.content || <span className="ai-typing" aria-label={labels.thinking}><i /><i /><i /></span>}</div>
              </div>
            ))
          )}
        </div>

        {needsLogin && (
          <div className="ai-login" role="status">
            <strong>{labels.loginTitle}</strong>
            <span>{labels.loginBody}</span>
            <a className="pill pill-dark" href={loginHref}>{labels.login}</a>
          </div>
        )}
        {error && <p className="ai-error" role="alert">{error}</p>}

        <form className="ai-form" onSubmit={onSubmit}>
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder={task.placeholder}
            aria-label={task.placeholder}
            rows={2}
            maxLength={8000}
            disabled={!model}
          />
          {busy ? (
            <button type="button" className="pill pill-soft" onClick={() => abortRef.current?.abort()}>{labels.stop}</button>
          ) : (
            <button type="submit" className="pill pill-dark" disabled={!model || !input.trim()}>{labels.send}</button>
          )}
        </form>
        <p className="ai-note">{labels.note}</p>
      </section>
    </div>
  );
}
