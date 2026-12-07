// Booklet printing: explicit pagination + saddle-stitch imposition.
//
// Content arrives as "flows" (one per run of pages: a song, a book piece, the
// contents list…). Each flow is rendered once, off-screen, at the booklet
// page's body width; its unbreakable blocks (title block, a section heading
// with its first line, every notation line or staff system, tables…) are
// measured and packed into pages (lib/imposition.js `paginate`). A page then
// shows its slice of the flow — the same components, clipped to a window — so
// the on-screen preview and the printout are identical. The pages are planned
// into a booklet (cover, inside cover, alignment blanks, padding, back cover)
// and imposed onto sheet sides: the print is sheet 1 front, sheet 1 back,
// sheet 2 front … (odd PDF pages = fronts, even = backs).

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { FlipBook } from "./FlipBook.jsx";
import { SHEETS, sheetGeometry, planBooklet, paginate, printSides, readingSpreads, creepShift, isRightPage } from "../lib/imposition.js";
import { Icon, Seg, RangeField } from "./ui.jsx";
import { useFitBelow } from "../lib/useFitBelow.js";
import { SWARA_NAMES, SWARA_LONG, nameToMidi, swaraToWestern } from "../lib/notation.js";
import { fingerFor, stringLabels } from "../lib/fingering.js";

const MM = 96 / 25.4; // CSS px per mm
const PRINT_SLACK = 2; // mm a printed page is kept short of its page area (inside the page-number strip)
const SHEET_SLACK = 4; // mm a printed booklet sheet side is kept short of the paper (inside the bottom margin)
const NUM_STRIP = 6; // mm at the foot of a Pages body kept for the page number
const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

export const BOOKLET_DEFAULTS = {
  layout: "pages",
  bkSheet: "A4", bkScale: 70, bkMargin: 10, bkGutter: 12,
  bkStyle: "classic", bkName: "", bkDate: true,
  bkInside: "music", bkInsideBook: "contents", bkRight: false, bkEach: "page",
  bkBack: "blank", bkPad: "blank",
  bkNums: true, bkFold: true, bkMarks: true, bkCreep: 0,
  bkOut: "both", bkRev: true, bkView: "book", bkSheets: 2,
  pvZoom: "page", // preview zoom (Pages + Booklet): "page" | "width" | a number
};

/** Sheet + booklet page geometry (mm). The inner margin (gutter) sits at the fold. */
export function bookletGeometry(opts) {
  const g = sheetGeometry(opts.bkSheet);
  const M = +opts.bkMargin || 10;
  const G = +opts.bkGutter || 12;
  const top = M, bottom = M + 5, outer = M, inner = G;
  // "Size" is relative to an A5 page, so a bigger booklet keeps the same proportions
  const rel = Math.min(g.pw / 148.5, g.ph / 210);
  return { ...g, top, bottom, outer, inner, bodyW: g.pw - outer - inner, bodyH: g.ph - top - bottom, scale: Math.round(((+opts.bkScale || 70) / 100) * rel * 1000) / 1000 };
}

/** Rows of manuscript that fill a booklet page (a little over, the window clips at a whole row). */
export function fillRows(opts, rowPx) {
  const geo = bookletGeometry(opts);
  return Math.max(4, Math.ceil((geo.bodyH * MM) / (rowPx * geo.scale)) + 1);
}

// ---------------- measuring ----------------

// Descend into these; every other element is one unbreakable block.
const CONTAINERS = ".bk-zoom, .bk-art, .ps-song, .notation, .notation > div, .notation .stack-sm, .ps-staff, .song-staff, .song-staff > .stack-sm, .ps-grid, .ps-staves, .bk-lines, .bk-contents, .bk-toc";
// Blocks that must not end a page (they belong with what follows).
const KEEP = ".ps-head, .n-section-name, .song-staff > .small:first-child, .bk-keep";
const r1 = (v) => Math.round(v * 10) / 10;

function blocksOf(el, out = []) {
  for (const c of el.children) {
    if (c.matches(CONTAINERS)) blocksOf(c, out);
    else out.push(c);
  }
  return out;
}

/**
 * A block's address inside its article: child indices from the article down.
 * (Not a flat running index: a component that reflows while hidden — the staff
 * view re-measures its width — must not shift the blocks after it.)
 */
function pathOf(el, root) {
  const p = [];
  for (let n = el; n && n !== root && n.parentElement; n = n.parentElement) p.push(Array.prototype.indexOf.call(n.parentElement.children, n));
  return p.reverse().join(".");
}

function measureFlow(root, widthPx) {
  const r0 = root.getBoundingClientRect();
  const k = r0.width > 0 ? r0.width / widthPx : 1;
  const y = (v) => r1((v - r0.top) / k);
  const artEls = root.firstElementChild ? [...root.firstElementChild.children] : [];
  const blocks = [];
  artEls.forEach((artEl, art) => blocksOf(artEl).forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.height > 0.5) blocks.push({ top: y(r.top), bottom: y(r.bottom), keep: el.matches(KEEP), art, i: pathOf(el, artEl) });
  }));
  const arts = artEls.map((el) => { const r = el.getBoundingClientRect(); return { top: y(r.top), bottom: y(r.bottom) }; });
  return { blocks, arts, end: r1(r0.height / k) };
}

/**
 * Show only this page's blocks: every other block (and any container left
 * empty) gets display:none, so the page's content stacks from its own top —
 * no offsets that could drift between screen and print layout.
 */
function showOnly(zoomEl, keep, a0) {
  [...zoomEl.children].forEach((artEl, k) => {
    const art = a0 + k;
    const conts = [...artEl.querySelectorAll(CONTAINERS)];
    conts.forEach((c) => { c.style.display = ""; });
    blocksOf(artEl).forEach((el) => { el.style.display = keep.has(`${art}:${pathOf(el, artEl)}`) ? "" : "none"; });
    for (let j = conts.length - 1; j >= 0; j--) {
      const c = conts[j];
      if (![...c.children].some((ch) => ch.style.display !== "none")) c.style.display = "none";
    }
    artEl.style.display = [...artEl.children].some((ch) => ch.style.display !== "none") ? "" : "none";
  });
}

// ---------------- leaving lines out ----------------
// A block is known by its article (data-art = the piece / version key, the same in Pages and Booklet)
// plus its text and which repeat of that text it is — so a left-out line stays left out when other
// options add or remove blocks around it (user, 2026-11-24: "choose what lines to print or not").

const norm = (el) => (el.textContent || "").replace(/\s+/g, " ").trim();

/** [{ el, fp }] for an article's blocks. */
export function blockPrints(artEl) {
  const seen = new Map();
  return blocksOf(artEl).map((el) => {
    const t = norm(el).slice(0, 80) || `<${el.tagName.toLowerCase()}>`;
    const n = seen.get(t) || 0;
    seen.set(t, n + 1);
    return { el, fp: `${artEl.dataset.art || ""}|${t}#${n}` };
  });
}

/** What the "left out" list calls a block. */
function labelOf(el) {
  if (el.querySelector?.("svg") && el.querySelector(".ss-system, svg text")) {
    const nums = [...el.querySelectorAll("svg text")].map((t) => t.textContent.trim()).filter((x) => /^\d+$/.test(x));
    if (nums.length) return `Staff line · bars ${nums[0]}–${nums[nums.length - 1]}`;
  }
  if (el.matches?.(".n-line")) {
    // "G P D Ṡ D P G P …" — the swaras as you'd read them, without the taal marks above
    const sw = (el.innerText || el.textContent || "").split(/\s+/).filter((x) => x && !/^(×|\+|0|\d+)$/.test(x));
    if (sw.length) return `Sargam line: ${sw.slice(0, 14).join(" ")}${sw.length > 14 ? " …" : ""}`;
  }
  const t = (el.innerText || "").replace(/\s+/g, " ").trim() || norm(el);
  return t ? (t.length > 64 ? `${t.slice(0, 62)}…` : t) : "A drawing or empty line";
}

