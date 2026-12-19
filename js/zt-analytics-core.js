/* ZEITSPRUNG — js/zt-analytics-core.js · ZT_UNIVERSAL_ANALYTICS_V1.1 lean properties (2026-12-18; successor of ZT_ANALYTICS_CORE, ORDEN 040–042)
   ONE file for every city (Regensburg, Lübeck, future cities). The city is its own config: <city root>/monuments.config.json → site.analytics.
   Standard: 01_ARCHITECTURE/ZEITSPRUNG_UNIVERSAL_ANALYTICS_STANDARD_V1.md · switch/status tool: 01_ARCHITECTURE/scripts/analytics/zt_analytics.py
   Provider: Umami Cloud (free Hobby plan). Cookieless; no cookies, no user/visitor identifiers, no fingerprint, no IP kept by us; DNT/GPC honoured;
   visitor opt-out ?zt-optout=1 (revoked with ?zt-optout=0). Adds no visible UI. Exception to "fixed version + integrity": the Umami Cloud script
   (https://cloud.umami.is/script.js) is unversioned and changes server-side, so it cannot carry an integrity hash — documented in the standard.
   It loads ONLY when ALL hold: GLOBAL_ON · city enabled · websiteId · monument enabled · https · hostname listed in domains · default port ·
   path not a lab/preview · sampled in. Everything else (localhost, LAN IP of the QA server 8042, previews, labs, file:) = silent no-op.
   Local test mode (no network to Umami, ever): on a local host add ?zt-analytics-mock=1 → a stub window.umami records into window.__ZTA_LOG.
   BILLING (umami.is/pricing, read 2026-12-18): every pageview, every custom event AND every stored event property counts as one event;
   Hobby = 100K/month for ONE website, collection pauses when exceeded. So events carry 0–3 properties: city and monument come from the
   URL path (and data-tag), never repeated as properties (V1.1 lean properties). Budget per page view in billable units (1 + properties):
   budget.max_units_per_view (default 30, 3 reserved for visit_end), budget.max_per_name (default 3), once-keys, 1.2 s identical-event guard. Core events: visit · qr_visit · language_switch · video_play · video_complete · timeline_view ·
   timeline_use · hologram_view · hotspot · monument_select · share · copy_link · data-zt-event · visit_end (duration, always reserved).
   Detail events (section_view, section_time, scroll_depth, media_view, video_progress) only with budget.detail_events = true. */
