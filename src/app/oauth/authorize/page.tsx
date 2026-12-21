import Link from "next/link";
import { redirect } from "next/navigation";
import { Wordmark } from "@/components/logo";
import { ConsentForm } from "@/components/oauth-consent";
import { checkConsent } from "@/lib/api/oauth-consent";
import { planOf } from "@/lib/api/plans";
import { requireUser } from "@/lib/auth/session";
import { isDatabaseConfigured } from "@/lib/mongodb";
import { formatDhakaTime } from "@/lib/news";
import { PRIVATE_PAGE } from "@/lib/seo";

// "Sign in with Futels" for AI apps (ChatGPT, claude.ai…): the person, signed in to futels.com, picks one of their
// paid API keys and allows the app to use it (lib/api/oauth.ts). proxy.ts sends signed-out visitors to /login first.

export const metadata = { title: "Connect an app", robots: PRIVATE_PAGE };
export const dynamic = "force-dynamic";

const card = "w-full max-w-[460px] rounded-[28px] bg-surface p-6 shadow-[0_1px_2px_rgba(20,20,30,0.04),0_24px_60px_-32px_rgba(20,20,30,0.35)] sm:p-8";

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen flex-col items-center px-5 py-10 sm:py-16">
      <Link href="/" className="mb-8 transition-opacity hover:opacity-80" aria-label="Futels home"><Wordmark size={22} /></Link>
      <div className={card}>{children}</div>
      <p className="mt-6 max-w-[460px] text-center text-[12.5px] leading-relaxed text-muted">
        <Link href="/developers/docs#mcp" className="underline underline-offset-4">How connecting works</Link> · <Link href="/privacy" className="underline underline-offset-4">Privacy</Link>
      </p>
    </main>
  );
}

export default async function AuthorizePage({ searchParams }: PageProps<"/oauth/authorize">) {
  const user = await requireUser();
  const raw = await searchParams;
  const query = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, typeof v === "string" ? v : undefined]));

  if (!isDatabaseConfigured()) {
    return <Shell><p className="text-[15px]">Connecting apps isn&rsquo;t available right now. Please try again later.</p></Shell>;
  }
  const check = await checkConsent(query, user);
  if (check.kind === "send") redirect(check.url);
  if (check.kind === "show") {
    return (
      <Shell>
        <h1 className="text-[20px] font-semibold tracking-tight">This link can&rsquo;t be used</h1>
        <p className="mt-2 text-[15px] leading-relaxed text-muted">{check.message}</p>
      </Shell>
    );
  }

  const { client, request, keys } = check;
  const back = new URL(request.redirectUri);
  const backHost = back.protocol === "https:" || back.protocol === "http:" ? back.host : back.protocol.replace(/:$/, "");
  return (
    <Shell>
      <ConsentForm
        appName={client.name}
        backHost={backHost}
        account={user.email || user.name}
        request={{
          client_id: request.clientId,
          redirect_uri: request.redirectUri,
          response_type: "code",
          code_challenge: request.codeChallenge,
          code_challenge_method: "S256",
          state: request.state ?? "",
          scope: request.scope,
          resource: request.resource ?? "",
        }}
        keys={keys.map((k) => ({
          id: k.id,
          shown: k.shown,
          name: k.name,
          plan: planOf(k.plan)?.name ?? k.plan,
          daily: planOf(k.plan)?.daily ?? 0,
          until: k.paidUntil ? formatDhakaTime(k.paidUntil.toISOString()) : null,
        }))}
      />
    </Shell>
  );
}