/** Hide left-out blocks (display:none) before measuring, so the pages close up around them. */
function applyHidden(root, hidden) {
  const arts = root.firstElementChild ? [...root.firstElementChild.children] : [];
  arts.forEach((artEl) => blockPrints(artEl).forEach(({ el, fp }) => { el.style.display = hidden?.has(fp) ? "none" : ""; }));
}

/** Renders every flow off-screen at the page body width and reports block positions. */
function Measurer({ flows, widthMm, scale, sig, onMeasure, bw, hidden }) {
  const roots = useRef(new Map());
  const cb = useRef(onMeasure);
  cb.current = onMeasure;
  const run = useCallback(() => {
    const out = {};
    roots.current.forEach((el, id) => { applyHidden(el, hidden); out[id] = measureFlow(el, widthMm * MM); });
    cb.current(out);
  }, [widthMm, hidden]);
  useIsoLayoutEffect(() => { run(); }, [sig, run]);
  useEffect(() => {
    let raf = 0;
    const kick = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(run); };
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(kick) : null;
    roots.current.forEach((el) => ro?.observe(el));
    document.fonts?.ready?.then(kick);
    const t1 = setTimeout(kick, 350);
    const t2 = setTimeout(kick, 1200);
    return () => { ro?.disconnect(); clearTimeout(t1); clearTimeout(t2); cancelAnimationFrame(raf); };
  }, [sig, run]);
  return (
    <div className={`bk-measure bk-ink ${bw ? "bw" : ""}`} aria-hidden="true">
      {flows.map((f) => (
        <div key={f.id} className="bk-flow" style={{ width: `${widthMm}mm` }}
          ref={(el) => { if (el) roots.current.set(f.id, el); else roots.current.delete(f.id); }}>
          <div className="bk-zoom" style={{ zoom: scale }}>
            {f.arts.map((a) => <div className="bk-art" key={a.key} data-art={a.key}>{a.el}</div>)}
          </div>
        </div>
      ))}
    </div>
  );
}

/** One page of a flow: the articles it touches, with only this page's blocks shown. */
function Window({ flow, win, m, scale, onPick }) {
  const ref = useRef(null);
  const blocks = m?.blocks?.slice(win?.start ?? 0, win?.end ?? 0) || [];
  const measured = !!m && m.arts?.length === flow?.arts.length;
  const a0 = measured && blocks.length ? blocks[0].art : 0;
  const a1 = measured && blocks.length ? blocks[blocks.length - 1].art + 1 : flow?.arts.length || 0;
  const keepKey = blocks.map((b) => `${b.art}:${b.i}`).join(",");
  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el || !measured) return undefined;
    const keep = new Set(keepKey ? keepKey.split(",") : []);
    const apply = () => showOnly(el, keep, a0);
    apply();
    // components inside (the staff view) may re-render their own children later
    if (typeof MutationObserver === "undefined") return undefined;
    const mo = new MutationObserver(apply);
    mo.observe(el, { childList: true, subtree: true });
    return () => mo.disconnect();
  });
  if (!flow || !win) return null;
  return (
    <div className="bk-win">
      <div className="bk-zoom" ref={ref} style={{ zoom: scale }} onClickCapture={onPick ? (e) => pick(e, ref.current, onPick) : undefined}>
        {flow.arts.slice(a0, a1).map((a) => <div className="bk-art" key={a.key} data-art={a.key}>{a.el}</div>)}
      </div>
    </div>
  );
}

/** A tap in "choose lines" mode: find the block under it and hand its print + label up. */
function pick(e, zoomEl, onPick) {
  const artEl = e.target.closest?.(".bk-art");
  if (!artEl || !zoomEl?.contains(artEl)) return;
  const hit = blockPrints(artEl).find(({ el }) => el.contains(e.target));
  if (!hit) return;
  e.preventDefault();
  e.stopPropagation();
  onPick({ fp: hit.fp, label: labelOf(hit.el) });
}

// ---------------- page furniture ----------------

const BODY_R = "M60 100 C74 100 90 105 93 120 C95 132 94 147 89 156 L92.5 160 C82 163 76 172 76 182 C76 192 82 201 92.5 204 L89 208 C97 214 101 228 100 244 C99 270 82 288 60 288";
const F_R = "M73 194 C69 202 80 213 76 226";
const mirror = (d) => d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (_, x, yy) => `${Math.round((120 - x) * 100) / 100} ${yy}`);

/** Line-art violin (prints cleanly in black & white). */
export function Violin({ className = "" }) {
  const halves = [BODY_R, mirror(BODY_R)];
  return (
    <svg className={`violin-emblem ${className}`} viewBox="0 0 120 300" aria-hidden="true">
      {halves.map((d, i) => <path key={`f${i}`} className="ve-fill" d={`${d} Z`} />)}
      {halves.map((d, i) => <path key={`o${i}`} className="ve-line" d={d} />)}
      <g className="ve-thin" transform="translate(60 194) scale(0.93) translate(-60 -194)">
        {halves.map((d, i) => <path key={i} d={d} />)}
      </g>
      <circle className="ve-line" cx="60" cy="16" r="9.5" />
      <circle className="ve-thin" cx="60.8" cy="16.8" r="5" />
      <circle className="ve-dot" cx="61.4" cy="17.4" r="1.6" />
      <path className="ve-line" d="M54.5 26 L65.5 26 L64.5 52 L55.5 52 Z" />
      <path className="ve-line" d="M54.8 33 H44.6 M54.8 45 H44.6 M65.2 39 H75.4 M65.2 49 H75.4" />
      {[[41, 33], [41, 45], [79, 39], [79, 49]].map(([x, yy]) => <ellipse key={`${x}${yy}`} className="ve-line" cx={x} cy={yy} rx="3.6" ry="2.4" />)}
      <path className="ve-line" d="M55.5 52 L64.5 52 L67.5 176 Q60 180 52.5 176 Z" />
      {[[57.2, 56.5], [58.9, 58.8], [61.1, 61.2], [62.8, 63.5]].map(([a, b]) => <path key={a} className="ve-string" d={`M${a} 52 L${b} 238`} />)}
      <path className="ve-line" d="M48 216 Q60 210.5 72 216" />
      {[F_R, mirror(F_R)].map((d, i) => <path key={i} className="ve-line" d={d} />)}
      {[[73.2, 193.5], [76.2, 226.5], [46.8, 193.5], [43.8, 226.5]].map(([x, yy]) => <circle key={`${x}${yy}`} className="ve-dot" cx={x} cy={yy} r="1.7" />)}
      <path className="ve-thin" d="M72.6 210.5 L77.6 209.5 M47.4 210.5 L42.4 209.5" />
      <path className="ve-line ve-tail" d="M54.5 238 L65.5 238 L63.6 268 Q60 271.5 56.4 268 Z" />
      <circle className="ve-line" cx="60" cy="290.5" r="2" />
    </svg>
  );
}

