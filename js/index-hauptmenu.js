/* ZEITSPRUNG V2 — js/index-hauptmenu.js
   ============================================================================
   INDEX HAUPTMENÜ V1 (2026-11-11) — the permanent monument navigation system.
   See 01_ARCHITECTURE/ZEITSPRUNG_INDEX_HAUPTMENU_STANDARD.md.

   "Hauptmenü" is the INTERNAL name of this navigation concept — it is never
   shown as a public title. Position in the index: directly AFTER the
   cinematic intro and BEFORE Vision / Mission / Objective.

     five PORTRAIT (9:16) monument cards  ->  ONE stage for the selected monument:
       active monument : its FULL timeline film + progress (+ chapters when the
                         monument already has chapter data) + "Erlebnis starten"
       future monument : identity image + "in preparation" (no fake timeline)

   DATA — monuments.config.json only (name / subtitle / description / cta /
   route / poster + the additive `menu_order` and `menu_timeline`). Nothing is
   hard-coded per monument here; a future monument becomes active by setting
   enabled + route + menu_timeline in that file.

   MEDIA — `menu_timeline.src` points at the SAME runtime file the monument
   page already plays. This module never copies or re-encodes video.
   Chapter LABELS are read from the monument's own i18n module (read-only
   dynamic import); chapter TIMES come from the config. No chapters are
   invented: a monument without chapter data simply gets none.

   PLAYBACK — there is exactly ONE <video> element, so two timelines can never
   play at once. Muted by default; sound only by explicit toggle. preload="none":
   only the selected monument's film is ever requested, and only once it is
   in view (muted autoplay) or the visitor presses play. Paused when it leaves
   the viewport or the tab is hidden. The last position per monument is kept.

   ORBIT (ZEITSPRUNG_ORBIT_SELECTOR_V1, 2026-11-12, INDEX ONLY) — the five
   portrait cards sit on a flattened ellipse around the editorial line. Cards
   only TRAVEL (translate3d + scale + opacity); they never rotate and stay
   upright. ZEITSPRUNG MOTION REVISION · ORBIT ENGINE V2 (2026-12-18, owner): the ring
   turns continuously and endlessly (one revolution = ORBIT_REV_S) on every device; the
   front-most card carries the highlight. It eases to rest on hover, keyboard focus,
   touch / drag (both directions) and timeline interaction, and eases back in after
   RESUME_MS while no monument is chosen. An explicit choice (click / tap / Enter /
   Space on an active card) brings that card to the front and STOPS the ring while the
   decision screen is open; BACK resumes it. Speed changes are always eased (no jumps,
   no visible reset: the phase is unbounded and only re-based by whole turns).
   prefers-reduced-motion: static orbit, no rAF, no rotation, no easing.
   Selecting a card never navigates — it only updates the stage below.

   DECISION GATE (2026-11-12) — the selector is a gate, not a scroll section. html.zt-gate-locked
   (inline script in index.html) keeps everything below the selector unrendered, so the page
   physically ends at the orbit: wheel, trackpad inertia, touch, PageDown, Space, ArrowDown and End
   can never pass it. Only an explicit choice (click / tap / Enter / Space) of an ACTIVE monument
   opens the timeline decision screen. The default front card is NOT a choice; browsing (arrow
   keys, swipe) and future monuments never open it, they only update the prompt.

   TIMELINE DECISION SCREEN (2026-11-12, second gate) — choosing an ACTIVE monument opens
   its timeline as a full-viewport decision screen (html.zt-stage-open: the stage is
   position:fixed, document scrolling is off). Page navigation is locked in BOTH
   directions; timeline controls, language and Brückmandl keep working. The only exits:
     START EXPERIENCE        -> short entry transition (gold line, stage stays visible) -> monument page
     BACK TO ALL MONUMENTS   -> closes the stage and returns DIRECTLY to the orbit (no intro replay);
                                the orbit asks for a NEW explicit choice (front card is not a choice).
   `#index-monuments` (used by every monument page's "All monuments" action) scrolls straight to the orbit.

   LIFECYCLE — built once. Language changes (observed on <html lang>) only
   rewrite text: selection, source and playback position are untouched.
   Observers: IntersectionObserver x2 (stage video, orbit visibility),
   ResizeObserver (orbit geometry), MutationObserver (<html lang>), one
   visibilitychange listener. requestAnimationFrame runs ONLY while the orbit is
   on screen and moving. One short timer (resume delay) after an interaction.
   No scroll / window-resize listeners.
   ============================================================================ */
import { t } from "./index-i18n.js?v=20261123a";
import { ZT_PATHS } from "./zt-paths.js";

