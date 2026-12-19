/* ZEITSPRUNG V2 — main.js
   Orchestration: Lenis smooth scroll + GSAP + ScrollTrigger as the PRIMARY motion
   stack for the whole scroll-driven historical journey (scrubbed timelines,
   pinned sections) — reinterpreting patterns studied from a CodePen reference
   (Filip Zrnzevic, "Layout Explorations with Gsap, Lenis and ScrollTrigger N°5"),
   without copying its literal assets, fonts, text or code.

   Libraries loaded via CDN as native ES modules / UMD globals (no Node/npm/Vite
   available in this environment):
   - GSAP core + ScrollTrigger  (jsdelivr CDN, UMD -> window.gsap / window.ScrollTrigger)
   - Lenis                      (jsdelivr CDN, UMD -> window.Lenis)
   - Three.js                   (jsdelivr CDN, native ES module — see viewer3d.js)
   This is still "GSAP + ScrollTrigger + Lenis as primary motion stack" exactly as
   requested — only the delivery mechanism (CDN vs. bundler) differs. */

import { DICT, getInitialLang, setLang, applyI18n, t } from "./i18n.js?v=20261125d";
import { buildPortal } from "./portal.js?v=20261217a";
import { initMuseum25D, warmMuseum } from "./museum25d.js?v=20261217a";
import { initKframesGallery, warmKframes } from "./kframes-gallery.js?v=20261218t";
import { initCraftGallery } from "./craft-gallery.js?v=20261125d";
let craftApi = null; // museum photo gallery (#craftGallery); declared here so it exists before any wiring runs
import { initMediaFeatures } from "../../js/media-feature.js?v=20261119m";
import { mountSources, goToSources } from "../../js/zt-sources.js?v=20261218t"; // 07D: one bibliography per page
import { filmBusy, viewBusy } from "../../js/zt-media-priority.js?v=20261125h"; // 07D
import { mountFilm } from "../../js/zt-film.js?v=20261125h"; // 07C-H: shared documentary film player (timeline + trailer)
import { openPhoto, openElement } from "../../js/zs-media-viewer.js"; // same URL as craft-gallery.js -> one shared viewer instance
import { STEINERNE_VIDEO_WEB4_BASE, KFRAMES_4K_WEB_BASE } from "../../js/zt-paths.js";
import { initBruckmandl } from "./bruckmandl.js?v=20261218t";
import { TIMES as SB_CH_T, STR as SB_CH } from "./sb-index-chapters.js"; // 06G.2B: language-neutral clean timeline + DE/EN/ES chapter overlay
import { initBruckmandlHotspotBridge } from "./bruckmandl-hotspot-bridge.js";
// Technical DOM event name only (not QA/provider data) — reused verbatim
// so the #facts fact-cards dispatch the exact SAME event the Bruckmandl
// module's own cutout/material hotspot cards already use (see
// wireFactCardHotspots() below and bruckmandl-hotspot-bridge.js's header).
import { BRUCKMANDL_HOTSPOT_EVENT } from "../../js/bruckmandl-guide-core.js";
import { ZT_AUDIO_BUS } from "../../js/zt-audio.js";
import { activate, deactivate, getDebugSnapshot } from "../../js/video-playback.js";
import { STEINERNE_ASSET_BASE, STEINERNE_WEB_ASSET_BASE, ASSET_SWAP_MANIFEST_URL } from "../../js/zt-paths.js";
// PHASE 3.0A — Section 7. READ-ONLY proof that central "monument capability"
// config can be loaded at runtime — see js/zt-feature-flags.js's own header
// for why this is deliberately NOT used to gate any UI yet. Only consumed
// below by ztLoadFeatureFlags(), a non-blocking, purely diagnostic call.
import { getFeatureFlags } from "../../js/zt-feature-flags.js";
// PHASE 2.6 — TASK 2 / TASK 4. Reuses the SAME reusable typography module
// already consumed by museum2d-scroll.js and kframes-gallery.js (see those
// files' own createZtTypography() call sites for the original pattern).
// zt-typography.js itself is NOT modified — this file only supplies its own
// small, real-time (non-scroll-scrubbed) "engine" adapter below, mirroring
// kframes-gallery.js's engineSet/makeEngineTw/makeEngineTween exactly, for
// the two one-shot beats that do not belong to any existing pinned timeline:
// the #intro-gate title (revealed once on page load) and the historical
// reel's title (revealed once on scroll-into-view).
import { createZtTypography, ztVisualLength } from "./zt-typography.js?v=20261216d";
// viewer3d.js (and the three.js/GLTFLoader/OrbitControls modules it imports)
// is loaded via dynamic import() inside wireThreeDChapter() only, and only
// when THREE_D_ENABLED is true — while disabled, none of those module files
// are even requested over the network, not just visually hidden.

const ASSET_BASE = STEINERNE_ASSET_BASE;

// PHASE 3.0 — Section 23 debug aid, same convention as js/index-main.js's
// ztLogDebugState(): `?debug=1` logs a one-shot state snapshot to the
// console only. Inert otherwise.
const ZT_DEBUG = new URLSearchParams(location.search).get("debug") === "1";
// PHASE 3.0A — Section 7. Fire-and-forget, non-blocking read of this
// monument's featureFlags via js/zt-feature-flags.js, stored on a namespaced
// global for inspection (`window.ZT_FEATURE_FLAGS`) and always console-
// logged (independent of `?debug=1` — this is architecture-proof, not a
// debug aid). Does NOT gate/activate any feature: no `if (flags.x)`
// conditional exists anywhere in this file. See zt-feature-flags.js's header
// for why wiring an actual UI conditional is an explicitly separate, future
// task.
function ztLoadFeatureFlags() {
  getFeatureFlags("steinerne-bruecke").then((flags) => {
    window.ZT_FEATURE_FLAGS = flags;
    // eslint-disable-next-line no-console
    console.log("[ZT_FEATURE_FLAGS] steinerne-bruecke:", flags);
  });
}

function ztLogDebugState() {
  if (!ZT_DEBUG) return;
  const introVideo = document.getElementById("introVideo");
  // eslint-disable-next-line no-console
  console.log("[ZEITSPRUNG debug]", {
    route: location.pathname,
    basePath: location.pathname.replace(/index\.html?$/, ""),
    language: lang,
    currentMonument: "steinerne-bruecke",
    activeMediaSrc: introVideo ? (introVideo.currentSrc || introVideo.src || null) : null,
    videos: getDebugSnapshot()
  });
}

// ---------------------------------------------------------------------------
// PHASE 2.6 — web-optimized derivative base for the NEW hero/intro/flyover/
// reel media (muted, faststart, video-only .mp4 / plain .png copies of the
// approved 03_ASSETS/Steinerne_Bruecke masters, already produced upstream of
// this task — see the per-usage comments below for exact provenance).
// Mirrors museum25d.js's SLOT_BASE convention: playback in this file NEVER
// points at a raw 03_ASSETS/... master path, only at this derived, web-ready
// copy. The masters themselves are untouched and remain the source of truth.
// ---------------------------------------------------------------------------
const WEB_ASSET_BASE = STEINERNE_WEB_ASSET_BASE;

// ---------------------------------------------------------------------------
// FEATURE FLAGS
// ---------------------------------------------------------------------------
// THREE_D_ENABLED — single switch for the #threeD GLB chapter (nav entry +
// section + Three.js init). Set to true to restore it with zero other
// changes: viewer3d.js, the GLB files and the manifest are completely
// untouched by this flag — it only controls wiring/visibility here and in
// index.html's nav/section hidden state (applied at runtime below so the
// HTML markup itself is never deleted).
const THREE_D_ENABLED = false;

// ---------------------------------------------------------------------------
// #stage cutout asset resolution — mirrors museum25d.js's manifest-driven
// slot pattern (03_ASSETS/Steinerne_Bruecke/2d/ASSET_SWAP_MAP.json) so the
// "piers" chapter's approved museum cutout (slot_id "pfeiler_detail") has
// exactly ONE source of truth (the manifest entry / file on disk), never a
// hardcoded duplicate path. museum25d.js itself is intentionally NOT
// imported from here (out of scope for this task — its own logic must stay
// untouched); this is a standalone equivalent of its resolveSlot() just for
// this one slot, using the identical MANIFEST_URL / SLOT_BASE / resolution
// contract (status must be READY, file_path required).
// ---------------------------------------------------------------------------
const PFEILER_MANIFEST_URL = ASSET_SWAP_MANIFEST_URL;
const PFEILER_SLOT_BASE = STEINERNE_WEB_ASSET_BASE;
const PFEILER_CUTOUT_SLOT_ID = "pfeiler_detail";

async function resolvePfeilerCutoutUrl() {
  try {
    const res = await fetch(PFEILER_MANIFEST_URL, { cache: "no-store" });
    if (!res.ok) return null;
    const data = await res.json();
    const slot = (data.slots || []).find((s) => s && s.slot_id === PFEILER_CUTOUT_SLOT_ID);
    if (!slot || slot.status !== "READY" || !slot.file_path) return null;
    return encodeURI(`${PFEILER_SLOT_BASE}/${slot.file_path}`);
  } catch (err) {
    return null; // resolution failure -> caller keeps the legacy fallback image, never a broken layer
  }
}

// Kicked off immediately (module load), not awaited here — resolves well
// before the user reaches startExperience() (gated behind the intro-gate
// Start button), so it never delays first paint.
const pfeilerCutoutPromise = resolvePfeilerCutoutUrl();

