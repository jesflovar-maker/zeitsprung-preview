/* ZEITSPRUNG UNIVERSAL CORE — js/engines/monument-page.js
   ============================================================================
   F22 (Lübeck, 2026-12-04). Universal monument page orchestrator, derived from
   the Regensburg page module STEINERNE_BRUECKE/js/main.js (WARNING 2 of the
   CORE export: engines embedded in a monument page). Same lifecycle, same DOM
   classes and the same motion:
     intro gate (poster/video + ZT title reveal) -> preloader line -> app reveal
     -> pinned STAGE (dual layer crossfade + slow scale, caption, dots)
     -> facts reveal -> department sections -> trailer film -> Quellen -> ending
   What is no longer inside the engine: every monument value. The page declares
     <html data-monument="<id>" data-monument-dir="<DIR>">
   and the content comes from <DIR>/content/monument.content.json, which lists
   one JSON per department (01_intro.json ...). Each department can be replaced
   by hand (images, videos, K-frames, texts) without touching the others;
   "visible": false keeps it built in the DOM but hidden to visitors.
   Removed as bridge-specific: arch portal, pier cut-out swap, Bruckmandl hotspots.
   Audio/SFX/music: not loaded (owner scope). Lenis: used when present on the page
   (window.Lenis); otherwise an equivalent native-scroll adapter (no CDN needed).
   F36-P0 candidate (2026-12-06, showcase_f36p0 only — F22 untouched): generic d.film
   (documentary film with chapter cues inside any department), zeitleiste.trailer
   (end-of-page trailer), compare d.pairs (several comparators), kind "museum25d"
   (original CORE Museum 2D/2.5D engine driven by a Lübeck manifest).
   ============================================================================ */
import { getInitialLang, setLang, makeT, pick } from "../zt-ui-i18n.js";
import { MONUMENT_ID, MONUMENT_CONTENT_URL, MONUMENT_CONTENT_BASE, MONUMENTS_CONFIG_URL, ASSET_SWAP_MANIFEST_URL } from "../zt-paths.js";
import { createZtTypography, ztVisualLength } from "./zt-typography.js";
import { initKframesGallery } from "./kframes-gallery.js";
import { initStoryGallery } from "./story-gallery.js";
import { mountSources, goToSources } from "../zt-sources.js?v=20261125d";
import { mountFilm } from "../zt-film.js?v=20261125h";
import { openPhoto } from "../zs-media-viewer.js";
import { activate } from "../video-playback.js";
import { mountMuse } from "./zt-muse.js?v=42a";
import { mountQuellenGrid } from "../zt-quellen-grid.js?v=42a";
import { mountAmbience } from "../zt-ambience.js?v=42a";

const $ = (id) => document.getElementById(id);
const mk = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let lang = getInitialLang();
let C = {};            // departments by id
let ORDER = [];        // department ids in order
let t = makeT(null);
const relabelers = []; // functions re-run on language switch

/* ---------- ZT typography engine glue (verbatim pattern from the page module) ---------- */
const ztPropState = new Map();
const ztStFor = (n) => { if (!ztPropState.has(n)) ztPropState.set(n, {}); return ztPropState.get(n); };
function ztEngineSet(node, vars) { if (!node) return; Object.assign(ztStFor(node), vars); gsap.set(node, vars); }
function ztMakeTw(tl) { return function (node, at, dur, to, ease) { if (!node || !(dur > 0)) return; const cur = ztStFor(node); const from = {}; Object.keys(to).forEach((k) => { from[k] = (k in cur) ? cur[k] : to[k]; }); tl.fromTo(node, from, Object.assign({}, to, { duration: dur, ease: ease || "power2.out", immediateRender: false }), at); Object.assign(cur, to); }; }
function ztMakeTween(tl) { return function (node, from, to, at, dur, ease) { if (!node || !(dur > 0)) return; tl.fromTo(node, from, Object.assign({}, to, { duration: dur, ease: ease || "power2.out", immediateRender: false }), at); }; }
let ztActiveTw = null, ztActiveTween = null, ztTypo = null;
function getZtTypo() {
  if (ztTypo) return ztTypo;
  ztTypo = createZtTypography({ engine: { set: ztEngineSet, tw: (n, a, d, to, e) => { if (ztActiveTw) ztActiveTw(n, a, d, to, e); }, tween: (n, f, to, a, d, e) => { if (ztActiveTween) ztActiveTween(n, f, to, a, d, e); } }, reducedMotion: reduced(), desktop: window.matchMedia("(min-width: 900px)").matches });
  return ztTypo;
}
function ztRevealBeatNow(beat, delay) { if (!beat) return; const tl = gsap.timeline({ delay: delay || 0 }); ztActiveTw = ztMakeTw(tl); ztActiveTween = ztMakeTween(tl); getZtTypo().revealBeat(beat, 0); ztActiveTw = null; ztActiveTween = null; }

/* ---------- content ---------- */
async function loadContent() {
  const idx = await (await fetch(MONUMENT_CONTENT_URL, { cache: "no-cache" })).json();
  const list = await Promise.all(idx.departments.map((f) => fetch(MONUMENT_CONTENT_BASE + "/departments/" + f, { cache: "no-cache" }).then((r) => r.json())));
  list.sort((a, b) => a.order - b.order);
  list.forEach((d) => { C[d.id] = d; });
  ORDER = list.map((d) => d.id);
  const intro = C.intro && C.intro.intro;
  const extra = { de: {}, en: {}, es: {} };
  if (intro) ["de", "en", "es"].forEach((l) => { extra[l] = { introTitle: pick(intro.title, l), introCity: pick(intro.city, l), introRange: pick(intro.range, l), introHint: pick(intro.hint, l), metaTitle: "ZEITSPRUNG — " + pick(intro.title, l) + " · " + pick(intro.city, l) }; });
  t = makeT(extra);
}

