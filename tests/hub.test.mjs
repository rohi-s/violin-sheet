// Sync hub: HTTP API against a temp folder, plus the client's pure sync planner.
import http from "node:http";
import { mkdtempSync, rmSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHub, cleanMeta, extForMime } from "../server/hub.mjs";
import { planSync } from "../src/sheet/lib/syncPlan.js";

let failures = 0;
const check = (name, cond, detail = "") => {
  console.log(`${cond ? "PASS" : "FAIL"} ${name} ${detail}`);
  if (!cond) failures++;
};

// ---------- pure helpers ----------
check("ext for opus webm", extForMime("audio/webm;codecs=opus") === "webm");
check("ext for jpeg", extForMime("image/jpeg") === "jpg");
check("cleanMeta rejects id mismatch", cleanMeta("a", { id: "b", updatedAt: 1 }) === null);
check("cleanMeta strips tombstone payload", JSON.stringify(cleanMeta("a", { id: "a", updatedAt: 2, deleted: true, thumb: "data:x", notes: "n" })) === JSON.stringify({ id: "a", createdAt: 2, updatedAt: 2, deleted: true }));

// ---------- planner ----------
{
  const L = [
    { id: "only-local", updatedAt: 5 },
    { id: "local-newer", updatedAt: 9 },
    { id: "hub-newer", updatedAt: 3 },
    { id: "same", updatedAt: 4 },
    { id: "deleted-local", updatedAt: 8, deleted: true },
    { id: "local-tomb-only", updatedAt: 8, deleted: true },
    { id: "hub-missing-blob", updatedAt: 4 },
  ];
  const H = [
    { id: "only-hub", updatedAt: 6, hasBlob: true },
    { id: "only-hub-deleted", updatedAt: 6, deleted: true },
    { id: "local-newer", updatedAt: 2, hasBlob: true },
    { id: "hub-newer", updatedAt: 7, hasBlob: true },
    { id: "same", updatedAt: 4, hasBlob: true },
    { id: "deleted-local", updatedAt: 2, hasBlob: true },
    { id: "hub-missing-blob", updatedAt: 4, hasBlob: false },
  ];
  const p = planSync(L, H);
  const ids = (a) => a.map((x) => x.id).sort().join(",");
  check("plan upload", ids(p.upload) === "hub-missing-blob,only-local", ids(p.upload));
  check("plan download", ids(p.download) === "only-hub", ids(p.download));
  check("plan push meta", ids(p.pushMeta) === "deleted-local,local-newer", ids(p.pushMeta));
  check("plan pull meta", ids(p.pullMeta) === "hub-newer", ids(p.pullMeta));
  check("plan pending count", p.pending === 3, String(p.pending));
}

