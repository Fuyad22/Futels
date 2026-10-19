"use client";

import Link from "next/link";
import { useActionState, useState, type InputHTMLAttributes } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/ui/submit-button";
import { Notice } from "@/components/auth/auth-shell";
import {
  changeEmailAction,
  changePasswordAction,
  confirmEmailAction,
  confirmEmailChangeAction,
  confirmMfaSetupAction,
  deleteAccountAction,
  disableMfaAction,
  forgotPasswordAction,
  resetPasswordAction,
  signOutOtherSessionsAction,
  loginAction,
  mfaLoginAction,
  regenerateBackupCodesAction,
  resendVerificationAction,
  signupAction,
  type FormState,
} from "@/lib/auth/actions";

const EMPTY: FormState = {};

function Field({
  label,
  hint,
  id,
  ...input
}: { label: string; hint?: string; id: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} {...input} />
      {hint && <p className="text-[12.5px] text-muted">{hint}</p>}
    </div>
  );
}

function Messages({ state }: { state: FormState }) {
  if (state.error) return <Notice tone="error">{state.error}</Notice>;
  if (state.notice) return <Notice>{state.notice}</Notice>;
  return null;
}

const codeInput = {
  inputMode: "numeric" as const,
  autoComplete: "one-time-code",
  placeholder: "123 456",
  maxLength: 20,
  className: "font-mono tracking-[0.2em]",
};

export function SignupForm() {
  const [state, action] = useActionState(signupAction, EMPTY);
  return (
    <form action={action} className="flex flex-col gap-4">
      <Field id="name" name="name" label="Your name" autoComplete="name" defaultValue={state.fields?.name} required maxLength={80} />
      <Field id="email" name="email" type="email" label="Work email" autoComplete="email" defaultValue={state.fields?.email} required />
      <Field
        id="password"
        name="password"
        type="password"
        label="Password"
        autoComplete="new-password"
        hint="At least 10 characters. A short phrase is easy to remember."
        minLength={10}
        maxLength={128}
        required
      />
      <Messages state={state} />
      <SubmitButton pendingLabel="Creating account…" className="mt-1 w-full !py-3">
        Create account
      </SubmitButton>
      <p className="text-center text-[12.5px] text-muted">We&rsquo;ll email you a link to confirm your address.</p>
    </form>
  );
}

export function LoginForm({ next }: { next: string }) {
  const [state, action] = useActionState(loginAction, EMPTY);
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="next" value={next} />
      <Field id="email" name="email" type="email" label="Email" autoComplete="email" defaultValue={state.fields?.email} required autoFocus />
      <Field id="password" name="password" type="password" label="Password" autoComplete="current-password" required maxLength={128} />
      <Link href="/forgot-password" className="-mt-2 self-end text-[13px] font-semibold text-muted hover:text-ink">
        Forgot password?
      </Link>
      <Messages state={state} />
      <SubmitButton pendingLabel="Logging in…" className="mt-1 w-full !py-3">
        Log in
      </SubmitButton>
    </form>
  );
}

export function MfaLoginForm() {
  const [state, action] = useActionState(mfaLoginAction, EMPTY);
  const [backup, setBackup] = useState(false);
  return (
    <form action={action} className="flex flex-col gap-4">
      {backup ? (
        <Field id="code" name="code" label="Backup code" placeholder="xxxx-xxxx" autoComplete="off" required autoFocus className="font-mono" />
      ) : (
        <Field id="code" name="code" label="6-digit code from your authenticator app" required autoFocus {...codeInput} />
      )}
      <Messages state={state} />
      <SubmitButton pendingLabel="Checking…" className="w-full !py-3">
        Verify
      </SubmitButton>
      <button type="button" onClick={() => setBackup((b) => !b)} className="text-[13.5px] font-semibold text-muted hover:text-ink">
        {backup ? "Use your authenticator app instead" : "Lost your phone? Use a backup code"}
      </button>
    </form>
  );
}

export function ResendVerificationForm() {
  const [state, action] = useActionState(resendVerificationAction, EMPTY);
  return (
    <form action={action} className="flex flex-col gap-3">
      <Messages state={state} />
      <SubmitButton variant="secondary" pendingLabel="Sending…" className="w-full !py-3">
        Resend verification email
      </SubmitButton>
    </form>
  );
}