/* ---------- i18n (data-i18n attributes + relabelers) ---------- */
function applyI18n() {
  document.documentElement.lang = lang;
  document.title = t(lang, "metaTitle");
  document.querySelectorAll("[data-i18n]").forEach((el) => { const v = t(lang, el.getAttribute("data-i18n")); if (typeof v === "string") el.textContent = v; });
  document.querySelectorAll("[data-i18n-obj]").forEach((el) => { el.textContent = pick(el.__i18n, lang); });
  relabelers.forEach((fn) => { try { fn(); } catch (e) { console.error(e); } });
}
const tx = (el, obj) => { el.__i18n = obj; el.setAttribute("data-i18n-obj", ""); el.textContent = pick(obj, lang); return el; };

function populateLangButtons() {
  document.querySelectorAll("[data-lang]").forEach((btn) => {
    btn.classList.toggle("is-active", btn.getAttribute("data-lang") === lang);
    btn.addEventListener("click", () => {
      lang = btn.getAttribute("data-lang"); setLang(lang);
      document.querySelectorAll("[data-lang]").forEach((b) => b.classList.toggle("is-active", b === btn));
      applyI18n();
      const title = $("introTitle"); if (title && window.gsap) getZtTypo().setTitleText(title, t(lang, "introTitle"));
      if (window.__ztRefreshSoon) window.__ztRefreshSoon();
    });
  });
}

/* ---------- intro gate ---------- */
function wireIntroGate() {
  const startBtn = $("introStartBtn");
  (() => { const gate = $("intro-gate"); const all = gate && gate.querySelector(".intro-gate__all");
    if (gate && all && startBtn && !gate.querySelector(".intro-gate__cta")) { const row = mk("div", "intro-gate__cta"); startBtn.before(row); row.append(startBtn, all); } })();
  function enter() { if (startBtn.disabled) return; startBtn.disabled = true; startExperience(); }
  startBtn.addEventListener("click", enter);
  if (window.__ztIntroEarlyClick) enter();
}
function buildIntroMedia() {
  const intro = C.intro && C.intro.intro; if (!intro) return;
  const poster = $("introPosterImg"), video = $("introVideo");
  if (poster && intro.poster) poster.src = intro.poster;
  if (!video) return;
  if (!intro.video) { video.hidden = true; return; }
  video.muted = true; video.playsInline = true; video.loop = false; video.preload = "metadata";
  if (poster && poster.src) video.setAttribute("poster", poster.src);
  video.src = intro.video;
  video.addEventListener("playing", () => gsap.to(video, { opacity: 1, duration: 0.5, ease: "power1.out" }), { once: true });
  video.addEventListener("error", () => { video.hidden = true; });
  activate(video, { id: MONUMENT_ID + "Intro", role: "intro" });
}
function buildIntroTypography() {
  const beat = $("introRevealGroup"), title = $("introTitle");
  if (!beat || !title || !window.gsap) return;
  const typo = getZtTypo();
  const pool = Math.max(...["de", "en", "es"].map((l) => ztVisualLength(t(l, "introTitle"))));
  typo.mountTitle(title, pool, "intro-gate__title-line");
  typo.setTitleText(title, t(lang, "introTitle"));
  typo.initBeat(beat);
  ztRevealBeatNow(beat, 0.5);
}

/* ---------- preloader + reveal (same two-lane loader and 4.5 s safety net) ---------- */
let appRevealed = false;
function startExperience() {
  const preloader = $("preloader"), fill = $("preloaderFill"), pct = $("preloaderPct");
  preloader.classList.add("preloader--line"); preloader.hidden = false;
  gsap.set(preloader, { autoAlpha: 1 }); // ORDEN 039: no fade-in from black
  const states = (C.intro && C.intro.states) || [];
  const urls = states.map((s) => s.img);
  let loaded = 0, next = 0;
  const done = () => { loaded++; gsap.to(fill, { width: Math.round(loaded / Math.max(1, urls.length) * 100) + "%", duration: 0.25, ease: "power1.out" }); if (pct) pct.textContent = ""; if (loaded >= urls.length) revealApp(); };
  const one = (src) => new Promise((res) => { const im = new Image(); im.onload = res; im.onerror = res; im.src = src; }).then(done);
  const lane = async () => { while (next < urls.length) { const i = next++; await one(urls[i]); if (i === 0 || urls.length < 2) revealApp(); } }; // ORDEN 039: reveal on the first image, no artificial wait
  if (!urls.length) revealApp(); else { lane(); lane(); }
  setTimeout(() => { if (loaded < urls.length) revealApp(); }, 2500);
}
function revealApp() {
  if (appRevealed) return; appRevealed = true;
  const preloader = $("preloader"), app = $("app"), intro = $("intro-gate"), iv = $("introVideo");
  if (iv) { try { iv.pause(); } catch (e) {} }
  if (intro) gsap.to(intro, { autoAlpha: 0, duration: 0.6, ease: "power2.out", onComplete: () => { intro.style.display = "none"; } });
  gsap.to(preloader, { autoAlpha: 0, duration: 0.2, onComplete: () => { preloader.hidden = true; } });
  app.hidden = false;
  gsap.fromTo(app, { autoAlpha: 0.6 }, { autoAlpha: 1, duration: 0.25 }); // ORDEN 039: short, never from black
  initScroll();
}