const GLOBAL_ON = true; // GLOBAL SWITCH for all cities (zt_analytics.py on|off). false = nothing loads anywhere.
const ENGINE = "ZT_UNIVERSAL_ANALYTICS_V1";
const CONFIG_URL = new URL("../monuments.config.json", import.meta.url).href;
const LOCAL = /^(localhost|127(\.\d{1,3}){3}|0\.0\.0\.0|\[?::1\]?|.+\.local|.+\.test|.+\.localhost|10(\.\d{1,3}){3}|192\.168(\.\d{1,3}){2}|172\.(1[6-9]|2\d|3[01])(\.\d{1,3}){2})$/i;
const DEF_KINDS = { timeline: "timeline|zeitleiste|chronolog|cronolog", hologram: "holo", trailer: "trailer", kframe: "kframe|k_frame|evolution" };
const DEF_EXCLUDE = ["_LAB", "LAB/", "/05_REPORTS/", "_PREVIEW", "/qa/", "/QA_"];
const once = new Set(); const perName = new Map(); let last = { k: "", t: 0 }; let sent = 0;
let ready = false, cfg = null, B = { max_units_per_view: 30, max_per_name: 3, sample_rate: 1, detail_events: false }, K = {}; const queue = [];
const RESERVE = 3; // visit_end = 1 event + 2 properties
const page = () => (document.body && document.body.dataset.ztPage) || (/\/HOLSTENTOR\//i.test(location.pathname) ? "holstentor" : "index");
const monument = () => (document.body && document.body.dataset.ztMonument) || (page() !== "index" && cfg && cfg.monument) || "";
const lang = () => (document.documentElement.lang || "de").slice(0, 2).toLowerCase();
const slug = (v, n) => { v = String(v || "").toLowerCase().trim().slice(0, n || 32); return /^[a-z0-9][a-z0-9_.-]*$/.test(v) ? v : v ? "other" : ""; }; // no free text from URLs
const kindOf = (s) => { s = String(s || ""); for (const k of Object.keys(K)) if (K[k].test(s)) return k; return ""; };
const isMock = () => { if (!(location.protocol === "file:" || LOCAL.test(location.hostname))) return false; try { return window.__ZTA_MOCK === true || new URLSearchParams(location.search).get("zt-analytics-mock") === "1"; } catch (e) { return false; } };

function send(name, data, reserve) {
  if (!ready) { if (queue.length < 40) queue.push([name, data, reserve]); return; }
  if (!window.umami || typeof window.umami.track !== "function") return;
  const k = name + JSON.stringify(data || {}); const now = Date.now(); if (k === last.k && now - last.t < 1200) return; // no double fires
  const n = perName.get(name) || 0; if (n >= B.max_per_name) return;
  const d = {}; Object.keys(data || {}).forEach((x) => { if (data[x] !== "" && data[x] != null) d[x] = data[x]; }); // empty values are not stored (not billed)
  const units = 1 + Object.keys(d).length; // Umami bills the event + each stored property
  if (sent + units > B.max_units_per_view - (reserve ? 0 : RESERVE)) return;
  last = { k, t: now }; perName.set(name, n + 1); sent += units;
  try { Object.keys(d).length ? window.umami.track(name, d) : window.umami.track(name); } catch (e) {}
}
function track(name, data, key, reserve) { if (key) { if (once.has(key)) return; once.add(key); } send(name, data, reserve); }
window.ZTA = { track: (n, d) => track(String(n).slice(0, 40), d), get active() { return ready; }, get state() { return window.__ZTA_STATE; }, engine: ENGINE };

function disabled() {
  if (!GLOBAL_ON) return "global-off";
  if (isMock()) return "";
  if (location.protocol === "file:" || LOCAL.test(location.hostname)) return "local";
  if (location.protocol !== "https:" || location.port) return "preview";
  if (navigator.doNotTrack === "1" || window.doNotTrack === "1" || navigator.globalPrivacyControl === true) return "dnt";
  try { // ORDEN 042: opt-out persists in this browser (?zt-optout=1), revoked with ?zt-optout=0; Umami's own switch is honoured too
    const o = new URLSearchParams(location.search).get("zt-optout");
    if (o === "1") { localStorage.setItem("zt:optout", "1"); localStorage.setItem("umami.disabled", "1"); }
    if (o === "0") { localStorage.removeItem("zt:optout"); localStorage.removeItem("umami.disabled"); }
    if (localStorage.getItem("zt:optout") === "1" || sessionStorage.getItem("zt:optout") === "1") return "optout";
  } catch (e) {}
  return "";
}
function load(a) {
  if (isMock()) { // simulated provider: records, never contacts Umami
    window.__ZTA_LOG = window.__ZTA_LOG || [];
    if (!window.umami) window.umami = { __mock: true, track: (n, d) => { window.__ZTA_LOG.push({ name: n, data: d || {}, t: Math.round(performance.now()) }); } };
    window.__ZTA_LOG.push({ name: "pageview", data: { auto: true, city: a.city || "" }, t: Math.round(performance.now()) }); // what Umami's auto pageview would count
    return Promise.resolve(true);
  }
  return new Promise((res) => {
    if (window.umami || document.querySelector("script[data-website-id]")) return res(!!window.umami || "pending"); // never inject the tracker twice
    const s = document.createElement("script"); s.defer = true; s.src = (a.host || "https://cloud.umami.is").replace(/\/$/, "") + "/script.js";
    s.dataset.websiteId = a.websiteId; s.dataset.doNotTrack = "true"; s.dataset.excludeHash = "true"; s.dataset.excludeSearch = "true"; // URLs reach Umami without query strings
    if (a.domains && a.domains.length) s.dataset.domains = a.domains.join(",");
    if (a.tag) s.dataset.tag = a.tag; // segments cities (and optionally monuments) inside one Umami website
    s.onload = () => res(true); s.onerror = () => res(false); document.head.append(s);
  });
}

const pendingStep = new Map(); let activeMs = 0, activeSince = 0, maxDepth = 0;
function wire() {
  const qs = new URLSearchParams(location.search);
  const qr = qs.get("qr"); const isQr = (qs.get("utm_source") || "").toLowerCase() === "qr" || qr != null;
  let entry = isQr ? "qr" : "direct"; try { if (!isQr && document.referrer) entry = new URL(document.referrer).host === location.host ? "internal" : "referral"; } catch (e) {}
  const w = innerWidth; const device = w < 600 ? "mobile" : w < 1100 ? "tablet" : "desktop";
  activeSince = document.visibilityState === "visible" ? performance.now() : 0;
  let started = false; const t0 = performance.now();
  const start = () => { if (started) return; started = true; // after the page restored the visitor's saved language (zeitsprung_v2_lang)
    track("visit", { device, lang: lang(), entry }, "visit"); // city + monument = URL path of the event
    if (isQr) track("qr_visit", { qr: slug(qr) || "generic", campaign: slug(qs.get("utm_campaign")) }, "qr");
  };
  setTimeout(start, 1500); // queued until the provider is ready; a quicker exit sends it first (endVisit)
  let l0 = lang(); new MutationObserver(() => { const l = lang(); if (l === l0) return; l0 = l; if (!started && performance.now() - t0 < 1500) return; track("language_switch", { to: l }, "lang-" + l); }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });

  // visit duration (active = visible tab) + deepest scroll, sent ONCE when the visitor leaves/hides the page
  const endVisit = () => { start(); if (activeSince) { activeMs += performance.now() - activeSince; activeSince = 0; } const s = Math.round(activeMs / 1000); if (s < 2) return;
    track("visit_end", { duration: s < 10 ? "<10s" : s < 30 ? "10-30s" : s < 60 ? "30-60s" : s < 180 ? "1-3m" : s < 600 ? "3-10m" : "10m+", depth: maxDepth }, "visit_end", true); };
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") endVisit(); else activeSince = performance.now(); });
  addEventListener("pagehide", endVisit);
  let rq = 0; addEventListener("scroll", () => { if (rq) return; rq = requestAnimationFrame(() => { rq = 0; const h = document.documentElement.scrollHeight - innerHeight; if (h < 200) return; const p = Math.min(100, Math.round((scrollY / h) * 100));
    const m = p >= 99 ? 100 : p >= 75 ? 75 : p >= 50 ? 50 : p >= 25 ? 25 : 0; if (m > maxDepth) { maxDepth = m; if (B.detail_events) track("scroll_depth", { depth: m }, "sd-" + m); } }); }, { passive: true });

  // sections: timeline / hologram sections counted once; per-section time only in detail mode
  const acc = new Map(); let cur = null, since = 0; const reported = new Map();
  const flush = (id) => { if (!id) return; acc.set(id, (acc.get(id) || 0) + (since ? (performance.now() - since) / 1000 : 0)); since = 0; };
  const report = (id) => { if (!B.detail_events) return; const s = Math.round(acc.get(id) || 0); const prev = reported.get(id) || 0; if (s - prev < 3) return; reported.set(id, s); send("section_time", { section: id, seconds: s }); };
  const enter = (id, el) => { if (id === cur) return; flush(cur); if (cur) report(cur); cur = id; since = document.visibilityState === "visible" ? performance.now() : 0;
    const k = kindOf(id + " " + ((el && el.className) || "")); if (k === "timeline") track("timeline_view", {}, "tv-" + id); else if (k === "hologram") track("hologram_view", {}, "hv-" + id);
    if (B.detail_events) { track("section_view", { section: id }, "sv-" + id); const ps = pendingStep.get(id); if (ps) { pendingStep.delete(id); track("media_view", { section: ps.section, step: ps.idx + 1 }, "mv-" + ps.section + "-" + ps.idx); } } };
  const io = new IntersectionObserver((es) => { es.forEach((e) => { if (e.isIntersecting && e.intersectionRatio >= 0.35) enter(e.target.id, e.target); }); }, { threshold: [0.35] });
  const observeAll = () => document.querySelectorAll("section[id], #hauptmenu").forEach((s) => { if (s.id && !s.dataset.ztaObs) { s.dataset.ztaObs = "1"; io.observe(s); } });
  observeAll(); let mo = 0; new MutationObserver(() => { if (!mo) mo = setTimeout(() => { mo = 0; observeAll(); }, 400); }).observe(document.body, { childList: true, subtree: true });
  const leaveAll = () => { flush(cur); acc.forEach((_, id) => report(id)); };
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") leaveAll(); else if (cur) since = performance.now(); });
  addEventListener("pagehide", leaveAll);
  // hologram stages that are not whole sections (e.g. .pstage--hologram) — counted once per section
  const ho = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { const sec = (e.target.closest("section[id]") || {}).id || "page"; track("hologram_view", {}, "hv-" + sec); ho.unobserve(e.target); } }), { threshold: 0.5 });
  const holoAll = () => document.querySelectorAll('[data-zt-kind="hologram"], [class*="hologram"]').forEach((h) => { if (!h.dataset.ztaHo) { h.dataset.ztaHo = "1"; ho.observe(h); } });
  holoAll(); setTimeout(holoAll, 4000);

  addEventListener("zt:step", (e) => { if (!B.detail_events) return; const d = e.detail || {}; const sec = d.section && document.getElementById(d.section); const r = sec && sec.isConnected ? sec.getBoundingClientRect() : null;
    if (!r || !r.height || r.bottom <= 0 || r.top >= innerHeight) { if (d.section) pendingStep.set(d.section, d); return; }
    pendingStep.delete(d.section); track("media_view", { section: d.section, step: d.idx + 1 }, "mv-" + d.section + "-" + d.idx); });

  // clicks: hotspots, timeline chapters/epochs, monument selection, share / copy, explicit data-zt-event
  document.addEventListener("click", (e) => {
    const el = e.target.closest && e.target.closest("button, a"); if (!el) return;
    const sec = (el.closest("section[id]") || {}).id || "";
    if (el.dataset.ztEvent) track(slug(el.dataset.ztEvent, 40) || "custom", { label: slug(el.dataset.ztLabel, 40) });
    if (el.classList.contains("hm__card")) track("monument_select", { target: slug(el.id.replace("hmTab-", "")) }, "ms-" + el.id);
    if (el.classList.contains("muse__hot") || el.classList.contains("muse__box")) track("hotspot", { n: slug(el.textContent, 3) }, "hs-" + sec + "-" + el.textContent.trim().slice(0, 3));
    else if (el.classList.contains("hm__chapter") || el.classList.contains("hm__epoch") || el.classList.contains("ztc__card")) track("timeline_use", { action: el.classList.contains("hm__epoch") ? "epoch" : el.classList.contains("ztc__card") ? "card" : "chapter" }, "tu-" + sec);
    if (el.matches("[data-zt-share]")) track("share", {}, "share");
    if (el.matches("[data-zt-copy]")) track("copy_link", {}, "copy");
  }, true);
  if (navigator.share) { const orig = navigator.share.bind(navigator); navigator.share = (d) => { track("share", {}, "share"); return orig(d); }; }
  if (navigator.clipboard && navigator.clipboard.writeText) { const ow = navigator.clipboard.writeText.bind(navigator.clipboard); navigator.clipboard.writeText = (t) => { if (/^https?:/.test(String(t))) track("copy_link", {}, "copy"); return ow(t); }; }

  // videos (looping ambient clips are ignored): play + completion once per file per page view; kind = timeline | hologram | trailer | kframe | film
  const vname = (v) => (v.currentSrc || v.getAttribute("src") || "").split("/").pop().split("?")[0].slice(0, 60);
  const vkind = (v, n) => kindOf(n + " " + ((v.closest("section[id]") || {}).id || "") + " " + (v.closest("[data-zt-kind]") || { dataset: {} }).dataset.ztKind) || "film";
  document.addEventListener("play", (e) => { const v = e.target; if (v.tagName !== "VIDEO" || v.loop) return; const n = vname(v); if (!n) return; track("video_play", { video: n, kind: vkind(v, n) }, "vp-" + n); }, true);
  document.addEventListener("ended", (e) => { const v = e.target; if (v.tagName !== "VIDEO" || v.loop) return; const n = vname(v); if (n) track("video_complete", { video: n }, "vc-" + n); }, true);
  document.addEventListener("timeupdate", (e) => { if (!B.detail_events) return; const v = e.target; if (v.tagName !== "VIDEO" || v.loop || !v.duration) return; const n = vname(v); const p = (v.currentTime / v.duration) * 100; [50].forEach((q) => { if (p >= q) track("video_progress", { video: n, pct: q }, "vq-" + n + q); }); }, true);
}

