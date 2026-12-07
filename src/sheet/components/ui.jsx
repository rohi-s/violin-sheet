import React, { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

// ---------------- icons (stroke, 24-grid) ----------------
const P = {
  today: <><circle cx="12" cy="12" r="4.5" /><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" /></>,
  path: <><polygon points="3 6 3 21 9 18 15 21 21 18 21 3 15 6 9 3 3 6" /><path d="M9 3v15M15 6v15" /></>,
  target: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1.5" /></>,
  music: <><path d="M9 18V5l12-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="16" r="3" /></>,
  mic: <><rect x="9" y="2" width="6" height="12" rx="3" /><path d="M19 10v1a7 7 0 0 1-14 0v-1M12 18v4M8 22h8" /></>,
  tools: <><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" /></>,
  search: <><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.35-4.35" /></>,
  settings: <><path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6" /></>,
  play: <polygon points="7 4 20 12 7 20 7 4" fill="currentColor" stroke="none" />,
  pause: <><rect x="6" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none" /><rect x="14" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none" /></>,
  stop: <rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" stroke="none" />,
  check: <polyline points="20 6 9 17 4 12" />,
  x: <path d="M18 6L6 18M6 6l12 12" />,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  star: <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />,
  trash: <><path d="M3 6h18M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></>,
  download: <><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><path d="M12 15V3" /></>,
  upload: <><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><path d="M12 3v12" /></>,
  left: <polyline points="15 18 9 12 15 6" />,
  right: <polyline points="9 18 15 12 9 6" />,
  loop: <><polyline points="17 1 21 5 17 9" /><path d="M3 11V9a4 4 0 0 1 4-4h14" /><polyline points="7 23 3 19 7 15" /><path d="M21 13v2a4 4 0 0 1-4 4H3" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><polyline points="12 7 12 12 15 14" /></>,
  flame: <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z" />,
  link: <><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" /><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" /></>,
  ext: <><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /><polyline points="15 3 21 3 21 9" /><path d="M10 14L21 3" /></>,
  book: <><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" /></>,
  edit: <><path d="M12 20h9" /><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" /></>,
  video: <><circle cx="12" cy="12" r="9" /><polygon points="10 8 16 12 10 16 10 8" fill="currentColor" stroke="none" /></>,
  score: <><path d="M3 6h18M3 10h18M3 14h18M3 18h18" opacity="0.5" /><circle cx="9" cy="14" r="2.2" fill="currentColor" /><path d="M11.2 14V5" /></>,
  headphones: <><path d="M3 18v-6a9 9 0 0 1 18 0v6" /><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z" /></>,
  eye: <><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></>,
  volume: <><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" /><path d="M15.54 8.46a5 5 0 0 1 0 7.07M19.07 4.93a10 10 0 0 1 0 14.14" /></>,
  volumeLow: <><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" /><path d="M15.54 8.46a5 5 0 0 1 0 7.07" /></>,
  volumeMute: <><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" /><path d="M22 9l-6 6M16 9l6 6" /></>,
  sparkle: <path d="M12 3l1.9 5.6L19.5 10l-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.4z" />,
  camera: <><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" /><circle cx="12" cy="13" r="4" /></>,
  image: <><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><polyline points="21 15 16 10 5 21" /></>,
  film: <><rect x="2" y="5" width="15" height="14" rx="2" /><polygon points="23 7 17 12 23 17 23 7" /></>,
  sync: <><polyline points="23 4 23 10 17 10" /><polyline points="1 20 1 14 7 14" /><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" /></>,
  phone: <><rect x="6" y="2" width="12" height="20" rx="2.5" /><path d="M11 18h2" /></>,
  laptop: <><rect x="4" y="4" width="16" height="11" rx="1.5" /><path d="M2 19h20" /></>,
  compare: <><path d="M12 3v18" /><rect x="3" y="6" width="6" height="12" rx="1.5" /><rect x="15" y="6" width="6" height="12" rx="1.5" /></>,
  timeline: <><path d="M6 3v18" /><circle cx="6" cy="7" r="2.2" fill="currentColor" /><circle cx="6" cy="16" r="2.2" fill="currentColor" /><path d="M10 7h10M10 16h7" /></>,
  grid: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>,
  trophy: <><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z" /><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3" /></>,
  metro: <><path d="M8 21h8l-2.5-17h-3z" /><path d="M12 16l5-9" /><path d="M6.5 21h11" /></>,
  print: <><polyline points="6 9 6 2 18 2 18 9" /><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" /><rect x="6" y="14" width="12" height="8" rx="1" /></>,
  copy: <><rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></>,
  violin: <><path d="M14 3l7 7M17 6l-9.5 9.5" /><path d="M8.2 11.8c-2-.6-4.4.3-5 2.4-.5 1.7.7 2.8 1.6 3.2-.4.9-.7 2.4.6 3.4 1.6 1.2 3.4-.1 4-1.8.9 1 2.6 1.7 3.9.5 1.6-1.6.4-4-1.2-5" /></>,
  // layout controls (sidebar / practice dock / focus mode)
  panelLeft: <><rect x="3" y="4" width="18" height="16" rx="2.5" /><path d="M9 4v16" /></>,
  panelRight: <><rect x="3" y="4" width="18" height="16" rx="2.5" /><path d="M15 4v16" /></>,
  chevronsLeft: <path d="M11 17l-5-5 5-5M18 17l-5-5 5-5" />,
  chevronsRight: <path d="M13 17l5-5-5-5M6 17l5-5-5-5" />,
  focus: <path d="M4 9V5.5A1.5 1.5 0 0 1 5.5 4H9M15 4h3.5A1.5 1.5 0 0 1 20 5.5V9M20 15v3.5a1.5 1.5 0 0 1-1.5 1.5H15M9 20H5.5A1.5 1.5 0 0 1 4 18.5V15" />,
  unfocus: <path d="M9 4v3.5A1.5 1.5 0 0 1 7.5 9H4M20 9h-3.5A1.5 1.5 0 0 1 15 7.5V4M15 20v-3.5a1.5 1.5 0 0 1 1.5-1.5H20M4 15h3.5A1.5 1.5 0 0 1 9 16.5V20" />,
  // instruments, tools and printables (replace OS-dependent emoji in tabs, chips and cards)
  tanpura: <><circle cx="12" cy="17.5" r="4.5" /><path d="M10.5 13.3V4a1.5 1.5 0 0 1 3 0v9.3" /><path d="M7.8 6h2.7M13.5 8.5h2.7M7.8 11h2.7M10 18.5h4" /></>,
  tuner: <><path d="M3.5 16a8.5 8.5 0 0 1 17 0" /><path d="M12 7.5v2M6 10l1.4 1.4M18 10l-1.4 1.4" /><path d="M12 16l3-4.5" /><circle cx="12" cy="16" r="1.4" /><path d="M6 20h12" /></>,
  fingerboard: <><path d="M6.5 2h11l1.5 20H5z" /><path d="M10 2v20M14 2v20" /><circle cx="10" cy="8" r="1.9" fill="currentColor" stroke="none" /><circle cx="14" cy="14" r="1.9" fill="currentColor" stroke="none" /></>,
  drum: <><ellipse cx="12" cy="6" rx="7.5" ry="2.8" /><path d="M4.5 6v7.5c0 3.2 3.4 6 7.5 6s7.5-2.8 7.5-6V6" /><path d="M8.2 8.6l1.1 10.4M15.8 8.6l-1.1 10.4" /><ellipse cx="12" cy="6" rx="2.4" ry="0.9" fill="currentColor" stroke="none" /></>,
  moon: <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />,
  calendar: <><rect x="3" y="4.5" width="18" height="17" rx="2.5" /><path d="M16 2.5v4M8 2.5v4M3 10h18" /><path d="M8 14h.01M12 14h.01M16 14h.01M8 17.5h.01M12 17.5h.01" /></>,
  page: <><path d="M14 2.5H6.5a2 2 0 0 0-2 2v15a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V8z" /><path d="M14 2.5V8h5.5" /><path d="M8.5 12.5h7M8.5 16.5h7M12 11v7" /></>,
  bookOpen: <><path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2z" /><path d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z" /></>,
  award: <><circle cx="12" cy="8.5" r="6" /><path d="M8.2 13.2L7 22l5-3 5 3-1.2-8.8" /></>,
  graduation: <><path d="M22 9.5L12 4.5 2 9.5l10 5 10-5z" /><path d="M6 11.5v5c2 1.7 4 2.5 6 2.5s4-.8 6-2.5v-5" /><path d="M22 9.5v6" /></>,
  compass: <><circle cx="12" cy="12" r="9.5" /><polygon points="16.2 7.8 14.1 14.1 7.8 16.2 9.9 9.9 16.2 7.8" /></>,
  zap: <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />,
  contrast: <><circle cx="12" cy="12" r="9" /><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" stroke="none" /></>,
  archive: <><rect x="2.5" y="3.5" width="19" height="5" rx="1.5" /><path d="M4 8.5V19a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8.5M10 12.5h4" /></>,
  arrowsH: <path d="M8 7l-5 5 5 5M16 7l5 5-5 5M3 12h18" />,
  checkCircle: <><circle cx="12" cy="12" r="9.5" /><polyline points="8 12.5 11 15.5 16.5 9.5" /></>,
  more: <><circle cx="5" cy="12" r="1.1" fill="currentColor" /><circle cx="12" cy="12" r="1.1" fill="currentColor" /><circle cx="19" cy="12" r="1.1" fill="currentColor" /></>,
};
/** Every icon name, for tooling and the icon sheet in QA. */
export const ICON_NAMES = Object.keys(P);

export function Icon({ name, size = 20, stroke = 2, style }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke}
      strokeLinecap="round" strokeLinejoin="round" style={style} aria-hidden="true">
      {P[name] || null}
    </svg>
  );
}