// ---------- HTTP API ----------
const dir = mkdtempSync(join(tmpdir(), "violin-hub-"));
const hub = createHub({ dir });
const server = http.createServer((req, res) => hub.handle(req, res));
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${server.address().port}/api/hub`;
try {
  const info = await (await fetch(`${base}/info`)).json();
  check("info ok + key for loopback", info.ok && info.key === hub.key && info.count === 0);

  const blob = new Uint8Array([1, 2, 3, 4, 5]);
  let r = await fetch(`${base}/media/rec-1/blob`, { method: "PUT", headers: { "content-type": "audio/webm" }, body: blob });
  check("blob upload", r.ok && (await r.json()).size === 5);
  r = await fetch(`${base}/media/rec-1`, { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: "rec-1", kind: "audio", title: "Take", createdAt: 10, updatedAt: 10 }) });
  check("meta upload", r.ok);
  let list = (await (await fetch(`${base}/media`)).json()).items;
  check("list shows item with blob", list.length === 1 && list[0].hasBlob && list[0].title === "Take");
  const got = new Uint8Array(await (await fetch(`${base}/media/rec-1/blob`)).arrayBuffer());
  check("blob round-trip", got.join() === "1,2,3,4,5");

  r = await (await fetch(`${base}/media/rec-1`, { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: "rec-1", title: "Old", createdAt: 10, updatedAt: 5 }) })).json();
  check("stale meta ignored", r.stale === true && r.item.title === "Take");
  r = await (await fetch(`${base}/media/rec-1`, { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: "rec-1", title: "Renamed", createdAt: 10, updatedAt: 20 }) })).json();
  check("newer meta wins", !r.stale && r.item.title === "Renamed");

  r = await fetch(`${base}/media/rec-1`, { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: "rec-1", createdAt: 10, updatedAt: 30, deleted: true }) });
  list = (await (await fetch(`${base}/media`)).json()).items;
  check("tombstone kept, blob removed", list.length === 1 && list[0].deleted && !list[0].hasBlob);
  check("media folder emptied", readdirSync(join(dir, "media")).filter((f) => !f.startsWith(".")).length === 0);
  r = await fetch(`${base}/media/rec-1/blob`, { method: "PUT", headers: { "content-type": "audio/webm" }, body: blob });
  check("deleted item not resurrected by blob", r.status === 409);

  r = await fetch(`${base}/media/..%2Fetc/blob`);
  check("path traversal rejected", r.status === 400 || r.status === 404);
  r = await fetch(`${base}/media/x`, { method: "PUT", headers: { "content-type": "application/json" }, body: "{nope" });
  check("bad json rejected", r.status === 400);
  const pre = await fetch(`${base}/media`, { method: "OPTIONS" });
  check("CORS preflight", pre.status === 204 && pre.headers.get("access-control-allow-headers").includes("x-hub-key"));

  // A second hub instance on the same folder sees the same data (dev server + standalone hub).
  const hub2 = createHub({ dir });
  check("shared folder, same key", hub2.key === hub.key);
} finally {
  server.close();
  rmSync(dir, { recursive: true, force: true });
}

// ---------- non-loopback requires the key ----------
{
  const dir2 = mkdtempSync(join(tmpdir(), "violin-hub-"));
  const h = createHub({ dir: dir2 });
  const call = (headers) => new Promise((resolve) => {
    const res = { headers: {}, statusCode: 0, setHeader(k, v) { this.headers[k] = v; }, end(b) { resolve({ code: this.statusCode, body: b }); }, headersSent: false };
    const req = { url: "/api/hub/media", method: "GET", headers, socket: { remoteAddress: "192.168.1.20" } };
    h.handle(req, res);
  });
  const no = await call({});
  check("LAN without key → 401", no.code === 401);
  const yes = await call({ "x-hub-key": h.key });
  check("LAN with key → 200", yes.code === 200);
  rmSync(dir2, { recursive: true, force: true });
}

// ---------- journey (timeline builder) ----------
{
  const { buildJourney, streakMilestones, firstAndLatestTakes, firstAndLatestPhotos, weekStart } = await import("../src/sheet/lib/journey.js");
  const t = (s) => new Date(s).getTime();
  const sm = streakMilestones(["2026-11-01", "2026-11-02", "2026-11-03", "2026-11-05", "2026-11-06", "2026-11-07", "2026-11-08", "2026-11-09", "2026-11-10", "2026-11-11"]);
  check("streak marks (records only)", sm.map((x) => `${x.day}:${x.n}`).join(",") === "2026-11-03:3,2026-11-11:7", sm.map((x) => `${x.day}:${x.n}`).join(","));
  check("week starts monday", weekStart(t("2026-11-19T10:00")) === "2026-11-16" && weekStart(t("2026-11-16T01:00")) === "2026-11-16");
  const titles = new Map([["ex-a", { title: "Saral", kind: "exercise" }], ["l1", { title: "Bow hold", kind: "lesson" }]]);
  const media = [
    { id: "p1", kind: "photo", createdAt: t("2026-10-02T10:00"), tag: "posture" },
    { id: "r1", kind: "audio", createdAt: t("2026-11-16T09:00"), linkedId: "ex-a" },
    { id: "r2", createdAt: t("2026-11-17T09:00"), linkedId: "ex-a" },
    { id: "p2", kind: "photo", createdAt: t("2026-11-17T10:00"), tag: "posture" },
  ];
  const state = {
    done: { l1: t("2026-11-16T20:00"), unknown: t("2026-11-16T20:00") },
    exLog: { "ex-a": [[t("2026-11-16T09:30"), 60], [t("2026-11-17T09:30"), 72], [t("2026-11-17T09:40"), 66]] },
    practice: { "2026-11-16": 1500, "2026-11-17": 900, "2026-11-10": 30 },
  };
  const j = buildJourney({ media, state, titles, now: t("2026-11-17T12:00"), weeks: 4 });
  check("journey months newest first", j.months.map((m) => m.key).join() === "2026-11,2026-10");
  const nov17 = j.months[0].days[0];
  check("journey day entries", nov17.key === "2026-11-17" && nov17.entries.length === 3 && nov17.practiceSec === 900, `${nov17.key} ${nov17.entries.map((e) => e.type)}`);
  check("bpm rung only when it beats the best", j.months[0].days.flatMap((d) => d.entries).filter((e) => e.type === "bpm").map((e) => e.bpm).join() === "72,60");
  check("unknown done ids skipped", !j.months.flatMap((m) => m.days).flatMap((d) => d.entries).some((e) => e.id === "unknown"));
  check("short practice days ignored", !j.months[0].days.some((d) => d.key === "2026-11-10"));
  check("weeks oldest→newest", j.weeks.length === 4 && j.weeks[3].current && j.weeks[3].sec === 2400, JSON.stringify(j.weeks.map((w) => w.sec)));
  check("stats", j.stats.takes === 2 && j.stats.photos === 2 && j.stats.daysPractised === 2 && j.stats.totalSec === 2430);
  const ft = firstAndLatestTakes(media);
  check("first & latest takes", ft.first.id === "r1" && ft.latest.id === "r2" && ft.count === 2);
  const fp = firstAndLatestPhotos(media);
  check("first & latest photos by tag", fp.first.id === "p1" && fp.latest.id === "p2" && fp.tag === "posture");
}

// ---------- progress sync (pure) ----------
{
  const { stampChanges, toDoc, mergeDocs, applyDoc, practiceTotals, emptyDoc } = await import("../src/sheet/lib/progressSync.js");
  const DEF = { done: {}, exBpm: {}, fav: {}, notes: {}, songEdits: {}, songSa: {}, lastOpened: {}, trainers: {}, settings: { saName: "D4", theme: "auto" },
    routine: {}, routineSteps: [{ id: "warm", text: "Warm-up", min: 5 }], quiz: { answered: 0 }, customSongs: [], exLog: {}, practiceDev: {}, _clock: {}, resetAt: 0 };
  const edit = (st, patch, now) => ({ ...st, ...patch, _clock: stampChanges(st, { ...st, ...patch }, st._clock, now) });
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  // stamping touches only what changed
  const c1 = stampChanges(DEF, { ...DEF, done: { l1: 5 } }, {}, 100);
  check("stamp: only the changed entry", eq(Object.keys(c1), ["done/l1"]) && c1["done/l1"] === 100);
  const c2 = stampChanges(DEF, { ...DEF, routine: { "2026-11-18": { warm: true } }, customSongs: [{ id: "c1", title: "Mine" }] }, {}, 100);
  check("stamp: routine step + custom song", eq(Object.keys(c2).sort(), ["customSongs/c1", "routine/2026-11-18/warm"]));
  const c3 = stampChanges({ ...DEF, done: { l1: 5 } }, DEF, { "done/l1": 100 }, 50);
  check("stamp: deletion stamped, clock never goes backwards", c3["done/l1"] === 101);

  // two devices edit, the hub merges in either order
  let A = edit(DEF, { done: { l1: 10, l2: 11 }, exBpm: { ex1: 72 } }, 1000);
  let B = edit(DEF, { done: { l3: 12 }, exBpm: { ex1: 80 }, settings: { ...DEF.settings, saName: "C4" } }, 2000);
  A = edit(A, { done: { l2: 11 } }, 3000); // A un-ticks l1 after B's edits
  const ab = mergeDocs(toDoc(A), toDoc(B));
  const ba = mergeDocs(toDoc(B), toDoc(A));
  check("merge is order-independent", eq(ab, ba));
  const m = applyDoc(DEF, ab, DEF);
  check("merge: un-tick travels, other ticks kept", eq(Object.keys(m.done).sort(), ["l2", "l3"]), JSON.stringify(m.done));
  check("merge: newer BPM wins", m.exBpm.ex1 === 80);
  check("merge: settings change travels", m.settings.saName === "C4" && m.settings.theme === "auto");

  // pre-sync data (no clocks) on both sides: union, nothing lost
  const legacy = mergeDocs(toDoc({ ...DEF, done: { a: 1 } }), toDoc({ ...DEF, done: { b: 2 } }));
  check("merge: data from before sync is combined", eq(Object.keys(applyDoc(DEF, legacy, DEF).done).sort(), ["a", "b"]));

  // logs and per-device practice counters
  const pa = { ...DEF, exLog: { ex1: [[10, 60], [20, 72]] }, practiceDev: { phone: { "2026-11-18": [600, 50] } } };
  const pb = { ...DEF, exLog: { ex1: [[20, 72], [30, 84]] }, practiceDev: { phone: { "2026-11-18": [300, 40] }, laptop: { "2026-11-18": [900, 60] } } };
  const pm = mergeDocs(toDoc(pa), toDoc(pb));
  check("merge: BPM log union, no duplicates", eq(pm.exLog.ex1, [[10, 60], [20, 72], [30, 84]]));
  check("merge: practice per device keeps the larger count", pm.practice.phone["2026-11-18"][0] === 600);
  check("merge: practice totals add devices", practiceTotals(pm.practice)["2026-11-18"] === 1500);

  // reset on one device wipes everywhere, but keeps settings and later work
  const before = edit({ ...DEF, practiceDev: { laptop: { d1: [500, 100] } }, exLog: { ex1: [[100, 60]] } }, { done: { old: 1 }, settings: { ...DEF.settings, saName: "E4" } }, 100);
  const resetter = { ...DEF, settings: before.settings, _clock: stampChanges(before, { ...DEF, settings: before.settings }, before._clock, 500), resetAt: 500 };
  const later = edit(DEF, { done: { fresh: 1 } }, 700);
  const rm = applyDoc(DEF, mergeDocs(mergeDocs(toDoc(before), toDoc(resetter)), toDoc(later)), DEF);
  check("reset: old progress dropped everywhere", !rm.done.old && !rm.exLog.ex1 && !rm.practiceDev.laptop, JSON.stringify(rm.done));
  check("reset: newer work and settings survive", rm.done.fresh === 1 && rm.settings.saName === "E4");

  // round trip: applying a state's own document changes nothing synced
  const rt = applyDoc(DEF, toDoc(m), DEF);
  check("round trip keeps synced fields", eq(rt.done, m.done) && eq(rt.exBpm, m.exBpm) && eq(rt.settings, m.settings) && eq(rt.routineSteps, m.routineSteps));
  check("empty doc merges to empty", eq(mergeDocs(emptyDoc(), emptyDoc()).entries, {}));
}

// ---------- progress over HTTP ----------
{
  const dir3 = mkdtempSync(join(tmpdir(), "violin-hub-"));
  const h = createHub({ dir: dir3 });
  const srv = http.createServer((req, res) => h.handle(req, res));
  await new Promise((r) => srv.listen(0, "127.0.0.1", r));
  const b = `http://127.0.0.1:${srv.address().port}/api/hub`;
  const put = (doc) => fetch(`${b}/progress`, { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ doc }) }).then((r) => r.json());
  const docA = { v: 1, resetAt: 0, clock: { "done/l1": 10 }, entries: { "done/l1": 10 }, exLog: {}, practice: { phone: { d: [60, 10] } } };
  const docB = { v: 1, resetAt: 0, clock: { "done/l2": 20 }, entries: { "done/l2": 20 }, exLog: {}, practice: { laptop: { d: [120, 20] } } };
  await put(docA);
  const r2 = await put(docB);
  check("progress PUT returns the merge", r2.ok && r2.doc.entries["done/l1"] === 10 && r2.doc.entries["done/l2"] === 20);
  const g = await (await fetch(`${b}/progress`)).json();
  check("progress persisted", g.doc.practice.phone.d[0] === 60 && g.doc.practice.laptop.d[0] === 120);
  const bad = await fetch(`${b}/progress`, { method: "PUT", headers: { "content-type": "application/json" }, body: "{}" });
  check("progress PUT without doc rejected", bad.status === 400);
  srv.close();
  rmSync(dir3, { recursive: true, force: true });
}

if (failures) { console.error(`\n${failures} HUB FAILURE(S)`); process.exit(1); }
console.log("\nHUB ALL PASS");
