import { AiChat, type AiChatLabels, type AiChatModel, type AiChatTask } from "@/components/ai-chat";
import { ProductHero } from "@/components/product-hero";
import { SiteFooter } from "@/components/site-footer";
import { SiteNav } from "@/components/site-nav";
import { availableModels } from "@/lib/ai-chat";
import { AI_MODELS, AI_TASKS, DEFAULT_MODEL } from "@/lib/ai-models";
import { translator, type Lang } from "@/lib/i18n";
import "@/app/marketing.css";
import "@/app/marketing-futels-ai.css";

const NAMES = [
  { title: "Padma", text: "Bangladesh’s mightiest river. Our strongest model, for the hardest work." },
  { title: "Meghna", text: "Wide and steady. Quick and smart, for most everyday work." },
  { title: "Teesta", text: "Fast-flowing from the north. Our quickest model, for short answers." },
  { title: "Shapla", text: "The national flower. The model we are training ourselves, in Bangladesh." },
];

const FAQ = [
  {
    q: "Which model should I choose?",
    a: "Start with Meghna. If an answer needs more care, like a long letter or a hard question, try Padma. For quick translations and short replies, Teesta is fastest. You can switch at any time, even in the middle of a chat.",
  },
  {
    q: "Why do I need to log in?",
    a: "Every answer costs us money, so Futels AI is free for people with a Futels account, with a limit on how many messages you can send in a day. A free account takes a minute.",
  },
  {
    q: "Who makes the models?",
    a: "Padma, Meghna and Teesta run on Claude models made by Anthropic. Shapla is Futels LM, a model we are building and training ourselves. Each card says which model it uses.",
  },
  {
    q: "What happens to what I type?",
    a: "To make an answer, your message is sent to the model you chose: Anthropic for Padma, Meghna and Teesta, our own server for Shapla. We don’t save your chats; they disappear when you leave or start a new chat. Don’t paste passwords, bank details or other people’s private information.",
  },
  {
    q: "Can I trust the answers?",
    a: "Mostly, but AI can be confidently wrong. Check facts, figures, prices and exam answers before you use them.",
  },
];

/** Futels AI: choose a model with a familiar name and a task, then chat. */
export function FutelsAiPage({ lang }: { lang: Lang }) {
  const t = translator(lang);
  const bn = lang === "bn";
  const on = availableModels();

  const models: AiChatModel[] = AI_MODELS.map((m) => ({
    id: m.id,
    name: bn ? m.name.bn : m.name.en,
    engine: m.engine,
    maker: m.maker,
    tagline: t(m.tagline),
    goodFor: m.goodFor.map(t),
    speed: m.speed,
    depth: m.depth,
    available: on.has(m.id),
  }));
  const tasks: AiChatTask[] = AI_TASKS.map((task) => ({
    id: task.id,
    label: t(task.label),
    hint: t(task.hint),
    placeholder: t(task.placeholder),
    examples: task.examples,
  }));
  const labels: AiChatLabels = {
    chooseTask: t("What do you want to do?"),
    chooseModel: t("Choose a model"),
    speed: t("Speed"),
    depth: t("Depth"),
    soon: t("Coming soon"),
    runsOn: t("Runs on {engine}"),
    send: t("Send"),
    stop: t("Stop"),
    newChat: t("New chat"),
    you: t("You"),
    thinking: t("Writing…"),
    tryOne: t("Try one:"),
    loginTitle: t("Log in to chat"),
    loginBody: t("Futels AI is free with a Futels account."),
    login: t("Log in or sign up"),
    error: t("Something went wrong. Try again."),
    rateLimited: t("You’ve sent a lot of messages. Wait a little and try again."),
    tooLong: t("This chat is too long. Start a new chat."),
    noModels: t("No model is switched on yet."),
    note: t("AI can make mistakes. Check important facts before you use them."),
  };

  return (
    <div className="futels-marketing" lang={lang}>
      <SiteNav lang={lang} />
      <main id="top" className="band band-light legal-sec ai-page">
        <div className="wrap">
          <ProductHero
            guide={{ slug: "futels-ai", lang }}
            icon="futels-ai" name="Futels AI" color="#8b6cf6"
            chip={bn ? "আর্লি অ্যাক্সেস" : "Early access"} chipClass="chip-in-development"
            title={t("AI for everyday work, in Bangla and English")}
            intro={t("Chat, write business messages, turn client feedback into a to-do list and make exam questions. Choose the AI that answers: Padma, Meghna, Teesta, or Shapla, our own.")}
          />

          <AiChat lang={lang} models={models} tasks={tasks} defaultModel={DEFAULT_MODEL} labels={labels} />

          <section className="ai-names" aria-labelledby="ai-names-title">
            <h2 id="ai-names-title" className="fw-section-title">{t("Why these names?")}</h2>
            <p className="ai-names-intro">{t("Each model is named after something every Bangladeshi knows: our great rivers, and the national flower.")}</p>
            <div className="ai-names-grid">
              {NAMES.map((item) => {
                const model = AI_MODELS.find((m) => m.name.en === item.title)!;
                return (
                  <article key={item.title} className={`ai-name-card is-${model.id}`}>
                    <h3>{bn ? model.name.bn : model.name.en}</h3>
                    <p>{t(item.text)}</p>
                    <p className="ai-name-engine">{model.engine} · {model.maker}</p>
                  </article>
                );
              })}
            </div>
          </section>

          <section className="work-cta ai-own" aria-labelledby="ai-own-title">
            <h2 id="ai-own-title">{t("Shapla: our own AI, made in Bangladesh")}</h2>
            <p>{t("We are training our own language model, Futels LM, on Bangla and English text and on real office tasks. It is still small and learning, so its answers are simple for now. Each version is tested on 100 Bangla and English tasks before it goes live, and it will get better with every version.")}</p>
          </section>

          <section className="ai-faq" aria-labelledby="ai-faq-title">
            <h2 id="ai-faq-title" className="fw-section-title">{t("Questions")}</h2>
            {FAQ.map((item) => (
              <details key={item.q}>
                <summary>{t(item.q)}</summary>
                <p>{t(item.a)}</p>
              </details>
            ))}
          </section>
        </div>
      </main>
      <SiteFooter lang={lang} product="AI" icon="futels-ai" instagram="ai" />
    </div>
  );
}
