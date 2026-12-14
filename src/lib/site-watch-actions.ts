"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { assertAdmin, signedInAdmin } from "./admin";
import { isDatabaseConfigured } from "./mongodb";
import { SECURITY_PLANS } from "./security-plans";
import { normaliseTarget } from "./security-scan";
import { checkSite } from "./site-watch-run";
import { addWatchedSite, claimSite, countWatchedSites, deleteWatchedSite, setWatching } from "./site-watch-store";

// The "Website watch" admin page's actions (app/admin/security). Each one checks that an admin is signed in first.

export type AddSiteState =
  | { status: "idle" }
  | { status: "added"; message: string; at: number }
  | { status: "error"; message: string; at: number };

const PAGE = "/admin/security";

/** Adds a customer's website and checks it once, as the starting point. No email goes out for that first check. */
export async function addSiteAction(_previous: AddSiteState, formData: FormData): Promise<AddSiteState> {
  const fail = (message: string): AddSiteState => ({ status: "error", message, at: Date.now() });
  if (!(await signedInAdmin())) return fail("You've been signed out. Sign in again in a new tab (futels.com/login), then try again.");
  if (!isDatabaseConfigured()) return fail("There is no database connected here, so websites can't be added. (On futels.com this works.)");

  let host: string;
  try {
    host = normaliseTarget(String(formData.get("host") ?? "")).hostname;
  } catch {
    return fail("That doesn't look like a public website address. Try something like yourshop.com.");
  }
  const email = z.email().max(200).safeParse(String(formData.get("email") ?? "").trim().toLowerCase());
  if (!email.success) return fail("Check the customer's email address.");
  const plan = SECURITY_PLANS.find((p) => p.id === formData.get("plan"));
  if (!plan) return fail("Choose a plan.");
  if (formData.get("permission") !== "yes") return fail("Confirm that the customer owns this website or has permission for it.");

  try {
    if ((await countWatchedSites(email.data, plan.id)) >= plan.sites) {
      return fail(`The ${plan.name.en} plan covers ${plan.sites} ${plan.sites === 1 ? "website" : "websites"}, and this customer already has that many.`);
    }
    const now = new Date();
    const id = await addWatchedSite({ host, email: email.data, lang: formData.get("lang") === "en" ? "en" : "bn", plan: plan.id, active: true, createdAt: now, nextCheckAt: now });
    if (!id) return fail("This customer already has that website.");
    const site = await claimSite(id, now);
    const last = site ? await checkSite(site).catch((error) => console.error(`Website watch: first check of ${host} failed`, error)) : undefined;
    revalidatePath(PAGE);
    return {
      status: "added",
      message:
        last?.outcome === "ok" ? `${host} is being watched. First check: grade ${last.grade}, ${last.score}/100.`
        : last?.outcome === "blocked" ? `${host} was added, but it refuses our checker (answer ${last.httpStatus}). Ask the customer to allow FutelsSecurityCheck in their firewall, or we can't watch it.`
        : `${host} was added, but it didn't open on the first check. Make sure the address is right. We'll try again tomorrow.`,
      at: Date.now(),
    };
  } catch (error) {
    console.error("Website watch: couldn't add a site", error);
    return fail("The website couldn't be added. Please try again.");
  }
}

/** Check now, without waiting for the daily job. Emails the customer if something got worse, like the job does. */
export async function checkSiteNowAction(formData: FormData): Promise<void> {
  await assertAdmin();
  const site = await claimSite(String(formData.get("id") ?? ""), new Date());
  if (site) await checkSite(site);
  revalidatePath(PAGE);
}

export async function setWatchingAction(formData: FormData): Promise<void> {
  await assertAdmin();
  await setWatching(String(formData.get("id") ?? ""), formData.get("active") === "yes", new Date());
  revalidatePath(PAGE);
}

export async function removeSiteAction(formData: FormData): Promise<void> {
  await assertAdmin();
  await deleteWatchedSite(String(formData.get("id") ?? ""));
  revalidatePath(PAGE);
}
