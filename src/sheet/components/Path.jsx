import React, { useMemo, useState } from "react";
import "../styles/lesson.css";
import { useStore, setDone, setNote, touch, recordQuiz, setSetting } from "../lib/store.js";
import { go, goBack, useFrom } from "../lib/session.js";
import { useRecordContext, openRecorder } from "../lib/recordCtx.js";
import { useRecordings } from "../lib/recordings.js";
import { swaraToWestern, SWARA_NAMES, SWARA_LONG } from "../lib/notation.js";
import { PATH, ALL_LESSONS, AWAY_LESSONS, NO_VIOLIN_LESSONS, lessonById, readyKey, lessonTools, lessonSongs, currentLesson } from "../data/lessons.js";
import { exerciseById } from "../data/exercises.js";
import { allBuiltInSongs } from "../data/songs.js";
import { raagById } from "../data/reference.js";
import { TAALS } from "../../audio/taals.js";
import { COURSE, COURSE_LINKS, STAGES, courseByStage } from "../data/course.js";
import { RESOURCE_GROUPS } from "../data/resources.js";
import { Icon, Ring, Bar, Check, PageHead, LinkList, Seg, Tag, Difficulty, NotFound, confetti, toast } from "./ui.jsx";
import { Staff, StaffDemo } from "./Staff.jsx";
import { ExerciseMini } from "./Exercises.jsx";
import { TRAINERS, NoteReader, TrainerCards, NOTE_SETS } from "./Trainers.jsx";
import { VisualCarousel, WatchCard, visualById } from "./Visual.jsx";
import { TOOL_TABS } from "./Tools.jsx";
import { lessonReadiness, evalCheck } from "../lib/readiness.js";
import { moreForToday, practiceLoop } from "../lib/moreToday.js";
import { startLoop } from "../lib/routineRun.js";
import { WHY } from "../data/why.js";
import { lessonExtras, isExtraChapter } from "../data/extras.js";
import { useHinglish } from "../lib/useHinglish.js";
import { lessonInHinglish, chapterInHinglish } from "../lib/hinglish.js";
import { AnnotatedStaff, NoteValueChart, NoteAnatomy, StaffMap, SymbolGrid, CompareTable, FingerboardChart, CircleOfFifths, rich } from "./ReadKit.jsx";

// ---------------- interactive violin diagram ----------------
const PARTS = [
  { id: "scroll", label: "Scroll", x: 100, y: 26, side: "r", text: "The carved spiral at the top — decorative, and a safe place to hold the violin." },
  { id: "pegs", label: "Pegs", x: 89, y: 52, side: "l", text: "Turn to make big tuning changes; push in gently while turning so they don't slip." },
  { id: "nut", label: "Nut", x: 100, y: 66, side: "r", text: "The small ridge that lifts the strings at the top of the fingerboard." },
  { id: "fingerboard", label: "Fingerboard", x: 100, y: 160, side: "l", text: "Ebony board under the strings. No frets — your ear decides where each note is." },
  { id: "fholes", label: "F-holes", x: 129, y: 262, side: "r", text: "Let the sound out of the body. The sound post stands inside near the right f-hole." },
  { id: "bridge", label: "Bridge", x: 100, y: 270, side: "l", text: "Carries string vibration into the body. Must stand upright, feet flat — never glued." },
  { id: "tailpiece", label: "Fine tuners", x: 100, y: 322, side: "r", text: "Small screws on the tailpiece for tiny tuning adjustments." },
  { id: "chinrest", label: "Chinrest", x: 74, y: 347, side: "l", text: "Where your jaw rests. Pick one that lets your head relax onto the violin." },
];

function ViolinDiagram() {
  const [sel, setSel] = useState("bridge");
  const part = PARTS.find((p) => p.id === sel);
  return (
    <div className="card flat" style={{ padding: 12 }}>
      <svg viewBox="0 0 260 380" style={{ width: "100%", maxHeight: 420 }}>
        <defs>
          <linearGradient id="vbody" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0" stopColor="#d97706" /><stop offset="0.55" stopColor="#b45309" /><stop offset="1" stopColor="#7c2d12" />
          </linearGradient>
          <radialGradient id="vshine" cx="0.35" cy="0.3" r="0.6"><stop offset="0" stopColor="#fff" stopOpacity="0.28" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
        </defs>
        <g transform="translate(30,0)">
          <path d="M100,128 C142,128 160,150 160,178 C160,201 141,206 139,222 C137,238 167,248 167,291 C167,337 136,357 100,357 C64,357 33,337 33,291 C33,248 63,238 61,222 C59,206 40,201 40,178 C40,150 58,128 100,128 Z"
            fill="url(#vbody)" stroke="#431407" strokeWidth="2" />
          <path d="M100,128 C142,128 160,150 160,178 C160,201 141,206 139,222 C137,238 167,248 167,291 C167,337 136,357 100,357 C64,357 33,337 33,291 C33,248 63,238 61,222 C59,206 40,201 40,178 C40,150 58,128 100,128 Z" fill="url(#vshine)" />
          <rect x="91" y="38" width="18" height="96" rx="4" fill="#92400e" stroke="#431407" />
          <circle cx="100" cy="26" r="13" fill="#92400e" stroke="#431407" strokeWidth="2" />
          <path d="M100,17 a7,7 0 1,1 -6,10" fill="none" stroke="#431407" strokeWidth="2" />
          {[44, 54].map((py) => <g key={py}><rect x="80" y={py} width="11" height="5" rx="2" fill="#1c1917" /><rect x="109" y={py + 4} width="11" height="5" rx="2" fill="#1c1917" /></g>)}
          <path d="M94,64 L106,64 L112,250 L88,250 Z" fill="#1c1917" />
          <rect x="93" y="64" width="14" height="3" fill="#f5f5f4" />
          <path d="M71,240 c-6,10 6,16 0,30 c-5,10 4,18 0,26" fill="none" stroke="#1c1917" strokeWidth="3" strokeLinecap="round" />
          <path d="M129,240 c6,10 -6,16 0,30 c5,10 -4,18 0,26" fill="none" stroke="#1c1917" strokeWidth="3" strokeLinecap="round" />
          <rect x="80" y="266" width="40" height="6" rx="2" fill="#fde68a" stroke="#92400e" />
          <path d="M91,312 L109,312 L105,350 L95,350 Z" fill="#1c1917" />
          {[94, 98.5, 101.5, 106].map((sx) => <circle key={sx} cx={sx} cy={318} r="1.6" fill="#d6d3d1" />)}
          <ellipse cx="74" cy="345" rx="19" ry="9" fill="#1c1917" />
          {[97, 99, 101, 103].map((sx, i) => <line key={i} x1={sx} y1={66} x2={94 + i * 4} y2={314} stroke="#e7e5e4" strokeWidth="0.8" />)}
        </g>
        {PARTS.map((p) => {
          const ax = p.x + 30;
          const lx = p.side === "l" ? 6 : 254;
          const on = p.id === sel;
          return (
            <g key={p.id} className="vd-part" onClick={() => setSel(p.id)}>
              <line x1={ax} y1={p.y} x2={p.side === "l" ? 64 : 196} y2={p.y} stroke={on ? "var(--accent)" : "var(--muted)"} strokeWidth={on ? 1.6 : 1} strokeDasharray={on ? "" : "3 3"} />
              <circle cx={ax} cy={p.y} r={on ? 4.5 : 3.5} fill={on ? "var(--accent)" : "var(--ink-2)"} />
              <text x={lx} y={p.y + 4} textAnchor={p.side === "l" ? "start" : "end"} className={`vd-label ${on ? "vd-hot" : ""}`}>{p.label}</text>
            </g>
          );
        })}
      </svg>
      <div key={sel} className="callout tip pop" style={{ marginTop: 6 }}><strong>{part.label}. </strong>{part.text}</div>
    </div>
  );
}

