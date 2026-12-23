// Keeps something on an open page fresh, without a reload. Browser code without React, so it is tested on its own
// (tests/live.test.ts); components use it through useLive in components/use-live.ts.

const CHECK = 30_000; // how often to look whether it's time
const GIVE_UP = 20_000; // a request that takes longer than this has failed

/**
 * Calls `load` now, and again each time its answer is older than `every` (ms), for as long as the page is open: only
 * while the page can be seen, and at once when it is seen again after that time or the internet comes back. After a
 * failure it tries again soon, then less and less often. Up to a fifth is added to `every` by chance, so that many
 * open pages don't all ask in the same second. Returns the function that stops it.
 */
export function keepFresh(load: (signal: AbortSignal) => Promise<void>, every: number): () => void {
  let due = 0;
  let failures = 0;
  let running: AbortController | null = null;

  const run = () => {
    const request = new AbortController();
    running = request;
    const timer = setTimeout(() => request.abort(), GIVE_UP);
    load(request.signal)
      .then(
        () => {
          failures = 0;
          due = Date.now() + every * (1 + Math.random() * 0.2);
        },
        () => {
          due = Date.now() + Math.min(every, CHECK * 2 ** failures++);
        },
      )
      .finally(() => {
        clearTimeout(timer);
        if (running === request) running = null;
      });
  };
  const check = () => {
    const wait = due - Date.now();
    // A wait longer than any this sets means the device's clock was moved back.
    if (running || document.visibilityState === "hidden" || (wait > 0 && wait <= every * 1.2)) return;
    run();
  };
  // The page is seen again, or there is internet again: after a failure, don't wait any longer.
  const back = () => {
    if (failures) due = 0;
    check();
  };

  run(); // the first time also in a background tab, so it's ready when opened
  const timer = setInterval(check, CHECK);
  document.addEventListener("visibilitychange", back);
  window.addEventListener("pageshow", back);
  window.addEventListener("online", back);
  return () => {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", back);
    window.removeEventListener("pageshow", back);
    window.removeEventListener("online", back);
    running?.abort();
  };
}