// ---------------------------------------------------------------------------
// 9-state historical sequence — real classified assets from ASSET_MANIFEST.md
//
// Per-state visual fields (Task A, ZEITSPRUNG DESIGN scope authorized for
// #stage only, 2026-08-29):
//   objectFit      "cover" (default full-bleed photo treatment) or
//                  "contain" (used only by the "piers" cutout below)
//   objectPosition desktop/default CSS background-position value
//   backgroundSize desktop/default CSS background-size value (cutout only —
//                  cover states always use "cover", set generically in code)
//   mobile         optional override object for <=899px (same keys)
// Applied via JS (applyStageLayerStyle()) directly to whichever
// .stage__bg-layer is showing that state, never crammed into a single
// shared CSS rule — see buildStageScrollTrigger() below.
// ---------------------------------------------------------------------------
const STATES = [
  {
    key: "today-open",
    // -------------------------------------------------------------------
    // CONTENT POLISH 01 (this task) — reverted the isCutout/"contain"/
    // black-backdrop treatment this state briefly had (Phase 2.6 TASK 1).
    // That framed-diorama presentation broke visual continuity with every
    // other #stage scene ("before" immediately after it, and every other
    // chapter) — this is the FIRST scene of the whole #stage sequence
    // (i18n states[0], "El puente hoy" / "Die Brücke heute" / "HOY"), so a
    // sudden framed/letterboxed look right at the start read as a
    // different component, not the opening beat of the same timeline.
    // Source asset unchanged
    // (03_ASSETS/Steinerne_Bruecke/IMAGES/HERO/sb_hero_current_9x16_v01.png,
    // 941x1672, ~9:16 aerial diorama render, rotated-diamond composition on
    // a black canvas) — only the PRESENTATION changes, back to the same
    // plain full-bleed "cover" every other non-cutout #stage state uses
    // (see "before" immediately below for the reference treatment this
    // mirrors). objectPosition is tuned for THIS image's own composition
    // (cathedral spires + bridge crossing sit above the diagram's vertical
    // midpoint) rather than reused from any other state's crop values.
    img: `${WEB_ASSET_BASE}/hero/sb_hero_current_9x16_v01.webp`,
    objectFit: "cover",
    objectPosition: "center 38%",
    mobile: {
      // Mobile viewports are close enough to this image's own ~9:16
      // aspect that "cover" already shows nearly the whole diorama with
      // only minor left/right cropping — no special vertical bias needed,
      // same as "before"'s own mobile override immediately below.
      objectPosition: "center center"
    }
  },
  // ---------------------------------------------------------------------
  // LEGACY_REFERENCE_ONLY (Phase 2.6 TASK 1) — the previous provisional
  // "today-open" hero. Preserved on disk, untouched, at:
  //   ASSET_BASE + "/IMAGES/REFERENCE/ChatGPT Image 16. Aug. 2026, 23_59_19 (9).png"
  // i.e. 03_ASSETS/Steinerne_Bruecke/IMAGES/REFERENCE/ChatGPT Image 16. Aug.
  // 2026, 23_59_19 (9).png. NOT deleted, NOT referenced by any STATES entry
  // above, NOT deployed. Kept here only as a documentation anchor in case a
  // future session needs to compare against it.
  // ---------------------------------------------------------------------
  {
    key: "before",
    img: `${WEB_ASSET_BASE}/stage/sb_stage_1620262359151.webp`,
    // Pre-bridge river/hamlet diorama: content fills the frame edge-to-edge
    // (walled settlement top-left, riverside construction/boats bottom),
    // no single dominant horizontal focal point — near-default framing is
    // already correct, just made explicit/deliberate here.
    objectFit: "cover",
    objectPosition: "center 52%",
    mobile: { objectPosition: "center center" }
  },
  {
    key: "foundation",
    img: `${WEB_ASSET_BASE}/stage/sb_stage_1620262226314.webp`,
    // Isolated pier cutaway diorama on a plain gradient backdrop, single
    // object already horizontally centered; vertically the object's mass
    // sits slightly below the frame's midline.
    objectFit: "cover",
    objectPosition: "center 56%",
    mobile: { objectPosition: "center center" }
  },
  {
    key: "piers",
    // PHASE (2026-08-29, authorized scope): this chapter now shows the
    // approved museum 2.5D cutout (manifest slot_id "pfeiler_detail",
    // 03_ASSETS/Steinerne_Bruecke/2d/ASSET_SWAP_MAP.json) instead of a
    // full-bleed cover photo — see resolvePfeilerCutoutUrl()/
    // pfeilerCutoutPromise above. `img` below is ONLY the legacy fallback
    // used if that manifest resolution fails for any reason ("no orphans"
    // rule — this chapter must never render empty). isCutout:true switches
    // this state to the contain/transparent-cutout rendering path in
    // applyStageLayerStyle() instead of the standard cover treatment.
    img: `${WEB_ASSET_BASE}/stage/sb_stage_1720260000041.webp`,
    isCutout: true,
    objectFit: "contain",
    backgroundColor: "#050506",
    // Desktop: distinctly larger/more generous than mobile (Task E) — a
    // bigger cutout so it doesn't read as "lost" in a large dark frame.
    objectPosition: "center 30%",
    backgroundSize: "auto 84vh",
    mobile: {
      // Mobile: smaller absolute height so the cutout's bottom edge clears
      // the .stage__caption safe zone (bottom:78px + text block, plus
      // margin) with room to spare, biased toward the top so nearly all of
      // the resulting empty space falls below the image, not above it
      // (top only needs to clear the navbar/language switcher).
      objectPosition: "center 20%",
      backgroundSize: "auto 68vh"
    }
  },
  {
    key: "arches",
    img: `${WEB_ASSET_BASE}/stage/sb_stage_1620262226338.webp`,
    // Bird's-eye construction diorama: town top-left, the era-defining
    // detail (timber arch-centering wheels + crane) sits center-right,
    // lower-mid frame. Framed to keep that cluster in view rather than the
    // comparatively empty sand foreground at the very bottom.
    // CLASSIFICATION: KEEP.
    objectFit: "cover",
    objectPosition: "center 60%",
    mobile: { objectPosition: "58% center" }
  },
  {
    key: "medieval",
    img: `${WEB_ASSET_BASE}/stage/sb_stage_1620262226313.webp`,
    // CLASSIFICATION: NEEDS_REPLACEMENT (user-confirmed, 2026-08-29) — this
    // foggy/stylized bridge render is NOT an approved final asset for the
    // "1146–1275 / Mittelalterliche Vollendung" chapter. Kept displaying
    // for now per explicit instruction (an empty chapter is worse than a
    // provisional one) and repositioned like every other state, but this
    // image itself must be swapped for an approved asset in a future task —
    // do not treat it as final.
    objectFit: "cover",
    objectPosition: "center 55%",
    mobile: { objectPosition: "center center" }
  },
  {
    key: "transform19c",
    // OWNER-DIRECTED (2026-10-09): slot now shows the canonical K10 / 1903 tram
    // frame (replaces the 19th-century scaffold render; its source file stays on disk).
    img: `${KFRAMES_4K_WEB_BASE}/sb_k10_1080_v01.webp`,
    objectFit: "cover",
    objectPosition: "center center",
    mobile: { objectPosition: "center center" }
  },
  {
    key: "restoration",
    img: `${WEB_ASSET_BASE}/stage/sb_stage_1620262359188.webp`,
    // Post-restoration-era view: scaffolding/work detail sits on the bridge
    // deck itself (lower half of frame) rather than on the spire.
    // CLASSIFICATION: KEEP.
    objectFit: "cover",
    objectPosition: "center 60%",
    mobile: { objectPosition: "center center" }
  },
  {
    key: "today-close",
    // PHASE 2.7C — REPLACED. Old placeholder-named legacy render
    // ("ChatGPT Image 23. Aug. 2026, 15_21_40.png", 2172x724 landscape) is
    // now LEGACY_REFERENCE_ONLY — preserved on disk at its original path,
    // untouched, no longer referenced by any code. New approved asset:
    // 03_ASSETS/Steinerne_Bruecke/IMAGES:HERO/sb_present_hero_v02.png
    // (1536x2752, ~9:16 portrait — matches the design system's
    // portrait-first convention better than the old landscape placeholder),
    // web-optimized derivative copied to WEB_ASSET_BASE/present/ per the
    // project's own "never point at a raw 03_ASSETS master" convention.
    img: `${WEB_ASSET_BASE}/present/sb_present_hero_v02_web.jpg`,
    // Portrait ~9:16 source on a portrait #stage viewport — plain full-bleed
    // "cover" is now the correct treatment (no more 3:1-in-portrait crop
    // problem the old landscape asset required "68%/74% center" to manage).
    objectFit: "cover",
    objectPosition: "center 42%",
    mobile: { objectPosition: "center 38%" }
  }
];

// ---------------------------------------------------------------------------
// Task D — FUTURE mapping preparation only (inert, NOT wired up, NOT
// applied). Documents the additional manifest slots the user has named as
// likely future swaps for other #stage chapters, so a later task can wire
// them without re-discovering the mapping. Do NOT read/use this object
// anywhere yet — no chapter besides "piers" is authorized for an asset swap
// in this task.
// ---------------------------------------------------------------------------
const FUTURE_STAGE_CUTOUT_MAPPINGS_NOT_APPLIED = {
  piers: "pfeiler_detail_cutout.webp", // APPLIED (this task) — see "piers" STATES entry above
  arches: "boegen_detail_cutout.webp", // NOT APPLIED — future candidate for the "arches" chapter
  // "FAHRBAHN"/deck has no equivalent #stage chapter today (fahrbahn is a
  // #museum25d chapter only) — named here only because the user referenced
  // it alongside the others; not a #stage state key.
  fahrbahn: "fahrbahn_main_cutout.webp", // NOT APPLIED — reference only, no matching #stage state
  construction: "bau_construction_cutout.webp" // NOT APPLIED — no matching #stage state today
};

// VIDEO_PATH (former FPV source constant, ".../VIDEO/FLYOVER/sb_flyover_city_8s_v01_web.mp4")
// removed — CONTENT HOTFIX, #videoChapter/FPV block deleted (see removal
// note further down this file). Master file untouched on disk.

let lang = getInitialLang();