function NameLine({ name }) {
  return (
    <div className={`cv-name ${name ? "has" : ""}`}>
      <div className="cv-name-text">{name || " "}</div>
      {!name && <div className="cv-name-label">Name</div>}
    </div>
  );
}

/** Raag cover: a gold lotus mandala, its outer ring carrying the seven swaras. */
function Mandala() {
  const lotus = "M0 -50 C10 -41 13 -29 0 -17 C-13 -29 -10 -41 0 -50 Z";
  const leaf = "M0 -79 C5.5 -73 6.5 -65 0 -58 C-6.5 -65 -5.5 -73 0 -79 Z";
  const inner = "M0 -16 C4.5 -12.5 5 -9 0 -5.5 C-5 -9 -4.5 -12.5 0 -16 Z";
  const swaras = ["Sa", "Re", "Ga", "Ma", "Pa", "Dha", "Ni"];
  const step = 360 / 7;
  return (
    <svg className="cv-mandala" viewBox="-100 -100 200 200" aria-hidden="true">
      <circle className="md-line" r="98" /><circle className="md-thin" r="95.2" />
      {swaras.map((sw, k) => { // upright, so the bottom ones don't read upside down
        const a = (k * step * Math.PI) / 180;
        return <text key={sw} className="md-swara" textAnchor="middle" dominantBaseline="central" x={(87.6 * Math.sin(a)).toFixed(2)} y={(-87.6 * Math.cos(a)).toFixed(2)}>{sw}</text>;
      })}
      {swaras.map((sw, k) => <path key={`s${k}`} className="md-gem" d="M0 -2.4 L1.6 0 L0 2.4 L-1.6 0 Z" transform={`rotate(${k * step + step / 2}) translate(0 -87.6)`} />)}
      <circle className="md-thin" r="80.2" />
      {Array.from({ length: 24 }, (_, k) => <path key={`l${k}`} className="md-leaf" d={leaf} transform={`rotate(${k * 15})`} />)}
      {Array.from({ length: 24 }, (_, k) => <circle key={`ld${k}`} className="md-gem" r="0.9" transform={`rotate(${k * 15 + 7.5}) translate(0 -70)`} />)}
      <circle className="md-line" r="56" />
      {Array.from({ length: 60 }, (_, k) => <circle key={`d${k}`} className="md-gem" r="0.55" transform={`rotate(${k * 6}) translate(0 -53.2)`} />)}
      {Array.from({ length: 12 }, (_, k) => <path key={`b${k}`} className="md-lotus back" d={lotus} transform={`rotate(${k * 30 + 15}) scale(0.84)`} />)}
      {Array.from({ length: 12 }, (_, k) => (
        <g key={`f${k}`} transform={`rotate(${k * 30})`}><path className="md-lotus" d={lotus} /><path className="md-vein" d="M0 -46 L0 -21" /></g>
      ))}
      <circle className="md-ring" r="17" />
      {Array.from({ length: 8 }, (_, k) => <path key={`i${k}`} className="md-inner" d={inner} transform={`rotate(${k * 45 + 22.5})`} />)}
      <circle className="md-bindu" r="4.6" /><circle className="md-core" r="1.7" />
    </svg>
  );
}

/** A filigree corner (drawn for the top-left; CSS mirrors it into the other corners). */
function Corner({ at }) {
  return (
    <svg className={`cv-corner ${at}`} viewBox="0 0 40 40" aria-hidden="true">
      <path className="co-line" d="M1.5 39 L1.5 1.5 L39 1.5" />
      <path className="co-thin" d="M6 39 L6 6 L39 6" />
      <path className="co-thin" d="M6 26 C14 26 17 21 17 17 C21 17 26 14 26 6" />
      <circle className="co-gem" cx="13.2" cy="13.2" r="2.4" />
      <circle className="co-gem" cx="6" cy="33" r="1.1" /><circle className="co-gem" cx="33" cy="6" r="1.1" />
    </svg>
  );
}

/** Score cover: one big staff across the page — clef, a phrase that fades away, sargam underneath. */
function GrandStaff() {
  const G = 9; // a staff space, in viewBox units
  const top = 14;
  const bottom = top + 4 * G; // 50
  const y = (step) => bottom - step * (G / 2); // step 0 = bottom line
  const notes = [[50, -1, "S"], [69, 1, "G"], [88, 3, "P"], [107, 6, "S'"], [126, 4, "D"], [145, 3, "P"], [164, 1, "G"], [183, -1, "S"]];
  return (
    <svg className="cv-grandstaff" viewBox="-6 -6 206 84" preserveAspectRatio="xMinYMid meet" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((k) => <line key={k} className="gs-line" x1="-6" x2="200" y1={top + k * G} y2={top + k * G} />)}
      <text className="gs-clef" x="-1" y={bottom + 0.6 * G} fontSize={4.8 * G}>𝄞</text>
      {notes.map(([x, st, sw], k) => {
        const ny = y(st);
        const up = st < 4;
        const fade = Math.max(0.16, 1 - k * 0.11);
        return (
          <g key={k} style={{ opacity: fade }}>
            {st <= -2 && <line className="gs-line" x1={x - 8} x2={x + 8} y1={y(-2)} y2={y(-2)} />}
            <ellipse className="gs-head" cx={x} cy={ny} rx="5.6" ry="4.1" transform={`rotate(-20 ${x} ${ny})`} />
            <line className="gs-stem" x1={up ? x + 5.1 : x - 5.1} x2={up ? x + 5.1 : x - 5.1} y1={ny} y2={up ? ny - 3.4 * G : ny + 3.4 * G} />
            <text className="gs-swara" x={x} y={bottom + 2.9 * G} textAnchor="middle">{sw}</text>
          </g>
        );
      })}
    </svg>
  );
}

/** Night cover: a scatter of stars (fixed positions, so every print is the same). */
const STARS = [[8, 9, 1], [22, 31, 0.6], [35, 7, 0.8], [47, 22, 0.5], [61, 12, 1.1], [74, 27, 0.6], [86, 6, 0.7], [93, 19, 1], [12, 44, 0.5], [90, 41, 0.6],
  [5, 63, 0.8], [96, 58, 0.5], [9, 81, 0.6], [94, 78, 0.9], [17, 93, 0.5], [83, 92, 0.6], [55, 4, 0.5], [28, 15, 0.4], [70, 40, 0.4], [40, 36, 0.4]];
function Stars() {
  return (
    <svg className="cv-stars" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      {STARS.map(([x, yy, r], k) => <circle key={k} cx={x} cy={yy} r={r * 0.45} className={r > 0.9 ? "st big" : "st"} />)}
    </svg>
  );
}