// ---------------- progress ring ----------------
export function Ring({ value = 0, size = 64, stroke = 7, color = "var(--accent)", track = "var(--bg-2)", children }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  // Start empty, then animate to the value after mount.
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(v));
    return () => cancelAnimationFrame(id);
  }, [v]);
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
        <circle className="ring-fg" cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none"
          strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - shown)} />
      </svg>
      <div className="ring-label">{children}</div>
    </div>
  );
}

export const Bar = ({ value }) => (
  <div className="bar"><div style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }} /></div>
);

// ---------------- confetti ----------------
const COLORS = ["#f5a524", "#f2711c", "#22c55e", "#60a5fa", "#e879f9", "#facc15"];
export function confetti(x, y, n = 22) {
  if (typeof document === "undefined") return;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  let layer = document.querySelector(".confetti-layer");
  if (!layer) {
    layer = document.createElement("div");
    layer.className = "confetti-layer";
    document.body.appendChild(layer);
  }
  for (let i = 0; i < n; i++) {
    const el = document.createElement("i");
    el.className = "confetti";
    const angle = Math.random() * Math.PI * 2;
    const dist = 60 + Math.random() * 110;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.style.background = COLORS[i % COLORS.length];
    el.style.setProperty("--dx", `${Math.cos(angle) * dist}px`);
    el.style.setProperty("--dy", `${Math.sin(angle) * dist + 80}px`);
    el.style.setProperty("--rot", `${Math.random() * 720 - 360}deg`);
    layer.appendChild(el);
    setTimeout(() => el.remove(), 1000);
  }
}
/** True when the viewer asked for less motion (always false during SSR). */
export const prefersReducedMotion = () =>
  typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** A short buzz where the device can (Android); silently nothing elsewhere. */
