import { escapeHtml } from "./email";
import { translator } from "./i18n";
import { formatDhakaTime } from "./news";
import { checkText, type Check } from "./security-scan";
import type { Alert } from "./site-watch";

// The email a customer gets when their watched website needs attention, in their language and in plain words.

const SITE = "https://www.futels.com";

/** "১৪ ডিসেম্বর ২০২৬, সকাল ৮:৩১ মিনিটে": the part of the day in words, as people say it. */
function bnTime(at: Date): string {
  const part = (options: Intl.DateTimeFormatOptions, type: string) =>
    new Intl.DateTimeFormat("bn-BD", { ...options, timeZone: "Asia/Dhaka" }).formatToParts(at).find((p) => p.type === type)?.value ?? "";
  const date: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" };
  const time: Intl.DateTimeFormatOptions = { hour: "numeric", minute: "2-digit", hour12: true };
  const hour = (at.getUTCHours() + 6) % 24; // Bangladesh is UTC+6 all year
  const when = hour < 4 || hour >= 20 ? "রাত" : hour < 6 ? "ভোর" : hour < 12 ? "সকাল" : hour < 15 ? "দুপুর" : hour < 18 ? "বিকাল" : "সন্ধ্যা";
  return `${part(date, "day")} ${part(date, "month")} ${part(date, "year")}, ${when} ${part(time, "hour")}:${part(time, "minute")} মিনিটে`;
}

/** Bangla digits for the numbers inside a check's text ("আর ৬ দিন"). */
const bnNumbers = (check: Check): Check => ({
  ...check,
  vars: Object.fromEntries(Object.entries(check.vars ?? {}).map(([key, value]) => [key, typeof value === "number" ? value.toLocaleString("bn-BD") : value])),
});

export function siteWatchEmail(host: string, lang: "en" | "bn", alert: Alert, at: Date): { subject: string; html: string; text: string } {
  const bn = lang === "bn";
  const t = translator(lang);
  const say = (en: string, bangla: string) => (bn ? bangla : en);
  const when = bn ? bnTime(at) : `${formatDhakaTime(at.toISOString())} (Bangladesh time)`;
  const items: Check[] = [...(alert.certificate ? [alert.certificate] : []), ...alert.worse];
  const count = bn ? items.length.toLocaleString("bn-BD") : String(items.length);

  let subject: string;
  let intro: string;
  if (alert.down) {
    subject = say(`${host} isn’t opening`, `${host} খুলছে না`);
    intro =
      alert.down.reason === "error"
        ? say(
            `We checked ${host} twice on ${when}. Both times it showed an error (${alert.down.httpStatus}) instead of the page.`,
            `আমরা ${when} ${host} দুইবার চেক করেছি। দুইবারই পেজের বদলে এরর (${alert.down.httpStatus}) দেখিয়েছে।`,
          )
        : say(`We checked ${host} twice on ${when}. Both times it didn’t open.`, `আমরা ${when} ${host} দুইবার চেক করেছি। দুইবারই ওয়েবসাইট খোলেনি।`);
  } else if (items.length) {
    const certOnly = alert.certificate && items.length === 1 && alert.certificate.status === "warn";
    subject = certOnly
      ? say(`${host}: the security certificate expires soon`, `${host}: সার্টিফিকেটের মেয়াদ শেষ হয়ে আসছে`)
      : say(`${host}: ${count} ${items.length === 1 ? "thing needs" : "things need"} attention`, `${host}: ${count}টা বিষয় দেখা দরকার`);
    intro = say(`We checked ${host} on ${when}. This has changed since the last check:`, `আমরা ${when} ${host} চেক করেছি। আগের চেকের পর যা বদলেছে:`);
    if (alert.backUp) intro = `${say("Your website opens again.", "আপনার ওয়েবসাইট আবার খুলছে।")} ${intro}`;
  } else {
    subject = say(`${host} opens again`, `${host} আবার খুলছে`);
    intro = say(`We checked ${host} on ${when}. It opens normally again.`, `আমরা ${when} ${host} চেক করেছি। ওয়েবসাইট আবার ঠিকমতো খুলছে।`);
  }

  const whatNow = alert.down
    ? say(
        "Open the site on your phone. If it doesn’t open there either, ask your hosting company whether the server is running and the domain name has been renewed. We’ll check again tomorrow and tell you when it’s back.",
        "মোবাইল থেকে ওয়েবসাইটটা খুলে দেখুন। সেখানেও না খুললে হোস্টিং কোম্পানিকে জিজ্ঞেস করুন সার্ভার চালু আছে কি না, আর ডোমেইন রিনিউ করা আছে কি না। আমরা আগামীকাল আবার চেক করব, আর ওয়েবসাইট চালু হলে জানাব।",
      )
    : "";
  const fixLabel = t("How to fix:");
  const reportUrl = `${SITE}${bn ? "" : "/en"}/futels-security?url=${encodeURIComponent(host)}`;
  const report = say("See the full check", "পুরো চেক দেখুন");
  const help = say(
    "Need help fixing this, or want us to stop checking? Just reply to this email.",
    "ঠিক করতে সাহায্য লাগলে, বা চেক বন্ধ করতে চাইলে, এই ইমেইলের রিপ্লাই দিন।",
  );

  const shown = items.map((check) => checkText(bn ? bnNumbers(check) : check, t));
  const html = `<div lang="${lang}" style="font-family:system-ui,sans-serif;font-size:16px;line-height:1.6;color:#121212;max-width:540px">
<h1 style="font-size:21px;line-height:1.35;margin:0 0 12px">${escapeHtml(subject)}</h1>
<p>${escapeHtml(intro)}</p>${whatNow ? `\n<p>${escapeHtml(whatNow)}</p>` : ""}
${shown
  .map(
    (item) =>
      `<div style="border:1px solid #e6e5ea;border-radius:14px;padding:14px 16px;margin:0 0 12px"><strong>${escapeHtml(item.title)}</strong><br>${escapeHtml(item.detail)}${item.fix ? `<br><br><strong>${escapeHtml(fixLabel)}</strong> ${escapeHtml(item.fix)}` : ""}</div>`,
  )
  .join("\n")}
${alert.down ? "" : `<p><a href="${reportUrl}" style="display:inline-block;padding:12px 22px;border-radius:999px;background:#121212;color:#fff;text-decoration:none;font-weight:600">${report}</a></p>`}
<p style="color:#6b6a70;font-size:13px">${escapeHtml(help)}<br>Futels Security</p></div>`;
  const text = [
    intro,
    whatNow,
    ...shown.map((item) => `- ${item.title}\n  ${item.detail}${item.fix ? `\n  ${fixLabel} ${item.fix}` : ""}`),
    alert.down ? "" : `${report}: ${reportUrl}`,
    help,
    "Futels Security",
  ].filter(Boolean).join("\n\n");
  return { subject, html, text };
}
