// "Why learn this?" — one short English paragraph per lesson and per Read-music chapter (user,
// 2026-11-23: "if I don't understand the why, I won't be able to learn them"). Hinglish versions live
// in data/hinglish/ (loaded only when the Hinglish switch is on).
import la from "./why/lessons-a.js";
import lb from "./why/lessons-b.js";
import lc from "./why/lessons-c.js";
import cb from "./why/chapters-beginner.js";
import ci from "./why/chapters-intermediate.js";
import ca from "./why/chapters-advanced.js";
import rg from "./why/raags.js";

export const WHY = { ...la, ...lb, ...lc, ...rg, ...cb, ...ci, ...ca };
