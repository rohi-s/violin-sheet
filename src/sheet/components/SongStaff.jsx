import React, { memo, useEffect, useMemo, useRef, useState } from "react";
import { sargamToStaff } from "../lib/staffConvert.js";
import { westernToStaff } from "../lib/westernInput.js";
import { toEvents } from "../lib/notation.js";
import { bowPlan, staffBowMarks } from "../lib/bowing.js";
import { playMidi } from "../lib/audio.js";
import { layoutSystems, staffLayout, timeInfo } from "../lib/staffText.js";
import { Staff, keySigList, RELATIVE_MINOR } from "./Staff.jsx";
import { usePlayhead, useReducedMotion, useGlide, followIntoView } from "./Notation.jsx";
import { useStore, setSetting } from "../lib/store.js";
import "../styles/trainers.css";
import "../styles/notation-motion.css";

const accName = (k) => k.replace("#", "♯").replace(/^([A-G])b/, "$1♭");

const LABEL_OPTS = [["none", "No labels"], ["sargam", "Sargam labels"], ["letters", "Letter labels"]];
const labelValue = (v) => (LABEL_OPTS.some(([k]) => k === v) ? v : "sargam");

/** What the staff view prints under the notes — one remembered (synced) choice for songs and exercises. */
export function useStaffLabels() {
  const s = useStore();
  return [labelValue(s.settings.staffLabels), (v) => setSetting("staffLabels", v)];
}

/** The No labels · Sargam · Letters chips (sit in the page's chip row next to Sargam / Staff). */
export function StaffLabelChips() {
  const [labels, setLabels] = useStaffLabels();
  return LABEL_OPTS.map(([k, l]) => (
    <button key={k} type="button" className={`chip ${labels === k ? "on" : ""}`} onClick={() => setLabels(k)} aria-pressed={labels === k}>{l}</button>
  ));
}

