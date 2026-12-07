// Renders every Violin Sheet page server-side to catch runtime render errors.
import React from "react";
import { renderToString } from "react-dom/server";
import SheetApp, { preloadAllPages } from "../src/sheet/SheetApp.jsx";
import { PracticeDock } from "../src/sheet/components/Dock.jsx";
import Today from "../src/sheet/components/Today.jsx";
import Onboarding from "../src/sheet/components/Onboarding.jsx";
import { PathPage, LessonPage, ChapterPage } from "../src/sheet/components/Path.jsx";
import { ExercisesPage, ExercisePage } from "../src/sheet/components/Exercises.jsx";
import { SongsPage, SongPage, SongEditorPage } from "../src/sheet/components/Songs.jsx";
import { LibraryPage } from "../src/sheet/components/Library.jsx";
import { ToolsPage } from "../src/sheet/components/Tools.jsx";
import { SettingsSheet } from "../src/sheet/components/Settings.jsx";
import { SearchPanel } from "../src/sheet/components/Search.jsx";
import { ALL_LESSONS, AWAY_LESSONS } from "../src/sheet/data/lessons.js";
import { EXERCISES } from "../src/sheet/data/exercises.js";
import { SONGS, FILM_SONGS } from "../src/sheet/data/songs.js";
import { COURSE } from "../src/sheet/data/course.js";
import { TRAINERS, TrainerPage } from "../src/sheet/components/Trainers.jsx";
import { VISUALS, VisualPage } from "../src/sheet/components/Visual.jsx";
import { PrintPage } from "../src/sheet/components/Print.jsx";
import { MicLendPage, ViolinAnswer, LiveTuner, ResultLine } from "../src/sheet/components/Listen.jsx";

const fakeL = { status: "live", subscribe: () => () => {}, recent: () => [] };
// Print / booklet fixtures: stored print options and a saved songbook (song versions + an exercise).
const OPTS = "violin-sheet.print.v1";
const SHELF = "violin-sheet.books.v1";
const BOOKS = { current: "bk-ssr", books: [{ id: "bk-ssr", title: "SSR songbook", sub: "", items: [
  { kind: "song", id: "song-twinkle", v: "main" }, { kind: "song", id: "song-yaman-teentaal" }, { kind: "exercise", id: "ex-saral" },
  { kind: "song", id: "song-gone" }, { kind: "song", id: "song-mary", v: "ver-gone" },
] }] };
// Render a page with remembered answer modes (usePref reads localStorage at mount).
function withPrefs(prefs, el) {
  return { prefs, el };
}