// ---------------- "ready to move on when…" ----------------
const pct = (a, b) => (b ? Math.round((100 * a) / b) : 0);
const SONG_MAP = new Map(allBuiltInSongs().map((x) => [x.id, x]));
const VISUAL_DONE = (id) => `vis-${id}`; // same key Visual.jsx stores when a visual lesson is marked understood
const TOOL_META = Object.fromEntries(TOOL_TABS.map(([id, icon, label]) => [id, { icon, label }]));
/** A tool's icon + name, for buttons and chips. */
const ToolLabel = ({ id, text }) => {
  const t = TOOL_META[id];
  return t ? <><Icon name={t.icon} size={15} />{text || t.label}</> : (text || id);
};

export { lessonReadiness, evalCheck };

// ---------------- English / Hinglish, Why, Core / Extra ----------------
const WORDS = {
  en: {
    whyLesson: "Why learn this?", whyChapter: "Why read this?",
    legend: <>Everything without a tag is <b>Core</b>: what you need to play. <b>Extra</b> goes deeper. Do it when you're curious, skip it if you'd rather play. Extras don't count toward Ready.</>,
    extraChapter: <><b>Theory.</b> Good to know, not needed to play. Skip it for now if you'd rather play, and come back when a piece needs it.</>,
    stepsSub: "in practice order", mistakes: "Common mistakes",
    ready: "Ready to move on when…", extraHead: "Extra · doesn't count",
    readyFoot: "Tick a statement when it's true for you; tracked checks fill in as you practise. Nothing is locked — move on whenever you like.",
    allSet: "All set.", readyFor: (t) => <>You're ready for “{t}”.</>, endTrack: "That's the end of this track.",
    checkYourself: "Check yourself", videos: "Videos",
    moreHead: "Done for today — what else?",
    moreIntro: <>Today already counts here. Playing more still helps, it just won't add a day. To keep going, run the practice loop:</>,
    loopHead: "Practice loop", loopStart: (n, m) => `Start the loop · ${n} rounds, ~${m} min`,
    loopText: <>Rounds of about 4 minutes that go on until you stop. This lesson's exercise comes back every other round with a <b>new thing to listen for</b> (lower half, upper half, eyes closed, soft, strong, recorded…). In between: a piece, an older drill and the next lesson's exercise. Press <b>Next round</b> on the bar at the top when the time's up.</>,
    loopPeek: (n) => `What's in it · ${n} rounds`, pickOne: "Or pick one thing:",
    loopAny: "Practice loop", loopAnySub: "keep going round this lesson — a new focus every round",
  },
  hi: {
    whyLesson: "Yeh kyun seekhein?", whyChapter: "Yeh kyun padhein?",
    legend: <>Jin cheezon pe koi tag nahi hai, woh <b>Core</b> hain: bajane ke liye zaroori. <b>Extra</b> wali cheezein gehri samajh ke liye hain. Mann ho to karo, warna skip karke bajao. Extra, Ready ki ginti mein nahi aate.</>,
    extraChapter: <><b>Theory.</b> Jaanna accha hai, par bajane ke liye zaroori nahi. Abhi bajana hai to skip kar do, aur jab koi piece maange tab wapas aa jaana.</>,
    stepsSub: "isi order mein", mistakes: "Aam galtiyan",
    ready: "Aage badho jab…", extraHead: "Extra · ginti mein nahi",
    readyFoot: "Jo baat tumhare liye sach ho, use tick karo; tracked checks practice ke saath apne aap bharte hain. Kuch bhi lock nahi hai — jab mann ho, aage badho.",
    allSet: "Sab ho gaya.", readyFor: (t) => <>Ab tum “{t}” ke liye ready ho.</>, endTrack: "Yeh track yahin khatam hota hai.",
    checkYourself: "Khud ko check karo", videos: "Videos",
    moreHead: "Aaj ka ho gaya — ab aur kya?",
    moreIntro: <>Aaj ka din yahan gin liya gaya. Aur bajane se fayda hai, bas din nahi badhega. Bajate rehna hai to practice loop chalao:</>,
    loopHead: "Practice loop", loopStart: (n, m) => `Loop shuru karo · ${n} round, ~${m} min`,
    loopText: <>Lagbhag 4 minute ke round, jab tak tum rukna na chaho. Is lesson ki exercise har doosre round mein aati hai, har baar <b>sunne ke liye ek nayi cheez</b> ke saath (neeche ka aadha bow, upar ka aadha, aankhein band, dheema, zor se, record…). Beech mein: ek piece, ek purani drill aur agle lesson ki exercise. Time poora ho to upar wali patti pe <b>Agla round</b> dabao.</>,
    loopPeek: (n) => `Ismein kya hai · ${n} round`, pickOne: "Ya koi ek cheez chuno:",
    loopAny: "Practice loop", loopAnySub: "is lesson pe bajate raho — har round ek naya focus",
  },
};

const ExtraTag = () => <Tag title="Extra: deeper understanding, not needed to play">Extra</Tag>;

/** English | Hinglish for lessons and Read-music chapters (settings.lang, synced). */
function LangToggle({ lang }) {
  return (
    <div className="seg lang-toggle" role="group" aria-label="Language for lessons">
      {[["en", "English"], ["hi", "Hinglish"]].map(([v, label]) => (
        <button key={v} type="button" className={lang === v ? "on" : ""} aria-pressed={lang === v} onClick={() => setSetting("lang", v)}>{label}</button>
      ))}
    </div>
  );
}

