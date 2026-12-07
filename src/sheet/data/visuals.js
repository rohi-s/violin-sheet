// Visual-lesson catalogue (titles, blurbs, minutes) — plain data. The animated
// scenes live in components/Visual.jsx; pages that only list or check these
// lessons (Today, Search, lesson readiness) import this instead.

export const VISUAL_META = [
  { id: "sound", title: "How the violin sings", blurb: "Stick–slip, the rocking bridge and the breathing body — slowed down so you can see it.", emoji: "🔊", hue: 38, mins: 4 },
  { id: "posture", title: "Posture & setup", blurb: "An 8-point check: collarbone, chinrest, scroll height, elbow, wrist — and the no-hands test.", emoji: "🧍", hue: 140, mins: 4 },
  { id: "bow-hold", title: "The bow hold", blurb: "Bent thumb, draped fingers, curved pinky — and the mistakes to avoid.", emoji: "✋", hue: 20, mins: 3 },
  { id: "sounding-point", title: "Sounding-point lab", blurb: "Bow speed × weight × lane. Hear crushed, airy and clean tone — and why.", emoji: "🎚️", hue: 168, mins: 5 },
  { id: "bow-distribution", title: "Bow distribution", blurb: "Whole bows, halves, the middle — and matching bow speed so short notes don't bump.", emoji: "↔️", hue: 205, mins: 4 },
  { id: "string-levels", title: "String levels & crossings", blurb: "Seven bow angles on an arched bridge, and how to cross early and small.", emoji: "📐", hue: 265, mins: 4 },
  { id: "finger-patterns", title: "Hand frame & finger patterns", blurb: "Where each finger lands, which ones touch, and how S R G m becomes Bhairav.", emoji: "🖐️", hue: 350, mins: 5 },
  { id: "intonation", title: "In tune or not?", blurb: "Hear a note wobble against the drone — and go still the moment it's in tune.", emoji: "🎯", hue: 150, mins: 4 },
  { id: "vibrato", title: "Vibrato", blurb: "See the finger rock and the pitch dip below the note — then build it in rhythm.", emoji: "〰️", hue: 300, mins: 5 },
  { id: "shifting", title: "Shifting positions", blurb: "Guide finger, travelling thumb, and the glide from 1st to 3rd position.", emoji: "🛝", hue: 190, mins: 4 },
  { id: "ornaments", title: "Meend, kan, andolan, gamak", blurb: "See the pitch curve of each Hindustani ornament and hear it on your Sa.", emoji: "🌊", hue: 15, mins: 5 },
];

export const visualMetaById = (id) => VISUAL_META.find((v) => v.id === id);