/* ---------- scroll layer: Lenis when present, native adapter otherwise ---------- */
function nativeScroller() {
  const subs = [];
  addEventListener("scroll", () => { const e = { scroll: scrollY }; subs.forEach((f) => f(e)); }, { passive: true });
  return {
    on: (ev, fn) => { if (ev === "scroll") subs.push(fn); },
    raf() {},
    scrollTo(target, o) { o = o || {}; const y = typeof target === "number" ? target : target.getBoundingClientRect().top + scrollY + (o.offset || 0); window.scrollTo({ top: y, behavior: reduced() ? "auto" : "smooth" }); },
    stop() { document.documentElement.style.overflow = "hidden"; },
    start() { document.documentElement.style.overflow = ""; },
  };
}
function initScroll() {
  gsap.registerPlugin(ScrollTrigger);
  let scroller;
  if (window.Lenis) {
    scroller = new Lenis({ duration: 1.15, smoothWheel: true, smoothTouch: false, easing: (x) => Math.min(1, 1.001 - Math.pow(2, -10 * x)) });
    scroller.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((time) => scroller.raf(time * 1000)); gsap.ticker.lagSmoothing(0);
  } else scroller = nativeScroller();
  let rT = 0; window.__ztRefreshSoon = () => { clearTimeout(rT); rT = setTimeout(() => ScrollTrigger.refresh(), 140); };
  window.__ztScrollTo = (el) => scroller.scrollTo(el, { offset: -56 });

  buildStage();
  buildFactsReveal();
  const chain = [];
  ORDER.forEach((id) => {
    const d = C[id]; if (!d || id === "intro") return;
    const sec = document.querySelector('[data-dept="' + id + '"]'); if (!sec) return;
    sectionReveal(sec);
    if (d.kind === "kframes") chain.push(() => initKframesGallery({ section: sec, t, getLang: () => lang, lenis: scroller, reducedMotion: reduced(), manifestUrl: MONUMENT_CONTENT_BASE + "/" + d.manifest }).then((api) => { if (api) relabelers.push(() => api.refreshLabels()); }));
    if (d.kind === "story" || d.kind === "story+3d") { const api = initStoryGallery({ host: sec.querySelector(".craft__groups"), chapters: d.chapters, steps: d.steps, t, getLang: () => lang }); if (api) relabelers.push(api.refreshLabels); }
    if (d.kind === "compare") wireCompare(sec, d);
    if (d.three) wireThreeD(sec, d);
    if (d.kind === "museum25d") chain.push(() => wireMuseum25D(sec, d, scroller));
  });
  chain.reduce((p, fn) => p.then(fn), Promise.resolve()).then(() => ScrollTrigger.refresh());
  wireNav(scroller);
  wireTrailer();
  const end = $("monEnd");
  if (C.quellen && C.quellen.visible !== false) mountSources({ monument: MONUMENT_ID, before: end });
  wireEnding();
  wireZoom(scroller);
  gsap.to(".navbar", { autoAlpha: 1, y: 0, duration: 0.6, delay: 0.1 });
  gsap.to(".scroll-hint", { autoAlpha: 1, duration: 0.6, delay: 0.4 });
  let dismissed = false;
  scroller.on("scroll", (e) => { if (dismissed) return; const y = typeof e.scroll === "number" ? e.scroll : scrollY; if (y > 40) { dismissed = true; gsap.to(".scroll-hint", { autoAlpha: 0, duration: 0.4 }); } });
  ScrollTrigger.refresh();
}
function sectionReveal(sec) {
  const inner = sec.querySelector(".zt-dept__inner, .kf__inner, .craft__inner, .threed-chapter__inner, .museum__inner"); if (!inner) return;
  gsap.fromTo(inner, { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.4, ease: "power2.out", scrollTrigger: { trigger: sec, start: "top 78%", toggleActions: "play none none reverse" } });
}

