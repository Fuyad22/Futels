/**
 * "Help train Futels AI" (the switch in Futels AI's Settings) is live, so the privacy policy, the terms and the help
 * guide describe it. Read when the site is built: set TRAINING_SHARING=on in Vercel for this website too, on the same
 * day as for Futels AI, and redeploy. The words must match what people agree to: src/lib/training-consent.ts in the
 * futels-ai repo.
 */
export const TRAINING_SHARING_LIVE = process.env.TRAINING_SHARING === "on";
