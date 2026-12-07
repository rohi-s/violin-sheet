// Link helpers. YouTube *search* links never rot, so lesson videos point at a
// precise search; verified channel/page links live in resources.js.

export const yt = (q) => ({
  title: q,
  url: `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`,
  kind: "video",
});

export const link = (title, url, kind = "web") => ({ title, url, kind });

// IMSLP work pages — each verified to resolve to the right work (2026-11-17).
export const IMSLP = {
  wohlfahrt: { title: "Wohlfahrt 60 Studies Op.45 — free score (IMSLP)", url: "https://imslp.org/wiki/60_Studies_for_the_Violin,_Op.45_(Wohlfahrt,_Franz)", kind: "score" },
  kayser: { title: "Kayser 36 Studies Op.20 — free score (IMSLP)", url: "https://imslp.org/wiki/36_Violin_Studies,_Op.20_(Kayser,_Heinrich_Ernst)", kind: "score" },
  schradieck: { title: "Schradieck School of Violin Technics (Book 1 on this page) — IMSLP", url: "https://imslp.org/wiki/School_of_Violin_Technics_(Schradieck,_Henry)", kind: "score" },
  sevcik: { title: "Ševčík School of Violin Technique Op.1 — free score (IMSLP)", url: "https://imslp.org/wiki/School_of_Violin_Technique,_Op.1_(%C5%A0ev%C4%8D%C3%ADk,_Otakar)", kind: "score" },
  kreutzer: { title: "Kreutzer Études ou caprices (42 Studies) — IMSLP", url: "https://imslp.org/wiki/%C3%89tudes_ou_caprices_(Kreutzer,_Rodolphe)", kind: "score" },
  bach: { title: "Bach Sonatas & Partitas BWV 1001–1006 — IMSLP", url: "https://imslp.org/wiki/6_Violin_Sonatas_and_Partitas,_BWV_1001-1006_(Bach,_Johann_Sebastian)", kind: "score" },
  sevcik8: { title: "Ševčík Op.8 Changes of Position — free score (IMSLP)", url: "https://imslp.org/wiki/Changes_of_Position_and_Preparatory_Scale_Studies,_Op.8_(%C5%A0ev%C4%8D%C3%ADk,_Otakar)", kind: "score" },
  sevcik9: { title: "Ševčík Op.9 Double-Stopping — free score (IMSLP)", url: "https://imslp.org/wiki/Preparatory_Exercises_in_Double-Stopping,_Op.9_(%C5%A0ev%C4%8D%C3%ADk,_Otakar)", kind: "score" },
  mazas: { title: "Mazas Études Op.36 — free score (IMSLP)", url: "https://imslp.org/wiki/Etudes,_Op.36_(Mazas,_Jacques_F%C3%A9r%C3%A9ol)", kind: "score" },
  dont: { title: "Dont 24 Preparatory Exercises Op.37 — free score (IMSLP)", url: "https://imslp.org/wiki/24_Preparatory_Exercises,_Op.37_(Dont,_Jakob)", kind: "score" },
  rode: { title: "Rode 24 Caprices Op.22 — free score (IMSLP)", url: "https://imslp.org/wiki/24_Caprices_for_Solo_Violin,_Op.22_(Rode,_Pierre)", kind: "score" },
};
