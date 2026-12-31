import { Link } from "@/components/link";

/** True when the place to open after login is an app file (a download), not a page. */
export const isFileDestination = (destination: string) => destination.startsWith("/downloads/");

/**
 * Shown once the login is finished and the place to open is an app file. A download never replaces the page,
 * so without this the login screen would sit on "Please wait…" for ever and look unfinished.
 */
export function DownloadStarted({ file }: { file: string }) {
  return (
    <div className="w-full max-w-[26rem] rounded-[28px] bg-white text-center p-8 sm:p-10 shadow-[0_1px_2px_rgba(20,20,30,0.04),0_28px_56px_-30px_rgba(20,20,30,0.3)]">
      <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-ink text-white" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
      </span>
      <h1 className="mt-4 text-[22px] font-semibold tracking-tight text-ink">You’re signed in</h1>
      <p className="mt-1.5 text-[14px] leading-relaxed text-muted">Your download is starting. Look for it in your browser’s downloads.</p>
      <Link href="/store" className="mt-6 flex h-11 w-full items-center justify-center rounded-xl bg-ink px-4 text-[15px] font-medium text-white transition hover:opacity-90">
        Back to the Store
      </Link>
      <p className="mt-4 text-[13.5px] text-muted">
        Didn’t start?{" "}
        <a href={file} className="font-medium text-ink underline underline-offset-4">
          Download again
        </a>
      </p>
    </div>
  );
}
