/* ZEITSPRUNG V2 — js/index-i18n.js
   PHASE 2.7 — MAIN INDEX chrome dictionary (DE/EN/ES).

   This is a SEPARATE, small dictionary from STEINERNE_BRUECKE/js/i18n.js — it
   only carries copy for THIS page's own chrome (hero, vision/mission/
   objective, gallery labels, footer). Per-monument name/subtitle/description/
   cta copy lives in ../monuments.config.json instead (config-driven, not
   hardcoded here) — see js/gallery.js.

   STORAGE_KEY is DELIBERATELY IDENTICAL to STEINERNE_BRUECKE/js/i18n.js's own
   "zeitsprung_v2_lang" localStorage key. localStorage (unlike sessionStorage)
   already persists across a full page navigation, so simply reusing the same
   key is sufficient for language continuity between this index and the
   monument pages in both directions — no second, competing
   persistence mechanism is introduced for language. (Sound-mute preference
   uses a separate sessionStorage key — see js/index-main.js.) */

export const DICT = {
  de: {
    metaTitle: "ZEITSPRUNG — Lübeck",
    coreIdea: "Geschichte sehen, nicht nur lesen.",
    navBrand: "ZEITSPRUNG",
    navExplore: "MONUMENTE",
    navAbout: "ÜBER ZEITSPRUNG",
    heroEyebrow: "ZEITSPRUNG · LÜBECK",
    heroTitle: "ZEITSPRUNG",
    heroTagline: "Geschichte sehen, nicht nur lesen.",
    heroScrollHint: "SCROLLEN, UM ZU BEGINNEN",
    soundOn: "TON AN",
    soundOff: "TON AUS",

    visionEyebrow: "VISION",
    visionTitle: "Lübecks Erbe sichtbar machen",
    visionText: "ZEITSPRUNG macht das kulturelle Erbe Lübecks sichtbar, erlebbar, verständlich und historisch verantwortungsvoll — direkt im Browser, ohne App.",

    missionEyebrow: "MISSION",
    missionTitle: "Tourismus, Kultur und Bildung verbinden",
    missionText: "Verborgene historische Schichten sichtbar machen, statische Informationen in Erlebnisse verwandeln — für Reisende, Einwohner, Schulen und Forschende.",

    objectiveEyebrow: "AUFGABE",
    objectiveTitle: "Geschichte zeigen statt nur beschreiben",
    objectiveText: "Wo Texttafeln nicht zeigen können, wie sich ein Bauwerk durch die Zeit verändert hat, macht ZEITSPRUNG diese verborgene Tiefe interaktiv erfahrbar.",

    galleryEyebrow: "DIE MONUMENTE",
    galleryTitle: "INTERAKTIVE ROUTE",
    gallerySubtitle: "Ein Ort, eine Zeitreise",
    galleryText: "Wähle ein Monument, um seine Geschichte zu entdecken.",
    // INDEX HAUPTMENÜ (2026-11-11) — js/index-hauptmenu.js
    hmLine: "Ein Tor. Eine Zeitreise.",
    hmPrompt: "Wählen Sie einen Ort.",
    hmBack: "ZU ALLEN MONUMENTEN",
    hmMenuAria: "Monumente",
    hmSoon: "IN VORBEREITUNG",
    hmSoonText: "Dieses Monument ist in Vorbereitung.",
    hmActive: "ERLEBBAR",
    hmTimeline: "ZEITLEISTE",
    hmPlay: "Wiedergeben",
    hmPause: "Pause",
    hmSoundOn: "Ton an", hmFull: "Vollbild", hmFullExit: "Vollbild beenden",
    hmSoundOff: "Ton aus",
    hmSeek: "Position im Film",
    hmChapters: "Kapitel",
    hmNoteDe: "Die Einblendungen im Film sind auf Deutsch.",
    hmNoteDeEn: "Die Einblendungen im Film sind auf Deutsch und Englisch.",
    hmFilmAria: "Film: Zeitleiste",
    galleryCounterLabel: "MONUMENT",
    galleryStatusActive: "VERFÜGBAR",

    aiGuideLabel: "KI-GUIDE",
    aiGuideName: "",
    aiGuideTagline: "Dein digitaler Begleiter durch ZEITSPRUNG",
    aiGuideAlt: "KI-Guide-Charakter —",

    footerText: "Weitere Monumente von ZEITSPRUNG folgen in Kürze.",
    footerCity: "LÜBECK"
  },
  en: {
    metaTitle: "ZEITSPRUNG — Lübeck",
    coreIdea: "See history, not only read it.",
    navBrand: "ZEITSPRUNG",
    navExplore: "MONUMENTS",
    navAbout: "ABOUT ZEITSPRUNG",
    heroEyebrow: "ZEITSPRUNG · LÜBECK",
    heroTitle: "ZEITSPRUNG",
    heroTagline: "See history, not only read it.",
    heroScrollHint: "SCROLL TO BEGIN",
    soundOn: "SOUND ON",
    soundOff: "SOUND OFF",

    visionEyebrow: "VISION",
    visionTitle: "Making Lübeck's heritage visible",
    visionText: "ZEITSPRUNG makes Lübeck's cultural heritage visible, experiential, understandable and historically responsible — directly in the browser, no app required.",

    missionEyebrow: "MISSION",
    missionTitle: "Connecting tourism, culture and education",
    missionText: "Making hidden historical layers visible, turning static information into visual experience — for travelers, residents, schools and researchers.",

    objectiveEyebrow: "OBJECTIVE",
    objectiveTitle: "Showing history, not only describing it",
    objectiveText: "Where text panels cannot show how a monument changed through time, ZEITSPRUNG makes that hidden depth interactive and explorable.",

    galleryEyebrow: "THE MONUMENTS",
    galleryTitle: "INTERACTIVE ROUTE",
    gallerySubtitle: "One place, one journey through time",
    galleryText: "Choose a monument to discover its history.",
    // INDEX HAUPTMENÜ (2026-11-11) — js/index-hauptmenu.js
    hmLine: "One gate. One journey through time.",
    hmPrompt: "Choose a place.",
    hmBack: "BACK TO ALL MONUMENTS",
    hmMenuAria: "Monuments",
    hmSoon: "COMING SOON",
    hmSoonText: "This monument is in preparation.",
    hmActive: "AVAILABLE",
    hmTimeline: "TIMELINE",
    hmPlay: "Play",
    hmPause: "Pause",
    hmSoundOn: "Sound on", hmFull: "Fullscreen", hmFullExit: "Exit fullscreen",
    hmSoundOff: "Sound off",
    hmSeek: "Position in the film",
    hmChapters: "Chapters",
    hmNoteDe: "The captions inside the film are in German.",
    hmNoteDeEn: "The captions inside the film are in German and English.",
    hmFilmAria: "Film: timeline",
    galleryCounterLabel: "MONUMENT",
    galleryStatusActive: "AVAILABLE",

    aiGuideLabel: "AI GUIDE",
    aiGuideName: "",
    aiGuideTagline: "Your digital guide through ZEITSPRUNG",
    aiGuideAlt: "AI Guide character —",

    footerText: "More ZEITSPRUNG monuments are coming soon.",
    footerCity: "LÜBECK"
  },
  es: {
    metaTitle: "ZEITSPRUNG — Lübeck",
    coreIdea: "Ver la historia, no solo leerla.",
    navBrand: "ZEITSPRUNG",
    navExplore: "MONUMENTOS",
    navAbout: "SOBRE ZEITSPRUNG",
    heroEyebrow: "ZEITSPRUNG · LÜBECK",
    heroTitle: "ZEITSPRUNG",
    heroTagline: "Ver la historia, no solo leerla.",
    heroScrollHint: "DESPLÁZATE PARA COMENZAR",
    soundOn: "SONIDO ACTIVADO",
    soundOff: "SONIDO DESACTIVADO",

    visionEyebrow: "VISIÓN",
    visionTitle: "Hacer visible el patrimonio de Lübeck",
    visionText: "ZEITSPRUNG hace que el patrimonio cultural de Lübeck sea visible, vivencial, comprensible e históricamente responsable — directamente en el navegador, sin necesidad de una app.",

    missionEyebrow: "MISIÓN",
    missionTitle: "Conectar turismo, cultura y educación",
    missionText: "Hacer visibles las capas históricas ocultas y convertir la información estática en experiencia visual — para viajeros, residentes, escuelas e investigadores.",

    objectiveEyebrow: "OBJETIVO",
    objectiveTitle: "Mostrar la historia, no solo describirla",
    objectiveText: "Donde los paneles de texto no pueden mostrar cómo cambió un monumento a través del tiempo, ZEITSPRUNG hace esa profundidad oculta interactiva y explorable.",

    galleryEyebrow: "LOS MONUMENTOS",
    galleryTitle: "RUTA INTERACTIVA",
    gallerySubtitle: "Un lugar, un viaje en el tiempo",
    galleryText: "Elige un monumento para descubrir su historia.",
    // INDEX HAUPTMENÜ (2026-11-11) — js/index-hauptmenu.js
    hmLine: "Una puerta. Un viaje en el tiempo.",
    hmPrompt: "Elija un lugar.",
    hmBack: "VOLVER A TODOS LOS MONUMENTOS",
    hmMenuAria: "Monumentos",
    hmSoon: "PRÓXIMAMENTE",
    hmSoonText: "Este monumento está en preparación.",
    hmActive: "DISPONIBLE",
    hmTimeline: "CRONOLOGÍA",
    hmPlay: "Reproducir",
    hmPause: "Pausa",
    hmSoundOn: "Activar sonido", hmFull: "Agrandar", hmFullExit: "Salir de pantalla completa",
    hmSoundOff: "Quitar sonido",
    hmSeek: "Posición en la película",
    hmChapters: "Capítulos",
    hmNoteDe: "Los rótulos dentro de la película están en alemán.",
    hmNoteDeEn: "Los rótulos dentro de la película están en alemán e inglés.",
    hmFilmAria: "Película: cronología",
    galleryCounterLabel: "MONUMENTO",
    galleryStatusActive: "DISPONIBLE",

    aiGuideLabel: "GUÍA IA",
    aiGuideName: "",
    aiGuideTagline: "Tu guía digital por ZEITSPRUNG",
    aiGuideAlt: "Personaje del guía IA —",

    footerText: "Pronto llegarán más monumentos de ZEITSPRUNG.",
    footerCity: "LÜBECK"
  }
};

const STORAGE_KEY = "zeitsprung_v2_lang";

export function getInitialLang() {
  const q = new URLSearchParams(location.search).get("lang"); // F22: ?lang=de|en|es (same rule as the monument pages)
  if (q && DICT[q]) { try { localStorage.setItem(STORAGE_KEY, q); } catch (e) {} return q; }
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored && DICT[stored]) return stored;
  } catch (e) {}
  const nav = (navigator.language || "de").slice(0, 2).toLowerCase();
  if (DICT[nav]) return nav;
  return "de";
}

export function setLang(lang) {
  try { localStorage.setItem(STORAGE_KEY, lang); } catch (e) {}
}

export function t(lang, key) {
  return (DICT[lang] && DICT[lang][key] !== undefined) ? DICT[lang][key] : DICT.de[key];
}

export function applyI18n(lang) {
  document.documentElement.lang = lang;
  document.title = t(lang, "metaTitle");
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    const val = t(lang, key);
    if (typeof val === "string") el.textContent = val;
  });
}
