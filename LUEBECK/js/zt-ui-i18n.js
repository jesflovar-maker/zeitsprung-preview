/* ZEITSPRUNG UNIVERSAL CORE — js/zt-ui-i18n.js (F22, Lübeck 2026-12-04)
   Interface strings shared by every monument page (DE/EN/ES), taken verbatim from the
   Regensburg page dictionary where they were monument-neutral. Monument texts are NOT
   here: they come from <MONUMENT_DIR>/content/departments/*.json.
   Language state key kept from the CORE: "zeitsprung_v2_lang". ?lang=de|en|es overrides. */
export const UI = {
  de: { introStart: "ERLEBNIS STARTEN", navAll: "ALLE MONUMENTE", navAllShort: "MONUMENTE", navAllAria: "Zu allen Monumenten", introSoundOn: "TON AN", introSoundOff: "TON AUS", preloaderLabel: "WIRD GELADEN", scrollHint: "SCROLLEN, UM DURCH DIE ZEIT ZU REISEN", mfPlay: "ABSPIELEN", kfSourceLabel: "BELEG", kfSourcesButton: "QUELLEN", kframesCounterLabel: "BILD", craftEnlarge: "Vergrößern", threeDLoading: "3D-Modell wird geladen…", threeDOrbit: "ORBIT", threeDReset: "RESET", threeDFront: "FRONT", threeD34: "3/4", threeDTop: "TOP", threeDError: "3D-Modell konnte nicht geladen werden.", continueTitle: "Reise fortsetzen", continueText: "Weitere Monumente folgen.", endAll: "ALLE MONUMENTE", endNext: "WEITERE MONUMENTE", endTrailer: "TRAILER ANSEHEN", trEyebrow: "TRAILER", footerBack: "ZURÜCK ZUM ANFANG", videoUnavailable: "Video konnte in diesem Browser nicht geladen werden.", zoomOpen: "Bild vergrößern", cmpDrag: "Regler ziehen", hiSources: "Quellen im Register", hiPublic: "gelesen und gelistet", hiClaims: "Aussagen (CLM)", hiConflicts: "offene Widersprüche", hiEyebrow: "HERITAGE INTELLIGENCE", hiTitle: "Wie belastbar ist das?", tlMeta: "Beleg" },
  en: { introStart: "START EXPERIENCE", navAll: "ALL MONUMENTS", navAllShort: "MONUMENTS", navAllAria: "Back to all monuments", introSoundOn: "SOUND ON", introSoundOff: "SOUND OFF", preloaderLabel: "LOADING", scrollHint: "SCROLL TO TRAVEL THROUGH TIME", mfPlay: "PLAY", kfSourceLabel: "EVIDENCE", kfSourcesButton: "SOURCES", kframesCounterLabel: "FRAME", craftEnlarge: "Enlarge", threeDLoading: "Loading 3D model…", threeDOrbit: "ORBIT", threeDReset: "RESET", threeDFront: "FRONT", threeD34: "3/4", threeDTop: "TOP", threeDError: "The 3D model could not be loaded.", continueTitle: "Continue the journey", continueText: "More monuments will follow.", endAll: "ALL MONUMENTS", endNext: "MORE MONUMENTS", endTrailer: "WATCH TRAILER", trEyebrow: "TRAILER", footerBack: "BACK TO START", videoUnavailable: "Video could not load in this browser.", zoomOpen: "Enlarge image", cmpDrag: "Drag the handle", hiSources: "sources in the register", hiPublic: "read and listed", hiClaims: "statements (CLM)", hiConflicts: "open conflicts", hiEyebrow: "HERITAGE INTELLIGENCE", hiTitle: "How solid is this?", tlMeta: "Evidence" },
  es: { introStart: "INICIAR EXPERIENCIA", navAll: "TODOS LOS MONUMENTOS", navAllShort: "MONUMENTOS", navAllAria: "Volver a todos los monumentos", introSoundOn: "SONIDO ACTIVADO", introSoundOff: "SONIDO DESACTIVADO", preloaderLabel: "CARGANDO", scrollHint: "DESPLÁZATE PARA VIAJAR EN EL TIEMPO", mfPlay: "REPRODUCIR", kfSourceLabel: "EVIDENCIA", kfSourcesButton: "FUENTES", kframesCounterLabel: "IMAGEN", craftEnlarge: "Ampliar", threeDLoading: "Cargando modelo 3D…", threeDOrbit: "ÓRBITA", threeDReset: "REINICIAR", threeDFront: "FRENTE", threeD34: "3/4", threeDTop: "CENITAL", threeDError: "No se pudo cargar el modelo 3D.", continueTitle: "Continuar el viaje", continueText: "Seguirán más monumentos.", endAll: "TODOS LOS MONUMENTOS", endNext: "MÁS MONUMENTOS", endTrailer: "VER TRÁILER", trEyebrow: "TRÁILER", footerBack: "VOLVER AL INICIO", videoUnavailable: "El vídeo no pudo cargarse en este navegador.", zoomOpen: "Ampliar imagen", cmpDrag: "Arrastra el control", hiSources: "fuentes en el registro", hiPublic: "leídas y listadas", hiClaims: "afirmaciones (CLM)", hiConflicts: "conflictos abiertos", hiEyebrow: "HERITAGE INTELLIGENCE", hiTitle: "¿Qué solidez tiene?", tlMeta: "Evidencia" },
};
const STORAGE_KEY = "zeitsprung_v2_lang";
export function getInitialLang() {
  const q = new URLSearchParams(location.search).get("lang");
  if (q && UI[q]) { try { localStorage.setItem(STORAGE_KEY, q); } catch (e) {} return q; }
  let stored = null; try { stored = localStorage.getItem(STORAGE_KEY); } catch (e) {}
  if (stored && UI[stored]) return stored;
  const nav = (navigator.language || "de").slice(0, 2).toLowerCase();
  return UI[nav] ? nav : "de";
}
export function setLang(lang) { try { localStorage.setItem(STORAGE_KEY, lang); } catch (e) {} }
/** t(lang, key, extra) — extra: monument dictionary merged over UI */
export function makeT(extra) {
  return function t(lang, key) {
    const ex = extra && extra[lang] && extra[lang][key];
    if (ex !== undefined) return ex;
    if (UI[lang] && UI[lang][key] !== undefined) return UI[lang][key];
    if (extra && extra.de && extra.de[key] !== undefined) return extra.de[key];
    return UI.de[key];
  };
}
export const pick = (o, l) => (o && (o[l] || o.de)) || "";
