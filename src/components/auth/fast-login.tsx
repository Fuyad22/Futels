"use client";

import { useClerk, useSignIn, useSignUp } from "@clerk/nextjs";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { DownloadStarted, isFileDestination } from "@/components/auth/download-started";

// Futels' own login form. Unlike Clerk's ready-made card, it is plain HTML that is on screen the moment the
// page opens, so people can start typing while Clerk's scripts load in the background; the Clerk call
// is made as soon as it is ready. Accounts, sessions and codes are still Clerk's.
//
// Steps: choose (Google or email) -> code (emailed code) -> second (authenticator code, if the account uses
// one). An email with no account yet becomes a new account (the same emailed code confirms it).

type Step = "choose" | "code" | "second" | "device";
type Job = { kind: "email"; email: string } | { kind: "google" };
type Err = { code?: string; longMessage?: string; message?: string } | null;

const input =
  "h-12 w-full rounded-xl border border-line bg-white px-4 text-[15px] text-ink outline-none transition focus:border-ink focus:ring-2 focus:ring-ink/10";
const primary =
  "h-12 w-full rounded-full bg-ink px-4 text-[15px] font-medium text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60";
const linkBtn = "text-muted underline-offset-4 hover:text-ink hover:underline";

function GoogleMark() {
  return (
    <svg viewBox="0 0 18 18" width="18" height="18" aria-hidden="true">
      <path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 01-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62z" />
      <path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.33-1.58-5.04-3.7H.96v2.33A9 9 0 009 18z" />
      <path fill="#FBBC05" d="M3.96 10.72A5.4 5.4 0 013.68 9c0-.6.1-1.18.28-1.72V4.95H.96A9 9 0 000 9c0 1.45.35 2.83.96 4.05l3-2.33z" />
      <path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58A9 9 0 009 0 9 9 0 00.96 4.95l3 2.33C4.67 5.16 6.66 3.58 9 3.58z" />
    </svg>
  );
}