// ---------------------------------------------------------------------------
// PHASE 2.6 — shared ZT typography adapter (TASK 2 intro-gate title, TASK 4
// historical reel title). One createZtTypography() instance is reused for
// BOTH beats — its title/lead registries are WeakMaps keyed by the actual
// DOM node, so multiple unrelated titles can share one instance safely
// (kframes-gallery.js does the same for its 12 K-frame captions). Each
// reveal call gets its own short-lived gsap.timeline() played once in real
// time (not scroll-scrubbed), exactly like kframes-gallery.js's
// revealFrameCaption() — tracked property state -> correct fromTo "from"
// values on the very first reveal, which the generic
// (k in cur) ? cur[k] : to[k] fallback cannot provide by itself.
// ---------------------------------------------------------------------------
const ztPropState = new Map();
function ztStFor(node) {
  if (!ztPropState.has(node)) ztPropState.set(node, {});
  return ztPropState.get(node);
}
function ztEngineSet(node, vars) {
  if (!node) return;
  Object.assign(ztStFor(node), vars);
  gsap.set(node, vars);
}
function ztEngineSetAll(nodes, vars) { nodes.forEach((n) => Object.assign(ztStFor(n), vars)); gsap.set(nodes, vars); }
function ztMakeTw(tl) {
  return function (node, at, dur, to, ease) {
    if (!node || !(dur > 0)) return;
    const cur = ztStFor(node);
    const from = {};
    Object.keys(to).forEach((k) => { from[k] = (k in cur) ? cur[k] : to[k]; });
    tl.fromTo(node, from, Object.assign({}, to, {
      duration: dur, ease: ease || "power2.out", immediateRender: false
    }), at);
    Object.assign(cur, to);
  };
}
function ztMakeTween(tl) {
  return function (node, from, to, at, dur, ease) {
    if (!node || !(dur > 0)) return;
    tl.fromTo(node, from, Object.assign({}, to, {
      duration: dur, ease: ease || "power2.out", immediateRender: false
    }), at);
  };
}
let ztActiveTw = null;
let ztActiveTween = null;
let ztTypoSingleton = null;

function getZtTypo() {
  if (ztTypoSingleton) return ztTypoSingleton;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  ztTypoSingleton = createZtTypography({
    engine: {
      set: ztEngineSet, setAll: ztEngineSetAll,
      tw: (n, a, d, to, e) => { if (ztActiveTw) ztActiveTw(n, a, d, to, e); },
      tween: (n, f, to, a, d, e) => { if (ztActiveTween) ztActiveTween(n, f, to, a, d, e); }
    },
    reducedMotion,
    desktop: window.matchMedia("(min-width: 900px)").matches
  });
  return ztTypoSingleton;
}

/** Reveal one beat (a container with data-reveal children) in real time,
 * once, starting `delay` seconds from now. Returns the shared typo instance
 * so the caller can also mount/fill titles beforehand. */
function ztRevealBeatNow(beat, delay) {
  if (!beat) return;
  const tl = gsap.timeline({ delay: delay || 0 });
  ztActiveTw = ztMakeTw(tl);
  ztActiveTween = ztMakeTween(tl);
  getZtTypo().revealBeat(beat, 0);
  ztActiveTw = null;
  ztActiveTween = null;
}

// ---------------------------------------------------------------------------
// Bootstrapping
// ---------------------------------------------------------------------------
function boot() {
  applyI18n(lang);
  populateLangButtons();
  applyThreeDFeatureFlag();
  renderStageCaptionShell();
  renderFacts();
  wireIntroGate();
  buildIntroMedia();       // PHASE 2.6 TASK 2 — cinematic video layer
  buildIntroTypography();  // PHASE 2.6 TASK 2 — ZT title reveal over it
  ztLogDebugState();
  ztLoadFeatureFlags();    // PHASE 3.0A — Section 7, read-only, non-gating
}
// PHASE 2.6B — defensive complement to the click-buffering fix in
// wireIntroGate(): `type="module"` scripts execute deferred, so on a slow
// enough load `document.readyState` can already be past "loading" (i.e.
// DOMContentLoaded has already fired) by the time this line runs — a bare
// `addEventListener("DOMContentLoaded", boot)` at that point would register
// for an event that already happened and boot() would simply never run.
// Checking readyState first is the standard, spec-safe pattern that removes
// this whole class of "registered after the fact" timing bugs regardless of
// why this module took a while to reach this line.
//
// BUG FOUND AND FIXED during verification of the above: calling boot()
// SYNCHRONOUSLY in the "else" branch crashed with
// "ReferenceError: Cannot access 'currentStateIndex' before initialization"
// — boot() (via populateLangButtons()) reads module-scope `let` bindings
// (e.g. `currentStateIndex`) that are declared FURTHER DOWN in this same
// file. Those declarations only exist once the module's own top-level code
// has finished running top-to-bottom; calling boot() immediately, mid-file,
// pre-empts that and hits the temporal dead zone. This would have made the
// "else" branch — precisely the slow-load path this fix targets — crash
// completely instead of merely lagging, a regression worse than the
// original bug. Fix: `queueMicrotask` defers the call to run after the
// CURRENT script (the rest of this module's synchronous top-level code,
// including every remaining declaration) has finished — not an arbitrary
// timeout, just "as soon as physically possible", still always before any
// user interaction can occur.
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", boot);
} else {
  queueMicrotask(boot);
}

// Applies THREE_D_ENABLED to the nav entry + section markup. Runs on every
// load regardless of flag value, so flipping the const is the only change
// needed to show/hide the whole chapter again.
function applyThreeDFeatureFlag() {
  const navBtn = document.querySelector('[data-scroll-to="#threeD"]');
  const section = document.getElementById("threeD");
  if (navBtn) navBtn.hidden = !THREE_D_ENABLED;
  if (section) section.hidden = !THREE_D_ENABLED;
}

function populateLangButtons() {
  document.querySelectorAll("[data-lang]").forEach((btn) => {
    btn.classList.toggle("is-active", btn.getAttribute("data-lang") === lang);
    btn.addEventListener("click", () => {
      lang = btn.getAttribute("data-lang");
      setLang(lang);
      applyI18n(lang);
      document.querySelectorAll("[data-lang]").forEach((b) =>
        b.classList.toggle("is-active", b === btn)
      );
      updateStageCaption(currentStateIndex, true);
      renderFacts();
      if (museumApi) museumApi.refreshLabels();
      if (kframesApi) kframesApi.refreshLabels();
      if (craftApi) craftApi.refreshLabels();
      if (mediaFeatureApi) mediaFeatureApi.refreshLabels();
      if (sbTimelineFilm) sbTimelineFilm.relabel();
      if (bruckmandlApi) bruckmandlApi.refreshLabels();
      const introStartBtn = document.getElementById("introStartBtn");
      if (introStartBtn) introStartBtn.textContent = t(lang, "introStart");
      applyMuteUI(); // PHASE 2.4A — re-translate both mute controls' labels
      // PHASE 2.6 — re-fill the two ZT-typography titles this file owns
      // (#introTitle / #reelTitle). setTitleText only rewrites pooled
      // characters' textContent, never their opacity/transform, so this is
      // safe even after a beat has already revealed (see zt-typography.js's
      // own "LANGUAGE SWITCHING — NO WRAPPER ACCUMULATION" note).
      const introTitleEl = document.getElementById("introTitle");
      if (introTitleEl) getZtTypo().setTitleText(introTitleEl, t(lang, "introTitle"));
      const reelTitleEl = document.getElementById("reelTitle");
      if (reelTitleEl) getZtTypo().setTitleText(reelTitleEl, t(lang, "reelTitle"));
      const reelReplayBtn = document.getElementById("reelReplayBtn");
      if (reelReplayBtn) reelReplayBtn.setAttribute("aria-label", t(lang, "reelReplayLabel"));
    });
  });
}

// ---------------------------------------------------------------------------
// Intro gate + PHASE 2.4A global mute control
// ---------------------------------------------------------------------------
// Default OFF, unchanged from before Phase 2.4A. This is now the single
// source of truth for BOTH mute controls (the intro-gate toggle AND the
// persistent navbar toggle added below) — toggling either updates the same
// `soundEnabled` flag, the same ZT_AUDIO_BUS master-mute state, and both
// controls' visual state together (see applyMuteUI()).
//
// PHASE 2.7 — minimal, additive cross-page preference continuity (main
// ZEITSPRUNG_V2/index.html <-> this bridge). sessionStorage only carries the
// visitor's ON/OFF PREFERENCE across a real page navigation — it can NEVER
// itself resume a suspended AudioContext (browser autoplay policy requires a
// real user gesture on THIS page too; see ZT_AUDIO_BUS.unlock() calls below,
// unchanged). Key shared with ../js/index-main.js: "zeitsprung:soundEnabled".
const ZT_SOUND_PREF_KEY = "zeitsprung:soundEnabled";
let soundEnabled = (function () {
  try { return sessionStorage.getItem(ZT_SOUND_PREF_KEY) === "1"; }
  catch (e) { return false; }
})();

// Re-applies the current `soundEnabled` state to every control that displays
// it. Called on toggle AND on every DE/EN/ES language switch (see
// populateLangButtons above), since the intro-gate label is translated text.
function applyMuteUI() {
  const introToggle = document.getElementById("introSoundToggle");
  const introLabel = document.getElementById("introSoundLabel");
  const navToggle = document.getElementById("navSoundToggle");
  if (introToggle) introToggle.classList.toggle("is-on", soundEnabled);
  if (introLabel) introLabel.textContent = t(lang, soundEnabled ? "introSoundOn" : "introSoundOff");
  if (navToggle) {
    navToggle.classList.toggle("is-on", soundEnabled);
    navToggle.setAttribute("aria-pressed", soundEnabled ? "true" : "false");
    // Reuses the already-approved introSoundOn/introSoundOff i18n strings as
    // this icon-only button's accessible name — no new copy needed.
    navToggle.setAttribute("aria-label", t(lang, soundEnabled ? "introSoundOn" : "introSoundOff"));
  }
}

// 07C-H adapter of the page's ONE sound state for js/zt-film.js players (never audible before the visitor's own gesture)
const sbFilmVideos = new Set();
const sbSoundSubs = new Set();
const sbSound = {
  isOn: () => soundEnabled,
  toggle: () => { ZT_AUDIO_BUS.unlock(); setSoundEnabled(!soundEnabled); },
  register: (v) => { sbFilmVideos.add(v); v.muted = !soundEnabled; },
  subscribe: (fn) => { sbSoundSubs.add(fn); },
};
function setSoundEnabled(next) {
  soundEnabled = next;
  // 06G.2B: the hero film has a real soundtrack — unmute only through this gesture-driven toggle; replay if it already ended.
  const iv = document.getElementById("introVideo"); const gate = document.getElementById("intro-gate");
  if (iv && gate && gate.style.display !== "none") { iv.muted = !next; if (next && iv.ended) { try { iv.currentTime = 0; } catch (e) {} const q = iv.play(); if (q && q.catch) q.catch(() => {}); } }
  // 06G.2B.1: an open ending-trailer follows the same single sound state (the toggle itself is the gesture)
  // 07C-H: films the visitor has touched (timeline, trailer) follow the same single sound state
  sbFilmVideos.forEach((v) => { v.muted = !next; });
  sbSoundSubs.forEach((fn) => { try { fn(); } catch (e) {} });
  ZT_AUDIO_BUS.setMuted(!soundEnabled); // master-gain ramp, never gates any visual/content behavior
  try { sessionStorage.setItem(ZT_SOUND_PREF_KEY, soundEnabled ? "1" : "0"); } catch (e) {}
  applyMuteUI();
}