export function haptic(pattern = 15) {
  try { if (typeof navigator !== "undefined") navigator.vibrate?.(pattern); } catch { /* not allowed here */ }
}

const confettiFrom = (e) => {
  const r = e.currentTarget.getBoundingClientRect();
  confetti(r.left + r.width / 2, r.top + r.height / 2);
};

// ---------------- toasts ----------------
let toasts = [];
const toastListeners = new Set();
export function toast(text, action) {
  const id = Math.random();
  toasts = [...toasts, { id, text, action }];
  toastListeners.forEach((f) => f());
  setTimeout(() => {
    toasts = toasts.filter((t) => t.id !== id);
    toastListeners.forEach((f) => f());
  }, action ? 4200 : 2600);
}
export function Toasts() {
  const list = useSyncExternalStore((f) => { toastListeners.add(f); return () => toastListeners.delete(f); }, () => toasts, () => toasts);
  return (
    <div className="toasts">
      {list.map((t) => (
        <div key={t.id} className="toast">
          {t.text}
          {t.action && <button onClick={t.action.run}>{t.action.label}</button>}
        </div>
      ))}
    </div>
  );
}

// ---------------- controls ----------------
export function Check({ done, onToggle, label = "Mark complete", doneLabel = "Completed" }) {
  return (
    <button className={`check ${done ? "done" : ""}`}
      onClick={(e) => { if (!done) confettiFrom(e); onToggle(); }}>
      <span className="box"><Icon name="check" size={16} stroke={3} /></span>
      {done ? doneLabel : label}
    </button>
  );
}