/* ---------- STAGE ---------- */
let currentStateIndex = 0;
const STAGE_MOBILE_MQ = window.matchMedia("(max-width: 899px)");
function renderStageShell() {
  const states = C.intro.states; const dots = $("stageDots"); dots.innerHTML = "";
  states.forEach((_, i) => { const d = mk("span", "stage__dot" + (i === 0 ? " is-active" : "")); d.dataset.index = String(i); dots.appendChild(d); });
  updateStageCaption(0, true);
  relabelers.push(() => updateStageCaption(currentStateIndex, true));
}
function updateStageCaption(i, force) {
  if (!force && i === currentStateIndex) return; currentStateIndex = i;
  const s = C.intro.states[i];
  $("stateYear").textContent = pick(s.year, lang); $("stateTitle").textContent = pick(s.title, lang); $("stateText").textContent = pick(s.text, lang);
  $("stateEv").textContent = (s.ev || []).map((x) => pick(x, lang)).join(" · "); $("stateRef").textContent = s.ref || "";
  document.querySelectorAll(".stage__dot").forEach((d) => d.classList.toggle("is-active", Number(d.dataset.index) === i));
}
function applyLayer(layer, s) {
  const fit = s.fit || "contain"; layer.dataset.fit = fit;
  layer.style.backgroundSize = fit === "contain" ? "contain" : "cover";
  layer.style.backgroundRepeat = "no-repeat";
  layer.style.backgroundPosition = (STAGE_MOBILE_MQ.matches && s.mobilePosition) || s.position || "center";
}
function buildCover(cv) { // ORDEN 037: permanent loop monument → hologram → exploded → hologram → monument
  const st = $("stage"); st.classList.add("stage--cover"); const sticky = st.querySelector(".stage__sticky");
  const bg = mk("div", "stage__cover-bg"); bg.style.backgroundImage = `url("${encodeURI(cv.poster)}")`; bg.setAttribute("aria-hidden", "true");
  const v = mk("video", "stage__cover"); v.muted = true; v.loop = true; v.playsInline = true; ["muted", "loop", "playsinline", "disablepictureinpicture"].forEach((a) => v.setAttribute(a, ""));
  v.poster = cv.poster; v.preload = "auto"; v.setAttribute("aria-hidden", "true");
  sticky.prepend(bg); bg.after(v); window.__ZT_COVER = v;
  if (reduced()) return; // reduced motion: solid poster only, no video request
  v.src = cv.video;
  let vis = true; const sync = () => { if (vis && !document.hidden) { const p = v.play(); if (p && p.catch) p.catch(() => {}); } else v.pause(); };
  new IntersectionObserver((es) => { vis = es[0].isIntersecting; sync(); }, { threshold: 0.05 }).observe(st);
  document.addEventListener("visibilitychange", sync);
  v.addEventListener("error", () => { v.removeAttribute("src"); v.load(); }, { once: true }); // fallback: poster stays
  sync();
}
function buildStage() {
  const states = C.intro.states; const stage = $("stage");
  if (C.intro.intro && C.intro.intro.cover) buildCover(C.intro.intro.cover);
  const A = document.querySelector(".stage__bg-layer--a"), B = document.querySelector(".stage__bg-layer--b");
  let ai = 0, bi = Math.min(1, states.length - 1);
  A.style.backgroundImage = `url("${encodeURI(states[ai].img)}")`; A.style.opacity = "1"; applyLayer(A, states[ai]);
  B.style.backgroundImage = `url("${encodeURI(states[bi].img)}")`; B.style.opacity = "0"; applyLayer(B, states[bi]);
  const seg = states.length - 1;
  if (seg < 1) return;
  ScrollTrigger.create({ trigger: stage, start: "top top", end: `+=${seg * 100}%`, scrub: 0.6, pin: ".stage__sticky", anticipatePin: 1,
    onUpdate: (self) => {
      const scaled = self.progress * seg, idx = Math.min(states.length - 1, Math.floor(scaled)), lt = scaled - idx;
      const from = idx % 2 === 0 ? A : B, to = idx % 2 === 0 ? B : A, ni = Math.min(states.length - 1, idx + 1), toA = to === A;
      if (toA ? ai !== ni : bi !== ni) { to.style.backgroundImage = `url("${encodeURI(states[ni].img)}")`; applyLayer(to, states[ni]); if (toA) ai = ni; else bi = ni; }
      gsap.set(from, { opacity: 1 - lt, scale: 1 + lt * 0.04 }); gsap.set(to, { opacity: lt, scale: 1.04 - lt * 0.04 });
      updateStageCaption(lt > 0.5 ? ni : idx);
    } });
  const onBp = () => { applyLayer(A, states[ai]); applyLayer(B, states[bi]); ScrollTrigger.refresh(); };
  if (STAGE_MOBILE_MQ.addEventListener) STAGE_MOBILE_MQ.addEventListener("change", onBp);
}

/* ---------- FACTS ---------- */
function renderFacts() {
  const host = $("factsGrid"); const f = C.intro.facts || []; host.innerHTML = "";
  f.forEach((x) => { const c = mk("div", "fact-card" + (x.status === "verified" ? " fact-card--verified" : x.status === "derived" ? " fact-card--derived" : ""));
    c.append(tx(mk("span", "fact-card__label"), x.label), mk("span", "fact-card__value", x.value), tx(mk("span", "fact-card__note"), x.note), mk("span", "fact-card__ref", x.ref || "")); host.appendChild(c); });
  tx($("factSourceNote"), C.intro.factsSource);
}
function buildFactsReveal() {
  gsap.utils.toArray(".fact-card").forEach((card, i) => gsap.fromTo(card, { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: "power2.out", delay: i * 0.08, scrollTrigger: { trigger: card, start: "top 85%", toggleActions: "play none none reverse" } }));
}