function WhyCard({ title, text, children }) {
  if (!text && !children) return null;
  return (
    <div className="card why-card">
      <div className="card-title"><Icon name="compass" size={18} /><h3 className="h3">{title}</h3></div>
      {text && <p className="why-text">{rich(text)}</p>}
      {children}
    </div>
  );
}

function ReadyItem({ it }) {
  if (it.kind === "manual") {
    return (
      <button type="button" role="checkbox" aria-checked={it.met} className={`ready-item ${it.met ? "met" : ""}`}
        onClick={(e) => {
          if (!it.met) { const r = e.currentTarget.getBoundingClientRect(); confetti(r.left + 20, r.top + r.height / 2, 12); }
          setDone(it.key);
        }}>
        <span className="ready-box"><Icon name="check" size={14} stroke={3} /></span>
        <span className="ready-body"><span className="ready-text">{it.text}</span></span>
      </button>
    );
  }
  return (
    <button type="button" className={`ready-item auto ${it.met ? "met" : ""}`} onClick={() => (it.action ? it.action() : go(it.to))}>
      <span className="ready-box auto" style={{ "--p": Math.max(0, Math.min(1, it.progress || 0)) }}><Icon name="check" size={14} stroke={3} /></span>
      <span className="ready-body">
        <span className="ready-text">{it.text}</span>
        <span className="ready-meta">
          <span className="ready-auto">tracked</span>{it.meta}
          {it.today && <span className="ready-today" title={it.todayHint}><Icon name="check" size={11} stroke={3} />{it.today}</span>}
        </span>
      </span>
      <Icon name="right" size={14} />
    </button>
  );
}

/** "Done for today — what else?": shows once every open day-count check got today's day (lib/moreToday.js). */
function LoopBlock({ l, loop, W, lang }) {
  const mins = loop.reduce((a, x) => a + (x.min || 0), 0);
  return (
    <div className="more-loop">
      <div className="more-loop-head"><Icon name="loop" size={16} /><b>{W.loopHead}</b></div>
      <p className="small">{W.loopText}</p>
      <details className="more-peek">
        <summary>{W.loopPeek(loop.length)}</summary>
        <ol>{loop.map((x) => <li key={x.id}><b>{x.label}</b> <span className="muted">· {x.focus}</span></li>)}</ol>
      </details>
      <button type="button" className="btn primary block" onClick={() => startLoop(loop, { title: l.title, back: `lesson/${l.id}`, lang })}>
        <Icon name="play" size={16} />{W.loopStart(loop.length, mins)}
      </button>
    </div>
  );
}

function MoreTodayCard({ l, items, loop, W, lang }) {
  const run = (it) => {
    if (it.action) it.action();
    else if (it.scroll) document.getElementById(it.scroll)?.scrollIntoView({ behavior: "smooth", block: "center" });
    else if (it.to) go(it.to);
  };
  return (
    <div id="lesson-more" className="card more-card">
      <div className="card-title"><Icon name="sparkle" size={18} /><h3 className="h3 grow">{W.moreHead}</h3></div>
      <p className="small more-intro">{W.moreIntro}</p>
      {loop.length > 0 && <LoopBlock l={l} loop={loop} W={W} lang={lang} />}
      {loop.length > 0 && <div className="more-or">{W.pickOne}</div>}
      <div className="more-list">
        {items.map((it) => (
          <button key={it.id} type="button" className={`more-item k-${it.kind}`} onClick={() => run(it)}>
            <span className="more-ic"><Icon name={it.icon} size={16} /></span>
            <span className="more-body">
              <span className="more-k">{it.kicker}</span>
              <span className="more-t">{it.title}</span>
              {it.meta && <span className="more-m">{it.meta}</span>}
              {it.why && <span className="more-w">{it.why}</span>}
            </span>
            <Icon name="right" size={14} />
          </button>
        ))}
      </div>
    </div>
  );
}

function ReadyCard({ r, next, W }) {
  const all = r.total > 0 && r.met === r.total;
  const core = r.items.filter((it) => !it.extra);
  const extra = r.items.filter((it) => it.extra);
  return (
    <div id="lesson-ready" className={`card ready-card ${all ? "all" : ""}`}>
      <div className="card-title">
        <Icon name="target" size={18} /><h3 className="h3 grow">{W.ready}</h3>
        <span className={`ready-count ${all ? "all" : ""}`}>{r.met}/{r.total}</span>
      </div>
      <div className="ready-list">{core.map((it) => <ReadyItem key={it.key || `${it.kind}${it.i}`} it={it} />)}</div>
      {extra.length > 0 && (
        <>
          <div className="ready-extra-head"><ExtraTag /><span>{W.extraHead.replace(/^Extra · /, "")}</span></div>
          <div className="ready-list extra">{extra.map((it) => <ReadyItem key={it.key || `${it.kind}${it.i}`} it={it} />)}</div>
        </>
      )}
      <p className="small ready-foot">
        {all ? <><b>{W.allSet}</b> {next ? W.readyFor(next.title) : W.endTrack}</> : W.readyFoot}
      </p>
    </div>
  );
}

/** Kicker-style section header used down the lesson page. */
const SectionHead = ({ icon, title, right }) => (
  <div className="lesson-sec"><Icon name={icon} size={15} /><span className="kicker grow">{title}</span>{right}</div>
);

function LessonSong({ id, note, extra }) {
  const s = useStore();
  const song = SONG_MAP.get(id);
  if (!song) return null;
  const raag = song.raag ? raagById(song.raag) : null;
  return (
    <div className="card tap lesson-song" onClick={() => go(`song/${song.id}`)}>
      <span className="lsong-icon"><Icon name="music" size={20} /></span>
      <div className="grow" style={{ minWidth: 0 }}>
        <div className="card-name">{song.title}</div>
        <div className="lsong-tags">
          <Difficulty n={song.difficulty || 1} />
          {raag && <Tag tone="info">Raag {raag.name}</Tag>}
          {song.taal && TAALS[song.taal] && <Tag>{TAALS[song.taal].name}</Tag>}
          {song.sa && <Tag>Sa {song.sa.replace(/\d+$/, "").replace("#", "♯")}</Tag>}
          {s.done[song.id] && <Tag tone="good">learned ✓</Tag>}
          {extra && <ExtraTag />}
        </div>
        {note && <div className="lsong-note">{note}</div>}
      </div>
      <Icon name="right" size={18} />
    </div>
  );
}

// ---------------- pages ----------------
const AWAY_TOOLS = [["tanpura", "Sing with the tanpura"], ["taals", "Clap a taal"], ["raags", "Hear a raag"], ["metronome", "Tap with the metronome"]];

