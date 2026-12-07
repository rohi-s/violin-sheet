// Saved songbooks ("booklets"): named, ordered lists of pieces — songs (a
// specific notation version) and exercises — kept per device in localStorage.
// Pure apart from the storage object passed in, so node tests can use a fake.

import { SONGS, FILM_SONGS } from "../data/songs.js";
import { EXERCISES } from "../data/exercises.js";
import { songVersions, findSongBase } from "./sheets.js";

export const SHELF_KEY = "violin-sheet.books.v1";
export const LEGACY_BOOK_KEY = "violin-sheet.book.v1"; // old: an array of song ids

const uid = () => `bk-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export function newBook(title = "My songbook", items = [], now = Date.now()) {
  return { id: uid(), title, sub: "", items, createdAt: now, updatedAt: now };
}

/** Item identity: one song version or one exercise appears once per book. */
export const itemKey = (it) => (it.kind === "exercise" ? `ex:${it.id}` : `song:${it.id}:${it.v || "main"}`);

const cleanItems = (items) => {
  const seen = new Set();
  return (Array.isArray(items) ? items : [])
    .filter((it) => it && typeof it.id === "string" && (it.kind === "song" || it.kind === "exercise"))
    .map((it) => (it.kind === "exercise" ? { kind: "exercise", id: it.id } : { kind: "song", id: it.id, ...(it.v ? { v: it.v } : {}) }))
    .filter((it) => { const k = itemKey(it); if (seen.has(k)) return false; seen.add(k); return true; });
};

/**
 * Read the shelf { current, books: [...] } from storage, migrating the old
 * single book (an array of song ids) into a first named book.
 */
export function loadShelf(storage, { legacyTitle = "My violin book" } = {}) {
  let shelf = null;
  try { shelf = JSON.parse(storage?.getItem(SHELF_KEY) || "null"); } catch { shelf = null; }
  if (shelf && Array.isArray(shelf.books)) {
    const books = shelf.books.filter((b) => b && b.id).map((b) => ({ ...b, title: b.title || "Untitled booklet", sub: b.sub || "", items: cleanItems(b.items) }));
    if (books.length) return { current: books.some((b) => b.id === shelf.current) ? shelf.current : books[0].id, books };
  }
  let legacy = [];
  try { legacy = JSON.parse(storage?.getItem(LEGACY_BOOK_KEY) || "[]") || []; } catch { legacy = []; }
  const first = newBook(legacy.length ? legacyTitle : "My songbook", cleanItems(legacy.map((id) => ({ kind: "song", id }))));
  return { current: first.id, books: [first] };
}

export function saveShelf(storage, shelf) {
  try { storage?.setItem(SHELF_KEY, JSON.stringify(shelf)); } catch { /* storage blocked */ }
  return shelf;
}

/** "My songbook", or "My songbook 2", "3"… if that title is taken on the shelf. */
export function uniqueTitle(shelf, base = "My songbook") {
  const taken = new Set(shelf.books.map((b) => b.title));
  if (!taken.has(base)) return base;
  for (let n = 2; ; n++) if (!taken.has(`${base} ${n}`)) return `${base} ${n}`;
}

export const currentBook = (shelf) => shelf.books.find((b) => b.id === shelf.current) || shelf.books[0];

/** Replace one book (by id) with a patched copy. */
export function patchBook(shelf, id, patch, now = Date.now()) {
  return { ...shelf, books: shelf.books.map((b) => (b.id === id ? { ...b, ...patch, items: patch.items ? cleanItems(patch.items) : b.items, updatedAt: now } : b)) };
}

export function addBook(shelf, book) {
  return { current: book.id, books: [...shelf.books, book] };
}

export function removeBook(shelf, id) {
  const books = shelf.books.filter((b) => b.id !== id);
  if (!books.length) { const b = newBook(); return { current: b.id, books: [b] }; }
  return { current: shelf.current === id ? books[0].id : shelf.current, books };
}

export function duplicateBook(shelf, id) {
  const src = shelf.books.find((b) => b.id === id);
  if (!src) return shelf;
  return addBook(shelf, { ...newBook(`${src.title} (copy)`, src.items.map((x) => ({ ...x }))), sub: src.sub || "" });
}

// ---------------- item list edits ----------------

export const hasItem = (items, it) => items.some((x) => itemKey(x) === itemKey(it));
export const addItem = (items, it) => (hasItem(items, it) ? items : [...items, it]);
export const removeItemAt = (items, i) => items.filter((_, k) => k !== i);
export const toggleItem = (items, it) => (hasItem(items, it) ? items.filter((x) => itemKey(x) !== itemKey(it)) : [...items, it]);

/** Move the item at `from` so it ends up at index `to`. */
export function moveItem(items, from, to) {
  if (from === to || from < 0 || from >= items.length) return items;
  const out = items.slice();
  const [x] = out.splice(from, 1);
  out.splice(Math.max(0, Math.min(out.length, to)), 0, x);
  return out;
}

// ---------------- what can go in a book ----------------

const allSongs = (s) => [...SONGS, ...FILM_SONGS, ...(s.customSongs || [])];

/**
 * Everything printable: each song version that has notation (built-in songs,
 * your edits and versions, your own songs) and each exercise with notation.
 * → [{ key, kind, id, v?, title, version?, category, raag?, taal?, difficulty?, level?, mine }]
 */
export function catalog(s) {
  const out = [];
  for (const song of allSongs(s)) {
    const custom = (s.customSongs || []).some((x) => x.id === song.id);
    const vs = songVersions(song.id, s).filter((v) => v.sections?.length);
    for (const v of vs) {
      out.push({
        key: `song:${song.id}:${v.id}`, kind: "song", id: song.id, v: v.id,
        title: song.title, version: vs.length > 1 || !v.main ? v.name : "", category: song.category || "My songs",
        raag: song.raag || "", taal: v.taal || song.taal || "", difficulty: song.difficulty || 0,
        mine: custom || !v.main || !!s.songEdits?.[song.id],
      });
    }
  }
  for (const ex of EXERCISES) {
    if (!ex.lines?.length) continue;
    out.push({
      key: `ex:${ex.id}`, kind: "exercise", id: ex.id, title: ex.title, category: "Exercise", level: ex.level,
      raag: ex.raag || "", taal: ex.taal || "", difficulty: { beginner: 1, intermediate: 2, advanced: 4, expert: 5 }[ex.level] || 0,
      focus: ex.focus || [], mine: false,
    });
  }
  return out;
}

/**
 * Filter the catalog. f = { q, type: "all"|"songs"|"exercises"|"mine", category, raag, taal, difficulty }
 * (empty values match everything; difficulty = maximum).
 */
export function filterCatalog(list, f = {}) {
  const q = String(f.q || "").trim().toLowerCase();
  return list.filter((e) => {
    if (f.type === "songs" && e.kind !== "song") return false;
    if (f.type === "exercises" && e.kind !== "exercise") return false;
    if (f.type === "mine" && !e.mine) return false;
    if (f.category && e.category !== f.category && e.level !== f.category) return false;
    if (f.raag && e.raag !== f.raag) return false;
    if (f.taal && e.taal !== f.taal) return false;
    if (f.difficulty && (!e.difficulty || e.difficulty > f.difficulty)) return false;
    if (q && !`${e.title} ${e.version || ""} ${e.category} ${e.raag} ${e.taal} ${e.level || ""}`.toLowerCase().includes(q)) return false;
    return true;
  });
}

/** A book item → its song/exercise (null when it no longer exists, e.g. a deleted custom song). */
export function resolveItem(it, s) {
  if (it.kind === "exercise") {
    const ex = EXERCISES.find((e) => e.id === it.id);
    return ex ? { kind: "exercise", ex, title: ex.title } : null;
  }
  const base = findSongBase(it.id, s);
  if (!base) return null;
  const vs = songVersions(it.id, s);
  const v = vs.find((x) => x.id === it.v);
  return { kind: "song", song: base, title: base.title, version: v && (vs.filter((x) => x.sections?.length).length > 1 || !v.main) ? v.name : "", missingVersion: !!it.v && !v };
}