const CONFIG_URL = "./monuments.config.json";
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const langNow = () => { const l = (document.documentElement.lang || "de").slice(0, 2).toLowerCase(); return ["de", "en", "es"].includes(l) ? l : "de"; };
const pick = (o, l) => (o ? (o[l] !== undefined ? o[l] : o.de || "") : "");
const mk = (tag, cls, attrs) => { const e = document.createElement(tag); if (cls) e.className = cls; if (attrs) for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
const fmt = (s) => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
const ORBIT_REV_S = 60;       // MOTION REVISION 2026-12-18: one full revolution of the ring (12 s per card), continuous
const RESUME_MS = 2500;       // quiet time before the ambient orbit resumes
/* ORBIT SLOW INTERACTION V1 (2026-12-19, owner "CINEMATIC ORBIT FINAL MASTER REVISION") */
const HOVER_GAIN = 0.25;      // cursor inside the orbit: quarter speed; over a card: rest, so a card can be chosen precisely
const TAU_BRAKE = 0.45, TAU_PRESS = 0.14, TAU_RESUME = 1.1; // seconds: slowing down · finger on the orbit · picking up speed again
const REST_AFTER_TOUCH = 900; // ms of calm after the finger is lifted
const SPRING_W = 7;           // critically damped spring (no overshoot of its own, carries the finger's speed)
const SWIPE_PX = 34;          // projected travel that counts as a swipe; one swipe = one card, never more
const resolve = (tl, p) => (tl.base === "assets_root" ? ZT_PATHS.assetsRoot : tl.base === "web_root" ? ZT_PATHS.webRoot : "") + p;

async function init() {
  const cardsHost = document.getElementById("hmCards"), stageHost = document.getElementById("hmStage"), hm = document.getElementById("hauptmenu"), root = document.documentElement;
  if (!cardsHost || !stageHost) return;
  let monuments = [], films = false;
  try { let cfg; for (let k = 0; !cfg; k++) { try { cfg = await (await fetch(CONFIG_URL, { cache: "no-store" })).json(); } catch (e) { if (k > 1) throw e; await new Promise((r) => setTimeout(r, 600 * (k + 1))); } } /* a dropped connection is tried again: without this file there is no orbit */ monuments = (cfg.monuments || []).slice(); films = !!(cfg.site && cfg.site.orbit_film && cfg.site.orbit_film.enabled === true); }
  catch (err) { console.error("ZEITSPRUNG Hauptmenü: could not load monuments.config.json", err); root.classList.remove("zt-gate-locked"); return; }
  monuments.sort((a, b) => (a.menu_order ?? a.order) - (b.menu_order ?? b.order));
  if (!monuments.length) { root.classList.remove("zt-gate-locked"); return; }
  let stageOpen = false, entering = false;   // the timeline decision screen is shown / the entry transition runs
  hm.classList.add("hm--locked");
  const isActive = (m) => !!(m.enabled && m.route && m.menu_timeline && m.menu_timeline.src);

  /* ---------- cards ---------- */
  const cards = monuments.map((m, i) => {
    const b = mk("button", "hm__card " + (isActive(m) ? "hm__card--active" : "hm__card--future"), { type: "button", role: "tab", id: "hmTab-" + m.id, "aria-controls": "hmStage", "aria-selected": "false", tabindex: "-1" });
    const th = mk("span", "hm__card-thumb"); const im = mk("img", "", { alt: "", loading: "lazy", decoding: "async", draggable: "false" }); const film = films && isActive(m) && m.orbit_film && m.orbit_film.poster ? m.orbit_film : null; if (film) b.classList.add("hm__card--film"); /* the card starts with a frame of its own film, never with the old cover photo */ im.src = film ? ZT_PATHS.webRoot + film.poster : m.visual || m.poster || ""; if (m.menu_focus && !film) im.style.objectPosition = m.menu_focus; th.appendChild(im);
    const tx = mk("span", "hm__card-text"); const no = mk("span", "hm__card-no"); no.textContent = String(i + 1).padStart(2, "0"); const nm = mk("span", "hm__card-name"); const st = mk("span", "hm__card-status");
    const plate = mk("span", "hm__card-plate zs-glass zs-glass--plate zs-glass--still"); plate.appendChild(nm); plate.appendChild(st);
    tx.appendChild(no); tx.appendChild(plate); b.appendChild(th); b.appendChild(tx); cardsHost.appendChild(b);
    return { m, b, nm, st };
  });

  /* ---------- stage (built once) ---------- */
  const media = mk("div", "hm__media");
  const posterImg = mk("img", "hm__poster", { alt: "", decoding: "async", draggable: "false" });
  const video = mk("video", "hm__video", { playsinline: "", preload: "none", disablepictureinpicture: "", controlslist: "nodownload noplaybackrate" }); video.muted = true; video.setAttribute("muted", "");
  // 06G: stage audio = global compact sound control (#navSoundToggle, aria-pressed managed by index-main.js). Never audible
  // without a gesture: the toggle itself or the explicit card selection that opens the stage.
  const navSnd = document.getElementById("navSoundToggle");
  const stageAudible = (m) => !!(navSnd && navSnd.getAttribute("aria-pressed") === "true" && m && m.menu_timeline && m.menu_timeline.has_audio === true);
  const setGlobalSound = (on) => { if (navSnd && (navSnd.getAttribute("aria-pressed") === "true") !== !!on) navSnd.click(); else if (sel) { video.muted = !stageAudible(sel); } };
  if (navSnd) new MutationObserver(() => { if (sel) { video.muted = !stageAudible(sel); if (typeof relabel === "function") relabel(); } }).observe(navSnd, { attributes: true, attributeFilter: ["aria-pressed"] });
  const bigPlay = mk("button", "hm__bigplay", { type: "button" }); bigPlay.appendChild(mk("span", "hm__bigplay-icon", { "aria-hidden": "true" }));
  const soon = mk("div", "hm__soonflag");
  media.appendChild(posterImg); media.appendChild(video); media.appendChild(bigPlay); media.appendChild(soon);
  // 07B.1 — ZEITSPRUNG_TYPOGRAPHY_SYSTEM_V1 chapter overlay over the film (HTML only; also visible in fullscreen).
  // Not shown for films with burned-in captions (Porta temporary exception: burned_text in monuments.config.json).
  const ov = mk("div", "zt-ov hm__ov", { "aria-hidden": "true" }); const ovK = mk("p", "zt-ov__k"), ovS = mk("p", "zt-ov__s"), ovT = mk("p", "zt-ov__t"); ov.append(ovK, ovS, ovT); ov.hidden = true; media.appendChild(ov);
  const fsX = mk("button", "hm__fsx", { type: "button" }); fsX.textContent = "×"; media.appendChild(fsX); // exit control inside the fullscreen layer
  const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
  const info = mk("div", "hm__info");
  const count = mk("p", "hm__count"); const sub = mk("p", "hm__sub"); const name = mk("h2", "hm__name"); const desc = mk("p", "hm__desc");
  const tl = mk("div", "hm__tl zs-glass zs-glass--flat"); const tlHead = mk("div", "hm__tl-head"); const tlLabel = mk("span", "hm__tl-label"); const tlTime = mk("span", "hm__tl-time"); tlHead.appendChild(tlLabel); tlHead.appendChild(tlTime);
  const bar = mk("div", "hm__bar", { role: "slider", tabindex: "0", "aria-valuemin": "0", "aria-valuemax": "100", "aria-valuenow": "0" }); const fill = mk("span", "hm__bar-fill"); bar.appendChild(fill);
  const chapters = mk("div", "hm__chapters", { role: "group" });
  const chapterNow = mk("p", "hm__chapter-now"); chapterNow.setAttribute("aria-live", "polite");
  const ctl = mk("div", "hm__ctl"); const bp = mk("button", "hm__btn zs-glass-control", { type: "button" }); const bm = mk("button", "hm__btn zs-glass-control", { type: "button", "aria-pressed": "false" }); ctl.appendChild(bp); ctl.appendChild(bm); /* 07B: FULLSCREEN (stage media + chapter caption), same control for every active monument */ const bf = mk("button", "hm__btn hm__btn--fs zs-glass-control", { type: "button" }); ctl.appendChild(bf); /* 07B.1: visible only at <= 768px (owner rule) */ /* 06G.1: LOCAL sound button restored; shares ONE state with the compact nav ♪ (#navSoundToggle) */
  const note = mk("p", "hm__note");
  tl.appendChild(tlHead); tl.appendChild(bar); tl.appendChild(chapters); tl.appendChild(chapterNow); tl.appendChild(ctl); tl.appendChild(note);
  const soonText = mk("p", "hm__soontext");
  const cta = mk("a", "hm__cta zs-glass-cta");
  info.appendChild(count); info.appendChild(sub); info.appendChild(name); info.appendChild(desc); info.appendChild(tl); info.appendChild(soonText); info.appendChild(cta);
  const actions = mk("div", "hm__actions"); actions.appendChild(cta);
  const back = mk("button", "hm__back zs-glass-control", { type: "button" }); actions.appendChild(back);
  info.appendChild(actions);
  const mbox = mk("div", "hm__mediabox"); mbox.appendChild(media);
  const entryLine = mk("div", "hm__entry-line", { "aria-hidden": "true" });
  stageHost.appendChild(mbox); stageHost.appendChild(info); stageHost.appendChild(entryLine); stageHost.tabIndex = -1;
  const gate = document.getElementById("hmGate");
  const prompt = mk("p", "hm__prompt", { "aria-live": "polite" }); cardsHost.insertAdjacentElement("afterend", prompt); prompt.hidden = false;
  const lineEl = document.getElementById("hmLine");
  // 06G: editorial title — split the localized line into two phrases (re-split whenever i18n rewrites the text).
  const splitLine = () => { if (!lineEl || lineEl.querySelector(".hm__l1")) return; const t = lineEl.textContent.trim(); const m = t.match(/^(.*?[.!?])\s+(.+)$/); if (!m) return; lineEl.replaceChildren(mk("span", "hm__l1"), document.createTextNode(" "), mk("span", "hm__l2")); lineEl.firstChild.textContent = m[1]; lineEl.lastChild.textContent = m[2]; };
  if (lineEl) { splitLine(); new MutationObserver(splitLine).observe(lineEl, { childList: true, characterData: true, subtree: true }); }
  if (lineEl) { lineEl.classList.add("hm__line--anim"); new IntersectionObserver((es, io) => { if (es.some((e) => e.isIntersecting)) { lineEl.classList.add("is-in"); io.disconnect(); } }, { threshold: 0.3 }).observe(lineEl); }


  /* ---------- orbit (INDEX only) ---------- */
  const N = cards.length, SLOT = (2 * Math.PI) / N;            // 72° between cards
  const orbitOn = true;                                       // the engine is always on; reduced motion = static render
  hm.classList.add("hm--orbit");
  const wrap = (d) => ((((d + N / 2) % N) + N) % N) - N / 2;   // -> [-N/2, N/2)
  const geo = { rx: 0, ry: 0, w: 0, h: 0, s0: 0.72, px: 1 };
  let drag = null; // declared before the engine uses it (re-basing)
  let phase = 0, tgt = 0, drift = 0, gain = 0, tAcc = 0, last = 0, raf = 0, orbitInView = false, resumeAt = 0, dragSuppress = false, rtimer = 0;
  const holds = new Set();
  let vel = 0; // cards per second of the spring
  const pace = () => { if (reduced() || !orbitInView || document.visibilityState !== "visible") return 0; for (const h of holds) if (h !== "hover") return 0; return performance.now() < resumeAt ? 0 : holds.size ? HOVER_GAIN : 1; }; // wanted speed of the ambient turn (0..1)
  function measure() {
    const cw = cardsHost.clientWidth, w = cards[0].b.offsetWidth; if (!cw || !w) return;
    const narrow = cw < 640;
    geo.w = w; geo.h = (w * 16) / 9; geo.s0 = narrow ? 0.76 : 0.7; geo.rx = narrow ? Math.min(0.46 * cw, 1.2 * w) : Math.min(0.41 * cw, 2.7 * w); // ORBIT RESPONSIVE SCALE V1: neighbours peek out on both sides
    geo.px = Math.max(40, geo.rx * SLOT); // drag: px per card = what the front card really travels, so it stays under the finger. geo.ry stays 0 = the level ring approved by the owner
    cardsHost.style.setProperty("--hm-orbit-h", Math.round(geo.h + 24) + "px");
    cardsHost.style.setProperty("--hm-rx", Math.round(geo.rx) + "px"); cardsHost.style.setProperty("--hm-ry", Math.round(geo.ry * 2) + "px");
  }
  function render(ph) {
    if (!geo.w) return;
    for (let i = 0; i < N; i++) {
      const th = wrap(i - ph) * SLOT, z = Math.cos(th), t = (z + 1) / 2, sc = geo.s0 + (1 - geo.s0) * t * t;
      const e = cards[i].b; e.style.transform = "translate3d(" + (geo.rx * Math.sin(th)).toFixed(1) + "px," + (-geo.ry * (1 - t)).toFixed(1) + "px,0) scale(" + sc.toFixed(4) + ")";
      e.style.opacity = (0.76 + 0.24 * t).toFixed(3); e.style.zIndex = String(2 + Math.round(t * 100)); e.style.setProperty("--t", t.toFixed(3));
    }
  }
  function frame(ts) {
    raf = 0; const dt = Math.min(0.05, last ? (ts - last) / 1000 : 0.016); last = ts;
    if (drag && drag.moved) vel = 0; else if (reduced()) { phase = tgt; vel = 0; } else if (phase !== tgt || vel) { // spring from where the card IS, with the speed it HAS
      const x = phase - tgt, c = vel + SPRING_W * x, e = Math.exp(-SPRING_W * dt); phase = tgt + (x + c * dt) * e; vel = (vel - SPRING_W * c * dt) * e;
      if (Math.abs(tgt - phase) < 0.0006 && Math.abs(vel) < 0.004) { phase = tgt; vel = 0; }
    }
    const want = pace(); gain += (want - gain) * (1 - Math.exp(-dt / (want > gain ? TAU_RESUME : holds.has("press") ? TAU_PRESS : TAU_BRAKE))); if (!want && gain < 0.002) gain = 0;
    if (!reduced() && gain > 0 && !(drag && drag.moved)) { const adv = (dt * gain * N) / ORBIT_REV_S; phase += adv; tgt += adv; } // continuous turn, eased in/out by gain
    if (Math.abs(phase) > 1e4) { const k = N * Math.round(phase / N); phase -= k; tgt -= k; if (drag) drag.p0 -= k; } // re-base by whole turns: invisible
    drift = 0; render(phase); markFront();
    if (orbitInView && document.visibilityState === "visible" && (phase !== tgt || vel || gain > 0 || pace() > 0)) raf = requestAnimationFrame(frame); else last = 0;
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  let frontIdx = -1; // the highlight follows the front-most card (visual + roving tabindex only: no stage, poster or video work, no history)
  function markFront() { if (stageOpen) return; const f = ((Math.round(phase) % N) + N) % N; if (f === frontIdx) return; frontIdx = f; cards.forEach(({ b }, i) => { const on = i === f; b.classList.toggle("is-selected", on); b.setAttribute("aria-selected", String(on)); if (document.activeElement && cardsHost.contains(document.activeElement)) return; b.tabIndex = on ? 0 : -1; }); }
  function orbitTo(idx, instant) { if (idx < 0) return; tgt = (instant && !geo.w ? idx : phase + wrap(idx - phase)); if (instant) { phase = tgt = idx; } if (!geo.w) return; if (instant || reduced()) { phase = tgt; render(phase + drift); } else kick(); }
  function nudgeOrbit() { resumeAt = performance.now() + RESUME_MS; clearTimeout(rtimer); rtimer = setTimeout(kick, RESUME_MS + 80); } // timeline interaction: ambient motion rests, then resumes
  function holdOrbit(k, on, ms) { if (on) { holds.add(k); kick(); return; } holds.delete(k); const w = ms == null ? RESUME_MS : ms; resumeAt = Math.max(performance.now() + w, resumeAt); clearTimeout(rtimer); kick(); rtimer = setTimeout(kick, Math.max(0, resumeAt - performance.now()) + 80); }
  new ResizeObserver(() => { measure(); render(phase + drift); }).observe(cardsHost);
  new IntersectionObserver((es) => { es.forEach((e) => { orbitInView = e.isIntersecting; }); if (orbitInView) kick(); }, { threshold: 0 }).observe(cardsHost);
  cardsHost.addEventListener("pointerenter", () => holdOrbit("hover", true));
  cardsHost.addEventListener("pointerover", (e) => { if (e.pointerType !== "mouse") return; const on = !!e.target.closest(".hm__card"); if (on !== holds.has("card")) { if (on) holds.add("card"); else holds.delete("card"); kick(); } });
  cardsHost.addEventListener("pointerleave", (e) => { holds.delete("card"); if (drag && !drag.moved && e.pointerId === drag.id) { drag = null; holds.delete("press"); } holdOrbit("hover", false, 0); }); // HOVER RESUME FIX: resumes at once from where it rested
  addEventListener("blur", () => { holds.delete("card"); holdOrbit("hover", false, 0); }); // cursor left the window without a pointerleave
  cardsHost.addEventListener("focusin", (e) => { if (e.target.matches && e.target.matches(":focus-visible")) holdOrbit("focus", true); });
  cardsHost.addEventListener("focusout", () => holdOrbit("focus", false));
  // drag / swipe — horizontal only (touch-action: pan-y keeps vertical page scroll). The front card follows the finger 1:1,
  // resists after one card, and on release goes to the next / previous card (or back) with the finger's own speed.
  let pressed = -1;
  cardsHost.addEventListener("pointerdown", (e) => {
    if (drag || (e.pointerType === "mouse" && e.button !== 0)) return; const c = e.target.closest(".hm__card"); pressed = c ? cards.findIndex((x) => x.b === c) : -1;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, p0: phase, moved: false, off: false, h: [] }; holdOrbit("press", true); // the ring slows down under the finger at once
  });
  cardsHost.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id || drag.off) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { drag.off = true; return; } // vertical intention: the page scrolls, the ring stays out of it
      if (Math.abs(dx) <= 8) return;
      drag.moved = true; drag.x = e.clientX; drag.p0 = phase; tgt = phase; vel = 0; drag.h = [[e.timeStamp, phase]]; try { cardsHost.setPointerCapture(e.pointerId); } catch (er) {} return; // starts exactly where the card is: no jump
    }
    const r = -dx / geo.px, a = Math.abs(r); phase = tgt = drag.p0 + Math.sign(r) * (a <= 1 ? a : 1 + 0.22 * (1 - Math.exp((1 - a) / 0.22)));
    drag.h.push([e.timeStamp, phase]); while (drag.h.length > 2 && e.timeStamp - drag.h[0][0] > 90) drag.h.shift(); kick();
  });
  const endDrag = (e) => {
    if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; holds.delete("press"); resumeAt = performance.now() + REST_AFTER_TOUCH;
    if (!d.moved) { holdOrbit("press", false, REST_AFTER_TOUCH); return; }
    pressed = -1; try { cardsHost.releasePointerCapture(e.pointerId); } catch (er) {}
    dragSuppress = true; setTimeout(() => { dragSuppress = false; }, 60);
    const h0 = d.h[0], h1 = d.h[d.h.length - 1], live = e.type === "pointerup" && e.timeStamp - h1[0] < 80 && h1[0] > h0[0]; vel = live ? Math.max(-3.5, Math.min(3.5, ((h1[1] - h0[1]) / (h1[0] - h0[0])) * 1000)) : 0;
    const go = (phase - d.p0 + vel * 0.12) * geo.px, dir = Math.abs(go) > SWIPE_PX ? Math.sign(go) : 0, to = Math.round(d.p0) + dir, idx = ((to % N) + N) % N;
    select(cards[idx].m); tgt = to; if (reduced()) { phase = tgt; vel = 0; render(phase); markFront(); } holdOrbit("press", false, REST_AFTER_TOUCH); // settles on ONE card, rests, then turns on gently
  };
  cardsHost.addEventListener("pointerup", endDrag); cardsHost.addEventListener("pointercancel", endDrag);
  cardsHost.addEventListener("click", (e) => { if (e.target === cardsHost && !dragSuppress && pressed >= 0) choose(pressed); pressed = -1; }); // the card moved a little under a still finger: the pressed card counts
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") kick(); });
  matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", () => { if (reduced()) { phase = tgt; drift = 0; render(phase); } else kick(); });

  /* ---------- state ---------- */
  let sel = null;                 // selected monument
  const pos = new Map();          // id -> last currentTime
  const labels = new Map();       // id -> { de:[{y,h}], en:[...], es:[...] } once loaded
  let userPaused = false, inView = false, chIdx = -1;
  const tlOf = (m) => (isActive(m) ? m.menu_timeline : null);
  const chTimes = () => { const c = sel && tlOf(sel) && tlOf(sel).chapters; return c && Array.isArray(c.times) ? c.times : null; };
  const dur = () => (isFinite(video.duration) && video.duration > 0 ? video.duration : (sel && tlOf(sel) ? tlOf(sel).duration_s || 0 : 0));

  function ensureSrc() { const tlm = sel && tlOf(sel); if (!tlm) return false; if (!video.getAttribute("src")) { video.src = resolve(tlm, tlm.src); video.preload = "metadata"; const at = pos.get(sel.id) || 0; if (at > 0.2) video.addEventListener("loadedmetadata", () => { try { video.currentTime = at; } catch (e) {} }, { once: true }); } return true; }
  function play() { if (!ensureSrc()) return; const p = video.play(); if (p && p.catch) p.catch((e) => { if (e && e.name === "NotAllowedError" && !video.muted) { setGlobalSound(false); video.muted = true; const q = video.play(); if (q && q.catch) q.catch(() => {}); } }); } // 06G.1: audible playback refused → safe muted fallback, shared state synced
  function autoplayMaybe() { if (inView && !userPaused && !reduced() && sel && tlOf(sel) && video.paused && document.visibilityState === "visible") play(); }

  function renderChapters() {
    const l = langNow(); const times = chTimes(); const lab = sel && labels.get(sel.id);
    chapters.replaceChildren(); chapters.hidden = !(times && lab);
    if (chapters.hidden) { chapterNow.textContent = ""; return; }
    chapters.setAttribute("aria-label", t(l, "hmChapters"));
    times.forEach((tm, i) => { const c = (lab[l] || lab.de || [])[i]; if (!c || !c.y) return; /* gap entry (unvalidated segment) → no button */ const b = mk("button", "hm__chapter zs-glass-control", { type: "button" }); b.dataset.i = String(i); b.textContent = c.y; b.title = c.h; b.setAttribute("aria-label", c.y + " — " + c.h); chapters.appendChild(b); });
    markChapter(true);
  }
  function markChapter(force) {
    const times = chTimes(); const lab = sel && labels.get(sel.id); if (!times || !lab) return;
    const cur = pos.get(sel.id) || 0; let k = 0; times.forEach((x, i) => { if (cur >= x) k = i; });
    if (k === chIdx && !force) return; chIdx = k;
    [...chapters.children].forEach((b) => b.setAttribute("aria-current", String(+b.dataset.i === k)));
    { const cb = [...chapters.children].find((b) => +b.dataset.i === k); if (cb && chapters.scrollWidth > chapters.clientWidth + 1) { const x = cb.offsetLeft - (chapters.clientWidth - cb.offsetWidth) / 2; chapters.scrollTo({ left: Math.max(0, x), behavior: reduced() ? "auto" : "smooth" }); } } // date row: keep the current date in view (row only, never the page)
    const L = lab[langNow()] || lab.de || []; const c = L[k]; chapterNow.textContent = c && c.y ? c.y + " — " + c.h : "";
    const tlm = tlOf(sel); const burned = !!(tlm && tlm.burned_text);
    if (burned || !c || !c.y) { ov.hidden = true; } else {
      const N = L.filter((x) => x && x.y).length, n = L.slice(0, k + 1).filter((x) => x && x.y).length;
      ovK.textContent = String(n).padStart(2, "0") + " / " + String(N).padStart(2, "0"); ovS.textContent = c.y; ovT.textContent = c.h;
      if (ov.hidden || force !== true) { ov.classList.remove("is-new"); void ov.offsetWidth; ov.classList.add("is-new"); } ov.hidden = false; }
  }
  function renderProgress() {
    const d = dur(), cur = sel ? pos.get(sel.id) || 0 : 0; const f = d ? Math.min(1, cur / d) : 0;
    fill.style.transform = "scaleX(" + f + ")"; bar.setAttribute("aria-valuenow", String(Math.round(f * 100))); bar.setAttribute("aria-valuetext", fmt(cur) + " / " + fmt(d));
    tlTime.textContent = fmt(cur) + " / " + fmt(d);
  }
  function relabel() {
    const l = langNow();
    cardsHost.setAttribute("aria-label", t(l, "hmMenuAria"));
    prompt.hidden = false; { const fut = sel && !isActive(sel); prompt.dataset.future = fut ? "1" : "0"; prompt.textContent = fut ? pick(sel.name, l) + " — " + t(l, "hmSoon") : t(l, "hmPrompt"); }
    cards.forEach(({ m, nm, st }) => { const [n1, ...n2] = pick(m.name, l).split(" · "); const a = mk("span", "hm__n1"); a.textContent = n1; nm.replaceChildren(a); if (n2.length) { const sp = mk("span", "hm__nsep"); sp.textContent = " · "; const b2 = mk("span", "hm__n2"); b2.textContent = n2.join(" · "); nm.append(sp, b2); } st.textContent = isActive(m) ? pick(m.subtitle, l) : t(l, "hmSoon"); });
    if (!sel) return;
    const act = isActive(sel), tlm = tlOf(sel);
    count.textContent = String(monuments.indexOf(sel) + 1).padStart(2, "0") + " / " + String(monuments.length).padStart(2, "0");
    sub.textContent = pick(sel.subtitle, l); name.textContent = pick(sel.name, l); desc.textContent = pick(sel.description, l);
    stageHost.setAttribute("aria-labelledby", "hmTab-" + sel.id);
    tlLabel.textContent = t(l, "hmTimeline"); bar.setAttribute("aria-label", t(l, "hmSeek"));
    video.setAttribute("aria-label", t(l, "hmFilmAria") + " — " + pick(sel.name, l));
    bp.textContent = video.paused ? t(l, "hmPlay") : t(l, "hmPause"); bigPlay.setAttribute("aria-label", t(l, "hmPlay"));
    bm.textContent = video.muted ? t(l, "hmSoundOn") : t(l, "hmSoundOff"); bm.setAttribute("aria-pressed", String(!video.muted));
    bm.hidden = !(tlm && tlm.has_audio === true);
    bf.textContent = t(l, fsEl() === media || media.classList.contains("is-pfs") ? "hmFullExit" : "hmFull"); bf.hidden = !act;
    /* CINEMATIC VIDEO PRIORITY V1 (DESIGN REVISION 2026-12-18): compact icon bar — the label stays the accessible name + tooltip */
    bp.dataset.ic = video.paused ? "play" : "pause"; bm.dataset.ic = video.muted ? "muted" : "sound"; bf.dataset.ic = fsEl() === media || media.classList.contains("is-pfs") ? "exit" : "fs";
    [bp, bm, bf].forEach((b) => { b.setAttribute("aria-label", b.textContent); b.title = b.textContent; }); fsX.setAttribute("aria-label", t(l, "hmFullExit")); // 06G.1: local sound only for films with real audio (no fake control)
    // burned-in caption disclosure — only when the film's language is not the visitor's
    const bt = tlm ? tlm.burned_text || "" : ""; note.textContent = !bt || bt.split("+").includes(l) ? "" : t(l, bt === "de" ? "hmNoteDe" : "hmNoteDeEn"); note.hidden = !note.textContent;
    soon.textContent = t(l, "hmSoon"); soonText.textContent = t(l, "hmSoonText");
    cta.textContent = pick(sel.cta, l); back.textContent = t(l, "hmBack");
    renderChapters(); renderProgress();
  }
  function select(m, focus, silent) {
    if (sel === m) return;
    if (sel) { if (tlOf(sel)) pos.set(sel.id, video.currentTime || pos.get(sel.id) || 0); try { video.pause(); } catch (e) {} }
    video.removeAttribute("src"); try { video.load(); } catch (e) {}
    setGlobalSound(false); video.muted = true; // 06G.1: every newly selected monument starts muted; shared state reset (never leaks)
    sel = m; userPaused = false; chIdx = -1;
    cards.forEach(({ m: x, b }) => { const on = x === m; b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1; b.classList.toggle("is-selected", on); if (on && focus) b.focus({ preventScroll: true }); if (on && !silent && !orbitOn && cardsHost.scrollWidth > cardsHost.clientWidth) cardsHost.scrollTo({ left: b.offsetLeft - (cardsHost.clientWidth - b.offsetWidth) / 2, behavior: reduced() ? "auto" : "smooth" }); });
    const act = isActive(m), tlm = tlOf(m);
    stageHost.classList.toggle("hm__stage--future", !act); media.classList.remove("is-playing", "has-started");
    posterImg.src = tlm && tlm.poster ? resolve(tlm, tlm.poster) : (m.visual || m.poster || "");
    video.hidden = !act; bigPlay.hidden = !act; soon.hidden = act; tl.hidden = !act; soonText.hidden = act; cta.hidden = !act;
    if (act) cta.setAttribute("href", m.route); else cta.removeAttribute("href");
    if (act && tlm.chapters && tlm.chapters.labels_module && !labels.has(m.id)) {
      import(new URL(tlm.chapters.labels_module, document.baseURI).href).then((mod) => { const S = mod.STR || {}; const out = {}; ["de", "en", "es"].forEach((l) => { const a = S[l] && S[l][tlm.chapters.labels_key]; if (Array.isArray(a)) out[l] = a.map((c) => ({ y: c.y, h: c.h })); }); labels.set(m.id, out); if (sel === m) renderChapters(); }).catch(() => {});
    }
    orbitTo(monuments.indexOf(m), !!silent);
    relabel(); autoplayMaybe();
    if (!silent) { try { history.replaceState(null, "", "#index-" + m.id); } catch (e) {} }
  }

  function openStage() {
    if (stageOpen || !sel || !isActive(sel)) return;
    stageOpen = true; holdOrbit("stage", true); gate.inert = true;
    root.classList.add("zt-stage-open"); stageHost.classList.add("hm__stage--enter");
    document.addEventListener("keydown", onStageKey);
    requestAnimationFrame(() => requestAnimationFrame(() => { stageHost.classList.remove("hm__stage--enter"); stageHost.focus({ preventScroll: true }); }));
  }
  function closeStage() {
    if (!stageOpen) return;
    stageOpen = false; entering = false; stageHost.classList.remove("hm__stage--entering");
    try { video.pause(); } catch (e) {}
    setGlobalSound(false); video.muted = true; // 06G.1: leaving the stage → muted, shared state reset
    root.classList.remove("zt-stage-open"); gate.inert = false; document.removeEventListener("keydown", onStageKey);
    holdOrbit("stage", false); relabel();
    window.scrollTo(0, document.documentElement.scrollHeight);          // the page ends at the orbit: back to the selector, not to the intro
    const cur = cards.find((c) => c.m === sel); if (cur) cur.b.focus({ preventScroll: true });
  }
  const onStageKey = (e) => { if (e.key === "Escape" && media.classList.contains("is-pfs")) { pseudoFs(false); return; } if (e.key === "Escape" && !entering && !fsEl()) closeStage(); };
  function beginEntry(href) {
    if (entering) return; entering = true; stageHost.classList.add("hm__stage--entering");
    setTimeout(() => { location.href = href; }, reduced() ? 0 : 560);          // short transition only — never an artificial wait
  }

  /* ---------- wiring (once) ---------- */
  function choose(i) { const m = cards[i].m; select(m); frontIdx = i; cards.forEach(({ b }, j) => { b.classList.toggle("is-selected", j === i); b.setAttribute("aria-selected", String(j === i)); b.tabIndex = j === i ? 0 : -1; }); /* also when this monument was the last one chosen and the ring has turned on since */ orbitTo(i); if (isActive(m)) openStage(); }
  cards.forEach(({ m, b }, i) => {
    b.addEventListener("click", () => { if (!dragSuppress) choose(i); }); // explicit choice: card to the front, ring stops (stage hold)
    b.addEventListener("keydown", (e) => { let j = -1; if (e.key === "ArrowRight" || e.key === "ArrowDown") j = (i + 1) % cards.length; else if (e.key === "ArrowLeft" || e.key === "ArrowUp") j = (i - 1 + cards.length) % cards.length; else if (e.key === "Home") j = 0; else if (e.key === "End") j = cards.length - 1; if (j >= 0) { e.preventDefault(); select(cards[j].m, true); } });
  });
  back.addEventListener("click", closeStage);
  cta.addEventListener("click", (e) => { const href = cta.getAttribute("href"); if (!href || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); beginEntry(href); });
  // decision screen: no page scroll (belt and braces for iOS); the chapter rail and an overflowing stage may scroll themselves
  const guardScroll = (e) => { if (!stageOpen) return; const tg = e.target; if (tg && tg.closest && tg.closest(".hm__chapters")) return; if (stageHost.scrollHeight > stageHost.clientHeight + 1 && stageHost.contains(tg)) return; e.preventDefault(); };
  document.addEventListener("wheel", guardScroll, { passive: false }); document.addEventListener("touchmove", guardScroll, { passive: false });
  addEventListener("pageshow", (e) => { if (e.persisted) { entering = false; stageHost.classList.remove("hm__stage--entering"); } });
  if (location.hash === "#index-monuments") { const go = () => { if (!stageOpen) window.scrollTo(0, document.documentElement.scrollHeight); }; go(); addEventListener("load", () => { go(); setTimeout(go, 500); }, { once: true }); setTimeout(go, 350); }
  const toggle = () => { nudgeOrbit(); if (video.paused) { userPaused = false; play(); } else { userPaused = true; video.pause(); } };
  bp.addEventListener("click", toggle); bigPlay.addEventListener("click", toggle); video.addEventListener("click", toggle);
  // native element fullscreen first; if refused / unavailable (e.g. iPhone) a fixed full-viewport layer keeps film + caption
  const pseudoFs = (on) => { media.classList.toggle("is-pfs", on); document.documentElement.classList.toggle("hm-pfs", on); relabel(); };
  bf.addEventListener("click", () => { nudgeOrbit();
    if (media.classList.contains("is-pfs")) { pseudoFs(false); return; }
    if (fsEl()) { const x = document.exitFullscreen || document.webkitExitFullscreen; if (x) { const r = x.call(document); if (r && r.catch) r.catch(() => {}); } return; }
    const req = media.requestFullscreen || media.webkitRequestFullscreen; if (!req) { pseudoFs(true); return; }
    const fb = () => { if (fsEl() !== media && !media.classList.contains("is-pfs")) pseudoFs(true); };
    try { const r = req.call(media); if (r && r.catch) r.catch(fb); } catch (e) { fb(); } setTimeout(fb, 700); });
  ["fullscreenchange", "webkitfullscreenchange"].forEach((ev) => document.addEventListener(ev, () => { media.classList.toggle("is-fs", fsEl() === media); relabel(); }));
  fsX.addEventListener("click", (e) => { e.stopPropagation(); if (media.classList.contains("is-pfs")) { pseudoFs(false); return; } const x = document.exitFullscreen || document.webkitExitFullscreen; if (x && fsEl()) { const r = x.call(document); if (r && r.catch) r.catch(() => {}); } });
  bm.addEventListener("click", () => { nudgeOrbit(); setGlobalSound(video.muted); if (!video.paused || !sel) return; play(); }); // 06G.1: local ↔ nav ♪ share one state
  video.addEventListener("play", () => { media.classList.add("is-playing", "has-started"); relabel(); });
  video.addEventListener("pause", () => { media.classList.remove("is-playing"); relabel(); });
  video.addEventListener("ended", () => { userPaused = true; if (sel) pos.set(sel.id, 0); });
  video.addEventListener("timeupdate", () => { if (!sel || !video.getAttribute("src")) return; pos.set(sel.id, video.currentTime); renderProgress(); markChapter(false); });
  video.addEventListener("loadedmetadata", renderProgress);
  const seekTo = (sec) => { if (!sel || !tlOf(sel)) return; const d = dur(); sec = Math.min(Math.max(0, sec), Math.max(0, d - 0.2)); pos.set(sel.id, sec); if (video.getAttribute("src") && video.readyState >= 1) { try { video.currentTime = sec; } catch (e) {} } else { ensureSrc(); } renderProgress(); markChapter(true); };
  bar.addEventListener("click", (e) => { nudgeOrbit(); const r = bar.getBoundingClientRect(); seekTo(((e.clientX - r.left) / r.width) * dur()); });
  bar.addEventListener("keydown", (e) => { nudgeOrbit(); const cur = sel ? pos.get(sel.id) || 0 : 0; if (e.key === "ArrowRight") { e.preventDefault(); seekTo(cur + 5); } else if (e.key === "ArrowLeft") { e.preventDefault(); seekTo(cur - 5); } else if (e.key === "Home") { e.preventDefault(); seekTo(0); } });
  chapters.addEventListener("click", (e) => { nudgeOrbit(); const b = e.target.closest(".hm__chapter"); const times = chTimes(); if (!b || !times) return; seekTo(times[+b.dataset.i] + 0.05); userPaused = false; play(); });
  new IntersectionObserver((es) => { es.forEach((e) => { inView = e.isIntersecting && e.intersectionRatio >= 0.5; }); if (inView) autoplayMaybe(); else if (!video.paused) video.pause(); }, { threshold: [0, 0.5, 0.9] }).observe(media);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") { if (!video.paused) video.pause(); } else autoplayMaybe(); });
  new MutationObserver(relabel).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });

  const fromHash = monuments.find((m) => location.hash === "#index-" + m.id);
  select(fromHash || monuments.find(isActive) || monuments[0], false, true); // default selection never touches the URL or the scroll position — and is NOT a choice
  window.__ztGateReady = true;
}
init();