export async function run() {
  // SheetApp loads its pages lazily: the first render of a cold app is the
  // loading skeleton; once the chunks are in, it renders the real page.
  const failed = [];
  const cold = renderToString(<SheetApp />);
  if (!cold.includes("page-skel")) failed.push("app (cold): expected the loading skeleton while the page chunk loads");
  await preloadAllPages();
  const pages = [
    ["app", <SheetApp />],
    ["dock", <PracticeDock onHide={() => {}} onSync={() => {}} />],
    ["onboarding", <Onboarding onClose={() => {}} />],
    ["today", <Today />],
    ["path", <PathPage />], ["path/read", <PathPage track="read" />], ["path/resources", <PathPage track="resources" />], ["path/away", <PathPage track="away" />],
    ...[...ALL_LESSONS, ...AWAY_LESSONS].map((l) => [`lesson/${l.id}`, <LessonPage id={l.id} />]),
    ...COURSE.map((c) => [`read/${c.id}`, <ChapterPage id={c.id} />]),
    ...TRAINERS.map((t) => [`train/${t.id}`, <TrainerPage id={t.id} />]),
    ...VISUALS.map((v) => [`visual/${v.id}`, <VisualPage id={v.id} />]),
    ["exercises", <ExercisesPage />],
    ...EXERCISES.map((e) => [`exercise/${e.id}`, <ExercisePage id={e.id} />]),
    ["songs", <SongsPage />],
    ...[...SONGS, ...FILM_SONGS].map((s) => [`song/${s.id}`, <SongPage id={s.id} />]),
    ["song-new", <SongEditorPage />], ["song-edit/twinkle", <SongEditorPage id="song-twinkle" />],
    ["library", <LibraryPage />], ["library/takes", <LibraryPage view="takes" />], ["library/photos", <LibraryPage view="photos" />],
    ...["metronome", "tanpura", "tuning", "fingerboard", "taals", "raags", "glossary"].map((t) => [`tools/${t}`, <ToolsPage tool={t} />]),
    ["print", <PrintPage />], ["print/song", <PrintPage kind="song" id="song-twinkle" />], ["print/song-raag", <PrintPage kind="song" id="song-yaman-teentaal" sub="main" />],
    ["print/exercise", <PrintPage kind="exercise" id="ex-saral" />], ["print/blank", <PrintPage kind="blank" />], ["print/blank/staff", <PrintPage kind="blank" id="staff" />],
    ["print/log", <PrintPage kind="log" />], ["print/book", <PrintPage kind="book" />],
    ["print/book (saved)", withPrefs({ [SHELF]: BOOKS }, <PrintPage kind="book" id="bk-ssr" />)],
    ["print (with songbooks)", withPrefs({ [SHELF]: BOOKS }, <PrintPage />)],
    ["print/song (booklet)", withPrefs({ [OPTS]: { layout: "booklet" } }, <PrintPage kind="song" id="song-twinkle" />)],
    ["print/song-raag (booklet)", withPrefs({ [OPTS]: { layout: "booklet", bkStyle: "modern", versions: "all", bkRight: true, bkBack: "info", bkPad: "grid", bkView: "sheets", bkSheet: "Legal" } }, <PrintPage kind="song" id="song-yaman-teentaal" sub="main" />)],
    ["print/exercise (booklet)", withPrefs({ [OPTS]: { layout: "booklet", bkStyle: "minimal", bkInside: "notes", bkPad: "staff", bkOut: "backs", bkSheet: "Letter" } }, <PrintPage kind="exercise" id="ex-saral" />)],
    ["print/blank (booklet)", withPrefs({ [OPTS]: { layout: "booklet", bkSheets: 3 } }, <PrintPage kind="blank" />)],
    ["print/blank/staff (booklet)", withPrefs({ [OPTS]: { layout: "booklet", bkStyle: "none", bkOut: "fronts" } }, <PrintPage kind="blank" id="staff" />)],
    ["print/log (booklet)", withPrefs({ [OPTS]: { layout: "booklet", bkSheet: "A3" } }, <PrintPage kind="log" />)],
    ["print/book (booklet)", withPrefs({ [SHELF]: BOOKS, [OPTS]: { layout: "booklet", bkEach: "right", bkBack: "notes", bkCreep: 0.2 } }, <PrintPage kind="book" id="bk-ssr" />)],
    ["print/book flow (booklet)", withPrefs({ [SHELF]: BOOKS, [OPTS]: { layout: "booklet", bkEach: "flow", bkInsideBook: "contents" } }, <PrintPage kind="book" id="bk-ssr" />)],
    ["song-version-new", <SongEditorPage id="song-twinkle" versionId="new" />],
    ["settings", <SettingsSheet open onClose={() => {}} />],
    ["search", <SearchPanel onClose={() => {}} />],
    ["mic", <MicLendPage />],
    ["violin-answer/single", <ViolinAnswer L={fakeL} source="device" targets={[62]} name={String} />],
    ["violin-answer/seq", <ViolinAnswer L={fakeL} source="phone" targets={[62, 64, 66]} name={String} />],
    ["violin-answer/self", <ViolinAnswer L={fakeL} source="self" targets={[62]} name={String} />],
    ["violin-answer/waiting", <ViolinAnswer L={{ ...fakeL, status: "waiting" }} source="phone" targets={[62]} name={String} />],
    ["violin-result/note", <ResultLine res={{ ok: true, note: { ok: true, cents: 12, heard: 62, octaveOff: false } }} targets={[62]} name={String} />],
    ["violin-result/seq", <ResultLine res={{ ok: false, played: [62, 65], seq: { ok: false, right: 1, total: 2, extra: 0, perTarget: [{ ok: true, played: 62, cents: 3 }, { ok: false, played: 65 }] } }} targets={[62, 64]} name={String} interval />],
    ["tuner", <LiveTuner L={fakeL} saMidi={62} />],
    ...["board", "violin"].flatMap((m) => [
      [`train/swara (${m})`, withPrefs({ "violin-sheet.pref.ans.swara": m }, <TrainerPage id="swara" />)],
      [`train/intervals (${m})`, withPrefs({ "violin-sheet.pref.ans.intervals": m }, <TrainerPage id="intervals" />)],
      [`train/notes (${m})`, withPrefs({ "violin-sheet.pref.ans.notes": m }, <TrainerPage id="notes" />)],
    ]),
    ["song-new (western)", withPrefs({ "violin-sheet.pref.noteEntry": "western" }, <SongEditorPage />)],
    ["train/sight (mic)", withPrefs({ "violin-sheet.pref.sight.mic": "true" }, <TrainerPage id="sight" />)],
  ];
  for (const [name, page] of pages) {
    const { prefs, el } = page?.el ? page : { prefs: null, el: page };
    const saved = globalThis.localStorage;
    if (prefs) {
      const vals = Object.fromEntries(Object.entries(prefs).map(([k, v]) => [k, (typeof v === "string" && v !== "true") || (v && typeof v === "object") ? JSON.stringify(v) : String(v)]));
      globalThis.localStorage = { getItem: (k) => vals[k] ?? null, setItem() {}, removeItem() {} };
    }
    try {
      const html = renderToString(el);
      if (html.length < 50) failed.push(`${name}: suspiciously empty`);
      if (/Notation error/.test(html)) failed.push(`${name}: notation error rendered`);
      if (/\((violin|mic)\)$/.test(name) && !html.includes("Listen with")) failed.push(`${name}: the 🎻 answer mode didn't render its mic picker`);
      if (name === "app" && !html.includes("today-page")) failed.push("app: the shell didn't render the Today page");
      if (/\(booklet\)$/.test(name) && !(html.includes("bk-side") && html.includes("bk-measure"))) failed.push(`${name}: the booklet layout didn't render its sheets`);
    } catch (e) {
      failed.push(`${name}: ${e.message}`);
    } finally {
      if (prefs) globalThis.localStorage = saved;
    }
  }
  if (failed.length) throw new Error(`SSR failures:\n${failed.join("\n")}`);
  return `SHEET SSR PASS (${pages.length} pages)`;
}
