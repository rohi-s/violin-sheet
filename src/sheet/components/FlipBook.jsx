// The booklet as a real book: leaves turn in 3D around the spine. Drag a page
// (mouse or finger), tap it, or use ← →. Closed, the cover sits centred like a
// book on a table; open, you see the spreads exactly as the folded booklet reads.
//
// Leaf k carries page 2k+1 on its front (a right-hand page) and page 2k+2 on its
// back. `f` = how many leaves are turned: the spread shows page 2f (left) and
// page 2f+1 (right).

import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "./ui.jsx";
import "../styles/flipbook.css";

const MM = 96 / 25.4;
const TURN_MS = 760;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function spreadLabel(f, leaves, total) {
  if (f === 0) return "Front cover";
  if (f === leaves) return "Back cover";
  return `Pages ${2 * f}–${2 * f + 1} of ${total}`;
}

/**
 * total: page count (even; a booklet's is a multiple of 4) · pw/ph: page size in mm
 * renderPage(n): the page at its true size (pw × ph mm)
 */
export function FlipBook({ total, pw, ph, renderPage, className = "", scale = null }) {
  const leaves = Math.max(1, Math.ceil(total / 2));
  const [f, setF] = useState(0);
  const [drag, setDrag] = useState(null); // { leaf, angle }
  const [turning, setTurning] = useState(null); // { leaf, dir } while a turn animates
  const [full, setFull] = useState(false);
  const [box, setBox] = useState({ w: 640, h: 480 });
  const area = useRef(null);
  const ptr = useRef(null);
  const timer = useRef(0);

  useEffect(() => { setF((x) => clamp(x, 0, leaves)); }, [leaves]);
  useEffect(() => () => clearTimeout(timer.current), []);

  useEffect(() => {
    const el = area.current;
    if (!el || typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, [full]);

  // `scale` (the preview's zoom bar) wins on the page; full screen always fits the window
  const widthFit = (box.w - 24) / (2 * pw * MM);
  const fit = clamp(full ? Math.min(widthFit, (box.h - 130) / (ph * MM)) : scale != null ? Math.min(scale, widthFit) : Math.min(widthFit, 1.15), 0.12, 2.5);
  const PW = pw * MM * fit;
  const PH = ph * MM * fit;

  const turnTo = useCallback((next, dir) => {
    next = clamp(next, 0, leaves);
    setF((cur) => {
      if (next === cur) return cur;
      const leaf = dir > 0 ? cur : cur - 1;
      clearTimeout(timer.current);
      setTurning({ leaf, dir });
      timer.current = setTimeout(() => setTurning(null), TURN_MS + 40);
      return next;
    });
  }, [leaves]);
  const next = useCallback(() => turnTo(f + 1, 1), [f, turnTo]);
  const prev = useCallback(() => turnTo(f - 1, -1), [f, turnTo]);

  // ---- drag a page ----
  const onDown = (e) => {
    if (e.button != null && e.button !== 0) return;
    const r = e.currentTarget.getBoundingClientRect();
    const spine = r.left + r.width / 2;
    const forward = e.clientX >= spine;
    const leaf = forward ? f : f - 1;
    if (leaf < 0 || leaf >= leaves) return;
    ptr.current = { id: e.pointerId, x0: e.clientX, t0: performance.now(), x: e.clientX, t: performance.now(), forward, leaf, moved: false };
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* synthetic or already released */ }
  };
  const onMove = (e) => {
    const p = ptr.current;
    if (!p || p.id !== e.pointerId) return;
    const dx = e.clientX - p.x0;
    if (!p.moved && Math.abs(dx) < 6) return;
    p.moved = true;
    p.vx = (e.clientX - p.x) / Math.max(1, performance.now() - p.t);
    p.x = e.clientX;
    p.t = performance.now();
    const span = 1.7 * PW;
    const angle = p.forward ? clamp((-dx / span) * 180, 0, 180) : clamp(180 - (dx / span) * 180, 0, 180);
    setDrag({ leaf: p.leaf, angle });
  };
  const onUp = (e) => {
    const p = ptr.current;
    if (!p || p.id !== e.pointerId) return;
    ptr.current = null;
    if (!p.moved) { setDrag(null); if (p.forward) next(); else prev(); return; }
    const a = drag?.angle ?? (p.forward ? 0 : 180);
    const v = p.vx || 0;
    setDrag(null);
    if (p.forward) { if (a > 55 || v < -0.35) turnTo(f + 1, 1); }
    else if (a < 125 || v > 0.35) turnTo(f - 1, -1);
  };

  const onKey = (e) => {
    if (e.key === "ArrowRight" || e.key === "PageDown" || e.key === " ") { e.preventDefault(); next(); }
    else if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); prev(); }
    else if (e.key === "Home") { e.preventDefault(); setF(0); }
    else if (e.key === "End") { e.preventDefault(); setF(leaves); }
    else if (e.key === "Escape" && full) setFull(false);
  };
  useEffect(() => {
    if (!full) return undefined;
    const esc = (e) => { if (e.key === "Escape") setFull(false); };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [full]);

  // closed book: centre the cover (or the back cover)
  const shift = f === 0 && !(drag && drag.leaf === 0) ? -PW / 2 : f === leaves && !(drag && drag.leaf === leaves - 1) ? PW / 2 : 0;
  const leftStack = f; // leaves on the left
  const rightStack = leaves - f;
  const edges = (n, side) => {
    const k = Math.min(6, Math.ceil(n / 2));
    return Array.from({ length: k }, (_, i) => `${side * (i + 1) * 1.2}px ${i + 1}px 0 ${i % 2 ? "#e9e4da" : "#f6f2ea"}`).join(", ") || "none";
  };

  const face = (n, side) => (
    <div className={`fb-face ${side}`} style={{ width: PW, height: PH }}>
      <div className="fb-page" style={{ width: `${pw}mm`, height: `${ph}mm`, transform: `scale(${fit})` }}>
        {n >= 1 && n <= total && Math.abs(Math.ceil(n / 2) - 1 - f) <= 2 ? renderPage(n) : null}
      </div>
      <i className="fb-gutter" />
      <i className="fb-shade" />
    </div>
  );

  const book = (
    <div className={`fb ${className}`} ref={full ? null : area}>
      <div className="fb-stage" style={{ height: PH + 28 }}>
        <div
          className={`fb-book ${drag ? "dragging" : ""}`}
          style={{ width: 2 * PW, height: PH, transform: `translateX(${shift}px)` }}
          tabIndex={0}
          role="region"
          aria-roledescription="book"
          aria-label={`Booklet preview — ${spreadLabel(f, leaves, total)}. Use the arrow keys to turn pages.`}
          onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
          onKeyDown={onKey}
        >
          <div className="fb-stack left" style={{ width: PW, height: PH, boxShadow: leftStack > 1 ? edges(leftStack - 1, -1) : "none", opacity: leftStack ? 1 : 0 }} />
          <div className="fb-stack right" style={{ width: PW, height: PH, boxShadow: rightStack > 1 ? edges(rightStack - 1, 1) : "none", opacity: rightStack ? 1 : 0 }} />
          {Array.from({ length: leaves }, (_, k) => {
            const isDrag = drag && drag.leaf === k;
            const angle = isDrag ? drag.angle : k < f ? 180 : 0;
            const isTurn = turning && turning.leaf === k;
            const z = isDrag || isTurn ? leaves + 2 : k < f ? k + 1 : leaves - k;
            const lift = Math.sin((angle * Math.PI) / 180);
            return (
              <div
                key={k}
                className={`fb-leaf ${isTurn ? (turning.dir > 0 ? "turn-fwd" : "turn-back") : ""}`}
                style={{ width: PW, height: PH, zIndex: z, transform: `rotateY(${-angle}deg)`, "--lift": isDrag ? lift.toFixed(3) : 0 }}
              >
                {face(2 * k + 1, "front")}
                {face(2 * k + 2, "back")}
              </div>
            );
          })}
        </div>
      </div>
      <div className="fb-bar">
        <button className="icon-btn" onClick={() => setF(0)} disabled={f === 0} aria-label="close the book (front cover)"><Icon name="loop" size={15} /></button>
        <button className="icon-btn" onClick={prev} disabled={f === 0} aria-label="previous pages"><Icon name="left" size={18} /></button>
        <span className="fb-where">{spreadLabel(f, leaves, total)}</span>
        <button className="icon-btn" onClick={next} disabled={f === leaves} aria-label="next pages"><Icon name="right" size={18} /></button>
        <button className="btn small fb-fs" onClick={() => setFull(!full)} aria-label={full ? "exit full screen" : "full screen"}>{full ? <><Icon name="x" size={14} /> Close</> : <>⤢ Full screen</>}</button>
      </div>
      {!full && <div className="fb-hint small muted">Drag a page by its edge, tap a page, or use ← → to turn.</div>}
    </div>
  );

  if (!full || typeof document === "undefined") return book;
  // A portal to <body>: page-entrance transforms on ancestors would otherwise trap position: fixed.
  return (
    <>
      <div className="fb-placeholder small muted">Open in full screen — press Esc or Close to come back.</div>
      {createPortal(
        <div className="fb-full" ref={area} role="dialog" aria-modal="true" aria-label="Booklet" onClick={(e) => { if (e.target === e.currentTarget) setFull(false); }}>
          {book}
        </div>,
        document.body,
      )}
    </>
  );
}
