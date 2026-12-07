/* ZEITSPRUNG V2 — js/zt-paths.js
   ============================================================================
   ZT_PATHS — the ONE base-path authority for every JS module that needs to
   resolve a MASTER-only asset family (03_ASSETS/**, 02_CONTENT/**) from the
   browser, instead of hardcoding an absolute-from-server-root string like
   "/03_ASSETS/..." (works only on localhost:8020, served from the
   ZEITSPRUNG_MASTER filesystem root — breaks under any other base path,
   e.g. GitHub Pages' "/zeitsprung-preview/" subpath).

   WHY THIS NEEDS ONE REAL ENVIRONMENT BRANCH (not just a relative string)
   ---------------------------------------------------------------------------
   assets/ (the web-optimized derivative tree) lives INSIDE ZEITSPRUNG_V2/
   itself in both the local MASTER runtime and the deploy repo (the deploy
   repo IS a copy of ZEITSPRUNG_V2/ at its own root) — so a plain
   import.meta.url-relative string ("../assets/...") already resolves
   correctly in both places with zero branching (same technique zt-audio.js's
   SFX_ROOT already proved correct).

   03_ASSETS/ and 02_CONTENT/, however, are NOT inside ZEITSPRUNG_V2/ in the
   MASTER runtime — they are sibling folders four levels up, at the
   ZEITSPRUNG_MASTER project root (03_ASSETS/Steinerne_Bruecke/...,
   02_CONTENT/Steinerne_Bruecke/SOURCES/...). The deploy repo cannot reach
   outside its own repo, so 01_ARCHITECTURE/scripts/zeitsprung-sync.sh copies
   only the small subset actually needed straight into the DEPLOY REPO ROOT
   (one level up from js/), not four. Those two real, different folder depths
   cannot both be satisfied by one static relative string — so this file
   contains exactly one, centralized, self-referential environment check
   (based on THIS file's own import.meta.url, never on hostname/pathname
   guessing) and every consumer below imports the already-resolved constant
   instead of repeating that branch itself.

   Once a module imports from here, moving it from the MASTER runtime into
   the deploy repo is a pure file copy — no manual sed edit of any path
   constant, which is the whole point of this file (see
   01_ARCHITECTURE/PLATFORM_ARCHITECTURE_V3.md, Section 7).
   ============================================================================ */

/* F22 UNIVERSALIZATION (Lübeck, 2026-12-04) — WARNING 1 of the CORE export resolved here.
   The Regensburg build hardcoded one monument (STEINERNE_*). Paths are now
   resolved PER MONUMENT from the page itself:
     <html data-monument="holstentor" data-monument-dir="HOLSTENTOR">
   - web derivatives  -> assets/<monument-id>/...
   - content manifests -> <MONUMENT_DIR>/content/... (kframes, sources, stories)
   A new monument = new page folder + content/ + assets/<id>/ + one entry in
   monuments.config.json. No engine edits. The old STEINERNE_* names stay
   exported as deprecated ALIASES of the monument-scoped values so that any
   untouched lab module keeps loading (they never point at Regensburg). */
const SELF_URL = import.meta.url;
const SITE_ROOT = new URL("../", SELF_URL).href;
const DOC = (typeof document !== "undefined" && document.documentElement) ? document.documentElement : null;
export const MONUMENT_ID = (DOC && DOC.dataset.monument) || "";
export const MONUMENT_DIR = (DOC && DOC.dataset.monumentDir) || "";

const WEB_ROOT = SITE_ROOT + "assets/";
const ASSETS_ROOT = WEB_ROOT;    // F22: one derivative tree inside the site (no MASTER sibling folders)
const CONTENT_ROOT = SITE_ROOT;  // F22: content lives in <MONUMENT_DIR>/content/

export const ZT_PATHS = {
  isMasterRuntime: false,
  siteRoot: SITE_ROOT,
  assetsRoot: ASSETS_ROOT,
  contentRoot: CONTENT_ROOT,
  webRoot: WEB_ROOT,
  monument: MONUMENT_ID
};

export const SFX_ROOT = WEB_ROOT + "audio/sfx";

/* monument-scoped bases */
export const MONUMENT_WEB_ASSET_BASE = WEB_ROOT + (MONUMENT_ID || "_none");
export const MONUMENT_CONTENT_BASE = SITE_ROOT + (MONUMENT_DIR ? MONUMENT_DIR + "/" : "") + "content";
export const MONUMENT_VIDEO_BASE = MONUMENT_WEB_ASSET_BASE + "/video";
export const MONUMENT_SOURCES_URL = MONUMENT_CONTENT_BASE + "/sources.json";
export const MONUMENT_CONTENT_URL = MONUMENT_CONTENT_BASE + "/monument.content.json";
export const KFRAMES_MANIFEST_URL = MONUMENT_CONTENT_BASE + "/kframes.json";
export const KFRAMES_DEFAULT_ASSET_BASE = MONUMENT_WEB_ASSET_BASE + "/kframes";
export const KFRAMES_4K_WEB_BASE = MONUMENT_WEB_ASSET_BASE + "/kframes";
export const ASSET_SWAP_MANIFEST_URL = MONUMENT_CONTENT_BASE + "/ASSET_SWAP_MAP.json";
export const MUSEUM_CONTENT_MAP_URL = MONUMENT_CONTENT_BASE + "/MUSEUM_CONTENT_MAP.json";
export const MONUMENT_GLB_URL = MONUMENT_WEB_ASSET_BASE + "/3d/model.glb";
export const MONUMENT_ROUTE_JSON_URL = SITE_ROOT + "content/route.json";
export const MONUMENTS_CONFIG_URL = SITE_ROOT + "monuments.config.json";

/* deprecated aliases (pre-F22 names) — monument-scoped, never Regensburg */
export const STEINERNE_ASSET_BASE = MONUMENT_WEB_ASSET_BASE;
export const STEINERNE_WEB_ASSET_BASE = MONUMENT_WEB_ASSET_BASE;
export const STEINERNE_VIDEO_WEB4_BASE = MONUMENT_VIDEO_BASE;
export const STEINERNE_GLB_URL = MONUMENT_GLB_URL;
export const STEINERNE_SOURCES_URL = MONUMENT_SOURCES_URL;
export const STEINERNE_BRUCKMANDL_ASSET_BASE = MONUMENT_WEB_ASSET_BASE + "/guide";
export const STEINERNE_ROUTE_JSON_URL = MONUMENT_ROUTE_JSON_URL;
