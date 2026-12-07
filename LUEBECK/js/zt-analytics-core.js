/* ZEITSPRUNG — js/zt-analytics-core.js · ZT_ANALYTICS_CORE (ORDEN 040–041)
   Monument-agnostic analytics layer (reusable for any monument: Lübeck now, Regensburg later). Provider: Umami Cloud.
   Privacy (DSGVO / TDDDG): Umami is cookieless — no cookies, no localStorage identifiers, no fingerprint stored on the device,
   no IP stored; Do-Not-Track and Global-Privacy-Control are honoured; a visitor opt-out (?zt-optout=1) is kept for the tab only.
   Never runs on local/test hosts (localhost, 127.0.0.1, *.local, file:) nor when site.analytics.websiteId is empty: in that case
   the API is a silent no-op (publication is never blocked).
   Config: monuments.config.json → site.analytics = { provider:"umami", host, websiteId, domains[], enabled, project, city, monument, tag }.
   Events (de-duplicated per page view; time metrics sent once per section on leave/pagehide):
     qr_visit · device · language · section_view · section_time · scroll_depth · media_view (plate/keyframe/image) ·
     hotspot · keyframe (index chapters/epochs) · video_play · video_progress (25/50/75) · video_complete · share · copy_link
   Public API: window.ZTA.track(name, data) — for future buttons ([data-zt-share], [data-zt-copy] are auto-wired). */
const CONFIG_URL = new URL("../monuments.config.json", import.meta.url).href;
const LOCAL = /^(localhost|127(\.\d{1,3}){3}|0\.0\.0\.0|\[?::1\]?|.+\.local|.+\.test|.+\.localhost)$/i;
const once = new Set(); let last = { k: "", t: 0 };
let ready = false, cfg = null; const queue = [];
const page = () => (document.body && document.body.dataset.ztPage) || (location.pathname.includes("/HOLSTENTOR/") ? "holstentor" : "index");
const lang = () => (document.documentElement.lang || "de").slice(0, 2);

function send(name, data) {
  if (!ready) { if (queue.length < 100) queue.push([name, data]); return; }
  if (!window.umami || typeof window.umami.track !== "function") return;
  const k = name + JSON.stringify(data || {}); const now = Date.now(); if (k === last.k && now - last.t < 1200) return; last = { k, t: now }; // no double fires
  try { window.umami.track(name, Object.assign({ project: cfg.project || "zeitsprung", city: cfg.city || "", monument: cfg.monument || "", page: page(), lang: lang() }, data || {})); } catch (e) {}
}
function track(name, data, key) { if (key) { if (once.has(key)) return; once.add(key); } send(name, data); }
window.ZTA = { track: (n, d) => track(n, d), get active() { return ready; } };

function disabled() {
  if (location.protocol === "file:" || LOCAL.test(location.hostname)) return "local";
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
  return new Promise((res) => {
    if (window.umami || document.querySelector("script[data-website-id]")) return res(!!window.umami || "pending"); // never inject the tracker twice
    const s = document.createElement("script"); s.defer = true; s.src = (a.host || "https://cloud.umami.is").replace(/\/$/, "") + "/script.js";
    s.dataset.websiteId = a.websiteId; s.dataset.doNotTrack = "true"; s.dataset.excludeHash = "true";
    if (a.domains && a.domains.length) s.dataset.domains = a.domains.join(",");
    if (a.tag) s.dataset.tag = a.tag; // ORDEN 042: segments Lübeck/Holstentor from future monuments (e.g. Regensburg) in the Umami panel
    s.onload = () => res(true); s.onerror = () => res(false); document.head.append(s);
  });
}