export function MiniCheck({ done, onToggle, title }) {
  return (
    <button className={`mini-check ${done ? "done" : ""}`} title={title} aria-label={title}
      onClick={(e) => { e.stopPropagation(); if (!done) confettiFrom(e); onToggle(); }}>
      <Icon name="check" size={14} stroke={3} />
    </button>
  );
}

export const Tag = ({ children, tone = "", title }) => <span className={`tag ${tone}`} title={title}>{children}</span>;

export function Chips({ options, value, onChange }) {
  return (
    <div className="chip-row">
      {options.map(([v, label]) => (
        <button key={String(v)} className={`chip ${value === v ? "on" : ""}`} onClick={() => onChange(v)}>{label}</button>
      ))}
    </div>
  );
}

export function Seg({ options, value, onChange }) {
  return (
    <div className="seg">
      {options.map(([v, label]) => (
        <button key={String(v)} className={value === v ? "on" : ""} onClick={() => onChange(v)}>{label}</button>
      ))}
    </div>
  );
}

/** A labelled slider with − / + buttons either side (user, 2026-11-24: sliders need plus/minus). */
export function RangeField({ label, value, min, max, step = 1, onChange, width = 150 }) {
  const snap = (v) => Math.max(min, Math.min(max, Math.round(v / step) * step));
  // fast clicks land before the next render: count from the last value asked for, not the stale prop
  const last = React.useRef(value);
  React.useEffect(() => { last.current = value; }, [value]);
  const nudge = (d) => { const v = snap(last.current + d); last.current = v; onChange(v); };
  return (
    <div className="row between range-field">
      <span className="field-label">{label}</span>
      <span className="rf-ctl">
        <button type="button" className="rf-btn" onClick={() => nudge(-step)} disabled={value <= min} aria-label="less"><Icon name="minus" size={14} /></button>
        <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(+e.target.value)} aria-label={typeof label === "string" ? label : undefined} style={{ width }} />
        <button type="button" className="rf-btn" onClick={() => nudge(step)} disabled={value >= max} aria-label="more"><Icon name="plus" size={14} /></button>
      </span>
    </div>
  );
}

export function Stepper({ value, onChange, step = 1, min = 0, max = 999, unit }) {
  return (
    <div className="stepper">
      <button onClick={() => onChange(Math.max(min, value - step))} aria-label="decrease"><Icon name="minus" size={16} /></button>
      <span className="val">{value}</span>
      <button onClick={() => onChange(Math.min(max, value + step))} aria-label="increase"><Icon name="plus" size={16} /></button>
      {unit && <span className="unit">{unit}</span>}
    </div>
  );
}

export const Difficulty = ({ n }) => (
  <span className="diff" title={`Difficulty ${n} of 5`} role="img" aria-label={`Difficulty ${n} of 5`}>{[1, 2, 3, 4, 5].map((i) => <i key={i} className={i <= n ? "on" : ""} />)}</span>
);

/** Copy text; falls back to a hidden textarea where the Clipboard API isn't allowed (plain-http home addresses). */
export async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(text); return true; }
  } catch { /* fall through */ }
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.setAttribute("readonly", "");
  ta.style.cssText = "position:fixed;top:-1000px;opacity:0";
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try { ok = document.execCommand("copy"); } catch { ok = false; }
  ta.remove();
  return ok;
}

