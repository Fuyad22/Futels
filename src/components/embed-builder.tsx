"use client";

import { useState } from "react";
import { ClimatePlacePicker } from "@/components/climate-place-picker";
import { CodeBlock } from "@/components/docs/code-block";
import type { ClimateCopy } from "@/lib/climate/copy";
import { DISTRICTS } from "@/lib/climate/districts";
import { districtPlace, placeWhere } from "@/lib/climate/place-names";
import type { ChosenPlace } from "@/lib/climate/types";
import { highlight } from "@/lib/docs-highlight";
import type { Lang } from "@/lib/i18n-paths";

// Makes the code for the weather box (app/embed/climate): choose the union, the language and the colours, see the box,
// copy the code. The page as built shows Sylhet, so the code can be copied without any choosing too.

const DAYS = [0, 1, 2, 3, 4, 5, 6];
const WORDS = {
  en: { place: "Place", lang: "Language", theme: "Colours", light: "Light", dark: "Dark", days: "Coming days", preview: "Weather box preview", copy: "Copy", copied: "Copied", title: "Weather: Futels Climate" },
  bn: { place: "জায়গা", lang: "ভাষা", theme: "রং", light: "হালকা", dark: "গাঢ়", days: "সামনের কয় দিন", preview: "আবহাওয়ার বক্সের নমুনা", copy: "কপি", copied: "কপি হয়েছে", title: "আবহাওয়া: Futels Climate" },
} as const;

function Choice<T extends string>({ label, value, options, onChoose }: { label: string; value: T; options: [T, string][]; onChoose: (value: T) => void }) {
  return (
    <div className="dev-field" role="group" aria-label={label}>
      <span>{label}</span>
      <div className="dev-choice">
        {options.map(([key, text]) => (
          <button key={key} type="button" aria-pressed={key === value} onClick={() => onChoose(key)}>{text}</button>
        ))}
      </div>
    </div>
  );
}

export function EmbedBuilder({ lang, copy }: { lang: Lang; copy: Pick<ClimateCopy, "place" | "retry"> }) {
  const words = WORDS[lang];
  const [place, setPlace] = useState<ChosenPlace>(() => districtPlace(DISTRICTS.find((d) => d.key === "sylhet")!));
  const [boxLang, setBoxLang] = useState<Lang>(lang);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [days, setDays] = useState(4);
  const [picking, setPicking] = useState(false);

  const height = days ? 232 : 150;
  const path = `/embed/climate?${place.kind === "district" ? "district" : "place"}=${place.id}&lang=${boxLang}${theme === "dark" ? "&theme=dark" : ""}&days=${days}`;
  const where = placeWhere(place, lang);
  const code = `<iframe src="https://www.futels.com${path}"
  title="${WORDS[boxLang].title}" loading="lazy"
  style="width:100%;max-width:440px;height:${height}px;border:0;border-radius:20px"></iframe>`;

  return (
    <div className="dev-builder">
      <div className="dev-builder-form">
        <div className="dev-field">
          <span id="dev-place">{words.place}</span>
          <button type="button" className="dev-place" aria-haspopup="dialog" aria-describedby="dev-place" onClick={() => setPicking(true)}>
            <span>{place[lang]}{where && <small>{where}</small>}</span>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
          </button>
        </div>
        <Choice label={words.lang} value={boxLang} options={[["bn", "বাংলা"], ["en", "English"]]} onChoose={setBoxLang} />
        <Choice label={words.theme} value={theme} options={[["light", words.light], ["dark", words.dark]]} onChoose={setTheme} />
        <label className="dev-field">
          <span>{words.days}</span>
          <select value={days} onChange={(e) => setDays(Number(e.target.value))}>
            {DAYS.map((n) => <option key={n} value={n}>{new Intl.NumberFormat(lang === "bn" ? "bn-BD" : "en").format(n)}</option>)}
          </select>
        </label>
      </div>
      {/* A new frame for each choice (key): changing one frame's address would fill the browser's Back button. */}
      <iframe key={path} className="dev-embed-preview" style={{ height }} src={path} title={words.preview} loading="lazy" />
      <CodeBlock samples={[{ label: "HTML", code, tokens: highlight(code, "html") }]} title="HTML" copyLabel={words.copy} copiedLabel={words.copied} />
      {picking && (
        <ClimatePlacePicker
          lang={lang}
          copy={copy}
          start={place.district}
          onPick={(chosen) => {
            setPlace(chosen);
            setPicking(false);
          }}
          onClose={() => setPicking(false)}
        />
      )}
    </div>
  );
}