/** Measure a container's width (falls back to a phone width during SSR). */
export function useWidth(fallback = 360) {
  const ref = useRef(null);
  const [w, setW] = useState(fallback);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    setW(Math.max(260, Math.floor(el.clientWidth)));
    if (typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(() => setW(Math.max(260, Math.floor(el.clientWidth))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}

/** A container's content width (inside its padding). */
function useInnerWidth(fallback) {
  const ref = useRef(null);
  const [w, setW] = useState(fallback);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const read = () => {
      const cs = getComputedStyle(el);
      setW(Math.max(240, Math.floor(el.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0))));
    };
    read();
    if (typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}

// Phones: draw the staff a little smaller (never below 84%) when that lets
// two measures share a line instead of one; otherwise keep it full size —
// unless a single measure is too wide for the line, then shrink it to fit
// (down to 72%) rather than scroll sideways.
const ZOOMS = [1, 0.94, 0.88, 0.84];
function pickLayout(staff, cw) {
  const at = (zoom) => {
    const width = cw / zoom;
    const tight = width < 640;
    return { zoom, width, tight, systems: layoutSystems(staff.measures, { keySig: staff.keySig, time: staff.time, width, tight }) };
  };
  let pick = null;
  for (const zoom of ZOOMS) {
    const r = at(zoom);
    const inner = r.systems.filter((s, k) => k + 1 < r.systems.length && r.systems[k + 1].section === s.section);
    const per = inner.length ? inner.reduce((a, s) => a + s.to - s.from + 1, 0) / inner.length : Infinity;
    if (per >= 1.95) { pick = r; break; }
  }
  pick = pick || at(1);
  const over = Math.max(...pick.systems.map((s) => s.fill));
  if (over > 1.001) {
    for (let zoom = pick.zoom / over; zoom >= 0.72 - 1e-9; zoom -= 0.02) {
      const r = at(Math.max(0.72, zoom));
      if (Math.max(...r.systems.map((s) => s.fill)) <= 1.001 || zoom <= 0.72) return r;
    }
  }
  return pick;
}

const tapNote = (i, it) => playMidi(it.midi, 0.6);

/** One system (line of music); re-renders only when its own highlight / current bar changes. */
const SystemStaff = memo(function SystemStaff({ sys, keySig, meter, tight, zoom, labels, saName, nowBar, hlHead }) {
  return (
    <div className="ss-staff">
      <Staff items={sys.items} keySig={keySig} time={sys.time} meter={meter} width={sys.width} tight={tight} zoom={zoom}
        sargam={labels === "sargam" ? saName : undefined} names={labels === "letters"}
        barNums={sys.nums} nowBar={nowBar}
        highlight={hlHead == null ? -1 : (i, it) => it.head === hlHead}
        onNoteTap={tapNote} />
    </div>
  );
});

/**
 * A notated song drawn on the staff like printed sheet music: systems of whole
 * measures that fill the width, clef + key signature on each, the time
 * signature on the first, numbered measures.
 * `active` is the same { head, cells } highlight NotationView receives; while
 * its NotationPlayer plays, one cursor glides along the staff instead.
 * labels: "none" | "sargam" | "letters"
 */
export function SongStaff({ parsed, saName, active, labels = "none", western = null, bowing = null }) {
  const [paperRef, width] = useInnerWidth(352);
  const sectionStarts = useMemo(() => {
    let i = 0;
    return parsed.sections.map((s) => { const st = i; i += s.lines.length; return st; });
  }, [parsed]);
  const staff = useMemo(() => {
    if (parsed.error) return { error: parsed.error };
    // Written in Western notes: draw what was written (real time signature, pickup, spelling, marks).
    if (western?.text) {
      try { const w = westernToStaff(western, saName); if (!w.errors?.length && w.measures?.length) return { ...w, fromWestern: true }; } catch { /* fall back to the sargam */ }
    }
    try {
      const st = sargamToStaff(parsed.flat, saName, { sectionStarts });
      // exercise bowing: ⊓ / V on each bow's first note, a slur over the notes that share a bow
      const plan = bowing ? bowPlan(parsed.flat, bowing) : null;
      if (plan) {
        const marks = staffBowMarks(plan);
        const seen = new Set();
        for (const m of st.measures) {
          for (const it of m.items) {
            if (it.type !== "note" || it.head == null || seen.has(it.head)) continue;
            seen.add(it.head); // only the first of a note's tied pieces
            const mk = marks.get(it.head);
            if (mk) it.marks = { ...it.marks, ...mk };
          }
        }
      }
      return st;
    } catch (e) { return { error: e.message }; }
  }, [parsed, saName, sectionStarts, western, bowing]);

  const layout = useMemo(() => {
    if (staff.error) return null;
    const L = pickLayout(staff, width);
    // measure numbers: every measure but the first; where each note head lives
    const headSys = new Map();
    const headBar = new Map();
    L.systems.forEach((sys, si) => {
      sys.nums = sys.nums.filter((n) => n.m > 0);
      sys.items.forEach((it, i) => {
        if (it.head == null || headSys.has(it.head)) return;
        headSys.set(it.head, si);
        const m = sys.mOf[i];
        headBar.set(it.head, staff.measures[m]?.num ?? m + 1);
      });
    });
    return { ...L, headSys, headBar };
  }, [staff, width]);

  const reduced = useReducedMotion();
  const ph = usePlayhead(parsed);
  const gliding = !!ph && !reduced && !!layout;
  const sysRefs = useRef([]);
  const cursorRef = useRef(null);

  // the gliding cursor: note positions from the same layout Staff draws, placed where each system sits
  useGlide(gliding ? ph : null, cursorRef, paperRef, () => {
    const paper = paperRef.current;
    const P = paper.getBoundingClientRect();
    const evT = new Map(toEvents(parsed.flat).events.map((e) => [e.cells[0], e.t]));
    const T = timeInfo(staff.time);
    const unit = western?.text && T ? 4 / T.den : 1; // quarter notes per sargam beat
    const timeline = [];
    const used = new Map();
    layout.systems.forEach((sys, si) => {
      const svg = sysRefs.current[si]?.querySelector("svg");
      if (!svg) return;
      const S = svg.getBoundingClientRect();
      const ls = [...svg.querySelectorAll(":scope > g > line")];
      if (ls.length < 5) return;
      const top = ls[0].getBoundingClientRect().top - P.top;
      const bottom = ls[4].getBoundingClientRect().bottom - P.top;
      const L = staffLayout(sys.items, { keySig: staff.keySig, time: sys.time, tight: layout.tight, width: sys.width });
      const k = S.width / L.W;
      const w = 26 * k;
      const pad = 15 * k;
      sys.items.forEach((it, i) => {
        if (it.type !== "note" || it.head == null || !evT.has(it.head)) return;
        const off = used.get(it.head) || 0; // tied continuation: later by the notes before it
        used.set(it.head, off + it.dur / unit);
        const t = evT.get(it.head) + off;
        timeline.push({ t, end: t + it.dur / unit, x: S.left - P.left + L.xs[i] * k - w / 2, y: top - pad, w, h: bottom - top + 2 * pad, row: si });
      });
    });
    timeline.sort((a, b) => a.t - b.t);
    return { timeline, baseW: 24, baseH: 60 };
  }, [layout, staff, parsed, labels]);

  const activeSys = active && layout ? layout.headSys.get(active.head) ?? -1 : -1;
  const nowBar = active && layout ? layout.headBar.get(active.head) ?? null : null;
  useEffect(() => {
    if (activeSys >= 0) followIntoView(sysRefs.current[activeSys], reduced);
  }, [activeSys, reduced]);

  if (staff.error) return <div className="callout warn">Notation error: {staff.error}</div>;
  const minor = RELATIVE_MINOR[staff.keySig];
  const nAcc = keySigList(staff.keySig).length;
  const systems = layout.systems;

  return (
    <div className="song-staff">
      <div className="small muted" style={{ marginBottom: 8 }}>
        Key signature: <strong>{nAcc ? `${nAcc}${keySigList(staff.keySig)[0].acc === "#" ? "♯" : "♭"}` : "none"}</strong> ({accName(staff.keySig)} major / {accName(minor)} minor)
        {staff.time ? ` · ${staff.time}` : " · free metre"} · Sa = {accName(saName.replace(/\d/, ""))}
      </div>
      <div className="stack-sm ss-paper" ref={paperRef}>
        {systems.map((sys, si) => {
          const newSection = si === 0 || systems[si - 1].section !== sys.section;
          const name = parsed.sections[sys.section]?.name;
          const mine = (n) => (n != null && sys.nums.some((b) => b.num === n) ? n : null);
          return (
            <div key={si} className="ss-system" ref={(el) => { sysRefs.current[si] = el; }}>
              {newSection && name && <div className="n-section-name">{name}</div>}
              <SystemStaff sys={sys} keySig={staff.keySig} meter={staff.time} tight={layout.tight} zoom={layout.zoom}
                labels={labels} saName={saName} nowBar={mine(nowBar)}
                hlHead={!gliding && si === activeSys ? active.head : null} />
            </div>
          );
        })}
        {gliding && <div className="ss-cursor" ref={cursorRef} aria-hidden="true" />}
      </div>
      <div className="small muted ss-hint" style={{ marginTop: 8 }}>Tap a note to hear it.{staff.fromWestern ? " Shown as written in Western notes." : " Converted from the sargam: one bar of sargam = one measure."}</div>
    </div>
  );
}
