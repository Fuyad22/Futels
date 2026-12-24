"use client";

import { useState, type ReactNode } from "react";
import type { Lang } from "@/lib/i18n-paths";
import { amount, BUYERS, GOODS, saveBill, SOLD_TODAY, type Paid } from "@/lib/ledgers";

const PAID: { slug: Paid; name: Record<Lang, string> }[] = [
  { slug: "all", name: { bn: "সবটা", en: "All of it" } },
  { slug: "half", name: { bn: "অর্ধেক", en: "Half" } },
  { slug: "none", name: { bn: "কিছু না", en: "Nothing" } },
];

/** A question with a few answers to tap: real radio buttons, drawn as buttons. */
function Choice({ name, legend, options, value, onPick }: {
  name: string; legend: string; value: string; onPick: (slug: string) => void; options: readonly { slug: string; label: string }[];
}) {
  return (
    <fieldset>
      <legend>{legend}</legend>
      <div className="fdv-options">
        {options.map((o) => (
          <label key={o.slug}>
            <input type="radio" name={name} value={o.slug} checked={o.slug === value} onChange={() => onPick(o.slug)} />
            <span>{o.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** One place that changes: the old number is crossed out, as on paper, and the new one is written next to it. */
function Place({ where, about, was, now, note }: { where: string; about: string; was: string; now: string; note?: ReactNode }) {
  return (
    <li>
      <p><b>{where}</b><span>{about}</span></p>
      <p className="fdv-sum">
        {was !== now && <s key={`${was}-${now}`}>{was}</s>}
        <strong key={now}>{now}</strong>
        {note}
      </p>
    </li>
  );
}

/** A working sample: change one bill and see the four places that follow. Nothing is sent or stored. */
export function OneBill({ lang }: { lang: Lang }) {
  const bn = lang === "bn";
  const [buyerSlug, setBuyer] = useState<string>(BUYERS[0].slug);
  const [goodsSlug, setGoods] = useState<string>(GOODS[0].slug);
  const [wanted, setWanted] = useState(2);
  const [paid, setPaid] = useState<string>("half");

  const n = (v: number) => amount(v, lang);
  const taka = (v: number) => (bn ? `${n(v)} টাকা` : `${n(v)} taka`);
  const buyer = BUYERS.find((b) => b.slug === buyerSlug) ?? BUYERS[0];
  const goods = GOODS.find((g) => g.slug === goodsSlug) ?? GOODS[0];
  const count = Math.min(wanted, goods.stock);
  const units = (v: number) => `${n(v)} ${(v === 1 ? goods.one : goods.unit)[lang]}`;
  const bill = saveBill({ price: goods.price, stock: goods.stock, due: buyer.due, count, paid: paid as Paid });
  const change = `${buyer.slug}-${goods.slug}-${count}-${paid}`;

  const message = bn
    ? `${buyer.name.bn}, ${units(count)} ${goods.name.bn}: ${taka(bill.total)}। জমা ${n(bill.cash)}। ${bill.due ? `মোট বাকি ${taka(bill.due)}।` : "কোনো বাকি নেই।"} ধন্যবাদ।`
    : `${buyer.name.en}, ${units(count)} of ${goods.name.en}: ${taka(bill.total)}. Paid ${n(bill.cash)}. ${bill.due ? `You owe ${taka(bill.due)} in all.` : "Nothing left to pay."} Thank you.`;

  return (
    <div className="fdv-bill">
      <form className="fdv-form" onSubmit={(e) => e.preventDefault()} aria-label={bn ? "নমুনা বিল" : "Sample bill"}>
        <p className="fdv-form-head"><b>{bn ? "নতুন বিল" : "New bill"}</b><span>{bn ? "নমুনা" : "Sample"}</span></p>
        <Choice name="fdv-buyer" legend={bn ? "ক্রেতা" : "Customer"} value={buyer.slug} onPick={setBuyer} options={BUYERS.map((b) => ({ slug: b.slug, label: b.name[lang] }))} />
        <Choice name="fdv-goods" legend={bn ? "মাল" : "Goods"} value={goods.slug} onPick={setGoods} options={GOODS.map((g) => ({ slug: g.slug, label: g.name[lang] }))} />
        <div className="fdv-count" role="group" aria-labelledby="fdv-count-label">
          <span id="fdv-count-label">{bn ? "পরিমাণ" : "How many"}</span>
          <div>
            <button type="button" disabled={count <= 1} onClick={() => setWanted(count - 1)} aria-label={bn ? "একটা কমান" : "One less"}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 10h10" /></svg></button>
            <output aria-live="polite">{units(count)}</output>
            <button type="button" disabled={count >= goods.stock} onClick={() => setWanted(count + 1)} aria-label={bn ? "একটা বাড়ান" : "One more"}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 10h10M10 5v10" /></svg></button>
          </div>
        </div>
        <Choice name="fdv-paid" legend={bn ? "নগদ দিলো" : "Paid now"} value={paid} onPick={setPaid} options={PAID.map((p) => ({ slug: p.slug, label: p.name[lang] }))} />
        <p className="fdv-total"><span>{bn ? "মোট" : "Total"}</span><b>{taka(bill.total)}</b></p>
      </form>

      <svg className="fdv-wires" viewBox="0 0 100 400" preserveAspectRatio="none" aria-hidden="true">
        {[50, 150, 250, 350].map((y) => <path key={y} d={`M0 200C60 200 40 ${y} 100 ${y}`} pathLength={1} />)}
        <g key={change}>{[50, 150, 250, 350].map((y) => <path key={y} d={`M0 200C60 200 40 ${y} 100 ${y}`} pathLength={1} />)}</g>
      </svg>

      <ul className="fdv-places" aria-label={bn ? "যে চার জায়গা বদলালো" : "The four places that changed"}>
        <Place
          where={bn ? "স্টকের খাতা" : "Stock ledger"} about={goods.name[lang]} was={units(goods.stock)} now={units(bill.left)}
          note={bill.low && <em>{bn ? "কমে এসেছে, অর্ডার দিন" : "Running low, order more"}</em>}
        />
        <Place where={bn ? "বাকির খাতা" : "Dues ledger"} about={buyer.name[lang]} was={taka(buyer.due)} now={taka(bill.due)} />
        <Place where={bn ? "দিনের হিসাব" : "Daily accounts"} about={bn ? "আজকের বিক্রি" : "Sold today"} was={taka(SOLD_TODAY)} now={taka(bill.today)} />
        <li>
          <p><b>{bn ? "ক্রেতার মেসেজ" : "Customer’s message"}</b><span>{bn ? "ফোনে চলে যায়" : "Goes to their phone"}</span></p>
          <p><span className="fdv-sms" key={change}>{message}</span></p>
        </li>
      </ul>
    </div>
  );
}