const pendingStep = new Map();
function wire() {
  const qs = new URLSearchParams(location.search);
  if ((qs.get("utm_source") || "").toLowerCase() === "qr" || qs.get("qr")) track("qr_visit", { campaign: qs.get("utm_campaign") || "", content: qs.get("utm_content") || "" }, "qr");
  const w = innerWidth; track("device", { type: w < 600 ? "mobile" : w < 1024 ? "tablet" : "desktop", touch: matchMedia("(pointer: coarse)").matches, w: Math.round(w / 10) * 10 }, "device");
  track("language", { lang: lang() }, "lang0");
  new MutationObserver(() => track("language", { lang: lang(), switched: true }, "lang-" + lang())).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });

  // sections: first view + active (visible-tab) time, sent once per section when the visitor leaves it or the page
  const acc = new Map(); let cur = null, since = 0;
  const flush = (id) => { if (!id) return; const s = (acc.get(id) || 0) + (since ? (performance.now() - since) / 1000 : 0); acc.set(id, s); since = 0; };
  const enter = (id) => { if (id === cur) return; flush(cur); if (cur) report(cur); cur = id; since = document.visibilityState === "visible" ? performance.now() : 0; track("section_view", { section: id }, "sv-" + id); const ps = pendingStep.get(id); if (ps) { pendingStep.delete(id); track("media_view", { section: ps.section, step: ps.idx + 1, image: ps.image }, "mv-" + ps.section + "-" + ps.idx); } };
  const reported = new Map();
  const report = (id) => { const s = Math.round(acc.get(id) || 0); const prev = reported.get(id) || 0; if (s - prev < 3) return; reported.set(id, s); send("section_time", { section: id, seconds: s, bucket: s < 10 ? "<10s" : s < 30 ? "10-30s" : s < 90 ? "30-90s" : "90s+" }); };
  const secs = () => [...document.querySelectorAll("section[id], #hauptmenu")].filter((s) => s.id);
  const io = new IntersectionObserver((es) => { es.forEach((e) => { if (e.isIntersecting && e.intersectionRatio >= 0.35) enter(e.target.id); }); }, { threshold: [0.35] });
  const observeAll = () => secs().forEach((s) => { if (!s.dataset.ztaObs) { s.dataset.ztaObs = "1"; io.observe(s); } });
  observeAll(); new MutationObserver(observeAll).observe(document.body, { childList: true, subtree: true });
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") { flush(cur); acc.forEach((_, id) => report(id)); } else if (cur) since = performance.now(); });
  addEventListener("pagehide", () => { flush(cur); acc.forEach((_, id) => report(id)); });

  // retention: scroll depth milestones
  let rq = 0; addEventListener("scroll", () => { if (rq) return; rq = requestAnimationFrame(() => { rq = 0; const h = document.documentElement.scrollHeight - innerHeight; if (h < 200) return; const p = scrollY / h; [25, 50, 75, 100].forEach((m) => { if (p * 100 >= m - 1) track("scroll_depth", { depth: m }, "sd-" + m); }); }); }, { passive: true });

  // images / keyframes shown (sticky scrollytelling steps announce themselves via "zt:step")
  addEventListener("zt:step", (e) => { const d = e.detail || {}; const sec = d.section && document.getElementById(d.section); const r = sec && sec.isConnected ? sec.getBoundingClientRect() : null;
    if (!r || !r.height || r.bottom <= 0 || r.top >= innerHeight) { if (d.section) pendingStep.set(d.section, d); return; } // off screen: counted when the section is reached
    pendingStep.delete(d.section); track("media_view", { section: d.section, step: d.idx + 1, image: d.image }, "mv-" + d.section + "-" + d.idx); });

  // clicks: hotspots, index keyframes/epochs, language, share / copy
  document.addEventListener("click", (e) => {
    const el = e.target.closest && e.target.closest("button, a"); if (!el) return;
    const sec = (el.closest("section[id]") || {}).id || "";
    if (el.classList.contains("muse__hot") || el.classList.contains("muse__box")) track("hotspot", { section: sec, n: el.textContent.trim().slice(0, 3), label: (el.getAttribute("aria-label") || "").slice(0, 60) });
    else if (el.classList.contains("hm__chapter") || el.classList.contains("hm__epoch")) track("keyframe", { kind: el.classList.contains("hm__epoch") ? "epoch" : "chapter", label: el.textContent.trim().slice(0, 40) });
    else if (el.classList.contains("ztc__card")) track("timeline_card", { year: (el.querySelector(".ztc__y") || {}).textContent || "" });
    else if (el.classList.contains("langbtn") || el.closest(".navbar__lang") && /^(DE|EN|ES)$/.test(el.textContent.trim())) track("language_click", { to: el.textContent.trim().toLowerCase() });
    if (el.matches("[data-zt-share]")) track("share", { section: sec });
    if (el.matches("[data-zt-copy]")) track("copy_link", { section: sec });
  }, true);
  if (navigator.share) { const orig = navigator.share.bind(navigator); navigator.share = (d) => { track("share", { via: "web-share" }); return orig(d); }; }
  if (navigator.clipboard && navigator.clipboard.writeText) { const ow = navigator.clipboard.writeText.bind(navigator.clipboard); navigator.clipboard.writeText = (t) => { if (/^https?:/.test(String(t))) track("copy_link", { via: "clipboard" }); return ow(t); }; }

  // videos: play, progress quartiles, completion — once per file per page view
  const vname = (v) => (v.currentSrc || v.getAttribute("src") || "").split("/").pop().split("?")[0];
  document.addEventListener("play", (e) => { const v = e.target; if (v.tagName !== "VIDEO") return; const n = vname(v); if (!n || v.loop) return; track("video_play", { video: n, muted: v.muted }, "vp-" + n); }, true);
  document.addEventListener("timeupdate", (e) => { const v = e.target; if (v.tagName !== "VIDEO" || v.loop || !v.duration) return; const n = vname(v); const p = (v.currentTime / v.duration) * 100; [25, 50, 75].forEach((q) => { if (p >= q) track("video_progress", { video: n, pct: q }, "vq-" + n + q); }); }, true);
  document.addEventListener("ended", (e) => { const v = e.target; if (v.tagName !== "VIDEO") return; const n = vname(v); track("video_complete", { video: n }, "vc-" + n); }, true);
}

(async function init() {
  wire(); // listeners are cheap; events only leave the browser once Umami is ready
  const off = disabled(); window.__ZTA_STATE = off || "pending";
  if (off) return;
  try { const c = await (await fetch(CONFIG_URL, { cache: "no-cache" })).json(); cfg = (c.site && c.site.analytics) || null; } catch (e) { cfg = null; }
  if (!cfg || cfg.enabled === false || !cfg.websiteId) { window.__ZTA_STATE = "prepared-no-id"; queue.length = 0; return; }
  if (cfg.domains && cfg.domains.length && !cfg.domains.includes(location.hostname)) { window.__ZTA_STATE = "foreign-domain"; return; }
  if (!(await load(cfg))) { window.__ZTA_STATE = "blocked"; return; }
  ready = true; window.__ZTA_STATE = "active"; queue.splice(0).forEach(([n, d]) => send(n, d));
})();