/** Everything that works without the violin in hand, in one place. */
function AwayTrack() {
  const s = useStore();
  const done = NO_VIOLIN_LESSONS.filter((l) => s.done[l.id]).length;
  return (
    <div className="stack">
      <div className="card row nv-hero">
        <Ring value={done / NO_VIOLIN_LESSONS.length} size={60} stroke={6} color="hsl(190 80% 55%)"><span style={{ fontSize: 13 }}>{done}/{NO_VIOLIN_LESSONS.length}</span></Ring>
        <p className="sub grow">Every lesson here is done with your ears, voice, hands or eyes. The practice timer counts this time too.</p>
      </div>
      <div className="card">
        <div className="card-title"><Icon name="headphones" size={18} /><h3 className="h3 grow">Lessons</h3><span className="small muted">{NO_VIOLIN_LESSONS.length}</span></div>
        <div className="timeline">
          {NO_VIOLIN_LESSONS.map((l) => (
            <div key={l.id} className={`t-item ${s.done[l.id] ? "done" : ""}`} onClick={() => go(`lesson/${l.id}`)}>
              <span className="t-node"><Icon name="check" size={14} stroke={3} /></span>
              <div className="grow">
                <div className="t-title">{l.title}</div>
                <div className="t-meta">{l.mins} min{l.levelId !== "away" ? ` · from ${l.levelTitle}` : ""}</div>
              </div>
              <Icon name="right" size={16} />
            </div>
          ))}
        </div>
      </div>
      <div className="row between"><div className="kicker">Trainers · ears & eyes</div><span className="small muted">no violin needed</span></div>
      <TrainerCards />
      <VisualCarousel />
      <div className="kicker">Sing, clap & listen</div>
      <div className="chip-row" style={{ flexWrap: "wrap" }}>
        {AWAY_TOOLS.map(([id, label]) => <button key={id} className="chip" onClick={() => go(`tools/${id}`)}><ToolLabel id={id} text={label} /></button>)}
        <button className="chip" onClick={() => go("path/read")}><Icon name="score" size={15} />Reading chapters ({COURSE.length})</button>
      </div>
    </div>
  );
}

const TRACKS = [["violin", "violin", "Violin path"], ["away", "headphones", "No violin"], ["read", "score", "Read music"], ["resources", "link", "Resources"]];

// The path's link line draws in only the segments this viewer hasn't seen drawn yet (this device).
const SEEN_KEY = "violin-sheet.pathLinks.v1";
function useSeenLinks(ids, active) {
  const [seen] = useState(() => {
    try { return new Set(JSON.parse(localStorage.getItem(SEEN_KEY)) || []); } catch { return null; }
  });
  const sig = ids.join(",");
  React.useEffect(() => {
    if (!active) return;
    try { localStorage.setItem(SEEN_KEY, JSON.stringify(ids)); } catch { /* storage blocked */ }
  }, [sig, active]); // eslint-disable-line react-hooks/exhaustive-deps
  return seen;
}

/** Per lesson in a level: is the line drawn into its node (up) / out of it (down)? Only done → done. */
function levelLinks(lessons, done) {
  return lessons.map((l, i) => ({
    up: i > 0 && !!done[l.id] && !!done[lessons[i - 1].id],
    down: i < lessons.length - 1 && !!done[l.id] && !!done[lessons[i + 1].id],
  }));
}

