"use client";

import { useDeferredValue, useEffect, useId, useMemo, useRef, useState, type FormEvent } from "react";
import type { ClimateCopy } from "@/lib/climate/copy";
import { DISTRICTS, DIVISIONS, type DivisionKey } from "@/lib/climate/districts";
import { districtPlace, placeLine, upazilaName } from "@/lib/climate/place-names";
import { loadList, placesIn, searchList } from "@/lib/climate/place-list";
import type { Found } from "@/lib/climate/locate";
import type { ChosenPlace, PlaceList } from "@/lib/climate/types";
import type { Locating } from "@/components/use-my-place";
import type { Lang } from "@/lib/i18n-paths";
import "@/app/climate-place-picker.css";

// "Choose your place": every union, paurashava, city area and district, by name, by going from district to upazila to
// union, or (on the Climate page) by the device's location. The list (public/data/bd-unions.json) is only fetched when
// this opens.

export function ClimatePlacePicker({ lang, copy, start, locating = "idle", following = false, onLocate, onPick, onClose }: {
  lang: Lang;
  copy: Pick<ClimateCopy, "place" | "retry">;
  /** The district to open at; null for the list of districts. */
  start: string | null;
  locating?: Locating;
  /** The page shows the visitor's own place already. */
  following?: boolean;
  /** "Use my location": gives the place it found, or null. Without it there is no such button. */
  onLocate?: () => Promise<Found | null>;
  onPick: (place: ChosenPlace) => void;
  onClose: () => void;
}) {
  const c = copy.place;
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const open = useRef(true);
  const [list, setList] = useState<PlaceList | null>(null);
  const [listFailed, setListFailed] = useState(false);
  const [district, setDistrict] = useState(start);
  const [typed, setTyped] = useState("");

  useEffect(() => {
    open.current = true;
    const d = dialog.current;
    if (d && !d.open) d.showModal();
    // With a mouse and keyboard, typing starts at once. On a phone the keyboard would cover the list, so it waits.
    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) search.current?.focus();
    document.documentElement.classList.add("clim-picking");
    return () => {
      open.current = false;
      document.documentElement.classList.remove("clim-picking");
    };
  }, []);

  const fetchList = () => {
    loadList().then(
      (l) => open.current && setList(l),
      () => open.current && setListFailed(true),
    );
  };
  useEffect(fetchList, []);
  const retry = () => {
    setListFailed(false);
    fetchList();
  };

  const name = (d: { bn: string; en: string }) => d[lang];
  const show = (key: string | null) => {
    setTyped("");
    setDistrict(key);
  };

  // What was typed, against every name. Deferred, so that typing never waits for the list.
  const query = useDeferredValue(typed);
  const found = useMemo(() => searchList(query, list, district), [query, list, district]);

  // Another list starts at its top.
  useEffect(() => {
    body.current?.scrollTo({ top: 0 });
  }, [district, query]);

  const pickFirst = (event: FormEvent) => {
    event.preventDefault();
    const first = found?.districts[0] ? districtPlace(found.districts[0]) : found?.places[0];
    if (first) onPick(first);
  };

  const locate = async () => {
    const found = await onLocate?.();
    if (!found || !open.current) return;
    if (found.rough) show(found.place.district);
    else dialog.current?.close();
  };
  const busy = locating === "asking" || locating === "finding";
  const problem = locating === "denied" || locating === "notFound" || locating === "outside" || locating === "rough" ? c[locating] : null;

  const at = DISTRICTS.find((d) => d.key === district);
  const waiting = listFailed ? (
    <p className="clim-picker-empty" role="alert">
      {c.listFailed}{" "}
      <button type="button" className="clim-link" onClick={retry}>{copy.retry}</button>
    </p>
  ) : !list ? (
    <div className="clim-picker-wait" aria-hidden="true">{Array.from({ length: 6 }, (_, i) => <span key={i} />)}</div>
  ) : null;

  return (
    <dialog
      ref={dialog}
      className="clim-picker"
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(event) => event.target === dialog.current && dialog.current?.close()} // outside the panel
    >
      <div className="clim-picker-box">
        <div className="clim-picker-top">
          <div className="clim-picker-head">
            <h2 id={titleId}>{c.title}</h2>
            <button type="button" className="clim-picker-close" onClick={() => dialog.current?.close()} aria-label={c.close}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
            </button>
          </div>
          <form role="search" onSubmit={pickFirst}>
            <input
              ref={search}
              className="clim-picker-search"
              type="search"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              placeholder={c.search}
              aria-label={c.search}
              autoComplete="off"
              enterKeyHint="search"
            />
          </form>
          {onLocate && (
            <>
              <button type="button" className="clim-locate" onClick={locate} disabled={busy}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="6.5" /><circle cx="12" cy="12" r="1.6" className="is-dot" /><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3" /></svg>
                {busy ? c.finding : following ? c.following : c.locate}
                {following && !busy && <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>}
              </button>
              <p className={`clim-picker-note${problem ? " is-problem" : ""}`} role="status">{problem ?? c.locateNote}</p>
            </>
          )}
        </div>

        <div className="clim-picker-list" ref={body}>
          {found ? (
            <>
              <ul className="clim-picker-results">
                {found.districts.map((d) => (
                  <li key={d.key}>
                    <button type="button" onClick={() => show(d.key)}>
                      <span>{name(d)}</span>
                      <small>{c.districtNote}</small>
                      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 6l6 6-6 6" /></svg>
                    </button>
                  </li>
                ))}
                {found.places.map((p) => (
                  <li key={p.id}>
                    <button type="button" onClick={() => onPick(p)}>
                      <span>{name(p)}</span>
                      <small>{placeLine(p, lang)}</small>
                    </button>
                  </li>
                ))}
              </ul>
              {found.more && <p className="clim-picker-empty">{c.more}</p>}
              {waiting ?? (!found.districts.length && !found.places.length && <p className="clim-picker-empty">{c.none}</p>)}
            </>
          ) : at ? (
            <>
              <button type="button" className="clim-picker-back" onClick={() => show(null)}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 6l-6 6 6 6" /></svg>
                {c.allDistricts}
              </button>
              <h3 className="clim-picker-title">{c.district.replace("{name}", name(at))}</h3>
              <ul className="clim-picker-results">
                <li>
                  <button type="button" onClick={() => onPick(districtPlace(at))}>
                    <span>{c.town.replace("{name}", name(at))}</span>
                    <small>{c.townNote}</small>
                  </button>
                </li>
              </ul>
              {waiting}
              {list && placesIn(list, at.key).map(({ upazila, places }) => (
                <section key={upazila.en}>
                  <h4>{upazilaName(upazila, lang)}</h4>
                  <ul className="clim-picker-grid">
                    {places.map((p) => (
                      <li key={p.id}>
                        <button type="button" onClick={() => onPick(p)}>
                          {name(p)}
                          {p.kind === "paurashava" && <small> {lang === "bn" ? "পৌরসভা" : "Paurashava"}</small>}
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </>
          ) : (
            (Object.keys(DIVISIONS) as DivisionKey[]).map((division) => (
              <section key={division}>
                <h4>{DIVISIONS[division][lang]}</h4>
                <ul className="clim-picker-grid">
                  {DISTRICTS.filter((d) => d.division === division).map((d) => (
                    <li key={d.key}><button type="button" onClick={() => show(d.key)}>{name(d)}</button></li>
                  ))}
                </ul>
              </section>
            ))
          )}
        </div>
      </div>
    </dialog>
  );
}