/* ---------- DEPARTMENT SECTIONS (DOM from the page pattern) ---------- */
function deptHead(d, cls) {
  const inner = mk("div", cls || "zt-dept__inner");
  if (d.eyebrow) inner.append(tx(mk("p", "zt-dept__eyebrow"), d.eyebrow));
  inner.append(tx(mk("h3", "zt-dept__title"), d.title));
  if (d.text) inner.append(tx(mk("p", "zt-dept__text"), d.text));
  return inner;
}
function buildDepartments() {
  const host = $("departments"); const end = $("monEnd");
  ORDER.forEach((id) => {
    const d = C[id]; if (id === "intro") return;
    let sec;
    if (d.kind === "kframes") {
      sec = mk("section", "kf"); sec.id = d.anchor;
      const inner = mk("div", "kf__inner"); inner.append(tx(mk("h3"), d.title), tx(mk("p"), d.text));
      const sb = mk("button", "kf__sources-btn"); sb.type = "button"; sb.dataset.kf = "kfSourcesBtn"; sb.setAttribute("data-i18n", "kfSourcesButton"); inner.append(sb);
      sec.append(inner);
      sec.insertAdjacentHTML("beforeend", '<div class="kf__sticky" data-kf="kfSticky"><div class="kf__viewport" data-kf="kfViewport"><div class="kf__stage"><img data-kf="kfImgA" class="kf__img kf__img--a" alt="" draggable="false"><img data-kf="kfImgB" class="kf__img kf__img--b" alt="" draggable="false"><div class="kf__vignette" aria-hidden="true"></div></div><div class="kf__caption" data-kf="kfCaption"></div><div class="kf__nav" data-kf="kfNav"><span class="kf__counter" data-kf="kfCounter"></span><div class="kf__dots" data-kf="kfDots" role="group"></div></div></div></div>');
      if (d.film) sec.append(filmBlock(d.film));
    } else if (d.kind === "story" || d.kind === "story+3d") {
      sec = mk("section", "craft"); sec.id = d.anchor;
      const inner = mk("div", "craft__inner"); inner.append(tx(mk("p", "craft__eyebrow"), d.eyebrow), tx(mk("h3"), d.title), tx(mk("p", "craft__lead"), d.text), mk("div", "craft__groups"));
      sec.append(inner);
      if (d.three) sec.append(threeBlock(d));
      if (d.videos) sec.append(videoGrid(d.videos));
    } else if (d.kind === "muse") { // ORDEN 037: museographic plates (one shared component)
      sec = mk("section", "craft muse"); sec.id = d.anchor;
      const inner = mk("div", "craft__inner"); if (d.eyebrow) inner.append(tx(mk("p", "craft__eyebrow"), d.eyebrow)); inner.append(tx(mk("h3"), d.title)); if (d.text) inner.append(tx(mk("p", "craft__lead"), d.text));
      sec.append(inner);
      if (d.note) inner.append(tx(mk("p", "zt-note"), d.note));
      mountMuse(sec, d, { pick, getLang: () => lang, relabelers });
      if (d.film) sec.append(filmBlock(d.film)); // ORDEN 038: Entstehung keeps its construction film after the sticky plates
    } else if (d.kind === "compare") {
      sec = mk("section", "zt-dept"); sec.id = d.anchor; sec.append(deptHead(d));
      const pairs = d.pairs || [{ before: d.before, after: d.after, ev: d.ev, note: d.note }];
      pairs.forEach((pr) => {
        if (pr.title) sec.append(tx(mk("h4", "zt-cmp-title"), pr.title));
        const box = mk("div", "zt-cmp"); box.style.setProperty("--cut", "50%");
        if (pr.ratio) { box.classList.add("zt-cmp--doc"); box.style.aspectRatio = pr.ratio; }
        const a = mk("img"); a.loading = "lazy"; a.decoding = "async"; a.src = pr.before.img; a.alt = ""; const b = mk("img", "zt-cmp__after"); b.loading = "lazy"; b.decoding = "async"; b.src = pr.after.img; b.alt = "";
        if (pr.fit) { a.style.objectFit = pr.fit; b.style.objectFit = pr.fit; }
        const bar = mk("div", "zt-cmp__bar"), knob = mk("button", "zt-cmp__knob", "⇆"); knob.type = "button";
        relabelers.push(() => knob.setAttribute("aria-label", t(lang, "cmpDrag")));
        box.append(a, b, bar, knob, tx(mk("span", "zt-cmp__lab zt-cmp__lab--a"), pr.before.label), tx(mk("span", "zt-cmp__lab zt-cmp__lab--b"), pr.after.label));
        const meta = mk("div", "zt-cmp-meta"); const ev = mk("p", "zt-ev"); relabelers.push(() => { ev.textContent = (pr.ev || []).map((x) => pick(x, lang)).join(" · "); }); meta.append(ev, tx(mk("p", "zt-note"), pr.note));
        sec.append(box, meta);
      });
    } else if (d.kind === "media") {
      sec = mk("section", "zt-dept"); sec.id = d.anchor; sec.append(deptHead(d), videoGrid(d.videos || []));
    } else if (d.kind === "timeline") {
      sec = mk("section", "zt-dept"); sec.id = d.anchor; sec.append(deptHead(d));
      if (d.film) sec.append(filmBlock(d.film));
      if (d.epochs) sec.append(timelineCards(d)); // ORDEN 039: interactive cards grouped by epoch (same content)
      else { const ol = mk("ol", "zt-tl");
      (d.entries || []).forEach((e) => { const li = mk("li", "zt-tl__item"); const meta = mk("span", "zt-tl__meta"); const chip = mk("span", "zt-tl__chip"); chip.dataset.c = e.c;
        relabelers.push(() => { chip.textContent = pick(e.chip, lang); meta.replaceChildren(chip, document.createTextNode(e.ref && e.ref !== "—" ? "  ·  " + t(lang, "tlMeta") + ": " + e.ref : "")); });
        li.append(mk("span", "zt-tl__y", e.y), tx(mk("p", "zt-tl__t"), e.t), meta); ol.append(li); });
      sec.append(ol); }
    } else if (d.kind === "museum25d") {
      sec = mk("section", "museum"); sec.id = d.anchor;
      const inner = mk("div", "museum__inner"); if (d.eyebrow) inner.append(tx(mk("p", "zt-dept__eyebrow"), d.eyebrow)); inner.append(tx(mk("h3"), d.title), tx(mk("p"), d.text)); if (d.note) inner.append(tx(mk("p", "zt-note"), d.note));
      sec.append(inner);
      sec.insertAdjacentHTML("beforeend", '<div class="museum__sticky" id="museumSticky"><div class="museum__viewport" id="museumViewport"><div class="museum__backdrop" aria-hidden="true"><div class="museum__glow"></div><div class="museum__dust"></div><div class="museum__vignette"></div></div><div class="museum__primary"><div class="museum__primary-inner" id="museumPrimaryInner"><img id="museumBridgeImg" class="museum__bridge" alt="" draggable="false" hidden><img id="museumForegroundImg" class="museum__foreground" alt="" draggable="false" hidden></div><svg id="museumPrimaryGuides" class="museum__guides" aria-hidden="true"></svg></div><div id="museumFlat" class="museum__flat"><svg id="museumFlatGuides" class="museum__guides" aria-hidden="true"></svg></div><div id="museumPending" class="museum__pending"><span class="museum__pending-badge">PENDING</span><p></p><video id="museumPendingVideo" class="museum__pending-video" muted loop playsinline preload="none" hidden></video></div><div class="museum__scrim"></div><div class="museum__caption" id="museumCaption"></div><div class="museum__chapter-dots" id="museumChapterDots"></div></div></div>');
      if (d.videos) sec.append(videoGrid(d.videos));
    } else if (d.kind === "sources") {
      sec = mk("section", "zt-dept zt-hi-sec"); sec.id = "heritage";
      const w = mk("div", "zt-hi"); const head = mk("div", "zt-dept__inner"); const ey = mk("p", "zt-dept__eyebrow"); ey.setAttribute("data-i18n", "hiEyebrow"); const h = mk("h3", "zt-dept__title"); h.setAttribute("data-i18n", "hiTitle"); head.append(ey, h, tx(mk("p", "zt-dept__text"), d.note));
      const st = mk("div", "zt-hi__stats"); [["sources_registered", "hiSources"], ["sources_public", "hiPublic"], ["claims", "hiClaims"], ["conflicts_open", "hiConflicts"]].forEach(([k, lab]) => { const c = mk("div", "zt-hi__stat"); const sp = mk("span"); sp.setAttribute("data-i18n", lab); c.append(mk("b", "", String(d.stats[k])), sp); st.append(c); });
      w.append(st);
      sec.append(head, w);
      if (d.groups) mountQuellenGrid(sec, d, { pick, getLang: () => lang, relabelers }); // ORDEN 037: grouped cards + panel (no vertical list)
      else { const lg = mk("ul", "zt-hi__legend"); (d.evidence_legend || []).forEach((x) => lg.append(tx(mk("li"), x.t))); w.append(lg); }
    } else return;
    sec.dataset.dept = id;
    if (d.visible === false) sec.hidden = true;
    if (d.kind === "sources") end.before(sec); else host.appendChild(sec);
  });
}
/* ---------- ORDEN 039: documentary chronology as interactive museographic cards, grouped by epoch ---------- */
function timelineCards(d) {
  const wrap = mk("div", "ztc"); const tabs = mk("div", "ztc__tabs"); tabs.setAttribute("role", "group"); wrap.append(tabs);
  const yearOf = (y) => parseInt(String(y).match(/\d{4}/), 10) || 0;
  const groups = d.epochs.map((ep, gi) => ({ ep, gi, items: [] }));
  (d.entries || []).forEach((e) => { const g = groups.find((x) => yearOf(e.y) < x.ep.to) || groups[groups.length - 1]; g.items.push(e); });
  groups.filter((g) => g.items.length).forEach((g) => {
    const box = mk("section", "ztc__group"); box.id = "ztc-" + g.gi;
    const head = mk("header", "ztc__head"); const k = mk("p", "ztc__k"); const yrs = g.items.flatMap((e) => String(e.y).match(/\d{4}/g) || []).map(Number); const y0 = Math.min(...yrs), y1 = Math.max(...yrs); const range = mk("p", "ztc__range", y0 === y1 ? String(y0) : y0 + " – " + y1); const dd = mk("p", "ztc__d"); head.append(k, range, dd);
    const grid = mk("div", "ztc__grid");
    g.items.forEach((e) => {
      const card = mk("button", "ztc__card zs-glass"); card.type = "button"; card.dataset.c = e.c; card.setAttribute("aria-expanded", "false"); card.dataset.sfx = "hotspot";
      const y = mk("span", "ztc__y", e.y); const tt = mk("span", "ztc__t"); const chip = mk("span", "ztc__chip"); chip.dataset.c = e.c; const ref = mk("span", "ztc__ref");
      card.append(y, tt, chip, ref);
      card.addEventListener("click", () => { const on = card.getAttribute("aria-expanded") !== "true"; card.setAttribute("aria-expanded", String(on)); });
      relabelers.push(() => { tt.textContent = pick(e.t, lang); chip.textContent = pick(e.chip, lang); ref.textContent = e.ref && e.ref !== "—" ? t(lang, "tlMeta") + ": " + e.ref : ""; });
      grid.append(card);
    });
    const tab = mk("button", "ztc__tab"); tab.type = "button"; tab.addEventListener("click", () => box.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "start" })); tabs.append(tab);
    relabelers.push(() => { k.textContent = pick(g.ep.k, lang); dd.textContent = pick(g.ep.d, lang); tab.textContent = pick(g.ep.k, lang) + " · " + g.items.length; });
    box.append(head, grid); wrap.append(box);
  });
  return wrap;
}
/* ---------- F36-P0: documentary film inside a department (zt-film timeline mode, chapter cues) ---------- */
const pk = (x) => (typeof x === "string" ? x : pick(x, lang));
function filmBlock(f) {
  const host = mk("div", "zt-dept-film"); const chs = f.chapters || [];
  const film = mountFilm(host, { mode: f.mode || "timeline", src: f.src, poster: f.poster || "", duration: f.duration, hasAudio: false,
    cues: chs.map((c) => c.at),
    head: f.title ? () => ({ e: pk(f.eyebrow), h: pk(f.title), p: pk(f.text) }) : undefined,
    chapter: (i) => { const c = chs[i]; return c ? { k: pk(c.k), p: pk(c.p), s: pk(c.s), t: pk(c.t), d: pk(c.d), chip: pk(c.chip || c.s) } : null; },
    label: () => pk(f.eyebrow), alt: () => pk(f.title) });
  relabelers.push(() => { if (film && film.relabel) film.relabel(); });
  return host;
}

