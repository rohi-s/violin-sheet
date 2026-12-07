// All Hinglish overlays, keyed by lesson id / chapter id. Loaded lazily (lib/useHinglish.js) so English
// readers never download it. Format: lib/hinglish.js.
import la from "./lessons-a.js";
import lb from "./lessons-b.js";
import lc from "./lessons-c.js";
import cb from "./chapters-beginner.js";
import ci from "./chapters-intermediate.js";
import ca from "./chapters-advanced.js";
import rg from "./raags.js";

export const HI = { ...la, ...lb, ...lc, ...rg, ...cb, ...ci, ...ca };
