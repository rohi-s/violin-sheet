// Temporary SSR smoke test entry (deleted after use): renders App and a Report
// with synthesized analysis data to catch runtime render errors without a browser.
import React from "react";
import { renderToString } from "react-dom/server";
import App from "../src/App";
import Report from "../src/components/Report";
import HistoryMode from "../src/components/HistoryMode";
import { scoreOnsets } from "../src/analysis/rhythm";
import { analyzeSur } from "../src/analysis/sur";

export async function run() {
  const appHtml = renderToString(<App />);
  if (!appHtml.includes("Riyaz")) throw new Error("App render missing header");

  // Synthesize a plausible report: 120 BPM onsets with jitter + a pitch track.
  const onsets = [];
  let t = 0.5;
  for (let i = 0; i < 40; i++) { onsets.push(t); t += 0.5 + (Math.random() - 0.5) * 0.06; }
  const rhythm = scoreOnsets(onsets, 120);

  const saHz = 293.66;
  const hop = 0.032;
  const pitchFrames = [];
  const degs = [0, 2, 4, 5, 7, 9, 11, 12];
  for (let tt = 0.5; tt < 20; tt += hop) {
    const k = Math.floor(tt / 2.5) % degs.length;
    if (tt % 2.5 > 2.2) { pitchFrames.push(null); continue; } // breath gaps
    const f = saHz * Math.pow(2, degs[k] / 12 + (Math.random() - 0.5) * 0.03);
    pitchFrames.push({ t: tt, freq: f });
  }
  const sur = analyzeSur(pitchFrames, hop, saHz);

  const report = {
    rhythm, sur, pitchFrames, pitchHopSec: hop,
    durationSec: 21, bpm: 120, saHz, mode: "melodic", onsets, clipName: "test.wav",
  };
  // Attach a sequence check so that section renders too.
  const { checkSequence } = await import("../src/analysis/sequence");
  const { parsePattern } = await import("../src/analysis/exercises");
  report.sequence = checkSequence(sur.notes, parsePattern("S R G m P D N S'"));
  report.exerciseName = "Saral alankar";
  const { findVarjitNotes } = await import("../src/analysis/ragas");
  report.varjit = findVarjitNotes(sur.notes, "bhoopali"); // pentatonic → flags m and N

  const reportHtml = renderToString(<Report report={report} />);
  for (const needle of ["Taal accuracy", "Sur in tune", "swara lattice", "intonation by swara", "Raga check", "Exercise —"]) {
    if (!reportHtml.includes(needle)) throw new Error(`Report render missing: ${needle}`);
  }

  // Empty-clip edge case: no onsets, no voiced frames.
  const empty = {
    rhythm: scoreOnsets([], 120), sur: analyzeSur([], hop, saHz),
    pitchFrames: [], pitchHopSec: hop, durationSec: 5, bpm: 120, saHz, mode: "melodic",
    onsets: [], clipName: "silence.wav",
  };
  renderToString(<Report report={empty} />);

  // History with no localStorage (SSR) must render the empty state.
  const histHtml = renderToString(<HistoryMode />);
  if (!histHtml.includes("No sessions yet")) throw new Error("History empty state missing");

  return "SSR SMOKE PASS";
}