/* ---------- F36-P0: original CORE Museum 2D/2.5D engine, Lübeck manifest ----------
   The chapter script comes from content/ASSET_SWAP_MAP.json (chapter_script) and is handed
   to museum2d-scroll.js through globalThis before the engine module is imported. Labels
   (museum chapter names, evidence chips) come from the manifest's labels{} (DE/EN/ES). */
async function wireMuseum25D(sec, d, scroller) {
  try {
    const man = await (await fetch(ASSET_SWAP_MANIFEST_URL, { cache: "no-cache" })).json();
    globalThis.__ZT_MUSEUM_SCRIPT = man.chapter_script;
    const L = man.labels || {};
    const tM = (l, key) => (L[key] ? pick(L[key], l) : t(l, key));
    const { initMuseum25D } = await import("./museum25d.js");
    return await initMuseum25D({ section: sec, t: tM, getLang: () => lang, lenis: scroller });
  } catch (e) { console.error("ZEITSPRUNG — museum25d could not start", e); return null; }
}

function videoGrid(videos) {
  const g = mk("div", "zt-videos");
  videos.forEach((v) => { const f = mk("figure", "zt-video"); const vid = mk("video"); vid.src = v.src; vid.controls = true; vid.muted = true; vid.playsInline = true; vid.preload = "none"; // ORDEN 037: no video request before play
    const cap = mk("figcaption"); const b = tx(mk("b"), v.title); const p = tx(mk("span"), v.text); const ev = mk("span", "zt-ev"); relabelers.push(() => { ev.textContent = (v.ev || []).map((x) => pick(x, lang)).join(" · "); }); cap.append(b, p, mk("br"), ev);
    f.append(vid, cap); g.append(f); });
  return g;
}
function threeBlock(d) {
  const s = mk("div", "threed-chapter"); s.dataset.three = "1";
  s.innerHTML = '<div class="threed-chapter__inner"><h3></h3><p></p><div class="threed-chapter__stage"><div class="threed-chapter__mount"></div><div class="threed-chapter__loading" hidden><span data-i18n="threeDLoading"></span> <span class="zt-3d-pct">0%</span></div><p class="threed-chapter__error" hidden data-i18n="threeDError"></p></div><div class="threed-chapter__controls"><button type="button" data-cam="reset" data-i18n="threeDReset"></button><button type="button" data-cam="front" data-i18n="threeDFront"></button><button type="button" data-cam="threequarter" data-i18n="threeD34"></button><button type="button" data-cam="top" data-i18n="threeDTop"></button><span class="threed-chapter__orbit-label" data-i18n="threeDOrbit"></span></div><p class="zt-note"></p></div>';
  tx(s.querySelector("h3"), d.three.title); tx(s.querySelector("p"), d.three.text); tx(s.querySelector(".zt-note"), d.three.note);
  return s;
}