function wireIntroGate() {
  const soundToggle = document.getElementById("introSoundToggle");
  applyMuteUI();
  soundToggle.addEventListener("click", () => {
    // AUDIO UNLOCK — this is a real user-gesture click handler, the correct
    // (and only sanctioned) place to resume a suspended AudioContext.
    // Idempotent: safe even if the visitor toggles sound on/off repeatedly.
    ZT_AUDIO_BUS.unlock();
    setSoundEnabled(!soundEnabled);
  });

  const startBtn = document.getElementById("introStartBtn");
  // 06G.2B — shared hero grammar: START + ALL MONUMENTS in one CTA row; compact ♪ moved to the hero corner.
  (() => { const gate = document.getElementById("intro-gate"); const all = gate && gate.querySelector(".intro-gate__all");
    if (gate && all && startBtn && !gate.querySelector(".intro-gate__cta")) { const row = document.createElement("div"); row.className = "intro-gate__cta"; startBtn.before(row); row.append(startBtn, all); }
    if (gate && soundToggle) gate.append(soundToggle); })();

  // Guarded so it can safely be called from two places (the normal click
  // listener below, and the PHASE 2.6B buffered-early-click check) without
  // ever double-activating — `startBtn.disabled` is the single source of
  // truth, checked and set atomically before anything else runs.
  function enterExperience() {
    if (startBtn.disabled) return;
    // Second real-gesture unlock attempt (safety net) — resume() on an
    // already-running/resuming context is a harmless no-op.
    ZT_AUDIO_BUS.unlock();
    startBtn.disabled = true;
    startExperience();
  }

  startBtn.addEventListener("click", enterExperience);
  setTimeout(() => { warmMuseum(); warmKframes(); }, 1800); // 2026-12-17: small JSON files only, after the entry screen is up

  // PHASE 2.6B — INTRO ENTRY RELIABILITY MICRO-FIX. See the inline script at
  // the top of index.html's <body> for the full root-cause explanation: a
  // click on #introStartBtn that lands before this module has finished
  // loading (a real race on a fresh/cold load, since type="module" scripts
  // execute deferred) previously did nothing, because no listener existed
  // yet. That inline script buffers such a click into `__ztIntroEarlyClick`
  // without acting on it. The instant the REAL listener above exists, this
  // checks that flag once and enters immediately — no polling, no timeout.
  if (window.__ztIntroEarlyClick) enterExperience();

  // PHASE 2.4A — persistent, discreet mute control covering the WHOLE
  // experience (the intro-gate toggle is only ever seen once, before the
  // visitor presses Start). Lives in the fixed top navbar (see index.html),
  // shares the exact same soundEnabled/ZT_AUDIO_BUS state as the toggle above.
  const navToggle = document.getElementById("navSoundToggle");
  if (navToggle) {
    navToggle.addEventListener("click", () => {
      ZT_AUDIO_BUS.unlock();
      setSoundEnabled(!soundEnabled);
    });
  }
}

// ---------------------------------------------------------------------------
// PHASE 2.6 — TASK 2: #intro-gate cinematic video layer.
//
// Enhances the EXISTING intro-gate (index.html) — no second, separate
// full-screen intro sequence is created. Layer order (back to front):
//   1. #introPosterImg  — the NEW hero image, ALWAYS present, always the
//      base layer. This is what a browser that blocks autoplay, fails to
//      decode the video, or simply never lets `canplay` fire ends up
//      showing — never a black stage.
//   2. #introVideo       — muted/playsinline, preload deferred, src assigned
//      here (not in markup) mirroring museum25d.js's ensureAssets()/
//      videoPreloadQueue lazy-preload discipline. Faded in (opacity 0 -> 1)
//      only once `playing` actually fires, so a blocked/slow/erroring
//      autoplay attempt never shows a flash of a black <video> box over the
//      poster.
//   3. .intro-gate__scrim — a dark gradient over both, for text legibility
//      (reuses the SAME visual language already on .intro-gate — no new
//      colours), sits under .intro-gate__inner's real content.
//
// Playback decision (documented per brief): a SINGLE play, no loop. The
// asset is an abstract material/texture mood piece (limestone, brick,
// cobblestone cubes on black), not a literal shot that needs to keep
// moving — letting it end and hold its last frame (native <video> behaviour
// for a non-looping, paused-at-end video) reads as the moment "settling"
// once the visitor has had time to read the eyebrow/title, exactly as the
// brief asks for, with zero extra timer/JS logic needed to fake that hold.
// ---------------------------------------------------------------------------
function buildIntroMedia() {
  const poster = document.getElementById("introPosterImg");
  const video = document.getElementById("introVideo");
  if (!poster) return;

  // Same NEW hero asset as STATES[0] ("today-open") — see that state's own
  // comment block above for full provenance. Using it here too means the
  // intro-gate's fallback state and the #stage's first state are visually
  // the same image, which reads as one coherent opening beat rather than
  // two different pictures.
  poster.src = encodeURI(`${WEB_ASSET_BASE}/hero/sb_hero_current_9x16_v01.webp`);

  if (!video) return;

  video.muted = true;
  video.playsInline = true;
  video.loop = false; // single play, see decision note above
  video.preload = "metadata"; // brief allows "none" or "metadata"; "metadata"
                               // lets the browser learn duration/dimensions
                               // immediately without downloading frame data
  video.setAttribute("poster", poster.src);

  // Deferred src assignment — the network request only starts here, at
  // DOMContentLoaded, not embedded in the HTML `src` attribute. This is a
  // single, small (~4.8MB) asset with no shared preload queue needed (the
  // brief explicitly says a dedicated queue is unnecessary for one video);
  // it simply never blocks first paint of the intro-gate's poster/text.
  // 06G.2B: owner hero SB_HERO_ENTRY_V1 (480x854 source, no upscale) — plays once, holds its last frame; sound only via the ♪ gesture.
  video.src = encodeURI(`${WEB_ASSET_BASE}/intro/sb_hero_entry_v1_480.mp4`);

  video.addEventListener("playing", () => {
    gsap.to(video, { opacity: 1, duration: 0.5, ease: "power1.out" });
  }, { once: true });

  video.addEventListener("error", () => {
    // Never a black box: hide the (broken) <video> entirely, poster stays
    // visible underneath exactly as it already is at rest.
    video.hidden = true;
  });

  // Real-gesture-independent autoplay attempt via the shared video-playback.js
  // runtime's activate(). If the browser blocks it, `playing` never fires,
  // the video stays at opacity 0 (see initial CSS state), and the poster
  // underneath is what the visitor sees — never a broken/empty layer. The
  // shared runtime's gesture-retry queue also catches this case the moment
  // the visitor's first real tap/click happens.
  activate(video, { id: "steinerneIntro", role: "intro" });
}

// ---------------------------------------------------------------------------
// PHASE 2.6 — TASK 2: #intro-gate title reveal via zt-typography.js.
//
// ZT_REVEAL_CHAR for the eyebrow/title (both short, identical across DE/EN/
// ES — "ZEITSPRUNG" / "STEINERNE BRÜCKE" — so no language-switch handling is
// needed: the intro-gate is only ever visible BEFORE the language switcher
// exists in the DOM, inside #app), ZT_REVEAL_LINE for the city/range lines,
// via ONE beat container (#introRevealGroup, data-reveal children already
// authored in index.html) — exactly the "beat" pattern zt-typography.js is
// built around, same as museum2d-scroll.js / kframes-gallery.js.
//
// Button-copy decision (documented per brief): #introStartBtn's existing
// approved copy ("ERLEBNIS STARTEN" / "START EXPERIENCE" / "EXPERIENCIA
// INICIAR", data-i18n="introStart") is LEFT UNCHANGED. The brief's
// "ENTDECKEN/EXPLORE/EXPLORAR" wording was explicitly flagged as
// illustrative, not mandatory; the existing string already communicates the
// same entry action, is already translated in all 3 languages, and
// `startExperience()`'s click flow is required to stay exactly as-is either
// way. Judgment call: not worth spending an already-approved, working
// trilingual string on a copy-only change with no structural benefit.
// ---------------------------------------------------------------------------
function buildIntroTypography() {
  const beat = document.getElementById("introRevealGroup");
  const title = document.getElementById("introTitle");
  if (!beat || !title) return;

  const typo = getZtTypo();
  // introTitle is identical across DE/EN/ES ("STEINERNE BRÜCKE") — measuring
  // just the current lang's string is sufficient, but max() across all three
  // costs nothing and future-proofs a per-monument copy change.
  const poolSize = Math.max(
    ztVisualLength(t("de", "introTitle")),
    ztVisualLength(t("en", "introTitle")),
    ztVisualLength(t("es", "introTitle"))
  );
  typo.mountTitle(title, poolSize, "intro-gate__title-line");
  typo.setTitleText(title, t(lang, "introTitle"));
  typo.initBeat(beat);

  // Small delay so the intro video has a beat on screen before the type
  // reveals over it (Task 2's requested sequencing: video establishes ->
  // typography reveals -> start action). 0.5s is a restrained choice, not a
  // measured/approved design-system value — documented judgment call.
  ztRevealBeatNow(beat, 0.5);
}