(async function init() {
  const off = disabled(); window.__ZTA_STATE = off || "pending";
  if (off) return; // nothing is wired, nothing is fetched
  try { const c = await (await fetch(CONFIG_URL)).json(); cfg = (c.site && c.site.analytics) || null; } catch (e) { cfg = null; }
  const mock = isMock();
  if (!cfg || cfg.enabled === false || (!cfg.websiteId && !mock)) { window.__ZTA_STATE = cfg && cfg.enabled === false ? "city-off" : "prepared-no-id"; return; }
  B = Object.assign(B, cfg.budget || {}); const ks = Object.assign({}, DEF_KINDS, cfg.kinds || {}); Object.keys(ks).forEach((k) => { try { K[k] = new RegExp(ks[k], "i"); } catch (e) {} });
  const mon = monument(); const mc = (cfg.monuments && mon && cfg.monuments[mon]) || {};
  if (mc.enabled === false) { window.__ZTA_STATE = "monument-off"; return; }
  if (!mock) {
    if (!(cfg.domains || []).includes(location.hostname)) { window.__ZTA_STATE = "foreign-domain"; return; }
    if ((cfg.exclude_paths || DEF_EXCLUDE).some((p) => location.pathname.includes(p))) { window.__ZTA_STATE = "preview"; return; }
    if (B.sample_rate < 1 && Math.random() >= B.sample_rate) { window.__ZTA_STATE = "sampled-out"; return; } // per page view, nothing stored
  }
  if (mc.tag) cfg = Object.assign({}, cfg, { tag: mc.tag });
  wire();
  if (!(await load(cfg))) { window.__ZTA_STATE = "blocked"; queue.length = 0; return; }
  ready = true; window.__ZTA_STATE = mock ? "mock" : "active"; queue.splice(0).forEach(([n, d, r]) => send(n, d, r));
})();
