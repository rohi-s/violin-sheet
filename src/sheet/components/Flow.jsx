// Lesson context on practice pages. When an exercise, song, trainer or visual
// lesson was opened from a lesson (incl. the No-violin track) or a Read-music
// chapter, a bar at the top leads straight back to it — and on to the next
// lesson — so practice never strands you in a library list.

import React from "react";
import "../styles/flow.css";
import { useTrail, rewind, go } from "../lib/session.js";
import { lessonById, ALL_LESSONS, AWAY_LESSONS } from "../data/lessons.js";
import { COURSE } from "../data/course.js";
import { Icon } from "./ui.jsx";

// Pages you can pass through on the way from a lesson without losing it.
const PASS_THROUGH = new Set(["exercise", "song", "song-edit", "train", "visual", "print", "tools"]);

/**
 * The lesson or chapter a practice page was reached from, given the trail
 * (oldest first): { kind: "lesson" | "read", id, steps } where `steps` is how
 * far back it is — or null when the page wasn't reached from one.
 */
export function lessonOrigin(trail) {
  for (let i = trail.length - 1; i >= 0; i--) {
    const [head, id] = trail[i].split("/");
    if ((head === "lesson" || head === "read") && id) return { kind: head, id, steps: trail.length - i };
    if (!PASS_THROUGH.has(head)) return null;
  }
  return null;
}

/** Title + next step for an origin, following the same track order as the lesson's own Next. */
export function describeOrigin(o) {
  if (!o) return null;
  if (o.kind === "lesson") {
    const l = lessonById(o.id);
    if (!l) return null;
    const list = l.levelId === "away" ? AWAY_LESSONS : ALL_LESSONS;
    const next = list[list.findIndex((x) => x.id === l.id) + 1];
    return {
      back: "Back to lesson",
      title: l.title,
      next: next ? { route: `lesson/${next.id}`, label: "Next lesson", title: next.title } : null,
    };
  }
  const i = COURSE.findIndex((c) => c.id === o.id);
  if (i < 0) return null;
  const next = COURSE[i + 1];
  return {
    back: "Back to chapter",
    title: `${i + 1}. ${COURSE[i].title}`,
    next: next ? { route: `read/${next.id}`, label: "Next chapter", title: `${i + 2}. ${next.title}` } : null,
  };
}

/** "← Back to <lesson>" · "Next lesson: <title> →" — renders nothing unless you came from a lesson/chapter. */
export function FromBar() {
  const trail = useTrail();
  const o = lessonOrigin(trail);
  const d = describeOrigin(o);
  if (!d) return null;
  const home = `${o.kind}/${o.id}`;
  return (
    <nav className="from-bar" aria-label="Lesson navigation">
      <button type="button" className="fb-btn fb-back" onClick={() => rewind(o.steps) || go(home)}>
        <Icon name="left" size={16} />
        <span className="fb-text">
          <span className="fb-kicker">{d.back}</span>
          <span className="fb-title">{d.title}</span>
        </span>
      </button>
      {d.next && (
        <button type="button" className="fb-btn fb-next" onClick={() => rewind(o.steps, d.next.route) || go(d.next.route)}>
          <span className="fb-text">
            <span className="fb-kicker">{d.next.label}</span>
            <span className="fb-title">{d.next.title}</span>
          </span>
          <Icon name="right" size={16} />
        </button>
      )}
    </nav>
  );
}