async function startExperience() {
  const intro = document.getElementById("intro-gate");
  const preloader = document.getElementById("preloader");
  const preloaderFill = document.getElementById("preloaderFill");
  const preloaderPct = document.getElementById("preloaderPct");

  // 06G.2B — single entry (MONUMENT ENTRY STANDARD): the hero stays visible, a thin gold line shows readiness,
  // no percentage screen; the hero fades only when the experience is revealed (revealApp).
  preloader.classList.add("preloader--line");
  preloader.hidden = false;
  gsap.fromTo(preloader, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3 });

  // Resolve the manifest-driven pfeiler cutout (kicked off at module load,
  // see pfeilerCutoutPromise above) before building the asset preload list,
  // so the "piers" state's actual final image gets preloaded — not the
  // legacy fallback — whenever resolution succeeds. Already-settled by now
  // in virtually every real session (user had to open the intro gate and
  // click Start first); awaited here only as a correctness safety net.
  const pfeilerUrl = await pfeilerCutoutPromise;
  if (pfeilerUrl) {
    const piersState = STATES.find((s) => s.key === "piers");
    if (piersState) piersState.img = pfeilerUrl;
  }

  const assetsToLoad = STATES.map((s) => s.img);
  let loaded = 0;

  const updateProgress = () => {
    loaded++;
    const pct = Math.round((loaded / assetsToLoad.length) * 100);
    gsap.to(preloaderFill, { width: pct + "%", duration: 0.25, ease: "power1.out" });
    if (preloaderPct) preloaderPct.textContent = "";
    if (loaded >= assetsToLoad.length) {
      setTimeout(revealApp, 250);
    }
  };

  // 07D: the first picture opens the experience; the rest follows in story order, two at a time, each with two retries
  let nextI = 0;
  const flying = new Set(); // 06H.1: pictures still travelling give their place to a film that starts, and come back afterwards
  const hold = () => flying.forEach((f) => { f.held = true; f.img.removeAttribute("src"); }); document.addEventListener("zt:film-focus", hold);
  let backT = 0; const comeBack = () => { clearTimeout(backT); if (filmBusy()) return; if (viewBusy()) { backT = setTimeout(comeBack, 400); return; } flying.forEach((f) => { if (f.held) { f.held = false; f.img.src = encodeURI(f.src); } }); };
  document.addEventListener("zt:view-wait", () => { if (!appRevealed) return; hold(); clearTimeout(backT); backT = setTimeout(comeBack, 400); });
  document.addEventListener("zt:film-free", () => setTimeout(comeBack, 0));
  const loadOne = (src, n) => new Promise((res0) => {
    const img = new Image(); if (n < 2) img.fetchPriority = "high"; const f = { img, src, held: false }; flying.add(f); const res = () => { flying.delete(f); res0(); };
    let tries = 0; img.onload = res; img.onerror = () => { if (f.held) return; if (tries++ < 2) setTimeout(() => { img.src = ""; img.src = encodeURI(src); }, 900 * tries); else res(); };
    img.src = encodeURI(src);
  }).then(updateProgress);
  const lane = async () => { while (nextI < assetsToLoad.length) { for (let k = 0; filmBusy() || (appRevealed && k < 30 && viewBusy()); k++) await new Promise((r) => setTimeout(r, 300)); const i = nextI++; await loadOne(assetsToLoad[i], i); if (i === 1 || assetsToLoad.length < 2) setTimeout(revealApp, 250); } };
  lane(); lane();

  // Safety timeout in case an asset never fires load/error
  setTimeout(() => {
    if (loaded < assetsToLoad.length) revealApp();
  }, 4500);
}

let appRevealed = false;
function revealApp() {
  if (appRevealed) return; appRevealed = true;
  const preloader = document.getElementById("preloader");
  const app = document.getElementById("app");
  const intro = document.getElementById("intro-gate");
  const iv = document.getElementById("introVideo");
  if (iv) { try { iv.pause(); } catch (e) {} setTimeout(() => { if (!iv.getAttribute("src")) return; iv.removeAttribute("src"); iv.preload = "none"; try { iv.load(); } catch (e) {} }, 900); } // 07D: the entry film is over — it must not keep downloading
  if (intro) gsap.to(intro, { autoAlpha: 0, duration: 0.6, ease: "power2.out", onComplete: () => { intro.style.display = "none"; } });

  gsap.to(preloader, {
    autoAlpha: 0,
    duration: 0.5,
    onComplete: () => { preloader.hidden = true; }
  });

  app.hidden = false;
  gsap.fromTo(app, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.7, delay: 0.15 });

  initLenisAndScroll();
}

// ---------------------------------------------------------------------------
// Stage caption shell (year / title / text / dots)
// ---------------------------------------------------------------------------
let currentStateIndex = 0;

function renderStageCaptionShell() {
  const dotsWrap = document.getElementById("stageDots");
  dotsWrap.innerHTML = "";
  STATES.forEach((_, i) => {
    const dot = document.createElement("span");
    dot.className = "stage__dot" + (i === 0 ? " is-active" : "");
    dot.dataset.index = String(i);
    dotsWrap.appendChild(dot);
  });
  updateStageCaption(0, true);
}

function updateStageCaption(index, force) {
  if (!force && index === currentStateIndex) return;
  currentStateIndex = index;
  const s = DICT[lang].states[index] || DICT.de.states[index];
  const yearEl = document.getElementById("stateYear");
  const titleEl = document.getElementById("stateTitle");
  const textEl = document.getElementById("stateText");
  yearEl.textContent = s.year;
  titleEl.textContent = s.title;
  textEl.textContent = s.text;

  document.querySelectorAll(".stage__dot").forEach((d) => {
    d.classList.toggle("is-active", Number(d.dataset.index) === index);
  });
}

// ---------------------------------------------------------------------------
// Facts chapter
// ---------------------------------------------------------------------------
function renderFacts() {
  const d = DICT[lang];
  setText("factBaubeginnLabel", d.factBaubeginn);
  setText("factFertigstellungLabel", d.factFertigstellung);
  setText("factBoegenLabel", d.factBoegen);
  setText("factBoegenNote", d.factBoegenNote);
  setText("factPfeilerLabel", d.factPfeilerLabel);
  setText("factPfeilerNote", d.factPfeilerNote);
  setText("factSourceNote", d.factSourceNote);
}
function setText(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}

// ---------------------------------------------------------------------------
// Lenis + GSAP ScrollTrigger orchestration
// ---------------------------------------------------------------------------
let portalRefs = null;

function initLenisAndScroll() {
  gsap.registerPlugin(ScrollTrigger);

  const lenis = new Lenis({
    duration: 1.15,
    smoothWheel: true,
    smoothTouch: false,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t))
  });

  // 2026-12-17: only while Lenis itself moves the page (wheel, jumps). With a finger ScrollTrigger already updates once per
  // frame by its own listener; doing it twice made the browser calculate styles twice.
  lenis.on("scroll", (l) => { if (l.isScrolling !== "native") ScrollTrigger.update(); });
  let rT = 0; window.__ztRefreshSoon = () => { clearTimeout(rT); rT = setTimeout(() => ScrollTrigger.refresh(), 140); }; // 07D: coalesces the language-switch refreshes
  if (/[?&]qa\b/.test(location.search)) window.__ztLenis = lenis; // QA-only handle (no effect on normal visits)

  gsap.ticker.add((time) => {
    lenis.raf(time * 1000);
  });
  gsap.ticker.lagSmoothing(0);

  // Portal motif
  const portalMount = document.getElementById("portal");
  portalRefs = buildPortal(portalMount);

  buildStageScrollTrigger();
  buildFactsReveal();
  wireFactCardHotspots();
  // PHASE 2.5 FIX (post-delivery, live-browser verification caught this):
  // wireKframesGallery() used to run independently, in parallel with
  // wireMuseum25D() — both are fire-and-forget async manifest fetches that
  // each create their own pinned ScrollTrigger the moment THEIR OWN fetch
  // resolves. kframes-gallery's manifest is a single small JSON file;
  // museum25d's is two. On a fast/cached load, kframes' fetch can resolve
  // and create its ScrollTrigger BEFORE the museum section's pin-spacer
  // exists — confirmed live: kframes' measured start/end range then landed
  // entirely INSIDE the museum's range (measured against the pre-spacer,
  // shorter page layout), and a later ScrollTrigger.refresh() did not
  // reliably self-correct it once that wrong spacer was already inserted.
  // Fix: wireMuseum25D() now returns its init promise; kframes is wired
  // only once that promise settles, so its own ScrollTrigger.create() can
  // never run before the museum's pin-spacer is in the DOM.
  // MUSEUM PHOTO GALLERY (2026-11-11): built synchronously BEFORE the pinned
  // museum / K-frames ScrollTriggers are created, so its (fixed-ratio) height
  // is already part of the layout they measure.
  craftApi = initCraftGallery({ t, getLang: () => lang });
  wireMediaFeatures();
  wireMuseum25D(lenis).then(() => wireKframesGallery(lenis)).then(() => wireBruckmandl(lenis));
  // buildHistoricalReel() / buildVideoChapter() calls removed — CONTENT
  // HOTFIX (both functions themselves also deleted, see their removal note
  // further down this file, right before wireNav()).
  // Skipped entirely while disabled — no GLB fetch, no Three.js scene/
  // renderer/camera setup, no scroll-triggered load-on-enter wiring at all
  // (not just a visual hide) — see THREE_D_ENABLED above.
  if (THREE_D_ENABLED) wireThreeDChapter();
  wireNav(lenis);
  wireTrailerSection();
  mountSources({ monument: "steinerne-bruecke", before: document.getElementById("sbEnd") }); // 07D
  window.__ztScrollTo = (el) => lenis.scrollTo(el, { offset: -56 }); // shared modules scroll through Lenis on this page
  wireEnding();
  wireZoom(lenis);

  // Reveal nav + scroll hint
  gsap.to(".navbar", { autoAlpha: 1, y: 0, duration: 0.6, delay: 0.1 });
  gsap.to(".scroll-hint", { autoAlpha: 1, duration: 0.6, delay: 0.4 });

  // .scroll-hint is a "start scrolling" nudge only — it previously had no
  // dismissal logic at all, so it stayed at opacity 1 for the rest of the
  // page and could visually collide with the museum caption (bottom-left) once
  // the museum pinned stage actually reached its full mobile height (see
  // the "trigger: sticky" pin fix note in museum25d.js). Once the visitor
  // has actually started scrolling there is nothing left to hint at, so we
  // fade it out once and never re-show it — this removes the collision at
  // every pinned/sticky section on the page, not just the museum one.
  let scrollHintDismissed = false;
  lenis.on("scroll", (e) => {
    if (scrollHintDismissed) return;
    const y = typeof e.scroll === "number" ? e.scroll : window.scrollY;
    if (y > 40) {
      scrollHintDismissed = true;
      gsap.to(".scroll-hint", { autoAlpha: 0, duration: 0.4, ease: "power1.out" });
    }
  });

  // 2026-12-17: the endless CSS animations of the museum dust and of the Bruckmandl points rest while nobody can see them
  // (they made the browser recalculate styles on every frame of the whole page).
  const rest = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle("zt-rest", !e.isIntersecting)), { rootMargin: "25% 0px" });
  ["museum25d", "bruckmandl"].forEach((id) => { const s = document.getElementById(id); if (s) rest.observe(s); });

  ScrollTrigger.refresh();
}

