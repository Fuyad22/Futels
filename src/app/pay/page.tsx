import Link from "next/link";
import { Wordmark } from "@/components/logo";
import { CopyNumber, PayForm } from "@/components/pay-form";
import { requireUser } from "@/lib/auth/session";
import { findPayItem, priceFor, type Period } from "@/lib/payments";
import { bkashAccountType, bkashNumber, manualPaymentsOn } from "@/lib/payments-config";
import { PRIVATE_PAGE } from "@/lib/seo";

export const metadata = { title: "Pay with bKash", robots: PRIVATE_PAGE };

const taka = (n: number, bn: boolean) => `৳${n.toLocaleString(bn ? "bn-BD" : "en-IN")}`;

// Paying for a plan with bKash, by hand: send the money, then type the TrxID here. We check it and confirm by
// email (see src/lib/payments-config.ts). Needs a login, so the payment belongs to an account.
export default async function PayPage({ searchParams }: PageProps<"/pay">) {
  const params = await searchParams;
  const bn = params.lang !== "en"; // Bangla unless English is asked for
  const L = (en: string, b: string) => (bn ? b : en);
  await requireUser();

  const item = findPayItem(params.item);
  const period: Period = params.period === "year" && item?.yearlyBdt ? "year" : "month";
  const amount = item ? priceFor(item, period) : undefined;
  const merchant = bkashAccountType() === "merchant";
  const langHref = (lang: "en" | "bn") => {
    const q = new URLSearchParams();
    if (item) q.set("item", item.id);
    if (period === "year") q.set("period", "year");
    if (lang === "en") q.set("lang", "en");
    return `/pay?${q}`;
  };

  return (
    <div className="min-h-screen bg-paper px-4 py-10" lang={bn ? "bn" : "en"}>
      <div className="mx-auto flex max-w-[30rem] flex-col gap-6">
        <div className="flex items-center justify-between">
          <Link href="/dashboard" aria-label="Futels dashboard">
            <Wordmark size={20} />
          </Link>
          <Link href={langHref(bn ? "en" : "bn")} className="text-[13.5px] text-muted hover:text-ink">
            {bn ? "English" : "বাংলা"}
          </Link>
        </div>

        {!manualPaymentsOn() ? (
          <Card>
            <h1 className="text-[22px] font-semibold tracking-tight">{L("Payments aren't open yet", "পেমেন্ট এখনো চালু হয়নি")}</h1>
            <p className="mt-2 text-[14.5px] text-muted">
              {L("Write to us and we'll set you up by hand.", "আমাদের লিখুন, আমরা নিজেরাই চালু করে দেবো।")}{" "}
              <Link href={bn ? "/contact?topic=product" : "/en/contact?topic=product"} className="font-medium text-ink underline underline-offset-4">
                {L("Contact us", "যোগাযোগ")}
              </Link>
            </p>
          </Card>
        ) : !item || !amount ? (
          <Card>
            <h1 className="text-[22px] font-semibold tracking-tight">{L("Choose a plan first", "আগে একটা প্ল্যান বেছে নিন")}</h1>
            <p className="mt-2 text-[14.5px] text-muted">
              <Link href={bn ? "/store" : "/en/store"} className="font-medium text-ink underline underline-offset-4">
                {L("Go to the Store", "স্টোরে যান")}
              </Link>
            </p>
          </Card>
        ) : (
          <>
            <Card>
              <p className="text-[13px] font-medium uppercase tracking-[0.12em] text-muted">{L("You're paying for", "যার জন্য পেমেন্ট")}</p>
              <h1 className="mt-1 text-[22px] font-semibold tracking-tight">{bn ? item.name.bn : item.name.en}</h1>
              <p className="mt-1 text-[15px] text-ink">
                <span className="text-[26px] font-semibold">{taka(amount, bn)}</span>{" "}
                <span className="text-muted">{period === "year" ? L("for 1 year", "১ বছরের জন্য") : L("for 1 month", "১ মাসের জন্য")}</span>
              </p>
              {item.yearlyBdt ? (
                <p className="mt-2 text-[13.5px]">
                  <Link
                    href={`/pay?item=${item.id}${period === "year" ? "" : "&period=year"}${bn ? "&lang=bn" : ""}`}
                    className="text-muted underline underline-offset-4 hover:text-ink"
                  >
                    {period === "year"
                      ? L(`Pay monthly instead (${taka(item.monthlyBdt, bn)})`, `মাসে মাসে দিন (${taka(item.monthlyBdt, bn)})`)
                      : L(`Pay for a year instead (${taka(item.yearlyBdt, bn)})`, `এক বছরের জন্য দিন (${taka(item.yearlyBdt, bn)})`)}
                  </Link>
                </p>
              ) : null}
            </Card>

            <Card>
              <h2 className="text-[17px] font-semibold">{L("1. Send the money with bKash", "১. বিকাশে টাকা পাঠান")}</h2>
              <ol className="mt-3 flex list-decimal flex-col gap-2 pl-5 text-[14.5px] leading-relaxed text-ink marker:text-muted">
                <li>{merchant ? L("Open bKash and tap Payment.", "বিকাশ অ্যাপ খুলে Payment চাপুন।") : L("Open bKash and tap Send Money.", "বিকাশ অ্যাপ খুলে Send Money চাপুন।")}</li>
                <li>
                  {L("Send to this number:", "এই নম্বরে পাঠান:")}{" "}
                  <CopyNumber number={bkashNumber()} bn={bn} />
                </li>
                <li>
                  {L("Amount: exactly", "টাকার পরিমাণ: ঠিক")} <b>{taka(amount, bn)}</b>
                </li>
                <li>{L("Reference (if asked): Futels", "রেফারেন্স (চাইলে): Futels")}</li>
                <li>{L("bKash sends you an SMS with a TrxID. Keep it.", "বিকাশ একটা এসএমএস পাঠাবে, তাতে TrxID থাকবে। রেখে দিন।")}</li>
              </ol>
            </Card>

            <Card>
              <h2 className="mb-4 text-[17px] font-semibold">{L("2. Tell us you paid", "২. পাঠানোর পর আমাদের জানান")}</h2>
              <PayForm item={item.id} period={period} bn={bn} />
            </Card>

            <p className="text-center text-[12.5px] leading-relaxed text-muted">
              {L(
                "We check every payment by hand and confirm by email. Never share your bKash PIN or an OTP with anyone, including us.",
                "প্রতিটা পেমেন্ট আমরা নিজে মিলিয়ে দেখি আর ইমেইলে জানাই। বিকাশের পিন বা ওটিপি কাউকে বলবেন না, আমাদেরও না।",
              )}{" "}
              <Link href={bn ? "/refund" : "/en/refund"} className="underline underline-offset-4">
                {L("Refund policy", "রিফান্ড নীতি")}
              </Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}

function Card({ children }: { children: React.ReactNode }) {
  return <section className="rounded-2xl border border-line bg-white p-6 shadow-[0_1px_3px_rgba(0,0,0,0.05)]">{children}</section>;
}