export function FastLogin({ destination, mode = "login" }: { destination: string; mode?: "login" | "signup" }) {
  const clerk = useClerk();
  const { signIn } = useSignIn();
  const { signUp } = useSignUp();
  const ready = clerk.loaded;

  const [stepState, setStep] = useState<Step>("choose");
  // Back from Google with an account that also asks for an authenticator code: continue at that step.
  const step: Step = stepState === "choose" && ready && signIn.status === "needs_second_factor" ? "second" : stepState;
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [useBackup, setUseBackup] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [isNew, setIsNew] = useState(false);
  const queued = useRef<Job | null>(null);
  // Signed in and the place to open is an app file: the download starts, and this screen says so.
  const [downloading, setDownloading] = useState(false);

  const fail = (e: Err) => {
    setError(e?.longMessage || e?.message || "Something went wrong. Please try again.");
    setBusy(false);
  };

  const go = (url: string) => window.location.assign(url);

  // Already signed in (the server could not tell, because the short-lived login token had run out and only
  // Clerk in the browser can renew it): no form, just open where the person was going. Once per visit to
  // this address at most, so a real problem can never turn into an endless loop.
  const already = ready && Boolean(clerk.session);
  useEffect(() => {
    if (!ready || !clerk.session) return;
    const key = `futels-resume:${destination}`;
    let last = 0;
    try {
      last = Number(window.sessionStorage.getItem(key) ?? 0);
      if (Date.now() - last < 15000) return;
      window.sessionStorage.setItem(key, String(Date.now()));
    } catch {
      // no storage (private window): carry on once
    }
    // Renew the token first, so the page we open sees the login.
    clerk.session
      .getToken({ skipCache: true })
      .catch(() => null)
      .then(() => {
        if (isFileDestination(destination)) setDownloading(true);
        go(destination);
      });
  }, [ready, clerk.session, destination]);

  /** Signed in: make the session active, then open where the person was going. */
  async function finish(kind: "in" | "up") {
    const navigate = ({ decorateUrl }: { decorateUrl: (u: string) => string }) => {
      if (isFileDestination(destination)) setDownloading(true);
      go(decorateUrl(destination));
    };
    const { error: e } = kind === "in" ? await signIn.finalize({ navigate }) : await signUp.finalize({ navigate });
    if (e) fail(e as Err);
  }

  /** After the first factor: either done, or the account asks for one more check. */
  async function afterFirstFactor() {
    if (signIn.status === "complete") return finish("in");
    if (signIn.status === "needs_second_factor") {
      setCode("");
      setStep("second");
      setBusy(false);
      return;
    }
    if (signIn.status === "needs_client_trust") {
      const { error: e } = await signIn.mfa.sendEmailCode();
      if (e) return fail(e as Err);
      setCode("");
      setStep("device");
      setBusy(false);
      return;
    }
    setError("This sign-in needs a step we cannot show here. Please use Continue with Google, or try again.");
    setBusy(false);
  }

  async function startEmail(address: string) {
    const created = await signIn.create({ identifier: address });
    if (created.error) {
      // No account with this email: start a new one (the emailed code confirms the address).
      if ((created.error as Err)?.code === "form_identifier_not_found") {
        const up = await signUp.create({ emailAddress: address });
        if (up.error) return fail(up.error as Err);
        const sent = await signUp.verifications.sendEmailCode();
        if (sent.error) return fail(sent.error as Err);
        setIsNew(true);
        setCode("");
        setStep("code");
        setBusy(false);
        return;
      }
      return fail(created.error as Err);
    }
    const sent = await signIn.emailCode.sendCode();
    if (sent.error) return fail(sent.error as Err);
    setIsNew(false);
    setCode("");
    setStep("code");
    setBusy(false);
  }

  async function startGoogle() {
    const base = window.location.origin;
    const { error: e } = await signIn.sso({
      strategy: "oauth_google",
      redirectUrl: destination,
      redirectCallbackUrl: `${base}/login/sso-callback?next=${encodeURIComponent(destination)}`,
    });
    if (e) fail(e as Err);
  }

  function run(job: Job) {
    (job.kind === "email" ? startEmail(job.email) : startGoogle()).catch(() => fail(null));
  }

  // If Clerk was still loading when the button was pressed, run the request as soon as it is ready.
  useEffect(() => {
    if (!ready || !queued.current) return;
    const job = queued.current;
    queued.current = null;
    run(job);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  /** Run now if Clerk is ready, otherwise wait for it (the button shows "Connecting…"). */
  function request(job: Job) {
    setError(null);
    setBusy(true);
    if (ready) run(job);
    else queued.current = job;
  }

  function submitEmail(e: FormEvent) {
    e.preventDefault();
    const address = email.trim();
    if (!address || busy) return;
    request({ kind: "email", email: address });
  }

  function chooseGoogle() {
    if (busy) return;
    request({ kind: "google" });
  }

  async function submitCode(e: FormEvent) {
    e.preventDefault();
    const value = code.trim();
    if (!value || busy) return;
    setError(null);
    setBusy(true);
    try {
      if (step === "code") {
        if (isNew) {
          const { error: err } = await signUp.verifications.verifyEmailCode({ code: value });
          if (err) return fail(err as Err);
          if (signUp.status === "complete") return await finish("up");
          setError("We need a little more to finish creating the account. Please try Continue with Google.");
          setBusy(false);
          return;
        }
        const { error: err } = await signIn.emailCode.verifyCode({ code: value });
        if (err) return fail(err as Err);
        return await afterFirstFactor();
      }
      if (step === "device") {
        const { error: err } = await signIn.mfa.verifyEmailCode({ code: value });
        if (err) return fail(err as Err);
        return await afterFirstFactor();
      }
      const { error: err } = useBackup ? await signIn.mfa.verifyBackupCode({ code: value }) : await signIn.mfa.verifyTOTP({ code: value });
      if (err) return fail(err as Err);
      await afterFirstFactor();
    } catch {
      fail(null);
    }
  }

  async function resend() {
    if (busy) return;
    setError(null);
    setBusy(true);
    const { error: err } = isNew ? await signUp.verifications.sendEmailCode() : await signIn.emailCode.sendCode();
    if (err) return fail(err as Err);
    setBusy(false);
    setError("We sent a new code.");
  }

  function back() {
    setStep("choose");
    setCode("");
    setError(null);
    setBusy(false);
    queued.current = null;
    void signIn.reset();
  }

  const title =
    step === "choose" ? (mode === "signup" ? "Create your Futels account" : "Sign in to Futels") : step === "second" ? "Two-step check" : "Check your email";
  const sub =
    step === "choose"
      ? mode === "signup"
        ? "One account for every Futels app."
        : "Welcome back! Please sign in to continue."
      : step === "second"
        ? useBackup
          ? "Enter one of your backup codes."
          : "Enter the code from your authenticator app."
        : `We sent a 6-digit code to ${email.trim()}.`;

  if (downloading) return <DownloadStarted file={destination} />;
  if (already) {
    return (
      <div className="w-full max-w-[26rem] rounded-[28px] bg-white p-8 sm:p-10 shadow-[0_1px_2px_rgba(20,20,30,0.04),0_28px_56px_-30px_rgba(20,20,30,0.3)] text-center">
        <h1 className="text-[22px] font-semibold tracking-tight text-ink">You’re signed in</h1>
        <p className="mt-1.5 text-[14px] leading-relaxed text-muted">Opening your page…</p>
        <a href={destination} className="mt-6 flex h-11 w-full items-center justify-center rounded-xl bg-ink px-4 text-[15px] font-medium text-white transition hover:opacity-90">
          Continue
        </a>
      </div>
    );
  }

  return (
    <div className="w-full max-w-[26rem] rounded-[28px] bg-white p-8 sm:p-10 shadow-[0_1px_2px_rgba(20,20,30,0.04),0_28px_56px_-30px_rgba(20,20,30,0.3)]">
      <h1 className="text-center text-[24px] font-semibold tracking-tight text-ink">{title}</h1>
      <p className="mt-1.5 text-center text-[14px] leading-relaxed text-muted">{sub}</p>

      {step === "choose" ? (
        <>
          <button
            type="button"
            onClick={chooseGoogle}
            disabled={busy}
            className="mt-7 flex h-12 w-full items-center justify-center gap-2.5 rounded-full border border-line bg-white text-[15px] font-medium text-ink transition hover:bg-paper disabled:opacity-60"
          >
            <GoogleMark />
            Continue with Google
          </button>
          <div className="my-5 flex items-center gap-3 text-[13px] text-muted">
            <span className="h-px flex-1 bg-line" />
            or
            <span className="h-px flex-1 bg-line" />
          </div>
          <form onSubmit={submitEmail} noValidate>
            <label htmlFor="fl-email" className="mb-1.5 block text-[14px] font-medium text-ink">
              Email address
            </label>
            <input
              id="fl-email"
              name="email"
              type="email"
              autoComplete="email"
              inputMode="email"
              placeholder="Enter your email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={input}
              required
            />
            <button type="submit" disabled={busy || !email.trim()} className={`${primary} mt-5`}>
              {busy ? (ready ? "Please wait…" : "Connecting…") : "Continue"}
            </button>
          </form>
        </>
      ) : (
        <form onSubmit={submitCode} className="mt-7" noValidate>
          <label htmlFor="fl-code" className="mb-1.5 block text-[14px] font-medium text-ink">
            {step === "second" && useBackup ? "Backup code" : "Code"}
          </label>
          <input
            id="fl-code"
            name="code"
            autoComplete="one-time-code"
            inputMode={step === "second" && useBackup ? "text" : "numeric"}
            autoFocus
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className={`${input} tracking-[0.2em]`}
            required
          />
          <button type="submit" disabled={busy || !code.trim()} className={`${primary} mt-5`}>
            {busy ? "Please wait…" : "Continue"}
          </button>
          <div className="mt-4 flex items-center justify-between text-[13.5px]">
            <button type="button" onClick={back} className={linkBtn}>
              Use a different email
            </button>
            {step === "second" ? (
              <button
                type="button"
                onClick={() => {
                  setUseBackup((v) => !v);
                  setCode("");
                }}
                className={linkBtn}
              >
                {useBackup ? "Use authenticator code" : "Use a backup code"}
              </button>
            ) : step === "code" ? (
              <button type="button" onClick={resend} className={linkBtn}>
                Send a new code
              </button>
            ) : null}
          </div>
        </form>
      )}

      {step === "choose" ? (
        <p className="mt-6 text-center text-[13.5px] text-muted">
          {mode === "signup" ? "Already have an account? " : "New to Futels? "}
          <a
            href={`${mode === "signup" ? "/login" : "/signup"}${destination === "/dashboard" ? "" : `?next=${encodeURIComponent(destination)}`}`}
            className="font-medium text-ink underline-offset-4 hover:underline"
          >
            {mode === "signup" ? "Log in" : "Create an account"}
          </a>
        </p>
      ) : null}

      {error ? (
        <p role="alert" className="mt-4 rounded-xl border border-line bg-paper px-3.5 py-2.5 text-[13.5px] leading-relaxed text-ink">
          {error}
        </p>
      ) : null}
    </div>
  );
}