// Applies a STATES entry's per-state visual fields (Task A) to whichever
// .stage__bg-layer is being made to show it — cover/photo states get
// background-size:cover with a per-state focal position; the "piers" cutout
// state (isCutout:true) instead gets a dark backdrop color + contain-style
// fixed-height sizing so the transparent RGBA cutout renders uncropped,
// never stretched/cropped like a cover photo would. Mobile overrides
// (<=899px) are read from state.mobile when present.
const STAGE_MOBILE_MQ = window.matchMedia("(max-width: 899px)");

function applyStageLayerStyle(layer, state) {
  if (!layer || !state) return;
  const isMobile = STAGE_MOBILE_MQ.matches;
  if (state.isCutout) {
    const position = (isMobile && state.mobile && state.mobile.objectPosition) || state.objectPosition || "center";
    const size = (isMobile && state.mobile && state.mobile.backgroundSize) || state.backgroundSize || "auto 80vh";
    layer.style.backgroundColor = state.backgroundColor || "#050506";
    layer.style.backgroundRepeat = "no-repeat";
    layer.style.backgroundSize = size;
    layer.style.backgroundPosition = position;
  } else {
    const position = (isMobile && state.mobile && state.mobile.objectPosition) || state.objectPosition || "center";
    layer.style.backgroundColor = "";
    layer.style.backgroundRepeat = "";
    layer.style.backgroundSize = "cover";
    layer.style.backgroundPosition = position;
  }
}

function buildStageScrollTrigger() {
  const stage = document.getElementById("stage");
  const layerA = document.querySelector(".stage__bg-layer--a");
  const layerB = document.querySelector(".stage__bg-layer--b");

  // Tracks which STATES index each alternating layer currently displays, so
  // a viewport-breakpoint change (STAGE_MOBILE_MQ) can re-apply the correct
  // mobile/desktop styling to whichever layer is currently on screen without
  // needing to re-derive it from scroll progress.
  let layerAStateIndex = 0;
  let layerBStateIndex = Math.min(1, STATES.length - 1);

  layerA.style.backgroundImage = `url("${encodeURI(STATES[layerAStateIndex].img)}")`;
  layerA.style.opacity = "1";
  applyStageLayerStyle(layerA, STATES[layerAStateIndex]);
  layerB.style.backgroundImage = `url("${encodeURI(STATES[layerBStateIndex].img)}")`;
  layerB.style.opacity = "0";
  applyStageLayerStyle(layerB, STATES[layerBStateIndex]);

  // 06H.1: while a film starts, a stage background that has not arrived yet (and is off screen) stops downloading; it is
  // set again when the film has its reserve or when the stage comes back into view.
  let bgHeld = false;
  const bgGive = () => { const r = stage.getBoundingClientRect(); if (r.bottom > -innerHeight * 0.3 && r.top < innerHeight * 1.3) return; bgHeld = true; layerA.style.backgroundImage = "none"; layerB.style.backgroundImage = "none"; };
  const bgBack = () => { if (!bgHeld) return; bgHeld = false; layerA.style.backgroundImage = `url("${encodeURI(STATES[layerAStateIndex].img)}")`; layerB.style.backgroundImage = `url("${encodeURI(STATES[layerBStateIndex].img)}")`; };
  document.addEventListener("zt:film-focus", bgGive);
  document.addEventListener("zt:film-free", () => setTimeout(() => { if (!filmBusy()) bgBack(); }, 0));
  new IntersectionObserver((es) => { if (es[es.length - 1].isIntersecting) bgBack(); }, { rootMargin: "60% 0px" }).observe(stage);

  const segmentCount = STATES.length - 1; // transitions between states
  const painted = new Map();
  const paint = (layer, opacity, scale) => {
    const k = opacity + "|" + scale; if (painted.get(layer) === k) return; painted.set(layer, k);
    layer.style.opacity = opacity; layer.style.transform = `scale(${scale})`;
  };

  const st = ScrollTrigger.create({
    trigger: stage,
    start: "top top",
    end: `+=${segmentCount * 100}%`,
    scrub: 0.6,
    pin: ".stage__sticky",
    anticipatePin: 1,
    onUpdate: (self) => {
      const progress = self.progress; // 0..1 across the whole stage
      const scaled = progress * segmentCount;
      const idx = Math.min(STATES.length - 1, Math.floor(scaled));
      const localT = scaled - idx; // 0..1 crossfade progress within this segment

      const fromLayer = idx % 2 === 0 ? layerA : layerB;
      const toLayer = idx % 2 === 0 ? layerB : layerA;

      const nextIdx = Math.min(STATES.length - 1, idx + 1);
      const toIsLayerA = toLayer === layerA;
      const toStateIndexChanged = toIsLayerA ? layerAStateIndex !== nextIdx : layerBStateIndex !== nextIdx;
      if (toStateIndexChanged) {
        toLayer.style.backgroundImage = `url("${encodeURI(STATES[nextIdx].img)}")`;
        applyStageLayerStyle(toLayer, STATES[nextIdx]);
        if (toIsLayerA) layerAStateIndex = nextIdx; else layerBStateIndex = nextIdx;
      }

      // Subtle parallax scale so the crossfade never feels like a flat cut.
      // 2026-12-17: written directly. gsap.set() built four throw-away tweens per frame for the same two values.
      paint(fromLayer, 1 - localT, 1 + localT * 0.04);
      paint(toLayer, localT, 1.04 - localT * 0.04);

      const displayIdx = localT > 0.5 ? nextIdx : idx;
      updateStageCaption(displayIdx);

      animatePortal(progress, localT, idx);
    }
  });

  // Re-apply the active per-state styling when crossing the mobile/desktop
  // breakpoint (e.g. device rotation, browser resize) — inline styles set
  // above would otherwise stay frozen at whichever breakpoint was active
  // when a given layer's background was last assigned.
  const handleStageBreakpointChange = () => {
    applyStageLayerStyle(layerA, STATES[layerAStateIndex]);
    applyStageLayerStyle(layerB, STATES[layerBStateIndex]);
    ScrollTrigger.refresh();
  };
  if (STAGE_MOBILE_MQ.addEventListener) {
    STAGE_MOBILE_MQ.addEventListener("change", handleStageBreakpointChange);
  } else if (STAGE_MOBILE_MQ.addListener) {
    // Safari <14 fallback
    STAGE_MOBILE_MQ.addListener(handleStageBreakpointChange);
  }

  return st;
}

let portalOrigin = false, portalIdx = -1, portalOpen = -1, portalTurn = null; // 2026-12-16: write only what changed; the origins are set once
function animatePortal(globalProgress, localT, idx) {
  if (!portalRefs) return;
  const { ringOuter, ringMid, aperture, dial, svg } = portalRefs;

  // The portal "opens" over the first ~30% of the journey, then holds open,
  // and its rings rotate continuously to suggest the passage of time.
  const openAmount = Math.min(1, globalProgress / 0.3);
  const apertureScale = 0.55 + openAmount * 0.45;
  if (openAmount !== portalOpen) {
  portalOpen = openAmount;
  aperture.setAttribute("r", 40 + apertureScale * 52); aperture.style.opacity = 0.12 + openAmount * 0.1;
  ringOuter.setAttribute("r", 150 + openAmount * 20);
  ringMid.setAttribute("r", 110 + openAmount * 20);
  }

  const rotation = globalProgress * 220;
  if (!portalOrigin) {
    portalOrigin = true;
    svg.style.transformOrigin = dial.style.transformOrigin = "50% 50%";
  }
  if (rotation !== portalTurn) { // 2026-12-17: direct, same geometry (the dial marks turn 0.6 times as fast as the rings)
    portalTurn = rotation;
    svg.style.transform = `rotate(${rotation}deg)`;
    dial.style.transform = `rotate(${rotation * 0.6}deg)`;
  }

  if (idx === portalIdx) return;
  portalIdx = idx;

  // Era-tinted stroke: cool stone-grey pre-construction -> warm limestone during
  // build -> present-day neutral gold.
  const eraColors = [
    "rgba(226,232,240,0.55)", // today open
    "rgba(148,163,184,0.5)",  // before
    "rgba(180,160,120,0.6)",  // foundation
    "rgba(196,170,120,0.65)", // piers
    "rgba(212,175,120,0.7)",  // arches
    "rgba(214,190,150,0.6)",  // medieval
    "rgba(200,180,190,0.55)", // 19th c.
    "rgba(160,180,200,0.55)", // restoration
    "rgba(226,232,240,0.6)"   // today close
  ];
  const color = eraColors[Math.min(idx, eraColors.length - 1)];
  gsap.set([ringOuter, ringMid], { stroke: color });
}

// ---------------------------------------------------------------------------
// 2.5D museum chapter (Steinerne Brücke isolated on museum backdrop)
// ---------------------------------------------------------------------------
let museumApi = null;