/** Back cover: the 12 swaras for this booklet's Sa, with the note and where to play it (1st position). */
function SwaraChart({ sa = "D4", tuning = "western" }) {
  const saMidi = nameToMidi(sa);
  const strings = stringLabels(tuning, saMidi);
  return (
    <div className="bk-chart">
      <div className="bk-h">Sargam on the violin · Sa = {swaraToWestern(0, 0, sa)}</div>
      <table>
        <thead><tr><th>Swara</th><th>Name</th><th>Note</th><th>Play it (1st position)</th></tr></thead>
        <tbody>
          {SWARA_NAMES.map((sw, i) => {
            let f = fingerFor(saMidi + i, tuning, saMidi);
            if (!f) f = fingerFor(saMidi + i + 12, tuning, saMidi);
            return (
              <tr key={sw}>
                <td className="bc-sw">{sw}</td><td>{SWARA_LONG[i]}</td><td className="bc-note">{swaraToWestern(i, 0, sa)}</td>
                <td>{f ? `${strings[f.string]} string · ${f.text}` : "—"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="bc-foot">Lower-case = komal (flat) · M = tivra (sharp) · tuning {tuning === "indian" ? "P, S P S'" : "G D A E"}</div>
    </div>
  );
}

/** Back cover: four weeks of practice to fill in by hand. */
function PracticeLog() {
  return (
    <div className="bk-chart bk-plog">
      <div className="bk-h">Practice log</div>
      <table>
        <thead><tr><th>Date</th><th>Min</th><th>Worked on</th><th>BPM</th><th>Next time</th></tr></thead>
        <tbody>{Array.from({ length: 16 }, (_, i) => <tr key={i}><td /><td /><td /><td /><td /></tr>)}</tbody>
      </table>
    </div>
  );
}

/** The front cover. style: classic | modern | minimal | raag | score | night. Sizes scale with the page width.
 *  Raag / Score / Night are full-colour (background graphics on); with Black & white they print as line art. */
function Cover({ style, title, sub, kicker, name, date, geo }) {
  const vars = { "--u": geo.pw / 148.5 };
  if (style === "raag") {
    return (
      <div className="bk-cover cv-raag" style={vars}>
        <div className="cv-frame" />
        {["tl", "tr", "bl", "br"].map((c) => <Corner key={c} at={c} />)}
        <div className="cv-in">
          <div className="cv-kicker">{kicker}</div>
          <h1 className="cv-title">{title}</h1>
          <div className="cv-orn"><span /><i /><span /></div>
          {sub && <div className="cv-sub">{sub}</div>}
          <div className="cv-emblem"><Mandala /></div>
          <NameLine name={name} />
          {date && <div className="cv-date">{date}</div>}
        </div>
      </div>
    );
  }
  if (style === "score") {
    return (
      <div className="bk-cover cv-score" style={vars}>
        <div className="cv-in">
          <div className="cv-kicker">{kicker}</div>
          <h1 className="cv-title">{title}</h1>
          <div className="cv-rule" />
          {sub && <div className="cv-sub">{sub}</div>}
        </div>
        <div className="cv-staffband"><GrandStaff /></div>
        <div className="cv-foot">
          <NameLine name={name} />
          {date && <div className="cv-date">{date}</div>}
        </div>
      </div>
    );
  }
  if (style === "night") {
    return (
      <div className="bk-cover cv-night" style={vars}>
        <Stars />
        <div className="cv-moon" />
        <div className="cv-in">
          <div className="cv-kicker">{kicker}</div>
          <h1 className="cv-title">{title}</h1>
          {sub && <div className="cv-sub">{sub}</div>}
          <div className="cv-emblem"><Violin /></div>
          <NameLine name={name} />
          {date && <div className="cv-date">{date}</div>}
        </div>
      </div>
    );
  }
  if (style === "modern") {
    return (
      <div className="bk-cover cv-modern" style={vars}>
        <div className="cv-bar" />
        <div className="cv-art"><Violin /></div>
        <div className="cv-in">
          <div className="cv-kicker">{kicker}</div>
          <h1 className="cv-title">{title}</h1>
          {sub && <div className="cv-sub">{sub}</div>}
          <div className="grow" />
          <NameLine name={name} />
          {date && <div className="cv-date">{date}</div>}
        </div>
      </div>
    );
  }
  if (style === "minimal") {
    return (
      <div className="bk-cover cv-minimal" style={vars}>
        <div className="cv-in">
          <div className="cv-kicker">{kicker}</div>
          <div className="cv-rule" />
          <h1 className="cv-title">{title}</h1>
          {sub && <div className="cv-sub">{sub}</div>}
          <div className="cv-rule" />
          <div className="cv-emblem"><Violin /></div>
          <NameLine name={name} />
          {date && <div className="cv-date">{date}</div>}
        </div>
      </div>
    );
  }
  return (
    <div className="bk-cover cv-classic" style={vars}>
      <div className="cv-frame" />
      <div className="cv-in">
        <div className="cv-kicker">{kicker}</div>
        <h1 className="cv-title">{title}</h1>
        <div className="cv-orn"><span /><i /><span /></div>
        {sub && <div className="cv-sub">{sub}</div>}
        <div className="cv-emblem"><Violin /></div>
        <NameLine name={name} />
        {date && <div className="cv-date">{date}</div>}
      </div>
    </div>
  );
}

function BackInfo({ title, lines, name, date }) {
  return (
    <div className="bk-backinfo">
      <Violin className="small" />
      <div className="bi-title">{title}</div>
      {lines.filter(Boolean).map((l, i) => <div key={i} className="bi-line">{l}</div>)}
      {name && <div className="bi-line">{name}</div>}
      {date && <div className="bi-line">{date}</div>}
      <div className="bi-made">Made with Violin Sheet</div>
    </div>
  );
}

function LinesFlow({ title = "Notes" }) {
  return (
    <div className="bk-lines">
      <div className="bk-h bk-keep">{title}</div>
      {Array.from({ length: 48 }, (_, i) => <div key={i} className="ps-rule" />)}
    </div>
  );
}

function ContentsFlow({ entries }) {
  return (
    <div className="bk-contents">
      <div className="bk-h bk-keep">Contents</div>
      <ol className="bk-toc">
        {entries.map((e, i) => (
          <li key={i}>
            <span className="bk-toc-i">{i + 1}</span>
            <span className="bk-toc-t">{e.title}{e.version ? <em> — {e.version}</em> : null}{e.sub ? <small>{e.sub}</small> : null}</span>
            <span className="bk-toc-dots" />
            <span className="bk-toc-n">{e.n ?? ""}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

// ---------------- pages + sheets ----------------

function BookPage({ n, ctx }) {
  const { plan, geo, opts, flows, wins, meas, cover, info } = ctx;
  const p = plan.pages[n - 1];
  if (!p) return null;
  const right = isRightPage(n);
  if (p.type === "cover") {
    return <div className="bk-page recto cover" data-page={n}><Cover style={opts.bkStyle} geo={geo} {...cover} /></div>;
  }
  const shift = creepShift(n, plan.total, opts.bkCreep);
  const win = (id, k = 0) => <Window flow={flows[id]} win={wins[id]?.[k]} m={meas[id]} scale={geo.scale} onPick={ctx.picking ? ctx.onPick : undefined} />;
  let body = null;
  let numbered = false;
  let run = "";
  if (p.type === "inside") {
    if (p.kind === "contents") body = win("@contents", p.page);
    else if (p.kind === "notes") body = win("@notes");
    numbered = p.kind !== "blank";
  } else if (p.type === "content") {
    body = win(p.chunk, p.page);
    numbered = true;
    if (p.page > 0) run = flows[p.chunk]?.title || "";
  } else if (p.type === "pad") {
    if (opts.bkPad === "notes") body = win("@notes");
    else if (opts.bkPad === "grid" || opts.bkPad === "staff") body = win("@pad");
    numbered = opts.bkPad !== "blank";
  } else if (p.type === "back") {
    if (opts.bkBack === "notes") body = win("@notes");
    else if (opts.bkBack === "info") body = <BackInfo {...info} />;
    else if (opts.bkBack === "chart") body = <SwaraChart sa={info.sa} tuning={info.tuning} />;
    else if (opts.bkBack === "log") body = <PracticeLog />;
  }
  const outerEdge = `${geo.outer + shift}mm`;
  return (
    <div className={`bk-page ${right ? "recto" : "verso"}`} data-page={n}>
      {body && (
        <div className="bk-body" style={{ left: `${right ? geo.inner - shift : geo.outer + shift}mm`, top: `${geo.top}mm`, width: `${geo.bodyW}mm`, height: `${geo.bodyH}mm` }}>
          {body}
        </div>
      )}
      {opts.bkNums && numbered && (
        <div className="bk-num" style={{ [right ? "right" : "left"]: outerEdge, bottom: `${Math.max(5, geo.outer - 3)}mm` }}>{n}</div>
      )}
      {run && (
        <div className="bk-run" style={{ [right ? "left" : "right"]: `${geo.inner - shift}mm`, bottom: `${Math.max(5, geo.outer - 3)}mm`, maxWidth: `${geo.bodyW * 0.6}mm` }}>{run}</div>
      )}
    </div>
  );
}

function SheetSide({ side, ctx, screen }) {
  const { geo, opts } = ctx;
  return (
    <div className={`bk-side ${screen ? "screen" : ""}`} style={{ width: `${geo.w}mm`, height: `${screen ? geo.h : geo.h - SHEET_SLACK}mm` }}>
      <div className="bk-half"><BookPage n={side.left} ctx={ctx} /></div>
      <div className="bk-half"><BookPage n={side.right} ctx={ctx} /></div>
      {opts.bkFold && <div className="bk-fold" />}
      {opts.bkMarks && (
        <>
          <i className="bk-mark t" /><i className="bk-mark b" />
          <span className="bk-sig">{side.sheet + 1}{side.side === "front" ? "a" : "b"}</span>
        </>
      )}
    </div>
  );
}

// ---------------- preview zoom (Pages + Booklet) ----------------

const ZOOMS = [0.2, 0.25, 0.33, 0.4, 0.5, 0.6, 0.67, 0.75, 0.85, 1, 1.15, 1.25, 1.5, 1.75, 2];

/** Zoom for a preview of `w × h` mm boxes in a panel of `box` px: "page" (a whole page fits),
 *  "width" (as wide as the panel) or a number (1 = real size on screen). */
export function previewZoom(zoom, box, w, h, pad = 32) {
  const fw = Math.max(0.1, (box.w - pad) / (w * MM));
  const fp = Math.max(0.1, Math.min(fw, (box.h - pad) / (h * MM)));
  if (zoom === "width") return Math.min(fw, 2);
  if (typeof zoom === "number") return zoom;
  return fp;
}

/** − 75% + · Whole page · Fit width — like a PDF viewer. */
export function ZoomBar({ zoom, z, onChange, fits = [["page", "Whole page"], ["width", "Fit width"]] }) {
  const step = (dir) => {
    const list = dir > 0 ? ZOOMS : [...ZOOMS].reverse();
    onChange(list.find((s) => (dir > 0 ? s > z + 0.005 : s < z - 0.005)) ?? list[list.length - 1]);
  };
  return (
    <div className="pv-zoom" role="group" aria-label="Preview zoom">
      <button type="button" className="rf-btn" onClick={() => step(-1)} disabled={z <= ZOOMS[0] + 0.005} aria-label="zoom out"><Icon name="minus" size={15} /></button>
      <span className="pv-pct">{Math.round(z * 100)}%</span>
      <button type="button" className="rf-btn" onClick={() => step(1)} disabled={z >= ZOOMS[ZOOMS.length - 1] - 0.005} aria-label="zoom in"><Icon name="plus" size={15} /></button>
      <Seg value={typeof zoom === "string" ? zoom : ""} onChange={onChange} options={fits} />
    </div>
  );
}

/** Size of an element's content box, kept up to date. */
export function useBox(ref, deps = []) {
  const [box, setBox] = useState({ w: 640, h: 600 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const read = () => setBox((b) => (b.w === el.clientWidth && b.h === el.clientHeight ? b : { w: el.clientWidth, h: el.clientHeight }));
    read();
    if (typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
  return box;
}

// ---------------- plain pages (Print → Pages) ----------------

/**
 * Print → Pages with the booklet's engine: each chunk (a song, a version, a book piece…) starts a new
 * page; its blocks are measured and packed into pages, and every page shows only its own blocks. The
 * preview's pages ARE the printout's pages (user, 2026-11-24: an A5 sheet showed as one long page).
 * → { count, preview(z), print, measurer }
 */
export function usePages({ chunks, W, H, M, scale, bw, sig, hidden, onPick }) {
  const [meas, setMeas] = useState({});
  const bodyW = W - 2 * M;
  const bodyH = H - 2 * M;
  const hPx = bodyH * MM;
  const wins = {};
  for (const c of chunks) {
    const m = meas[c.id];
    wins[c.id] = m ? paginate(m.blocks, hPx - NUM_STRIP * MM - 6, { end: m.end }) : [{ start: 0, end: 0, y0: 0, y1: hPx }];
  }
  const pages = chunks.flatMap((c) => wins[c.id].map((w, k) => ({ id: c.id, k })));
  const flows = Object.fromEntries(chunks.map((c) => [c.id, c]));
  const onMeasure = useCallback((next) => setMeas((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next)), []);
  // The preview shows the whole sheet (margins included). The printed copy is only the body: the margins
  // are @page margins, so it fits inside what any printer can reach — a full-sheet box made "Fit to page
  // width" shrink everything (user, 2026-11-24). It's also a hair shorter, so a slightly smaller sheet
  // can't push a sliver onto an extra blank page.
  const page = (p, i, picking, forPrint = false) => (
    <div className={`pv-page bk-ink ${bw ? "bw" : ""}`} style={forPrint ? { width: `${bodyW}mm`, height: `${bodyH - PRINT_SLACK}mm` } : { width: `${W}mm`, height: `${H}mm` }}>
      <div className="bk-body" style={forPrint ? { left: 0, top: 0, width: `${bodyW}mm`, height: `${bodyH - PRINT_SLACK}mm` } : { left: `${M}mm`, top: `${M}mm`, width: `${bodyW}mm`, height: `${bodyH}mm` }}>
        <Window flow={flows[p.id]} win={wins[p.id][p.k]} m={meas[p.id]} scale={scale} onPick={picking ? onPick : undefined} />
      </div>
      {pages.length > 1 && <div className="pv-num" style={forPrint ? { bottom: 0 } : { bottom: `${M + 1}mm`, left: `${M}mm`, right: `${M}mm` }}>{i + 1} / {pages.length}</div>}
    </div>
  );
  return {
    count: pages.length,
    preview: (z) => (
      <div className={`pv-pages ${onPick ? "pv-pick" : ""}`}>
        {pages.map((p, i) => (
          <figure key={`${p.id}-${p.k}`} className="pv-fig">
            <div className="bk-scaled" style={{ width: `${W * z}mm`, height: `${H * z}mm` }}>
              <div style={{ width: `${W}mm`, height: `${H}mm`, transform: `scale(${z})`, transformOrigin: "0 0" }}>{page(p, i, true)}</div>
            </div>
          </figure>
        ))}
      </div>
    ),
    print: <div className="pv-print">{pages.map((p, i) => <React.Fragment key={`${p.id}-${p.k}`}>{page(p, i, false, true)}</React.Fragment>)}</div>,
    measurer: <Measurer flows={chunks} widthMm={bodyW} scale={scale} sig={`${sig}|${bodyW}|${bodyH}|${scale}|${[...(hidden || [])].join(",")}`} onMeasure={onMeasure} bw={bw} hidden={hidden} />,
  };
}

/** Scales a sheet-sized box to the preview width without changing its layout. */
function Scaled({ geo, fit, children }) {
  return (
    <div className="bk-scaled" style={{ width: `${geo.w * fit}mm`, height: `${geo.h * fit}mm` }}>
      <div style={{ width: `${geo.w}mm`, height: `${geo.h}mm`, transform: `scale(${fit})`, transformOrigin: "0 0" }}>{children}</div>
    </div>
  );
}

const pageName = (n, total) => (n === 1 ? "Front cover" : n === total ? "Back cover" : `Page ${n}`);

function Guide({ plan, geo, opts, set, sides, tip }) {
  const S = plan.sheets;
  const paper = geo.label;
  const sheetsWord = `${S} sheet${S > 1 ? "s" : ""}`;
  const spare = plan.pages.filter((p) => p.type === "pad").length;
  const spareKind = { blank: "blank", notes: "notes", grid: "sargam grid", staff: "staff" }[opts.bkPad] || "blank";
  return (
    <details className="card bk-guide" open={opts.bkGuide !== false} onToggle={(e) => { if (e.currentTarget.open !== (opts.bkGuide !== false)) set({ bkGuide: e.currentTarget.open }); }}>
      <summary>
        <span className="grow">
          <b>{plan.total} pages · {sheetsWord} of {paper}</b>
          <span className="small muted"> · {sides.length} PDF page{sides.length > 1 ? "s" : ""} · folds to {geo.pageLabel}{spare ? ` · ${spare} spare page${spare > 1 ? "s" : ""} (${spareKind})` : ""}</span>
        </span>
        <span className="small muted bk-guide-toggle">How to print &amp; fold</span>
      </summary>
      {tip && (
        <p className="small bk-tip">{tip.label} to save {tip.saved} sheet{tip.saved > 1 ? "s" : ""}. <button className="linklike" onClick={() => set(tip.fix)}>Do it</button></p>
      )}
      {opts.bkOut === "both" ? (
        <ol className="bk-steps">
          <li>Load {sheetsWord} of <b>{paper}</b> paper.</li>
          <li>Print / Save PDF. In the dialog: paper <b>{paper}</b>, <b>landscape</b>, scale <b>100%</b> (“Actual size”), margins <b>None</b>, headers &amp; footers <b>off</b>, two-sided: <b>Flip on short edge</b>.</li>
          <li>Keep the sheets in the order they come out — sheet 1, with the cover, goes on the outside. Fold the stack in half along the {opts.bkFold ? "dotted line" : "centre"}, cover outwards.</li>
          <li>Staple twice along the fold from the outside (a long-reach stapler), or stitch it with needle and thread.{S >= 3 ? " With 3 or more sheets the inner pages poke out at the open edge — trim them, or turn on creep compensation." : ""}</li>
        </ol>
      ) : opts.bkOut === "fronts" ? (
        <ol className="bk-steps">
          <li><b>Step 1 of 2 — fronts.</b> Load {sheetsWord} of {paper} and print ({sides.length} page{sides.length > 1 ? "s" : ""}, landscape, 100%, margins None).</li>
          <li>Put the printed stack back in the paper tray, blank side ready to print, without shuffling it. Which way round depends on the printer — test first with one sheet: pencil an arrow on its top edge and see which side and edge gets printed.</li>
          <li>Then switch Output to <button className="linklike" onClick={() => set({ bkOut: "backs" })}>Backs only</button> and print again.</li>
        </ol>
      ) : (
        <ol className="bk-steps">
          <li><b>Step 2 of 2 — backs.</b> The fronts are printed and back in the tray, blank side ready.</li>
          <li>Print these {sides.length} page{sides.length > 1 ? "s" : ""}. {opts.bkRev ? "They come in reverse order (last sheet first) to match a stack that was turned over." : "They come in sheet order."} If they land on the wrong sheets, toggle “Reverse order” and try one sheet again.</li>
          <li>Check: the back of the cover sheet carries pages 2 and {plan.total - 1}. Then fold and staple along the centre.</li>
        </ol>
      )}
      {opts.bkOut === "both" && <p className="small muted" style={{ margin: 0 }}>No two-sided printing? Choose <button className="linklike" onClick={() => set({ bkOut: "fronts" })}>Fronts only</button>, then Backs only — the steps appear here.</p>}
    </details>
  );
}

function Toggle({ on, onChange, children }) {
  return <button className={`chip ${on ? "on" : ""}`} onClick={() => onChange(!on)}>{on ? "✓ " : ""}{children}</button>;
}

const Range = (p) => <RangeField {...p} />;

function BookletOptions({ kind, opts, set, content, cover, setCover, geo, plan }) {
  const isBook = kind === "book";
  const fillKind = !!content.fill;
  const insideOpts = [["music", "Music"], ["blank", "Blank"], ["notes", "Notes"], ...(isBook ? [["contents", "Contents"]] : [])];
  const insideVal = isBook ? opts.bkInsideBook : (opts.bkInside === "contents" ? "music" : opts.bkInside);
  return (
    <>
      <div className="card stack-sm print-options bk-options">
        <span className="field-label">Booklet paper</span>
        <Seg value={geo.name} onChange={(v) => set({ bkSheet: v })} options={Object.keys(SHEETS).map((k) => [k, k])} />
        <span className="small muted">Prints on {geo.label} landscape, two pages per side; folds to {geo.pageLabel} pages.</span>
        <Range label={`Size · ${opts.bkScale}%`} value={opts.bkScale} min={50} max={150} step={5} onChange={(v) => set({ bkScale: v })} />
        <Range label={`Margins · ${opts.bkMargin} mm`} value={opts.bkMargin} min={6} max={25} onChange={(v) => set({ bkMargin: v })} />
        <Range label={`Gutter (fold side) · ${opts.bkGutter} mm`} value={opts.bkGutter} min={6} max={30} onChange={(v) => set({ bkGutter: v })} />
      </div>

      <div className="card stack-sm bk-options">
        <span className="field-label">Cover</span>
        <div className="chip-row" style={{ flexWrap: "wrap", padding: 0 }}>
          {[["classic", "Classic"], ["modern", "Modern"], ["minimal", "Minimal"], ["raag", "Raag"], ["score", "Score"], ["night", "Night"], ["none", "No cover"]].map(([v, l]) => (
            <button key={v} type="button" className={`chip ${opts.bkStyle === v ? "on" : ""}`} aria-pressed={opts.bkStyle === v} onClick={() => set({ bkStyle: v })}>{l}</button>
          ))}
        </div>
        {opts.bkStyle !== "none" && (
          <>
            {["raag", "score", "night"].includes(opts.bkStyle) && !opts.bw && (
              <span className="small muted">Full-colour cover: in the print dialog turn on <b>Print backgrounds</b> (“Background graphics”). Most printers leave a thin white edge.</span>
            )}
            <label className="field">Title <span className="small muted">· Enter starts a new line</span>
              <textarea rows={2} value={cover.titleValue} placeholder={cover.titlePlaceholder} onChange={(e) => setCover({ title: e.target.value })} /></label>
            <label className="field">Subtitle<input type="text" value={cover.subValue} placeholder={cover.subPlaceholder || "e.g. Raag · taal · composer"} onChange={(e) => setCover({ sub: e.target.value })} /></label>
            <label className="field">Name on the cover<input type="text" value={opts.bkName} placeholder="Your name" onChange={(e) => set({ bkName: e.target.value })} /></label>
            <div className="chip-row" style={{ flexWrap: "wrap" }}>
              <Toggle on={opts.bkDate} onChange={(v) => set({ bkDate: v })}>Date line</Toggle>
            </div>
            {!opts.bkName && <span className="small muted">Left empty, the cover gets a line to write a name by hand.</span>}
          </>
        )}
      </div>

      <div className="card stack-sm bk-options">
        <span className="field-label">Pages</span>
        {opts.bkStyle !== "none" && (
          <div className="stack-sm">
            <span className="small muted">Inside the cover (page 2)</span>
            <Seg value={insideVal} onChange={(v) => set(isBook ? { bkInsideBook: v } : { bkInside: v })} options={insideOpts} />
          </div>
        )}
        <div className="chip-row" style={{ flexWrap: "wrap" }}>
          <Toggle on={opts.bkRight} onChange={(v) => set({ bkRight: v })}>Start music on a right-hand page</Toggle>
        </div>
        {isBook && (
          <div className="stack-sm">
            <span className="small muted">Each piece starts</span>
            <Seg value={opts.bkEach} onChange={(v) => set({ bkEach: v })} options={[["flow", "Straight after"], ["page", "On a new page"], ["right", "On a right page"]]} />
          </div>
        )}
        {fillKind && (
          <RangeField label={`Sheets of paper · ${opts.bkSheets} (${opts.bkSheets * 4} pages)`} value={opts.bkSheets} min={1} max={12} onChange={(v) => set({ bkSheets: v })} />
        )}
        <div className="stack-sm">
          <span className="small muted">Back cover</span>
          <div className="chip-row" style={{ flexWrap: "wrap", padding: 0 }}>
            {[["blank", "Blank"], ["notes", "Notes"], ["info", "Info"], ["chart", "Sargam chart"], ["log", "Practice log"]].map(([v, l]) => (
              <button key={v} type="button" className={`chip ${opts.bkBack === v ? "on" : ""}`} aria-pressed={opts.bkBack === v} onClick={() => set({ bkBack: v })}>{l}</button>
            ))}
          </div>
        </div>
        <div className="stack-sm">
          <span className="small muted">Spare pages (to make up whole sheets)</span>
          <Seg value={opts.bkPad} onChange={(v) => set({ bkPad: v })} options={[["blank", "Blank"], ["notes", "Notes"], ["grid", "Sargam grid"], ["staff", "Staff"]]} />
        </div>
        <div className="chip-row" style={{ flexWrap: "wrap" }}>
          <Toggle on={opts.bkNums} onChange={(v) => set({ bkNums: v })}>Page numbers</Toggle>
          <Toggle on={opts.bkFold} onChange={(v) => set({ bkFold: v })}>Fold line</Toggle>
          <Toggle on={opts.bkMarks} onChange={(v) => set({ bkMarks: v })}>Fold marks</Toggle>
        </div>
        <div className="stack-sm">
          <span className="small muted">Creep compensation (per sheet{plan.sheets < 3 ? " — only matters from about 3 sheets" : ""})</span>
          <Seg value={opts.bkCreep} onChange={(v) => set({ bkCreep: v })} options={[[0, "Off"], [0.1, "0.1 mm"], [0.2, "0.2 mm"], [0.3, "0.3 mm"]]} />
        </div>
      </div>

      <div className="card stack-sm bk-options">
        <span className="field-label">Output</span>
        <Seg value={opts.bkOut} onChange={(v) => set({ bkOut: v })} options={[["both", "Both sides"], ["fronts", "Fronts only"], ["backs", "Backs only"]]} />
        {opts.bkOut === "backs" && (
          <div className="chip-row"><Toggle on={opts.bkRev} onChange={(v) => set({ bkRev: v })}>Reverse order</Toggle></div>
        )}
      </div>
    </>
  );
}

// ---------------- the booklet ----------------

/**
 * content = {
 *   title, sub, kicker,                     cover defaults
 *   setTitle?, setSub?,                     persist cover edits (saved booklets)
 *   chunks: [{ id, title, right, arts: [{ key, el }] }],   runs of pages
 *   toc?: [{ title, version, sub, chunk, art }],          contents entries (books)
 *   fill?: { el, firstOnly },              content repeated to fill the sheets (manuscript, logs)
 *   padFlows: { grid, staff },             manuscript for spare pages
 *   info: [lines], infoTitle                back-cover info
 * }
 */
export function BookletView({ kind, content, opts, set, sig, children, hidden, onPick, pickBar = null }) {
  const [fitRef, fitH] = useFitBelow();
  const geo = bookletGeometry(opts);
  const hPx = geo.bodyH * MM;
  const isBook = kind === "book";
  const hasCover = opts.bkStyle !== "none";
  const insideKind = isBook ? opts.bkInsideBook : (opts.bkInside === "contents" ? "music" : opts.bkInside);
  const [meas, setMeas] = useState({});
  const [over, setOver] = useState({ title: "", sub: "" });
  const stage = useRef(null);
  const mainRef = useRef(null);
  const box = useBox(mainRef);

  const persisted = !!content.setTitle;
  const coverTitle = persisted ? content.title || "Untitled" : over.title || content.title;
  const coverSub = persisted ? content.sub || content.subDefault || "" : over.sub || content.sub;
  const setCover = (patch) => {
    if (persisted) {
      if ("title" in patch) content.setTitle(patch.title);
      if ("sub" in patch) content.setSub(patch.sub);
    } else setOver((o) => ({ ...o, ...patch }));
  };
  const date = opts.bkDate ? new Date().toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" }) : "";

  // ---- flows: content runs + the special pages ----
  const needContents = insideKind === "contents" && !!content.toc;
  const needNotes = (hasCover && insideKind === "notes") || opts.bkBack === "notes" || opts.bkPad === "notes";
  const needPad = (opts.bkPad === "grid" || opts.bkPad === "staff") && content.padFlows?.[opts.bkPad];
  const flowList = content.chunks.map((c) => ({ ...c }));
  if (content.fill) flowList.push({ id: "@fill", arts: [{ key: "fill", el: content.fill.el }], firstOnly: content.fill.firstOnly });
  if (needNotes) flowList.push({ id: "@notes", arts: [{ key: "notes", el: <LinesFlow /> }], firstOnly: true });
  if (needPad) flowList.push({ id: "@pad", arts: [{ key: "pad", el: content.padFlows[opts.bkPad] }], firstOnly: true });

  const winsOf = (f) => {
    const m = meas[f.id];
    // a few px of slack: print layout can differ from the screen by a hair
    const w = m ? paginate(m.blocks, hPx - 6, { end: m.end }) : [{ start: 0, end: 0, y0: 0, y1: hPx }];
    return f.firstOnly ? w.slice(0, 1) : w;
  };
  const wins = {};
  for (const f of flowList) wins[f.id] = winsOf(f);
  // the contents list is measured too (its length decides where the music starts)
  const contentsFlow = needContents ? { id: "@contents", arts: [{ key: "toc", el: null }] } : null;
  if (contentsFlow) wins["@contents"] = winsOf(contentsFlow);

  const spec = {
    cover: hasCover,
    inside: insideKind !== "music" && (hasCover || insideKind === "contents") ? { kind: insideKind, pages: insideKind === "contents" ? (wins["@contents"]?.length || 1) : 1 } : null,
    startRight: opts.bkRight,
    chunks: content.chunks.map((c) => ({ id: c.id, pages: wins[c.id].length, right: !!c.right })),
    fill: content.fill ? { id: "@fill", pages: wins["@fill"].length } : null,
    minPages: content.fill ? opts.bkSheets * 4 : 0,
  };
  const plan = planBooklet(spec);
  // Would a page-placement option cost a whole extra sheet? Say so, with a one-tap fix.
  let tip = null;
  if (!content.fill) {
    const tries = [
      opts.bkRight && [{ startRight: false }, { bkRight: false }, "Turn off “Start music on a right-hand page”"],
      isBook && opts.bkEach === "right" && [{ chunks: spec.chunks.map((c) => ({ ...c, right: false })) }, { bkEach: "page" }, "Let pieces start on left-hand pages too"],
      spec.inside && spec.inside.kind !== "contents" && [{ inside: null }, isBook ? { bkInsideBook: "music" } : { bkInside: "music" }, "Start the music on page 2"],
    ].filter(Boolean);
    for (const [patch, fix, label] of tries) {
      const saved = plan.sheets - planBooklet({ ...spec, ...patch }).sheets;
      if (saved > 0) { tip = { fix, label, saved }; break; }
    }
  }

  // contents page numbers from the plan
  if (contentsFlow) {
    const entries = content.toc.map((e) => {
      const bi = meas[e.chunk]?.blocks.findIndex((b) => b.art === e.art) ?? -1;
      const k = Math.max(0, (wins[e.chunk] || []).findIndex((w) => bi >= w.start && bi < w.end));
      const pg = plan.pages.find((p) => p.type === "content" && p.chunk === e.chunk && p.page === k);
      return { ...e, n: pg?.n };
    });
    contentsFlow.arts = [{ key: "toc", el: <ContentsFlow entries={entries} /> }];
    flowList.push(contentsFlow);
  }
  const flows = Object.fromEntries(flowList.map((f) => [f.id, f]));

  const onMeasure = useCallback((next) => {
    setMeas((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
  }, []);

  const ctx = {
    plan, geo, opts, flows, wins, meas,
    cover: { title: coverTitle, sub: coverSub, kicker: content.kicker, name: opts.bkName.trim(), date },
    info: { title: coverTitle, lines: content.info || [], name: opts.bkName.trim(), date, sa: content.sa, tuning: content.tuning },
  };
  // reading / print order previews can pick lines to leave out (the book turns pages on a tap instead)
  const pctx = onPick ? { ...ctx, picking: true, onPick } : ctx;
  const sides = printSides(plan.total, { output: opts.bkOut, reverseBacks: opts.bkRev });
  // zoom: spreads / print order show sheet sides (geo.w × geo.h); the book shows two pages side by side
  // a capped panel (wide screens) zooms to its own height; elsewhere to the window (no feedback loop)
  const panelH = fitH ? box.h : (typeof window !== "undefined" ? window.innerHeight - 140 : 700);
  const zSheet = previewZoom(opts.pvZoom, { w: box.w, h: panelH - 90 }, geo.w, geo.h, 28);
  const bookW = Math.max(0.1, (box.w - 24) / (2 * geo.pw * MM));
  const zBook = typeof opts.pvZoom === "number" ? Math.min(opts.pvZoom, bookW)
    : opts.pvZoom === "width" ? Math.min(bookW, 1.15) : Math.max(0.1, Math.min(bookW, (panelH - 150) / (geo.ph * MM)));
  const zNow = opts.bkView === "book" ? zBook : zSheet;
  const fit = zSheet;
  const measureSig = `${sig}|${geo.bodyW}|${geo.scale}|${flowList.map((f) => f.id).join(",")}|${opts.bkPad}|${insideKind}|${[...(hidden || [])].join(",")}`;

  return (
    <>
      <div className={`bk-cols no-print ${fitH ? "fit" : ""}`} ref={fitRef} style={fitH ? { "--fit-h": `${fitH}px` } : undefined}>
        <div className="bk-controls stack">
          {children}
          <BookletOptions kind={kind} opts={opts} set={set} content={content} geo={geo} plan={plan}
            cover={{ titleValue: persisted ? content.title : over.title, titlePlaceholder: content.title || "Title", subValue: persisted ? content.sub : over.sub, subPlaceholder: persisted ? content.subDefault : content.sub }}
            setCover={setCover} />
        </div>
        <div className="bk-main stack" ref={mainRef}>
          <div className="row between wrap" style={{ gap: 8 }}>
            <Seg value={opts.bkView} onChange={(v) => set({ bkView: v })} options={[["book", <span key="b" className="row" style={{ gap: 5, display: "inline-flex" }}><Icon name="bookOpen" size={14} /> Book</span>], ["spreads", "Reading order"], ["sheets", "Print order"]]} />
            <ZoomBar zoom={opts.pvZoom} z={zNow} onChange={(v) => set({ pvZoom: v })} />
          </div>
          {pickBar}
          <span className="small muted bk-view-note">{opts.bkView === "book" ? "Turn the pages — exactly as it will read." : opts.bkView === "spreads" ? "As the folded booklet reads." : "What each printed side carries, in PDF order."}</span>
          {opts.bkView === "book" && (
            <FlipBook className={`bk-ink ${opts.bw ? "bw" : ""}`} total={plan.total} pw={geo.pw} ph={geo.ph} scale={zBook} renderPage={(n) => <BookPage n={n} ctx={ctx} />} />
          )}
          <div className={`bk-stage ${onPick && opts.bkView !== "book" ? "pv-pick" : ""}`} ref={stage} style={opts.bkView === "book" ? { height: 0, overflow: "hidden", padding: 0, margin: 0, border: 0 } : undefined}>
            {opts.bkView === "book" ? null : opts.bkView === "spreads"
              ? readingSpreads(plan.total).map(([l, r]) => (
                <figure key={`${l}-${r}`} className="bk-fig">
                  <Scaled geo={geo} fit={fit}>
                    <div className={`bk-spread bk-ink ${opts.bw ? "bw" : ""}`}>
                      <div className={`bk-half ${l ? "" : "empty"}`}>{l ? <BookPage n={l} ctx={pctx} /> : null}</div>
                      <div className={`bk-half ${r ? "" : "empty"}`}>{r ? <BookPage n={r} ctx={pctx} /> : null}</div>
                    </div>
                  </Scaled>
                  <figcaption>{l && r ? `Pages ${l}–${r}` : pageName(l || r, plan.total)}</figcaption>
                </figure>
              ))
              : sides.map((sd, i) => (
                <figure key={`${sd.sheet}${sd.side}`} className="bk-fig">
                  <Scaled geo={geo} fit={fit}>
                    <div className={`bk-ink ${opts.bw ? "bw" : ""}`}><SheetSide side={sd} ctx={pctx} screen /></div>
                  </Scaled>
                  <figcaption>PDF page {i + 1} · sheet {sd.sheet + 1}, {sd.side === "front" ? "front (outside)" : "back (inside)"} · {pageName(sd.left, plan.total)} | {pageName(sd.right, plan.total)}</figcaption>
                </figure>
              ))}
          </div>
          <Guide plan={plan} geo={geo} opts={opts} set={set} sides={sides} tip={tip} />
        </div>
      </div>

      <div className={`bk-print bk-ink ${opts.bw ? "bw" : ""}`}>
        {sides.map((sd) => <SheetSide key={`${sd.sheet}${sd.side}`} side={sd} ctx={ctx} />)}
      </div>
      <Measurer flows={flowList} widthMm={geo.bodyW} scale={geo.scale} sig={measureSig} onMeasure={onMeasure} bw={opts.bw} hidden={hidden} />
    </>
  );
}