// ---------------- layout pieces ----------------
/** Render at the top of <body>: entrance transforms on page ancestors would trap position: fixed. */
export function Portal({ children }) {
  if (typeof document === "undefined") return children;
  return createPortal(children, document.body);
}

const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Modal focus: move focus in, keep Tab inside, give it back to whatever opened the dialog. */
export function useDialogFocus(open, ref) {
  useEffect(() => {
    if (!open) return undefined;
    const before = document.activeElement;
    const el = ref.current;
    const first = el?.querySelector("[data-autofocus]") || el?.querySelector(FOCUSABLE);
    (first || el)?.focus?.({ preventScroll: true });
    const onKey = (e) => {
      if (e.key !== "Tab" || !el) return;
      const list = [...el.querySelectorAll(FOCUSABLE)].filter((x) => x.offsetParent !== null);
      if (!list.length) return;
      const a = list[0], z = list[list.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    };
    el?.addEventListener("keydown", onKey);
    return () => { el?.removeEventListener("keydown", onKey); before?.focus?.({ preventScroll: true }); };
  }, [open]);
}

export function Sheet({ open, onClose, title, children }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  useDialogFocus(open, ref);
  if (!open) return null;
  return (
    <Portal>
      <div className="scrim" onClick={onClose} />
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} ref={ref} tabIndex={-1}>
        <div className="sheet-grip" />
        {title && (
          <div className="row between" style={{ marginBottom: 12 }}>
            <h2 className="h2">{title}</h2>
            <button className="icon-btn ghost" onClick={onClose} aria-label="close"><Icon name="x" /></button>
          </div>
        )}
        {children}
      </div>
    </Portal>
  );
}

export function PageHead({ kicker, title, sub, onBack, right }) {
  return (
    <div className="page-head">
      {onBack && <button className="icon-btn back" onClick={onBack} aria-label="back"><Icon name="left" /></button>}
      <div className="grow">
        {kicker && <div className="kicker">{kicker}</div>}
        <h1 className="h1">{title}</h1>
        {sub && <p className="sub">{sub}</p>}
      </div>
      {right}
    </div>
  );
}

const KIND_ICON = { video: "video", score: "score", web: "ext" };
export function LinkList({ links, badge }) {
  if (!links?.length) return null;
  return (
    <div className="stack-sm">
      {links.map((l) => (
        <a key={l.url} className="link-row" href={l.url} target="_blank" rel="noreferrer">
          <span className="lk-icon"><Icon name={KIND_ICON[l.kind] || "ext"} size={16} /></span>
          <span className="grow">{l.title}</span>
          {badge}
          <Icon name="ext" size={14} />
        </a>
      ))}
    </div>
  );
}

export function Empty({ icon = "sparkle", title, text, children }) {
  return (
    <div className="card flat" style={{ textAlign: "center", padding: "28px 18px" }}>
      <div style={{ color: "var(--accent)", marginBottom: 8 }}><Icon name={icon} size={30} /></div>
      <div className="h3" style={{ marginBottom: 4 }}>{title}</div>
      {text && <p className="sub" style={{ marginBottom: children ? 14 : 0 }}>{text}</p>}
      {children}
    </div>
  );
}

/**
 * A friendly "not found" page for detail routes (old link, renamed or deleted item).
 * `what` names the thing ("lesson"), `backLabel` the list Back goes to ("All lessons").
 */
export function NotFound({ what = "page", onBack, backLabel = "Go back", onHome, children }) {
  return (
    <div className="page detail stack not-found">
      <PageHead kicker="Not found" title={`This ${what} isn't here`} onBack={onBack} />
      <div className="card flat nf-card">
        <div className="nf-art" aria-hidden="true"><Icon name="compass" size={34} /></div>
        <p className="sub">The link may be from an older version of the app, or the {what} was renamed or deleted on another device. Nothing you saved is lost.</p>
        {children}
        <div className="row wrap nf-actions">
          {onBack && <button className="btn primary" onClick={onBack}><Icon name="left" size={16} /> {backLabel}</button>}
          {onHome && <button className="btn tonal" onClick={onHome}><Icon name="today" size={16} /> Today</button>}
        </div>
      </div>
    </div>
  );
}