function wireMuseum25D(lenis) {
  const section = document.getElementById("museum25d");
  if (!section) return Promise.resolve(); // PHASE 2.5 — caller now chains .then()

  gsap.fromTo(
    section.querySelector(".museum__inner"),
    { autoAlpha: 0, y: 30 },
    {
      autoAlpha: 1,
      y: 0,
      duration: 0.8,
      ease: "power2.out",
      scrollTrigger: {
        trigger: section,
        start: "top 78%",
        toggleActions: "play none none reverse"
      }
    }
  );

  // initMuseum25D is async — it fetches the manifest-driven asset registry
  // (03_ASSETS/Steinerne_Bruecke/2d/ASSET_SWAP_MAP.json) before resolving.
  // PHASE 2.5 — returned so the caller can chain wireKframesGallery() after
  // this fully resolves (see that call site's comment for why).
  return initMuseum25D({ section, t, getLang: () => lang, lenis }).then((api) => {
    museumApi = api;
    // PHASE 2.5 FIX (post-delivery, live-browser verification caught this):
    // museum25d.js and kframes-gallery.js each independently fetch their own
    // manifest and create their own pinned ScrollTrigger the moment THEIR
    // OWN fetch resolves, with no coordination between the two. If
    // kframes-gallery's (smaller, single-file) manifest fetch resolves
    // before this museum fetch does, its ScrollTrigger gets created and
    // measured BEFORE this section's pin-spacer exists yet — confirmed live:
    // the K-frame gallery's trigger reported a start/end range that
    // OVERLAPPED the museum's own range entirely, because it was measured
    // against the pre-spacer (shorter) page layout. This module resolves
    // later and is higher up the page, so refreshing here (now that its own
    // pin-spacer is inserted) is the correct point to re-settle any
    // sibling trigger below it that has `invalidateOnRefresh: true`
    // (kframes-gallery.js's trigger does) — a plain fire-and-forget
    // coordination fix, not a new shared init-order system.
    if (window.ScrollTrigger) ScrollTrigger.refresh();
  });
}

// ---------------------------------------------------------------------------
// PHASE 2.5 — K01–K12 historical visual gallery (#kframesGallery). A NEW,
// separate module — see js/kframes-gallery.js's own header for the full
// scope note. This wiring function only mirrors wireMuseum25D()'s
// fire-and-forget async-init pattern (the manifest fetch resolves well
// before the visitor scrolls this far down the page).
// ---------------------------------------------------------------------------
let kframesApi = null;
let mediaFeatureApi = null;

// 2026-10-08 — trailer / timeline film / bridge route. Poster-first, lazy
// video (see js/media-feature.js). No scroll listeners, no RAF.
// 06G.2B — chapter overlay on the language-neutral clean timeline (validated K-frame labels, measured seek times).
// 07C-H — the timeline film now uses the shared ZEITSPRUNG film player (js/zt-film.js) instead of native browser controls:
// lower documentary overlay (chapter · date · title, HTML only, DE/EN/ES), chapter chips from the VALIDATED chapter list
// (gap entries = no chip, no overlay), progress + elapsed / total, PLAY / PAUSE, SOUND (real soundtrack), FULLSCREEN (phones).
let sbTimelineFilm = null;
function wireTimelineChapters() {
  const host = document.getElementById("timelineFilmHost");
  if (!host) return;
  const list = () => (SB_CH[lang] || SB_CH.de).tlv;
  const N = SB_CH.de.tlv.filter((c) => c && c.y).length;
  sbTimelineFilm = mountFilm(host, {
    mode: "timeline",
    src: `${STEINERNE_VIDEO_WEB4_BASE}/sb_timeline_clean_v1_720.mp4`,
    srcLite: `${STEINERNE_VIDEO_WEB4_BASE}/sb_timeline_clean_v1_540_lite.mp4`,
    poster: `${STEINERNE_VIDEO_WEB4_BASE}/sb_timeline_clean_poster_v1_720.webp`,
    duration: 154.2, cues: SB_CH_T, hasAudio: true, sound: sbSound,
    alt: () => t(lang, "mfTimelineTitle"),
    chapter: (i) => { const c = list()[i]; if (!c || !c.y) return null; const n = list().slice(0, i + 1).filter((x) => x && x.y).length; return { k: String(n).padStart(2, "0") + " / " + String(N).padStart(2, "0"), s: c.y, t: c.h, chip: c.y }; },
  });
}
function wireMediaFeatures() {
  wireTimelineChapters();
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  mediaFeatureApi = initMediaFeatures({
    root: document,
    base: STEINERNE_VIDEO_WEB4_BASE,
    playLabel: () => t(lang, "mfPlay"),
    reducedMotion
  });
}

function wireKframesGallery(lenis) {
  const section = document.getElementById("kframesGallery");
  if (!section) return;

  gsap.fromTo(
    section.querySelector(".kf__inner"),
    { autoAlpha: 0, y: 30 },
    {
      autoAlpha: 1,
      y: 0,
      duration: 0.8,
      ease: "power2.out",
      scrollTrigger: {
        trigger: section,
        start: "top 78%",
        toggleActions: "play none none reverse"
      }
    }
  );

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  initKframesGallery({ section, t, getLang: () => lang, lenis, reducedMotion }).then((api) => {
    kframesApi = api;
  });
}

// ---------------------------------------------------------------------------
// BRUCKMANDL MODULE — first visible local preview (#bruckmandl). Mirrors
// wireKframesGallery()'s own fire-and-forget async-init pattern above.
// NOT yet linked from monuments.config.json's featureFlags.brueckmandl and
// NOT yet wired to museum25d.js's HOTSPOTS extension point — see
// js/bruckmandl.js's own header for the full scope of this step.
// ---------------------------------------------------------------------------
let bruckmandlApi = null;

function wireBruckmandl(lenis) {
  const section = document.getElementById("bruckmandl");
  if (!section) return;

  gsap.fromTo(
    section.querySelector(".bruckmandl__inner"),
    { autoAlpha: 0, y: 30 },
    {
      autoAlpha: 1,
      y: 0,
      duration: 0.8,
      ease: "power2.out",
      scrollTrigger: {
        trigger: section,
        start: "top 78%",
        toggleActions: "play none none reverse"
      }
    }
  );

  initBruckmandl({ section, t, getLang: () => lang, lenis }).then((api) => {
    bruckmandlApi = api;
  });

  // Hotspot -> Bruckmandl bridge (see js/bruckmandl-hotspot-bridge.js).
  // Wired here via plain dependency injection (getApi/getLang closures) —
  // main.js is the only place that imports BOTH bruckmandl.js and the
  // bridge, so neither of those two feature modules needs to import the
  // other. Safe to call immediately: the bridge only registers a document-
  // level listener and reads bruckmandlApi lazily on every event, so it
  // does not need to wait for initBruckmandl()'s promise above to settle.
  initBruckmandlHotspotBridge({ getApi: () => bruckmandlApi, getLang: () => lang });
}

// ---------------------------------------------------------------------------
// Facts reveal (Baubeginn / Fertigstellung / Bögen / Pfeiler-unverified)
// ---------------------------------------------------------------------------
function buildFactsReveal() {
  gsap.utils.toArray(".fact-card").forEach((card, i) => {
    gsap.fromTo(
      card,
      { autoAlpha: 0, y: 40 },
      {
        autoAlpha: 1,
        y: 0,
        duration: 0.6,
        ease: "power2.out",
        scrollTrigger: {
          trigger: card,
          start: "top 85%",
          toggleActions: "play none none reverse"
        },
        delay: i * 0.08
      }
    );
  });
}

// ---------------------------------------------------------------------------
// Fact-card -> Bruckmandl hotspot bridge (Phase: bridge knowledge
// expansion). Owner-required pattern: "fact card -> dispatches a context
// event -> hotspot bridge listens -> provider resolves content." These
// cards do NOT import BRUCKMANDL_QA or the provider directly — they only
// dispatch the SAME BRUCKMANDL_HOTSPOT_EVENT the Bruckmandl module's own
// cutout/material cards already use (see bruckmandl.js's renderMediaStrip()
// for that existing precedent); STEINERNE_BRUECKE/js/bruckmandl-hotspot-
// bridge.js listens and resolves the id to a real topic
// (bridge_overview/arches/piers — see that file's HOTSPOT_TOPIC_MAP for the
// exact mapping and justification). Purely additive: buildFactsReveal()'s
// own scroll-reveal animation and the cards' existing content are
// untouched — this only adds role/tabindex/click+keydown affordances on
// top of the same DOM nodes.
// ---------------------------------------------------------------------------
const FACT_CARD_HOTSPOTS = [
  { labelId: "factBaubeginnLabel", hotspotId: "fact_baubeginn" },
  { labelId: "factFertigstellungLabel", hotspotId: "fact_fertigstellung" },
  { labelId: "factBoegenLabel", hotspotId: "fact_boegen" },
  { labelId: "factPfeilerLabel", hotspotId: "fact_pfeiler" }
];

let factCardHotspotsWired = false;
function wireFactCardHotspots() {
  if (factCardHotspotsWired) return; // idempotent — initLenisAndScroll() runs once, but never double-wire if it ever ran twice
  factCardHotspotsWired = true;

  FACT_CARD_HOTSPOTS.forEach(({ labelId, hotspotId }) => {
    const label = document.getElementById(labelId);
    const card = label && label.closest(".fact-card");
    if (!card) return; // defensive — no orphan wiring if the DOM ever changes

    card.classList.add("fact-card--hotspot"); // reuses the already-approved .bruckmandl__media-card--hotspot gold-accent affordance (css/style.css)
    card.setAttribute("role", "button");
    card.setAttribute("tabindex", "0");

    const fire = () => {
      document.dispatchEvent(new CustomEvent(BRUCKMANDL_HOTSPOT_EVENT, { detail: { hotspotId } }));
    };
    card.addEventListener("click", fire);
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " " || e.key === "Spacebar") {
        e.preventDefault();
        fire();
      }
    });
  });
}

// ---------------------------------------------------------------------------
// CONTENT HOTFIX — both #historicalReel's video content ("El puente en
// cámara rápida") and #videoChapter/FPV ("Sobrevolando el puente") were
// removed from the public visitor experience (owner-approved). This
// deleted buildHistoricalReel() and buildVideoChapter() (each function's
// ENTIRE reason to exist was building/scroll-triggering exactly one of
// these two now-removed presentation blocks) along with their call sites
// below. The Brückmandl status note that used to share #historicalReel's
// <section> was NOT part of this removal — it needs no JS at all (plain
// data-i18n text, walked generically by i18n.js's applyI18n()) and is
// untouched in index.html.
//
// NOT deleted, for low-risk future re-enable if ever needed: the master
// reel video (03_ASSETS/Steinerne_Bruecke/VIDEO/REELS/) and FPV video
// (03_ASSETS/Steinerne_Bruecke/VIDEO/FLYOVER/) files on disk, their web
// derivatives, and both sections' i18n strings in js/i18n.js (reelTitle/
// reelNote/reelEyebrow/reelReplayLabel/videoChapterTitle/videoChapterText/
// videoUnavailable — now orphaned, referenced by no data-i18n element).
// ---------------------------------------------------------------------------
// 3D chapter
// ---------------------------------------------------------------------------
let viewer = null;
let viewerLoaded = false;