export function PathPage({ track = "violin" }) {
  const s = useStore();
  const { list: recs } = useRecordings();
  const readiness = useMemo(() => new Map(ALL_LESSONS.map((l) => [l.id, lessonReadiness(l, s, recs)])), [s, recs]);
  const allDone = ALL_LESSONS.filter((l) => s.done[l.id]).length;
  const firstOpen = currentLesson(s)?.id;
  const chaptersDone = COURSE.filter((c) => s.done[c.id]).length;
  const links = useMemo(() => new Map(PATH.map((lv) => [lv.id, levelLinks(lv.lessons, s.done)])), [s.done]);
  const linkedIds = useMemo(() => PATH.flatMap((lv) => lv.lessons.filter((l, i) => links.get(lv.id)[i].down).map((l) => l.id)), [links]);
  const seenLinks = useSeenLinks(linkedIds, track === "violin");

  return (
    <div className="page stack">
      <PageHead kicker="Learn" title={track === "read" ? "Read sheet music" : track === "resources" ? "Resources" : track === "away" ? "No violin today" : "Your violin path"}
        sub={track === "read" ? "From the staff to sargam, at your own pace." : track === "resources" ? "Hand-picked, verified links."
          : track === "away" ? "Practice for the commute, a late night or a rest day — ears, voice, rhythm, reading and hands."
          : `${allDone} of ${ALL_LESSONS.length} lessons complete — beginner to expert.`} />
      <div className="chip-row" role="tablist" aria-label="Learning tracks">
        {TRACKS.map(([v, icon, label]) => (
          <button key={v} role="tab" aria-selected={track === v} className={`chip ${track === v ? "on" : ""}`}
            onClick={() => go(v === "violin" ? "path" : `path/${v}`)}><Icon name={icon} size={15} />{label}</button>
        ))}
      </div>

      {track === "away" && <AwayTrack />}

      {track === "violin" && <VisualCarousel />}
      {track === "violin" && (
        <div className="stack stagger levels">
          {PATH.map((lv, i) => {
            const done = lv.lessons.filter((l) => s.done[l.id]).length;
            const rs = lv.lessons.map((l) => readiness.get(l.id)).filter(Boolean);
            const met = rs.reduce((a, r) => a + r.met, 0);
            const total = rs.reduce((a, r) => a + r.total, 0);
            const mastered = done === lv.lessons.length && met === total;
            return (
              <div key={lv.id} className="card level-card">
                <div className="glow" style={{ background: `radial-gradient(400px 160px at 100% 0%, hsl(${lv.hue} 90% 55%), transparent 70%)` }} />
                <div className="row" style={{ position: "relative" }}>
                  <Ring value={done / lv.lessons.length} size={56} stroke={6} color={`hsl(${lv.hue} 85% 58%)`}>
                    <span style={{ fontSize: 13 }}>{done}/{lv.lessons.length}</span>
                  </Ring>
                  <div className="grow">
                    <div className="kicker">Level {i}{mastered && <span className="lv-mastered">mastered ✓</span>}</div>
                    <h2 className="h2">{lv.title}</h2>
                    <div className="small muted">{lv.subtitle}</div>
                  </div>
                </div>
                {total > 0 && (
                  <div className="lv-ready" style={{ "--h": lv.hue }} title="'Ready to move on' checks met across this level's lessons">
                    <Bar value={met / total} /><span>{met}/{total} ready checks</span>
                  </div>
                )}
                <div className="timeline linked" style={{ position: "relative" }}>
                  {lv.lessons.map((l, li) => {
                    const r = readiness.get(l.id);
                    const lk = links.get(lv.id)[li];
                    const prevId = li > 0 ? lv.lessons[li - 1].id : null;
                    // a segment (keyed by the lesson it leaves) draws in if this viewer hasn't seen it yet
                    const fresh = (id) => !!seenLinks && !seenLinks.has(id);
                    const linkCls = [lk.up && "link-up", lk.down && "link-down",
                      ((lk.down && fresh(l.id)) || (lk.up && fresh(prevId))) && "draw"].filter(Boolean).join(" ");
                    const practice = [
                      l.exercises?.length && `${l.exercises.length} exercise${l.exercises.length > 1 ? "s" : ""}`,
                      l.songs?.length && `${l.songs.length} song${l.songs.length > 1 ? "s" : ""}`,
                    ].filter(Boolean);
                    return (
                      <div key={l.id} className={`t-item ${s.done[l.id] ? "done" : ""} ${l.id === firstOpen ? "next" : ""} ${linkCls}`} onClick={() => go(`lesson/${l.id}`)}>
                        <span className="t-node"><Icon name="check" size={14} stroke={3} /></span>
                        <div className="grow">
                          <div className="t-title">{l.title}{l.noViolin && <span className="nv-badge" title="Can be practised without the violin">no violin</span>}</div>
                          <div className="t-meta">
                            {[`${l.mins} min`, ...practice].join(" · ")}{l.id === firstOpen ? " · up next" : ""}
                            {r?.total > 0 && (r.met > 0 || s.done[l.id]) && (
                              <span className={`t-ready ${r.met === r.total ? "all" : ""}`}>{r.met === r.total ? "ready ✓" : `ready ${r.met}/${r.total}`}</span>
                            )}
                          </div>
                        </div>
                        <Icon name="right" size={16} />
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {track === "read" && (() => {
        const firstOpenCh = COURSE.find((c) => !s.done[c.id])?.id;
        return (
          <div className="stack">
            <div className="card row">
              <Ring value={chaptersDone / COURSE.length} size={60} stroke={6}><span style={{ fontSize: 13 }}>{chaptersDone}/{COURSE.length}</span></Ring>
              <p className="sub grow">{COURSE.length} short chapters in three stages — from the first line of the staff to études, odd metres and ornaments. Every chapter has live examples you can tap and play (with sargam underneath), and a few questions to check yourself.</p>
            </div>
            <div className="row between"><div className="kicker">Trainers · a few minutes a day</div><span className="small muted">scores are saved</span></div>
            <TrainerCards />
            {courseByStage().map((st, si) => {
              const done = st.chapters.filter((c) => s.done[c.id]).length;
              return (
                <div key={st.id} className="card">
                  <div className="row" style={{ alignItems: "flex-start", gap: 12 }}>
                    <div className="grow">
                      <div className="kicker">Stage {si + 1}{done === st.chapters.length ? " · done ✓" : ""}</div>
                      <h3 className="h3">{st.title}</h3>
                      <div className="small muted">{st.blurb}</div>
                    </div>
                    <Ring value={done / st.chapters.length} size={48} stroke={5}><span style={{ fontSize: 11 }}>{done}/{st.chapters.length}</span></Ring>
                  </div>
                  <div className="timeline">
                    {st.chapters.map((c) => {
                      const i = COURSE.indexOf(c);
                      const nEx = c.blocks ? c.blocks.filter((b) => b.staff || b.annotated).length : (c.staffs || (c.staff ? [c.staff] : [])).length;
                      const meta = [nEx && `${nEx} example${nEx > 1 ? "s" : ""}`, c.checks?.length && `${c.checks.length} checks`, c.quiz && "quiz"].filter(Boolean).join(" · ");
                      return (
                        <div key={c.id} className={`t-item ${s.done[c.id] ? "done" : ""} ${c.id === firstOpenCh ? "next" : ""}`} onClick={() => go(`read/${c.id}`)}>
                          <span className="t-node"><Icon name="check" size={14} stroke={3} /></span>
                          <div className="grow">
                            <div className="t-title">{i + 1}. {c.title}{isExtraChapter(c.id) && <> <ExtraTag /></>}</div>
                            {(meta || c.id === firstOpenCh) && <div className="t-meta">{meta}{c.id === firstOpenCh ? `${meta ? " · " : ""}up next` : ""}</div>}
                          </div>
                          <Icon name="right" size={16} />
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
            <div className="kicker">Practise more, elsewhere</div>
            <LinkList links={COURSE_LINKS} />
          </div>
        );
      })()}

      {track === "resources" && (
        <div className="stack stagger">
          {RESOURCE_GROUPS.map((g) => (
            <div key={g.id} className="card">
              <div className="card-title"><Icon name={g.icon} size={18} /><h3 className="h3">{g.title}</h3></div>
              <LinkList links={g.items} />
            </div>
          ))}
          <p className="small muted">All links were checked by hand on 17 Nov 2026. Lesson videos use YouTube searches so they never break.</p>
        </div>
      )}
    </div>
  );
}

function NoteBox({ id }) {
  const s = useStore();
  return (
    <div className="card flat">
      <div className="card-title"><Icon name="edit" size={16} /><h3 className="h3">My notes</h3></div>
      <textarea placeholder="What clicked, what to fix next time…" defaultValue={s.notes[id] || ""} onBlur={(e) => setNote(id, e.target.value)} />
    </div>
  );
}

/** Compact Prev · status · Next strip under the lesson title. */
function LessonNav({ prev, next, status, statusTone, onStatus }) {
  return (
    <div className="lesson-nav">
      <button type="button" className="ln-btn" disabled={!prev} onClick={() => prev && go(`lesson/${prev.id}`)} aria-label={prev ? `Previous lesson: ${prev.title}` : "No previous lesson"}>
        <Icon name="left" size={16} />
        <span className="ln-label"><span className="ln-dir">Prev</span><span className="ln-title">{prev ? prev.title : "—"}</span></span>
      </button>
      <button type="button" className={`ln-status ${statusTone || ""}`} onClick={onStatus}>{status}</button>
      <button type="button" className="ln-btn next" disabled={!next} onClick={() => next && go(`lesson/${next.id}`)} aria-label={next ? `Next lesson: ${next.title}` : "No next lesson"}>
        <span className="ln-label"><span className="ln-dir">Next</span><span className="ln-title">{next ? next.title : "—"}</span></span>
        <Icon name="right" size={16} />
      </button>
    </div>
  );
}

/** Mark complete → then a clear "Next lesson" call to action. */
function CompleteCard({ l, done, r, next, backTo }) {
  const toggle = () => {
    const on = setDone(l.id);
    if (!on) return;
    const open = r.total - r.met;
    toast(`Lesson complete: ${l.title} 🎉${open > 0 ? ` · ${open} ready check${open > 1 ? "s" : ""} still open` : ""}`,
      next ? { label: "Next →", run: () => go(`lesson/${next.id}`) } : undefined);
  };
  return (
    <div className={`card lesson-complete ${done ? "done" : ""}`}>
      <div className="row between wrap" style={{ gap: 10 }}>
        <Check done={done} onToggle={toggle} label="Mark lesson complete" doneLabel="Lesson complete" />
        {!done && r.total > 0 && <span className="small muted">{r.met === r.total ? "All ready checks met ✓" : `${r.met} of ${r.total} ready checks met`}</span>}
      </div>
      {done && next && (
        <button type="button" className="next-cta" onClick={() => go(`lesson/${next.id}`)}>
          <span className="grow">
            <span className="kicker">{next.levelId !== l.levelId ? `Next level · ${next.levelTitle}` : "Next lesson"}</span>
            <span className="nc-title">{next.title}</span>
            <span className="nc-meta">{next.mins} min · {next.goal}</span>
          </span>
          <span className="nc-go"><Icon name="right" size={20} /></span>
        </button>
      )}
      {done && !next && (
        <button type="button" className="next-cta" onClick={() => go(backTo)}>
          <span className="grow">
            <span className="kicker">End of the track 🎉</span>
            <span className="nc-title">Back to the path</span>
            <span className="nc-meta">Revisit any lesson whose ready checks are still open.</span>
          </span>
          <span className="nc-go"><Icon name="right" size={20} /></span>
        </button>
      )}
    </div>
  );
}

export function LessonPage({ id }) {
  const s = useStore();
  const { list: recs } = useRecordings();
  const l = lessonById(id);
  const lang = s.settings.lang === "hi" ? "hi" : "en";
  const hiAll = useHinglish(lang === "hi");
  useRecordContext(l ? { linkedId: l.id, linkedKind: "lesson", linkedTitle: l.title } : null);
  React.useEffect(() => { if (l) touch(l.id); }, [id]);
  if (!l) return <NotFound what="lesson" onBack={() => goBack("path")} backLabel="All lessons" onHome={() => go("today")} />;
  const away = l.levelId === "away";
  const list = away ? AWAY_LESSONS : ALL_LESSONS;
  const idx = list.findIndex((x) => x.id === id);
  const prev = list[idx - 1];
  const next = list[idx + 1];
  const done = !!s.done[l.id];
  const backTo = away ? "path/away" : "path";
  const hi = hiAll?.[l.id] || null;
  const W = WORDS[hi ? "hi" : "en"];
  const view = lessonInHinglish(l, hi);
  const r = lessonReadiness(l, s, recs, { lang: hi ? "hi" : "en", ready: hi?.ready });
  const extra = lessonExtras(l);
  const more = moreForToday(l, s, recs, { lang: hi ? "hi" : "en", r });
  const loop = practiceLoop(l, s, recs, { lang: hi ? "hi" : "en" });

  const lvIdx = PATH.findIndex((lv) => lv.id === l.levelId);
  const lv = PATH[lvIdx];
  const posInLevel = lv ? lv.lessons.findIndex((x) => x.id === l.id) : -1;
  const kicker = lv
    ? `Level ${lvIdx} · ${l.levelTitle} · ${posInLevel + 1} of ${lv.lessons.length} · ${l.mins} min`
    : `${l.levelTitle} · ${l.mins} min`;

  const visuals = l.visual ? (Array.isArray(l.visual) ? l.visual : [l.visual]) : [];
  const exercises = (l.exercises || []).map(exerciseById).filter(Boolean);
  const songs = lessonSongs(l).filter((x) => SONG_MAP.has(x.id));
  const tools = lessonTools(l);
  const status = done ? "Complete ✓" : r.total ? `Ready ${r.met}/${r.total}` : `${idx + 1} of ${list.length}`;
  const statusTone = done ? "done" : r.total && r.met === r.total ? "ready" : "";
  const toReady = () => document.getElementById(r.total ? "lesson-ready" : "lesson-complete")?.scrollIntoView({ behavior: "smooth", block: "center" });

  return (
    <div className="page detail stack lesson-page">
      <PageHead kicker={kicker} title={l.title} sub={view.goal} onBack={() => goBack(backTo)} right={<LangToggle lang={lang} />} />
      <LessonNav prev={prev} next={next} status={status} statusTone={statusTone} onStatus={toReady} />
      {l.noViolin && (
        <button className="nv-banner" onClick={() => go("path/away")}>
          <Icon name="headphones" size={18} /><span className="grow"><b>No violin needed.</b> More practice like this in the No violin track.</span><Icon name="right" size={14} />
        </button>
      )}

      <div className="lesson-cols">
        {/* learn it */}
        <div className="lesson-col">
          <WhyCard title={W.whyLesson} text={hi ? hi.why : WHY[l.id]}>
            <p className="small why-legend">{W.legend}</p>
          </WhyCard>
          {l.diagram && <ViolinDiagram />}
          <div className="card">
            <div className="card-title"><Icon name="path" size={18} /><h3 className="h3 grow">Steps</h3><span className="small muted">{W.stepsSub}</span></div>
            {view.steps.map((st, i) => (
              <div key={i} className="list-item"><span className="bullet">{i + 1}</span><span style={{ lineHeight: 1.55 }}>{rich(st)}</span></div>
            ))}
          </div>
          {(l.read || []).length > 0 && (
            <div className="stack-sm">
              <SectionHead icon="score" title="Read it" right={<span className="small muted">Western notation</span>} />
              {l.read.map((cid) => {
                const i = COURSE.findIndex((x) => x.id === cid);
                if (i < 0) return null;
                const c = COURSE[i];
                return (
                  <button key={cid} className={`link-row read-row ${s.done[cid] ? "done" : ""}`} onClick={() => go(`read/${cid}`)} style={{ textAlign: "left" }}>
                    <span className="lk-icon">{s.done[cid] ? <Icon name="check" size={16} /> : <Icon name="score" size={16} />}</span>
                    <span className="grow"><span className="small muted">Read music · chapter {i + 1}</span><br /><b>{c.title}</b></span>
                    {extra.has(cid) && <ExtraTag />}
                    <Icon name="right" size={14} />
                  </button>
                );
              })}
            </div>
          )}
          {view.mistakes?.length > 0 && (
            <div className="callout warn">
              <strong>{W.mistakes}</strong>
              <ul style={{ margin: "6px 0 0", paddingLeft: 18, lineHeight: 1.6 }}>{view.mistakes.map((m, i) => <li key={i}>{rich(m)}</li>)}</ul>
            </div>
          )}
          {view.tip && <div className="callout tip"><strong>Tip. </strong>{rich(view.tip)}</div>}
          {visuals.length > 0 && (
            <div className="stack-sm">
              <SectionHead icon="video" title="Watch" />
              {visuals.map((vid) => <WatchCard key={vid} id={vid} />)}
            </div>
          )}
          {l.videos?.length > 0 && (
            <div className="stack-sm">
              <SectionHead icon="video" title={l.videos.some((v) => v.kind === "score") ? "Videos & scores" : W.videos} right={<ExtraTag />} />
              <LinkList links={l.videos} />
            </div>
          )}
        </div>

        {/* do it */}
        <div className="lesson-col">
          {(exercises.length > 0 || tools.length > 0) && (
            <div className="stack-sm">
              <SectionHead icon="target" title="Practise it" right={exercises.length > 1 ? <span className="small muted">in this order</span> : null} />
              {exercises.map((e) => <ExerciseMini key={e.id} ex={e} badge={extra.has(e.id) ? <ExtraTag /> : null} />)}
              {!more && loop.length > 2 && (
                <button type="button" className="more-item k-loop" onClick={() => startLoop(loop, { title: l.title, back: `lesson/${l.id}`, lang: hi ? "hi" : "en" })}>
                  <span className="more-ic"><Icon name="loop" size={16} /></span>
                  <span className="more-body"><span className="more-t">{W.loopAny}</span><span className="more-m">{W.loopAnySub}</span></span>
                  <Icon name="play" size={14} />
                </button>
              )}
              {tools.length > 0 && (
                <div className="lesson-tools">
                  {tools.map((t) => <button key={t} className="btn small" onClick={() => go(`tools/${t}`)}><ToolLabel id={t} /></button>)}
                </div>
              )}
            </div>
          )}
          {songs.length > 0 && (
            <div className="stack-sm">
              <SectionHead icon="music" title="Play it" right={<span className="small muted">{songs.length === 1 ? "a piece" : `${songs.length} pieces`} for this lesson</span>} />
              {songs.map((x) => <LessonSong key={x.id} id={x.id} note={hi?.songs?.[x.id] || x.note} extra={extra.has(x.id)} />)}
            </div>
          )}
          {l.trainers?.length > 0 && (
            <div className="stack-sm">
              <SectionHead icon="sparkle" title="Train it" />
              <TrainerCards ids={l.trainers} compact />
            </div>
          )}
          {r.items.length > 0 && <ReadyCard r={r} next={next} W={W} />}
          {more?.length > 0 && <MoreTodayCard l={l} items={more} loop={loop} W={W} lang={hi ? "hi" : "en"} />}
          <NoteBox key={l.id} id={l.id} />
          <div id="lesson-complete"><CompleteCard l={l} done={done} r={r} next={next} backTo={backTo} /></div>
        </div>
      </div>

      <div className="row between wrap">
        <button className="btn small ghost" onClick={() => go(backTo)}><Icon name="path" size={16} /> {away ? "No violin track" : "All lessons"}</button>
        <div className="row">
          {prev && <button className="btn small" onClick={() => go(`lesson/${prev.id}`)}><Icon name="left" size={16} /> Prev</button>}
          {next && <button className={`btn small ${done ? "primary" : ""}`} onClick={() => go(`lesson/${next.id}`)}>Next <Icon name="right" size={16} /></button>}
        </div>
      </div>
    </div>
  );
}

function SargamTable({ saName }) {
  return (
    <div className="card flat" style={{ overflowX: "auto" }}>
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
        <thead><tr>{["Swara", "Name", `Note (Sa = ${saName.replace(/\d/, "")})`].map((h) => <th key={h} style={{ textAlign: "left", padding: "6px 8px", color: "var(--muted)", fontSize: 12 }}>{h}</th>)}</tr></thead>
        <tbody>
          {SWARA_NAMES.map((n, i) => (
            <tr key={n} style={{ borderTop: "1px solid var(--line)" }}>
              <td style={{ padding: "6px 8px", fontWeight: 800 }}>{n}</td>
              <td style={{ padding: "6px 8px", color: "var(--ink-2)" }}>{SWARA_LONG[i]}</td>
              <td style={{ padding: "6px 8px", fontWeight: 700 }}>{swaraToWestern(i, 0, saName)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** One "check yourself" question: tap an answer, see why. */
function ChapterCheck({ c, n }) {
  const [pick, setPick] = useState(null);
  const done = pick != null;
  const ok = pick === c.answer;
  const short = c.options.every((o) => o.length <= 9);
  return (
    <div className="card stack-sm">
      <div className="row between">
        <span className="kicker">Check {n}</span>
        {done && <span className="small" style={{ fontWeight: 800, color: ok ? "var(--good)" : "var(--danger)" }}>{ok ? "✓ right" : "✗ not quite"}</span>}
      </div>
      <div style={{ fontWeight: 800, lineHeight: 1.4 }}>{c.q}</div>
      {c.staff && (
        <div className="staff-wrap" style={{ display: "flex", justifyContent: "center" }}>
          <Staff notes={c.staff.notes} keySig={c.staff.key} time={c.staff.time} height={c.staff.notes ? undefined : 110} />
        </div>
      )}
      <div className="ans-grid" style={{ gridTemplateColumns: short ? `repeat(${Math.min(4, c.options.length)}, 1fr)` : "1fr" }}>
        {c.options.map((o, i) => {
          const cls = done ? (i === c.answer ? "right" : i === pick ? "wrong" : "dim") : "";
          return (
            <button key={i} className={`ans-btn ${cls}`} disabled={done && i !== pick && i !== c.answer}
              style={short ? { fontSize: 16, minHeight: 44 } : { fontSize: 14.5, fontWeight: 700, alignItems: "flex-start", textAlign: "left", padding: "10px 14px", minHeight: 44, lineHeight: 1.35 }}
              onClick={() => { if (!done) setPick(i); }}>
              {o}
            </button>
          );
        })}
      </div>
      {done && <div className={`callout ${ok ? "tip" : "warn"} small pop`}>{c.why}</div>}
      {done && !ok && <button className="btn small" onClick={() => setPick(null)} style={{ alignSelf: "flex-start" }}>Try again</button>}
    </div>
  );
}

/** A rewritten chapter: plain-language blocks in reading order (see data/course.js). */
function ChapterBlocks({ c, saName }) {
  return (
    <div className="stack">
      {c.intro && <p className="ch-intro">{rich(c.intro)}</p>}
      {c.blocks.map((b, i) => {
        if (b.p) return <p key={i} className="ch-p">{rich(b.p)}</p>;
        if (b.compare) return <CompareTable key={i} rows={b.compare} keySig={b.keySig || "D"} clef={!!b.clef} time={b.time} head={b.head} />;
        if (b.key) return <div key={i} className="ch-key">{b.title !== false && <div className="kicker">{b.title || "Remember"}</div>}{rich(b.key)}</div>;
        if (b.steps) return <ol key={i} className="ch-steps">{b.steps.map((t, k) => <li key={k}>{rich(t)}</li>)}</ol>;
        if (b.heading) return <h3 key={i} className="h3" style={{ marginTop: 6 }}>{b.heading}</h3>;
        if (b.annotated) return <AnnotatedStaff key={i} {...b.annotated} keySig={b.annotated.key} caption={b.caption} />;
        if (b.chart === "noteValues") return <NoteValueChart key={i} rests={b.rests !== false} />;
        if (b.chart === "anatomy") return <NoteAnatomy key={i} />;
        if (b.chart === "staffMap") return <StaffMap key={i} sargam={b.sargam} />;
        if (b.chart === "fingerboard") return <FingerboardChart key={i} keySig={b.keySig || "D"} keys={b.keys} sargam={b.sargam !== false} />;
        if (b.chart === "circle") return <CircleOfFifths key={i} initial={b.keySig || "D"} />;
        if (b.symbols) return <SymbolGrid key={i} items={b.symbols} title={b.title} />;
        if (b.sargamTable) return <SargamTable key={i} saName={saName} />;
        if (b.staff) {
          const st = b.staff;
          return (
            <div key={i} className="stack-sm">
              {b.caption && <div className="small" style={{ fontWeight: 700, color: "var(--ink-2)" }}>{rich(b.caption)}</div>}
              <StaffDemo notes={st.notes} keySig={st.key} time={st.time} names={st.names} sargam={st.sargam} count={st.count} bpm={st.bpm} />
            </div>
          );
        }
        return null;
      })}
    </div>
  );
}

export function ChapterPage({ id }) {
  const s = useStore();
  const idx = COURSE.findIndex((c) => c.id === id);
  const lang = s.settings.lang === "hi" ? "hi" : "en";
  const hiAll = useHinglish(lang === "hi");
  const c0 = COURSE[idx];
  const hi = (c0 && hiAll?.[c0.id]) || null;
  const c = c0 && chapterInHinglish(c0, hi);
  const W = WORDS[hi ? "hi" : "en"];
  const saName = s.settings.saName;
  const from = useFrom();
  const fromLesson = from?.startsWith("lesson/") ? lessonById(from.slice(7)) : null;
  if (!c) return <NotFound what="chapter" onBack={() => goBack("path/read")} backLabel="All chapters" onHome={() => go("today")} />;
  const prev = COURSE[idx - 1];
  const next = COURSE[idx + 1];
  const stage = STAGES.find((st) => st.id === c.stage);
  const nextStage = next && next.stage !== c.stage ? STAGES.find((st) => st.id === next.stage) : null;
  const staffs = c.staffs || (c.staff ? [c.staff] : []);

  return (
    <div className="page detail stack">
      <PageHead kicker={`Read music · ${stage ? `${stage.title} · ` : ""}chapter ${idx + 1} of ${COURSE.length}`} title={c.title} onBack={() => goBack("path/read")} right={<LangToggle lang={lang} />} />
      {fromLesson && (
        <button className="link-row" onClick={() => goBack(`lesson/${fromLesson.id}`)} style={{ textAlign: "left" }}>
          <span className="lk-icon"><Icon name="left" size={16} /></span><span className="grow"><span className="small muted">Back to lesson</span><br /><b>{fromLesson.title}</b></span>
        </button>
      )}
      <WhyCard title={W.whyChapter} text={hi ? hi.why : WHY[c.id]}>
        {isExtraChapter(c.id) && <p className="small why-legend"><ExtraTag /> {W.extraChapter}</p>}
      </WhyCard>
      {c.blocks ? <ChapterBlocks c={c} saName={saName} /> : <div className="card">{c.body.map((p, i) => <p key={i} className="body">{p}</p>)}</div>}
      {!c.blocks && staffs.length > 0 && (
        <div className="stack">
          {staffs.map((st, i) => (
            <div key={i} className="stack-sm">
              {st.caption && <div className="small" style={{ fontWeight: 700, color: "var(--ink-2)" }}>{st.caption}</div>}
              <StaffDemo notes={st.notes} keySig={st.key} time={st.time} names={st.names} sargam={st.sargam} count={st.count} bpm={st.bpm} />
            </div>
          ))}
          {c.tryIt && <div className="small muted">{c.tryIt}</div>}
        </div>
      )}
      {c.sargamTable && <SargamTable saName={saName} />}
      {!c.blocks && c.signs && (
        <div className="card flat">
          {c.signsTitle && <div className="kicker" style={{ marginBottom: 4 }}>{c.signsTitle}</div>}
          {c.signs.map(([m, d]) => (
            <div key={m} className="list-item"><span style={{ minWidth: 150, fontWeight: 800, fontFamily: "var(--music), var(--sans)" }}>{m}</span><span className="muted">{d}</span></div>
          ))}
        </div>
      )}
      {c.checks?.length > 0 && (
        <div className="stack-sm">
          <div className="kicker">{W.checkYourself}</div>
          {c.checks.map((q, i) => <ChapterCheck key={`${c.id}-${i}`} c={q} n={i + 1} />)}
        </div>
      )}
      {c.quiz && <NoteReader />}
      {c.trainers?.length > 0 && (
        <div className="stack-sm">
          <div className="kicker">Practise this</div>
          <TrainerCards ids={c.trainers} compact />
        </div>
      )}
      <div className="row between wrap">
        <Check done={!!s.done[c.id]} onToggle={() => setDone(c.id)} />
        <div className="row">
          {prev && <button className="btn small" onClick={() => go(`read/${prev.id}`)}><Icon name="left" size={16} /></button>}
          {next && <button className="btn small primary" onClick={() => go(`read/${next.id}`)}>{nextStage ? `On to ${nextStage.title}` : "Next"} <Icon name="right" size={16} /></button>}
        </div>
      </div>
      {s.quiz.answered > 0 && c.quiz && (
        <div className="row wrap"><Tag>All-time: {s.quiz.correct}/{s.quiz.answered}</Tag><Tag tone="accent">Best streak {s.quiz.bestStreak}</Tag></div>
      )}
    </div>
  );
}
