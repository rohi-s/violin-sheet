import React from "react";

export const NOTES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

export function noteToHz(note, octave) {
  const midi = (octave + 1) * 12 + NOTES.indexOf(note);
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export const Field = ({ label, span, children }) => (
  <div className="field" style={span ? { gridColumn: `span ${span}` } : undefined}>
    <label>{label}</label>
    {children}
  </div>
);

export const Seg = ({ value, onChange, options }) => (
  <div className="seg">
    {options.map(([v, l]) => (
      <button key={String(v)} className={value === v ? "active" : ""} onClick={() => onChange(v)}>
        {l}
      </button>
    ))}
  </div>
);

export const SaField = ({ settings, set }) => (
  <Field label="Sa (tonic)">
    <div className="seg">
      <select style={{ flex: 2 }} value={settings.saNote} onChange={(e) => set("saNote", e.target.value)}>
        {NOTES.map((n) => <option key={n} value={n}>{n}</option>)}
      </select>
      <select style={{ flex: 1 }} value={settings.saOctave} onChange={(e) => set("saOctave", Number(e.target.value))}>
        {[3, 4, 5].map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  </Field>
);

export const InputModeField = ({ settings, set, modeDefaults }) => (
  <Field label="Input">
    <Seg
      value={settings.mode}
      onChange={(v) => { set("mode", v); set("multiplier", modeDefaults[v]); }}
      options={[["melodic", "🎻 Melodic"], ["clap", "👏 Clap"]]}
    />
  </Field>
);