/* ---------- 3D (viewer engine extracted from the page, vendored three.js) ---------- */
function wireThreeD(sec, d) {
  const box = sec.querySelector('[data-three="1"]'); if (!box) return;
  const mount = box.querySelector(".threed-chapter__mount"), loading = box.querySelector(".threed-chapter__loading"), err = box.querySelector(".threed-chapter__error"), pct = box.querySelector(".zt-3d-pct");
  let viewer = null, started = false;
  const load = () => { if (started) return; started = true;
    import("./viewer3d.js").then(({ initViewer3D }) => {
      viewer = initViewer3D({ mount, glbUrl: d.three.glb, onLoadStart: () => { loading.hidden = false; }, onLoadProgress: (p) => { pct.textContent = Math.round(p * 100) + "%"; }, onLoadDone: () => { loading.hidden = true; }, onLoadError: (e) => { loading.hidden = true; err.hidden = false; console.error("ZEITSPRUNG — GLB load error:", e); } });
      viewer.load();
    }).catch((e) => { err.hidden = false; console.error(e); }); };
  ScrollTrigger.create({ trigger: box, start: "top 85%", onEnter: load });
  box.querySelectorAll("[data-cam]").forEach((b) => b.addEventListener("click", () => viewer && viewer.setCameraPreset(b.dataset.cam)));
}

/* ---------- comparator (F20 behaviour: divider follows scroll, knob draggable) ---------- */
function wireCompare(sec, d) { sec.querySelectorAll(".zt-cmp").forEach((box) => wireCompareBox(box)); }
function wireCompareBox(box) {
  const knob = box.querySelector(".zt-cmp__knob");
  let dragging = false;
  const set = (p) => box.style.setProperty("--cut", Math.max(0, Math.min(100, p)) + "%");
  ScrollTrigger.create({ trigger: box, start: "top 80%", end: "bottom 20%", onUpdate: (self) => { if (!dragging) set(85 - self.progress * 70); } });
  const move = (x) => { const r = box.getBoundingClientRect(); set((x - r.left) / r.width * 100); };
  knob.addEventListener("pointerdown", (e) => { dragging = true; knob.setPointerCapture(e.pointerId); });
  knob.addEventListener("pointermove", (e) => { if (dragging) move(e.clientX); });
  knob.addEventListener("pointerup", () => { dragging = false; });
  knob.addEventListener("keydown", (e) => { const cur = parseFloat(box.style.getPropertyValue("--cut")) || 50; if (e.key === "ArrowLeft") set(cur - 5); if (e.key === "ArrowRight") set(cur + 5); });
}

