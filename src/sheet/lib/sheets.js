// Sheets: a song and its notation versions (several notations under one name),
// the editable text format, and the shareable sheet file. Pure — no React.
//
// Text format (the editor and "copy as text"):
//   # Section name        starts a section
//   S R G m | P - - -     a notation line (one avartan / phrase)
//   > ja - ne kya         lyrics for the line above: one syllable per beat, "_" = empty beat
//
// A notation written in Western notes (lib/westernInput.js) is stored as its
// sargam like any other, plus the source on the first section:
//   sections[0].western = { text, key, time, sa }
// so it rides along through versions, sync and sheet files and re-opens in
// Western mode. Editing in sargam drops it (fromText builds fresh sections).

import { SONGS, FILM_SONGS } from "../data/songs.js";

export function toText(sections) {
  return (sections || []).map((sec) => {
    const body = sec.lines.map((l, i) => (sec.lyrics?.[i] ? `${l}\n> ${sec.lyrics[i]}` : l)).join("\n");
    return `# ${sec.name || "Melody"}\n${body}`;
  }).join("\n\n");
}

export function fromText(text) {
  const out = [];
  for (const raw of String(text || "").split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith("#")) { out.push({ name: line.replace(/^#+\s*/, ""), lines: [], lyrics: [] }); continue; }
    if (!out.length) out.push({ name: "Melody", lines: [], lyrics: [] });
    const sec = out[out.length - 1];
    if (line.startsWith(">")) {
      if (sec.lines.length) sec.lyrics[sec.lines.length - 1] = line.replace(/^>\s*/, "");
      continue;
    }
    sec.lines.push(line);
  }
  return out.filter((s) => s.lines.length).map((s) => (s.lyrics.some(Boolean)
    ? { name: s.name, lines: s.lines, lyrics: s.lines.map((_, i) => s.lyrics[i] || "") }
    : { name: s.name, lines: s.lines }));
}

const builtIns = () => [...SONGS, ...FILM_SONGS];
export const findSongBase = (id, s) => builtIns().find((x) => x.id === id) || (s.customSongs || []).find((x) => x.id === id) || null;

/** All notations of a song: the main one (original / your edit / a custom song's own) + saved versions. */
export function songVersions(id, s) {
  const base = findSongBase(id, s);
  if (!base) return [];
  const custom = !!(s.customSongs || []).find((x) => x.id === id);
  const edited = s.songEdits?.[id];
  const main = { id: "main", main: true, name: custom ? "Main" : edited ? "My notation" : "Original", sections: edited || base.sections || [] };
  const extra = Object.values(s.songVersions || {}).filter((v) => v.songId === id).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  return [main, ...extra];
}

/** Default version to show: main if it has notation, else the first one that does. */
export function defaultVersionId(id, s) {
  const vs = songVersions(id, s);
  return (vs.find((v) => v.sections?.length) || vs[0])?.id || "main";
}

export function resolveSong(id, s, versionId) {
  const base = findSongBase(id, s);
  if (!base) return null;
  const versions = songVersions(id, s);
  const v = versions.find((x) => x.id === versionId) || versions.find((x) => x.id === defaultVersionId(id, s)) || versions[0];
  const western = v.sections?.[0]?.western || null;
  const wMeter = western ? Number(String(western.time || "").split("/")[0]) || null : null;
  return {
    ...base,
    custom: !!(s.customSongs || []).find((x) => x.id === id),
    edited: !!s.songEdits?.[id],
    versions,
    version: v,
    versionId: v.id,
    sections: v.sections || [],
    taal: v.taal || base.taal,
    bpm: v.bpm || base.bpm,
    sa: s.songSa?.[id] || v.sa || base.sa || s.settings?.saName || "D4",
    meter: wMeter || v.meter || base.meter,
    western,
  };
}

export const newVersionId = () => `ver-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

const META_KEYS = ["title", "composer", "category", "raag", "taal", "meter", "bpm", "sa", "key", "difficulty", "about"];

/** A shareable sheet file for one song with all of its versions. */
export function sheetFile(song) {
  const meta = Object.fromEntries(META_KEYS.filter((k) => song[k] !== undefined && song[k] !== null && song[k] !== "").map((k) => [k, song[k]]));
  return {
    app: "violin-sheet", kind: "sheet", version: 1, exportedAt: new Date().toISOString(),
    song: meta,
    versions: song.versions.filter((v) => v.sections?.length).map((v) => ({ name: v.name, sections: v.sections, ...(v.sa ? { sa: v.sa } : {}), ...(v.bpm ? { bpm: v.bpm } : {}), ...(v.taal ? { taal: v.taal } : {}) })),
  };
}

/** Validate an imported sheet file; returns { song, versions } or throws. */
export function readSheetFile(json) {
  const f = typeof json === "string" ? JSON.parse(json) : json;
  if (!f || f.app !== "violin-sheet" || f.kind !== "sheet" || !f.song?.title) throw new Error("Not a Violin Sheet sheet file");
  const versions = (f.versions || []).filter((v) => Array.isArray(v.sections) && v.sections.every((sec) => Array.isArray(sec.lines)));
  if (!versions.length) throw new Error("The file has no notation");
  return { song: f.song, versions };
}

/** Plain-text copy of a song (one version), for messages and notes. */
export function sheetText(song, version = song.version) {
  const info = [song.raag && `Raag ${song.raag}`, song.taal, song.bpm && `${song.bpm} BPM`, song.sa && `Sa = ${song.sa.replace(/\d/, "")}`].filter(Boolean).join(" · ");
  return `${song.title}${version && !version.main ? ` — ${version.name}` : ""}\n${info}\n\n${toText(version?.sections || song.sections)}\n`;
}
