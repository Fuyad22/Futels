import QRCode from "qrcode";
import { AppHeader } from "@/components/app-header";
import { Notice } from "@/components/auth/auth-shell";
import {
  ChangeEmailForm,
  ChangePasswordForm,
  DeleteAccountForm,
  DisableMfaForm,
  MfaSetupConfirmForm,
  RegenerateCodesForm,
  SignOutOthersForm,
} from "@/components/auth/forms";
import { CheckIcon } from "@/components/icons";
import { SubmitButton } from "@/components/ui/submit-button";
import { cancelMfaSetupAction, startMfaSetupAction } from "@/lib/auth/actions";
import { decrypt } from "@/lib/auth/crypto";
import { getSessionUser, requireUser } from "@/lib/auth/session";
import { otpauthUri } from "@/lib/auth/totp";
import { PRIVATE_PAGE } from "@/lib/seo";

export const metadata = {
  title: "Security",
  robots: PRIVATE_PAGE,
};

export default async function SecurityPage({ searchParams }: PageProps<"/dashboard/security">) {
  const user = await requireUser();
  const { mfa, email } = await searchParams;

  let setup: { qr: string; key: string } | null = null;
  if (user.mfaSetupPending) {
    const record = await getSessionUser();
    const secret = record?.mfa.pendingSecret ? decrypt(record.mfa.pendingSecret) : null;
    if (secret) {
      setup = {
        qr: await QRCode.toDataURL(otpauthUri(secret, user.email), {
          margin: 1,
          width: 200,
          color: { dark: "#121212", light: "#ffffff" },
        }),
        key: secret.match(/.{1,4}/g)?.join(" ") ?? secret,
      };
    }
  }

  return (
    <div className="min-h-screen">
      <AppHeader user={user} current="security" />

      <main className="mx-auto flex max-w-[760px] flex-col gap-6 px-5 py-10 sm:px-10">
        <div>
          <h1 className="font-display text-[2rem] font-semibold tracking-tight">Security</h1>
          <p className="mt-1 text-[15px] text-muted">Keep your Futels account and your clients&rsquo; work safe.</p>
        </div>

        {mfa === "off" && <Notice tone="info">Two-factor authentication is off. Your password alone now signs you in.</Notice>}
        {email === "changed" && <Notice>Email changed. We&rsquo;ve let your old address know.</Notice>}

        <section className="rounded-2xl border border-line bg-surface p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-[1.15rem] font-semibold">Two-factor authentication</h2>
            <span
              className={
                user.mfaEnabled
                  ? "inline-flex items-center gap-1 rounded-full bg-sage-bg px-2.5 py-1 text-[12px] font-semibold text-sage-text"
                  : "rounded-full bg-paper px-2.5 py-1 text-[12px] font-semibold text-muted"
              }
            >
              {user.mfaEnabled ? (
                <>
                  <CheckIcon className="h-3 w-3" /> On
                </>
              ) : (
                "Off"
              )}
            </span>
          </div>
          <p className="mt-2 text-[14.5px] text-muted">
            After your password, Futels asks for a code from an authenticator app such as Google Authenticator, Microsoft
            Authenticator or Authy.
          </p>

          {user.mfaEnabled ? (
            <div className="mt-6 flex flex-col gap-8">
              <div>
                <h3 className="font-semibold">Backup codes</h3>
                <p className="mt-1 mb-3 text-[14px] text-muted">
                  {user.backupCodesLeft} of 10 unused. Each works once if you can&rsquo;t reach your phone.
                </p>
                <RegenerateCodesForm />
              </div>
              <div className="border-t border-line pt-6">
                <h3 className="font-semibold">Turn off two-factor</h3>
                <p className="mt-1 mb-3 text-[14px] text-muted">Your account will be protected by your password only.</p>
                <DisableMfaForm />
              </div>
            </div>
          ) : setup ? (
            <div className="mt-6 flex flex-col gap-6">
              <ol className="flex flex-col gap-6">
                <li>
                  <p className="font-semibold">1. Scan this code with your authenticator app</p>
                  <div className="mt-3 flex flex-wrap items-center gap-5">
                    {/* eslint-disable-next-line @next/next/no-img-element -- generated data URL */}
                    <img src={setup.qr} alt="QR code for setting up two-factor authentication" width={168} height={168} className="rounded-xl border border-line" />
                    <div className="text-[13.5px] text-muted">
                      <p>Can&rsquo;t scan? Enter this key instead:</p>
                      <p className="mt-1.5 font-mono text-[15px] font-semibold tracking-wider text-ink" data-setup-key>
                        {setup.key}
                      </p>
                    </div>
                  </div>
                </li>
                <li>
                  <p className="mb-3 font-semibold">2. Confirm it works</p>
                  <MfaSetupConfirmForm />
                </li>
              </ol>
              <form action={cancelMfaSetupAction}>
                <button type="submit" className="text-[13.5px] font-semibold text-muted hover:text-ink">
                  Cancel setup
                </button>
              </form>
            </div>
          ) : (
            <form action={startMfaSetupAction} className="mt-5">
              <SubmitButton pendingLabel="Starting…">Turn on two-factor</SubmitButton>
            </form>
          )}
        </section>

        <section className="rounded-2xl border border-line bg-surface p-6 shadow-sm">
          <h2 className="font-display text-[1.15rem] font-semibold">Password</h2>
          <p className="mt-2 mb-4 text-[14.5px] text-muted">We&rsquo;ll email you whenever your password changes.</p>
          <ChangePasswordForm />
        </section>

        <section className="rounded-2xl border border-line bg-surface p-6 shadow-sm">
          <h2 className="font-display text-[1.15rem] font-semibold">Email</h2>
          <p className="mt-2 flex flex-wrap items-center gap-2 text-[14.5px]">
            <span className="font-semibold">{user.email}</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-sage-bg px-2 py-0.5 text-[11.5px] text-sage-text">
              <CheckIcon className="h-3 w-3" /> Verified
            </span>
          </p>
          <p className="mt-2 mb-4 text-[14.5px] text-muted">
            To change it, we&rsquo;ll send a link to the new address. Nothing changes until you open it.
          </p>
          <ChangeEmailForm />
        </section>

        <section className="rounded-2xl border border-line bg-surface p-6 shadow-sm">
          <h2 className="font-display text-[1.15rem] font-semibold">Devices</h2>
          <p className="mt-2 mb-4 text-[14.5px] text-muted">
            Signed in on a shared or lost device? Sign out everywhere except this browser.
          </p>
          <SignOutOthersForm />
        </section>

        <section className="rounded-2xl border border-[#f0cfc3] bg-surface p-6 shadow-sm">
          <h2 className="font-display text-[1.15rem] font-semibold text-[#a5320f]">Delete account</h2>
          <p className="mt-2 mb-4 text-[14.5px] text-muted">
            Permanently deletes your account, your sessions and every request you&rsquo;ve sent, including their review
            links. This can&rsquo;t be undone.
          </p>
          <DeleteAccountForm mfaEnabled={user.mfaEnabled} />
        </section>
      </main>
    </div>
  );
}