export function ConfirmEmailForm({ token }: { token: string }) {
  const [state, action] = useActionState(confirmEmailAction, EMPTY);
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="token" value={token} />
      <Messages state={state} />
      {state.error ? (
        <Link href="/login" className="text-center text-[14px] font-semibold text-ink underline underline-offset-4">
          Go to log in
        </Link>
      ) : (
        <SubmitButton pendingLabel="Confirming…" className="w-full !py-3">
          Confirm my email
        </SubmitButton>
      )}
    </form>
  );
}

/** Shows freshly created backup codes once, with copy and download. */
export function BackupCodes({ codes, notice }: { codes: string[]; notice?: string }) {
  const [copied, setCopied] = useState(false);
  const text = `Futels backup codes (each works once)\n\n${codes.join("\n")}\n`;
  return (
    <div className="flex flex-col gap-4">
      {notice && <Notice>{notice}</Notice>}
      <div>
        <p className="font-semibold">Save your backup codes</p>
        <p className="mt-1 text-[13.5px] text-muted">
          If you lose your phone, each code lets you log in once. Keep them somewhere safe, like a password manager. You
          won&rsquo;t see them again.
        </p>
      </div>
      <ul className="grid grid-cols-2 gap-2 rounded-xl border border-line bg-paper p-4 font-mono text-[14.5px] tracking-wide">
        {codes.map((code) => (
          <li key={code}>{code}</li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2.5">
        <button
          type="button"
          className="rounded-full border border-black/15 px-4 py-2 text-[13.5px] font-semibold hover:bg-black/[0.03]"
          onClick={async () => {
            await navigator.clipboard.writeText(text);
            setCopied(true);
          }}
        >
          {copied ? "Copied" : "Copy codes"}
        </button>
        <a
          className="rounded-full border border-black/15 px-4 py-2 text-[13.5px] font-semibold hover:bg-black/[0.03]"
          href={`data:text/plain;charset=utf-8,${encodeURIComponent(text)}`}
          download="futels-backup-codes.txt"
        >
          Download .txt
        </a>
        <a href="/dashboard/security" className="rounded-full bg-ink px-4 py-2 text-[13.5px] font-semibold text-white">
          I&rsquo;ve saved them
        </a>
      </div>
    </div>
  );
}

export function MfaSetupConfirmForm() {
  const [state, action] = useActionState(confirmMfaSetupAction, EMPTY);
  if (state.backupCodes) return <BackupCodes codes={state.backupCodes} notice={state.notice} />;
  return (
    <form action={action} className="flex flex-col gap-3">
      <Field id="code" name="code" label="Enter the 6-digit code the app shows" required {...codeInput} />
      <Messages state={state} />
      <SubmitButton pendingLabel="Checking…" className="self-start">
        Turn on two-factor
      </SubmitButton>
    </form>
  );
}

export function RegenerateCodesForm() {
  const [state, action] = useActionState(regenerateBackupCodesAction, EMPTY);
  if (state.backupCodes) return <BackupCodes codes={state.backupCodes} notice={state.notice} />;
  return (
    <form action={action} className="flex flex-col gap-3">
      <Field id="regen-code" name="code" label="Code from your authenticator app" required {...codeInput} />
      <Messages state={state} />
      <SubmitButton variant="secondary" pendingLabel="Creating…" className="self-start">
        Create new backup codes
      </SubmitButton>
    </form>
  );
}

export function DisableMfaForm() {
  const [state, action] = useActionState(disableMfaAction, EMPTY);
  return (
    <form action={action} className="flex flex-col gap-3">
      <Field id="disable-password" name="password" type="password" label="Your password" autoComplete="current-password" required />
      <Field
        id="disable-code"
        name="code"
        label="Code from your app, or a backup code"
        placeholder="123 456"
        autoComplete="one-time-code"
        maxLength={20}
        className="font-mono"
        required
      />
      <Messages state={state} />
      <SubmitButton variant="secondary" pendingLabel="Turning off…" className="self-start !border-[#e7b4a3] !text-[#a5320f]">
        Turn off two-factor
      </SubmitButton>
    </form>
  );
}

// ---------- password reset (signed out)
export function ForgotPasswordForm() {
  const [state, action] = useActionState(forgotPasswordAction, EMPTY);
  if (state.notice) {
    return (
      <div className="flex flex-col gap-4">
        <Notice>{state.notice}</Notice>
        <p className="text-[13.5px] text-muted">Nothing after a few minutes? Check your spam folder, or try again.</p>
      </div>
    );
  }
  return (
    <form action={action} className="flex flex-col gap-4">
      <Field id="email" name="email" type="email" label="Email" autoComplete="email" defaultValue={state.fields?.email} required autoFocus />
      <Messages state={state} />
      <SubmitButton pendingLabel="Sending…" className="w-full !py-3">
        Send reset link
      </SubmitButton>
    </form>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, action] = useActionState(resetPasswordAction, EMPTY);
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="token" value={token} />
      <Field
        id="password"
        name="password"
        type="password"
        label="New password"
        autoComplete="new-password"
        hint="At least 10 characters."
        minLength={10}
        maxLength={128}
        required
        autoFocus
      />
      <Field id="confirm" name="confirm" type="password" label="Repeat new password" autoComplete="new-password" maxLength={128} required />
      <Messages state={state} />
      <SubmitButton pendingLabel="Saving…" className="w-full !py-3">
        Set new password
      </SubmitButton>
      <p className="text-center text-[12.5px] text-muted">This signs you out on every device.</p>
    </form>
  );
}

export function ConfirmEmailChangeForm({ token }: { token: string }) {
  const [state, action] = useActionState(confirmEmailChangeAction, EMPTY);
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="token" value={token} />
      <Messages state={state} />
      {!state.error && (
        <SubmitButton pendingLabel="Confirming…" className="w-full !py-3">
          Confirm new email
        </SubmitButton>
      )}
    </form>
  );
}

// ---------- account settings (signed in)
export function ChangePasswordForm() {
  const [state, action] = useActionState(changePasswordAction, EMPTY);
  return (
    <form action={action} className="flex flex-col gap-3" key={state.notice}>
      <Field id="current" name="current" type="password" label="Current password" autoComplete="current-password" maxLength={128} required />
      <Field
        id="new-password"
        name="password"
        type="password"
        label="New password"
        autoComplete="new-password"
        hint="At least 10 characters. Your other devices will be signed out."
        minLength={10}
        maxLength={128}
        required
      />
      <Messages state={state} />
      <SubmitButton variant="secondary" pendingLabel="Saving…" className="self-start">
        Change password
      </SubmitButton>
    </form>
  );
}

export function ChangeEmailForm() {
  const [state, action] = useActionState(changeEmailAction, EMPTY);
  return (
    <form action={action} className="flex flex-col gap-3">
      <Field id="new-email" name="email" type="email" label="New email" autoComplete="email" defaultValue={state.fields?.email} required />
      <Field id="email-password" name="password" type="password" label="Your password" autoComplete="current-password" maxLength={128} required />
      <Messages state={state} />
      <SubmitButton variant="secondary" pendingLabel="Sending…" className="self-start">
        Send confirmation link
      </SubmitButton>
    </form>
  );
}

export function SignOutOthersForm() {
  const [state, action] = useActionState(signOutOtherSessionsAction, EMPTY);
  return (
    <form action={action} className="flex flex-col gap-3">
      <Messages state={state} />
      <SubmitButton variant="secondary" pendingLabel="Signing out…" className="self-start">
        Sign out of other devices
      </SubmitButton>
    </form>
  );
}

export function DeleteAccountForm({ mfaEnabled }: { mfaEnabled: boolean }) {
  const [state, action] = useActionState(deleteAccountAction, EMPTY);
  return (
    <form action={action} className="flex flex-col gap-3">
      <Field id="delete-password" name="password" type="password" label="Your password" autoComplete="current-password" maxLength={128} required />
      {mfaEnabled && (
        <Field
          id="delete-code"
          name="code"
          label="Code from your app, or a backup code"
          placeholder="123 456"
          autoComplete="one-time-code"
          maxLength={20}
          className="font-mono"
          required
        />
      )}
      <Field id="delete-confirm" name="confirm" label="Type DELETE to confirm" autoComplete="off" required />
      <Messages state={state} />
      <SubmitButton variant="secondary" pendingLabel="Deleting…" className="self-start !border-[#e7b4a3] !text-[#a5320f]">
        Delete my account
      </SubmitButton>
    </form>
  );
}