/* ---------- navigation ---------- */
function buildNav() {
  const links = $("navLinks"); links.innerHTML = "";
  ORDER.forEach((id) => { const d = C[id]; if (!d || d.visible === false) return;
    const b = mk("button"); b.type = "button"; b.dataset.scrollTo = id === "intro" ? "#stage" : (d.kind === "sources" ? "#heritage" : "#" + d.anchor); tx(b, d.nav); links.append(b); });
}
function wireNav(scroller) {
  document.querySelectorAll("[data-scroll-to]").forEach((btn) => btn.addEventListener("click", () => { const el = document.querySelector(btn.dataset.scrollTo); if (el) scroller.scrollTo(el, { offset: 0, duration: 1.2 }); }));
}

/* ---------- trailer film + ending (config-driven destinations) ---------- */
let trailerFilm = null;
function wireTrailer() {
  const z = C.zeitleiste; const host = $("trailer");
  if (!host || !z || !z.trailer || z.visible === false) { if (host) host.hidden = true; const tb = $("monEndTrailer"); if (tb) tb.hidden = true; return; }
  const f = z.trailer;
  trailerFilm = mountFilm(host, { mode: "trailer", src: f.src, start: f.start_s || 0, poster: f.poster || (C.intro && C.intro.intro && C.intro.intro.poster) || "", duration: f.duration, hasAudio: false,
    head: () => ({ e: pick(f.eyebrow, lang), h: pick(f.title, lang), p: pick(f.text, lang) }),
    titleCard: () => ({ k: "ZEITSPRUNG", n: t(lang, "introTitle"), s: t(lang, "introCity") + " · " + t(lang, "introRange"), l: pick(f.text, lang) }),
    label: () => pick(f.eyebrow, lang), alt: () => pick(f.title, lang) });
  relabelers.push(() => { if (trailerFilm && trailerFilm.relabel) trailerFilm.relabel(); });
}
function wireEnding() {
  const dest = $("monEndDest");
  fetch(MONUMENTS_CONFIG_URL, { cache: "no-cache" }).then((r) => (r.ok ? r.json() : null)).then((cfg) => {
    const live = ((cfg && cfg.monuments) || []).filter((m) => m && m.enabled === true && m.route && m.id !== MONUMENT_ID).sort((a, b) => (a.menu_order || 99) - (b.menu_order || 99));
    dest.textContent = "";
    if (!live.length) { $("monEndDestLabel").hidden = true; dest.hidden = true; return; }
    live.forEach((m) => { const a = mk("a", "sb-end__btn", m.short_name || pick(m.name, lang)); a.href = "../" + String(m.route).replace(/^\/+/, ""); dest.append(a); });
  }).catch(() => {});
  const tb = $("monEndTrailer");
  if (tb) tb.addEventListener("click", () => { const s = $("trailer"); if (!s || !trailerFilm) return; s.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "center" }); trailerFilm.play(); });
}

/* ---------- zoom (shared viewer) ---------- */
const ZOOM_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
function wireZoom(scroller) {
  new MutationObserver(() => { if (document.documentElement.classList.contains("zs-viewer-open")) scroller.stop(); else scroller.start(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  const visibleImg = (host) => { let best = null, bo = 0.5; host.querySelectorAll(".kf__img").forEach((el) => { if (!(el.currentSrc && el.naturalWidth)) return; const o = parseFloat(getComputedStyle(el).opacity); if (o > bo) { bo = o; best = el; } }); return best; };
  const zooms = [];
  document.querySelectorAll(".kf .kf__stage").forEach((host) => {
    const b = mk("button", "zt-zoom"); b.type = "button"; b.innerHTML = ZOOM_ICON; b.hidden = true; host.appendChild(b);
    const open = () => { const img = visibleImg(host); if (img) openPhoto({ src: img.currentSrc || img.src, alt: img.alt || "" }); };
    b.addEventListener("click", (e) => { e.stopPropagation(); open(); });
    host.addEventListener("click", (e) => { if (e.target.closest("button, a")) return; if (!b.hidden) open(); });
    zooms.push({ b, host });
  });
  let due = 0;
  const refresh = () => { due = 0; zooms.forEach((z) => { const r = z.host.getBoundingClientRect(); z.b.hidden = !(r.bottom > 0 && r.top < innerHeight && visibleImg(z.host)); z.b.setAttribute("aria-label", t(lang, "zoomOpen")); }); };
  const schedule = () => { if (!due) due = setTimeout(refresh, 220); };
  scroller.on("scroll", schedule); addEventListener("resize", schedule, { passive: true }); setTimeout(refresh, 800);
}

/* ---------- boot ---------- */
export async function bootMonumentPage() {
  try { await loadContent(); }
  catch (e) { console.error("ZEITSPRUNG — content could not be loaded", e); const h = $("introHint"); if (h) h.textContent = "Content not available."; return; }
  renderStageShell();
  renderFacts();
  buildDepartments();
  buildNav();
  applyI18n();
  populateLangButtons();
  wireIntroGate();
  buildIntroMedia();
  buildIntroTypography();
  mountAmbience({ button: null });
  if (C.intro && C.intro.intro && C.intro.intro.skipGate) { // ORDEN 037: the index screen already had ERLEBNIS STARTEN
    const g = $("intro-gate"); if (g) g.style.display = "none"; const sb = $("introStartBtn"); if (sb) sb.disabled = true; startExperience();
  }
  window.ZT_MONUMENT_DEBUG = { id: MONUMENT_ID, departments: ORDER.map((id) => ({ id, visible: C[id].visible !== false, kind: C[id].kind })) };
}
