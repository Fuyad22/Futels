"use server";

import { z } from "zod";
import { canSendEmail, escapeHtml, sendEmail } from "./email";
import { isDatabaseConfigured } from "./mongodb";
import { requestNewsSubscription } from "./news-subscribers";
import { getClientIp } from "./request-ip";
import { isRateLimited } from "./rate-limit";
import { siteUrl } from "./site-url";
import { translator } from "./i18n";
import { verifyTurnstile } from "./turnstile";

export type NewsSignupState =
  | { status: "idle" }
  /** Saved. `emailed` is false only while no email service is connected. */
  | { status: "sent"; emailed: boolean }
  | { status: "error"; message: string }
  | { status: "fallback"; email: string };

const emailSchema = z.string().trim().toLowerCase().min(1).max(200).email();

const MAIL = {
  en: {
    subject: "Confirm your Futels news subscription",
    intro: "Please confirm that you want news from Futels by email.",
    button: "Yes, send me the news",
    ignore: "If you didn't ask for this, ignore this email and you won't hear from us.",
  },
  bn: {
    subject: "Futels-এর নিউজ সাবস্ক্রিপশন নিশ্চিত করুন",
    intro: "ইমেইলে Futels-এর খবর পেতে চাইলে অনুগ্রহ করে নিশ্চিত করুন।",
    button: "হ্যাঁ, খবর পাঠান",
    ignore: "আপনি না চাইলে এই ইমেইল উপেক্ষা করুন, আমরা আর যোগাযোগ করব না।",
  },
};

export async function subscribeNewsAction(_previous: NewsSignupState, formData: FormData): Promise<NewsSignupState> {
  const lang = formData.get("lang") === "bn" ? "bn" : "en";
  const t = translator(lang);
  const ip = await getClientIp();
  if (isRateLimited(`news-signup:${ip}`, 5, 60_000)) {
    return { status: "error", message: t("Too many tries. Please wait a minute and try again.") };
  }

  // Hidden honeypot field: people never see it, form-filling bots do.
  if (formData.get("company")) return { status: "sent", emailed: true };
  if (!(await verifyTurnstile(formData, ip))) {
    return { status: "error", message: t("Please complete the verification and try again.") };
  }

  const parsed = emailSchema.safeParse(formData.get("email"));
  if (!parsed.success) return { status: "error", message: t("That email doesn't look right. Mind checking it?") };
  const email = parsed.data;

  // No database yet (e.g. a local preview): the form falls back to an email to Futels.
  if (!isDatabaseConfigured()) return { status: "fallback", email };

  try {
    const result = await requestNewsSubscription(email, lang);
    // Same answer for new and existing addresses, so the form can't be used to see who is subscribed.
    if (result.kind === "already") return { status: "sent", emailed: true };

    if (!canSendEmail()) return { status: "sent", emailed: false };
    const m = MAIL[lang];
    const url = `${siteUrl()}/api/news/confirm?token=${result.confirmToken}`;
    const unsubscribe = `${siteUrl()}/api/news/unsubscribe?token=${result.unsubscribeToken}`;
    const sent = await sendEmail({
      to: email,
      subject: m.subject,
      html: `<div style="font-family:system-ui,sans-serif;font-size:16px;line-height:1.6;color:#121212;max-width:480px">
<p>${m.intro}</p>
<p><a href="${escapeHtml(url)}" style="display:inline-block;padding:12px 22px;border-radius:999px;background:#121212;color:#fff;text-decoration:none;font-weight:600">${m.button}</a></p>
<p style="color:#6b6a70;font-size:14px">${m.ignore}</p>
<p style="color:#6b6a70;font-size:13px">Futels Technology · futels.com</p></div>`,
      text: `${m.intro}\n\n${url}\n\n${m.ignore}\n\nFutels Technology · futels.com`,
      headers: { "List-Unsubscribe": `<${unsubscribe}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
    });
    if (!sent) {
      return { status: "error", message: t("Something went wrong on our side. Please try again, or email support@futels.tech.") };
    }
    return { status: "sent", emailed: true };
  } catch (error) {
    console.error("News signup failed", error);
    return { status: "error", message: t("Something went wrong on our side. Please try again, or email support@futels.tech.") };
  }
}