function wireThreeDChapter() {
  const section = document.getElementById("threeD");
  const mount = document.getElementById("threeDMount");
  const loadingEl = document.getElementById("threeDLoading");
  const errorEl = document.getElementById("threeDError");
  const progressEl = document.getElementById("threeDProgress");

  gsap.fromTo(
    section.querySelector(".threed-chapter__inner"),
    { autoAlpha: 0, y: 30 },
    {
      autoAlpha: 1,
      y: 0,
      duration: 0.8,
      scrollTrigger: {
        trigger: section,
        start: "top 75%",
        toggleActions: "play none none reverse",
        onEnter: () => { if (!viewerLoaded) loadViewer(); }
      }
    }
  );

  function loadViewer() {
    viewerLoaded = true;
    import("./viewer3d.js").then(({ initViewer3D }) => {
      viewer = initViewer3D({
        mount,
        onLoadStart: () => { loadingEl.hidden = false; },
        onLoadProgress: (p) => { progressEl.textContent = Math.round(p * 100) + "%"; },
        onLoadDone: () => { loadingEl.hidden = true; },
        onLoadError: (err) => {
          loadingEl.hidden = true;
          errorEl.hidden = false;
          console.error("ZEITSPRUNG V2 — GLB load error:", err);
        }
      });
      viewer.load();
    });
  }
  document.getElementById("btn3dFront").addEventListener("click", () => viewer && viewer.setCameraPreset("front"));
  document.getElementById("btn3dThreeQuarter").addEventListener("click", () => viewer && viewer.setCameraPreset("threequarter"));
  document.getElementById("btn3dTop").addEventListener("click", () => viewer && viewer.setCameraPreset("top"));
  document.getElementById("btn3dReset").addEventListener("click", () => viewer && viewer.setCameraPreset("reset"));
}

// ---------------------------------------------------------------------------
// Nav
// ---------------------------------------------------------------------------
function wireNav(lenis) {
  document.querySelectorAll("[data-scroll-to]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetSel = btn.getAttribute("data-scroll-to");
      const targetEl = document.querySelector(targetSel);
      if (targetEl) lenis.scrollTo(targetEl, { offset: 0, duration: 1.2 });
    });
  });

}

// ---------------------------------------------------------------------------
// 06G.2B.1 — ZEITSPRUNG DESTINATION ENDING
// Destinations come from the platform route architecture (monuments.config.json:
// enabled + route, never the current monument). The static links in index.html
// carry the same routes as the no-JS / fetch-failure fallback.
// ---------------------------------------------------------------------------
const SB_SELF_ID = "steinerne-bruecke";
const SB_END_ORDER = ["dom-st-peter", "porta-praetoria", "altes-rathaus", "neupfarrplatz"];
const SB_END_LABEL = { "dom-st-peter": "DOM ST. PETER", "porta-praetoria": "PORTA PRAETORIA", "altes-rathaus": "ALTES RATHAUS", "neupfarrplatz": "NEUPFARRPLATZ" };

function wireEnding() {
  const dest = document.getElementById("sbEndDest");
  if (dest) {
    fetch("../monuments.config.json", { cache: "no-cache" }).then((r) => (r.ok ? r.json() : null)).then((cfg) => {
      const list = cfg && (Array.isArray(cfg.monuments) ? cfg.monuments : null);
      if (!list) return;
      const live = list.filter((m) => m && m.enabled === true && m.route && m.id !== SB_SELF_ID);
      live.sort((a, b) => (a.menu_order || a.order || 99) - (b.menu_order || b.order || 99));
      if (!live.length) return;
      dest.textContent = "";
      live.forEach((m) => {
        const a = document.createElement("a");
        a.className = "sb-end__btn";
        a.dataset.mid = m.id;
        a.href = "../" + String(m.route).replace(/^\/+/, "");
        a.textContent = SB_END_LABEL[m.id] || String(m.short_name || (m.name && (m.name.de || m.name)) || m.id).toUpperCase();
        dest.appendChild(a);
      });
    }).catch(() => { /* static fallback links stay */ });
  }
  const tb = document.getElementById("sbEndTrailer");
  if (tb) tb.addEventListener("click", openEndingTrailer);
}

// 07C-H — dedicated cinematic trailer section (#trailer) before the destination ending: the approved Neupfarrplatz
// title-card language (ZEITSPRUNG · STEINERNE BRÜCKE · subtitle · tagline), clean 15 s master, muted autoplay while
// visible, ZEITSPRUNG controls, sound only through the page's one state after the visitor's gesture.
let sbTrailerFilm = null;
function wireTrailerSection() {
  const host = document.getElementById("trailer");
  if (!host) return;
  sbTrailerFilm = mountFilm(host, {
    mode: "trailer",
    src: `${STEINERNE_VIDEO_WEB4_BASE}/sb_trailer_clean_v1_720.mp4`,
    poster: `${STEINERNE_VIDEO_WEB4_BASE}/sb_trailer_clean_poster_v1.jpg`,
    duration: 15.02, hasAudio: true, sound: sbSound,
    head: () => ({ e: t(lang, "trEyebrow"), h: t(lang, "trTitle"), p: t(lang, "trText") }),
    titleCard: () => ({ k: "ZEITSPRUNG", n: t(lang, "introTitle"), s: t(lang, "introCity") + " · " + t(lang, "introRange"), l: t(lang, "trLine") }),
    label: () => t(lang, "trEyebrow"),
    alt: () => t(lang, "trAlt"),
  });
}
function openEndingTrailer() {
  const sec = document.getElementById("trailer");
  if (!sec || !sbTrailerFilm) return;
  sec.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
  sbTrailerFilm.play();
}

// ---------------------------------------------------------------------------
// 06G.2B.1 — TAP TO ENLARGE (significant still visuals only: museum cutout plates
// and the 12 K-Frames; the craft gallery and the Bruckmandl viewer already have it).
// Opens the shared zs-viewer (black museum backdrop, contain, close, ESC, native
// pinch-zoom). Hidden whenever the current scene is a film, so no video is ever
// "enlarged" as a still. Lenis is stopped while any viewer is open (scroll lock).
// ---------------------------------------------------------------------------
const ZOOM_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
function effectiveOpacity(el, stop) {
  let o = 1;
  for (let e = el; e && e !== stop.parentElement; e = e.parentElement) {
    const cs = getComputedStyle(e);
    if (cs.display === "none" || cs.visibility === "hidden") return 0;
    o *= parseFloat(cs.opacity);
  }
  return o;
}
function dominantMedia(host, selector) {
  let best = null; let bo = 0.5;
  host.querySelectorAll(selector).forEach((el) => {
    if (el.tagName === "IMG" ? !(el.currentSrc && el.naturalWidth) : !(el.currentSrc || el.src)) return;
    const r = el.getBoundingClientRect();
    if (r.width < 60 || r.height < 30) return;
    const o = effectiveOpacity(el, host);
    if (o > bo) { bo = o; best = el; }
  });
  return best;
}
// K-Frames: the dominant still itself.
const kfStill = (host) => { const el = dominantMedia(host, ".kf__img"); return el && el.tagName === "IMG" ? el : null; };
// Museum: every chapter is now a film; the inspection view shows that chapter's approved still
// cutout plate (same exploded view, real pixels) — never a frame grabbed from the film.
const MUSEUM_STILL_FOR = { pfeiler_loop: "pfeiler_detail", boegen_loop: "boegen_detail", fahrbahn_loop: "fahrbahn_main", materials_loop: "material_stone", museumPendingVideo: "bau_construction", exploded_transition_assembly: "explosion_main", exploded_transition_disassembly: "explosion_main" };
const museumStill = (host) => {
  const el = dominantMedia(host, ".museum__flat-img, .museum__bridge, #museumPendingVideo");
  if (!el) return null;
  if (el.tagName === "IMG") return el.id === "museumBridgeImg" ? host.querySelector('img[data-slot="explosion_main"]') : el;
  const slot = MUSEUM_STILL_FOR[el.dataset.slot || el.id];
  const img = slot && host.querySelector(`img[data-slot="${slot}"]`);
  return img && (img.currentSrc || img.getAttribute("src")) ? img : null;
};
function wireZoom(lenis) {
  new MutationObserver(() => {
    const open = document.documentElement.classList.contains("zs-viewer-open");
    if (open) lenis.stop(); else lenis.start();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

  const zooms = [];
  const add = (host, finder, upgrade) => {
    if (!host) return;
    const b = document.createElement("button");
    b.type = "button";
    b.className = "zt-zoom";
    b.innerHTML = ZOOM_ICON;
    b.hidden = true;
    host.appendChild(b);
    const open = () => {
      const img = finder(host);
      if (!img) return;
      const src = img.currentSrc || img.src;
      openPhoto({ src: upgrade ? upgrade(src) : src, alt: img.alt || "" });
    };
    b.addEventListener("click", (e) => { e.stopPropagation(); open(); });
    host.addEventListener("click", (e) => {
      if (e.target.closest("button, a, input, select, textarea, [role='button']")) return;
      if (!b.hidden) open();
    });
    zooms.push({ b, host, finder });
  };
  add(document.getElementById("museumViewport"), museumStill);
  // K-Frames: the inspection view always uses the existing 1440 WebP derivative (real pixels, no upscale)
  add(document.querySelector("#kframesGallery .kf__stage"), kfStill, (src) => src.replace(/_(720|1080)_v01\.webp(\?.*)?$/, "_1440_v01.webp"));
  let due = 0;
  const refresh = () => {
    due = 0;
    zooms.forEach((z) => {
      const r = z.host.getBoundingClientRect();
      const onScreen = r.bottom > 0 && r.top < innerHeight;
      z.b.hidden = !(onScreen && z.finder(z.host));
      z.b.setAttribute("aria-label", t(lang, "zoomOpen"));
    });
  };
  const schedule = () => { if (!due) due = setTimeout(refresh, 220); };
  lenis.on("scroll", schedule);
  window.addEventListener("resize", schedule, { passive: true });
  setTimeout(refresh, 800);
}
