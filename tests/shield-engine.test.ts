import { describe, expect, it } from "vitest";
import { analyze, extractUrls } from "@/lib/shield-engine";

// The same cases as the Shield Android app's tests (futels-shield/test/shield_engine_test.dart), so the API, the AI
// connector and the Chrome extension give the same answers as the app.

const verdictOf = (text: string) => analyze(text).verdict;
const has = (text: string, id: string) => analyze(text).findings.some((f) => f.id === id);

describe("scams are caught", () => {
  it("fake bKash page asking for a PIN", () => {
    const text = "আপনার বিকাশ অ্যাকাউন্ট বন্ধ হয়ে যাবে। এখনই http://bkash-verify.xyz/login এ গিয়ে আপনার পিন দিন";
    expect(verdictOf(text)).toBe("dangerous");
    expect(has(text, "brand-in-host")).toBe(true);
    expect(has(text, "ask-secret")).toBe(true);
  });
  it("a typo in the bKash name is still caught", () => {
    expect(verdictOf("Pay here https://bkaash.com/pay")).toBe("dangerous");
    expect(has("https://bkaash.com/pay", "lookalike")).toBe(true);
  });
  it("brand names inside other addresses", () => {
    expect(verdictOf("https://b-kash.com.bd/offer")).toBe("dangerous");
    expect(verdictOf("https://nagad-bonus.top")).toBe("dangerous");
  });
  it("lottery message", () => {
    const text = "অভিনন্দন! আপনি ১০ লাখ টাকার লাকি ড্র জিতেছেন। বোনাস নিতে http://claim-prize.click এ যান";
    expect(verdictOf(text)).not.toBe("safe");
    expect(has(text, "prize")).toBe(true);
    expect(has(text, "risky-ending")).toBe(true);
  });
  it("wrong transfer story", () => {
    const text = "ভাই ভুল করে আপনার নম্বরে ৫০০০ টাকা চলে গেছে, দয়া করে ফেরত দিন";
    expect(has(text, "wrong-transfer")).toBe(true);
    expect(verdictOf(text)).not.toBe("safe");
  });
  it("English OTP request", () => {
    const text = "Dear customer your account is suspended. Please send your OTP immediately to restore.";
    expect(has(text, "ask-secret")).toBe(true);
    expect(verdictOf(text)).toBe("dangerous");
  });
  it("shortened link alone is suspicious", () => {
    expect(verdictOf("দেখুন bit.ly/3xYzAb")).toBe("suspicious");
  });
  it("APK download", () => {
    expect(verdictOf("আপনার বোনাস পেতে এই অ্যাপ ইনস্টল করুন https://files.example.net/bonus.apk")).not.toBe("safe");
    expect(has("https://files.example.net/bonus.apk", "apk")).toBe(true);
  });
  it("number-only and @ tricks", () => {
    expect(has("http://192.0.2.10/login", "ip-host")).toBe(true);
    expect(has("https://bkash.com@evil.example.top/", "at-sign")).toBe(true);
  });
  it("SIM block threat", () => {
    const text = "আপনার সিম বন্ধ হয়ে যাবে, এনআইডি আপডেট করুন এখনই";
    expect(has(text, "official-pretend")).toBe(true);
    expect(verdictOf(text)).not.toBe("safe");
  });
});

describe("ordinary messages are left alone", () => {
  it("bKash received-money notice", () => {
    expect(verdictOf("You have received Tk 500.00 from 01712345678. Fee Tk 0.00. Balance Tk 1,250.00. TrxID ABC123XYZ at 12/11/2026 14:30")).toBe("safe");
  });
  it("OTP message that warns not to share", () => {
    expect(verdictOf("আপনার ওটিপি 482913। এটি কাউকে শেয়ার করবেন না।")).toBe("safe");
    expect(verdictOf("Your OTP is 482913. Do not share it with anyone.")).toBe("safe");
  });
  it("official bKash and Nagad websites", () => {
    expect(verdictOf("https://www.bkash.com/en/products-services")).toBe("safe");
    expect(has("https://www.bkash.com/en", "official")).toBe(true);
    expect(verdictOf("https://nagad.com.bd")).toBe("safe");
  });
  it("government sites", () => {
    expect(verdictOf("https://www.nidw.gov.bd")).toBe("safe");
  });
  it("ordinary chat", () => {
    expect(verdictOf("আজ বিকেলে ক্লাস আছে, ৪টায় চলে এসো।")).toBe("safe");
    expect(verdictOf("Meeting at 5 pm, see docs at https://www.google.com/document")).toBe("safe");
    expect(verdictOf("")).toBe("safe");
  });
});

describe("finding links", () => {
  it("an email address is not a link", () => expect(extractUrls("mail me at name@gmail.com please")).toEqual([]));
  it("trailing punctuation is trimmed", () => {
    expect(extractUrls("Go to https://example.com/pay.")).toEqual(["https://example.com/pay"]);
    expect(extractUrls("দেখুন (www.example.com/x)।")).toEqual(["www.example.com/x"]);
  });
  it("bare domains are found", () => expect(extractUrls("bkash-help.xyz/login এ যান")).toEqual(["bkash-help.xyz/login"]));
});

it("score never goes above 100, findings are worst first, and every finding has both languages", () => {
  const result = analyze("অভিনন্দন! আপনি লটারি জিতেছেন। এখনই http://bkash-prize.xyz/claim এ পিন দিন, নইলে অ্যাকাউন্ট বন্ধ। অ্যাপ ইনস্টল করুন bit.ly/x");
  expect(result.score).toBeLessThanOrEqual(100);
  expect(result.findings[0].points).toBeGreaterThanOrEqual(result.findings.at(-1)!.points);
  for (const f of result.findings) {
    expect(f.title.bn && f.title.en && f.detail.bn && f.detail.en).toBeTruthy();
  }
});
