// Registry of playback that can still sound (sound groups and melody players from
// audio.js). Kept dependency-free so the app shell can silence everything on a page
// change without loading the audio engine. Drones, the tanpura and the metronome
// don't register — they are meant to keep going across pages.
export const liveSound = new Set(); // items with stop()

export function stopAllSound() {
  [...liveSound].forEach((g) => { try { g.stop(); } catch { /* already gone */ } });
}
