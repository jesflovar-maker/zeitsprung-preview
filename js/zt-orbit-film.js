/* ZEITSPRUNG V2 — js/zt-orbit-film.js — ORBIT FILMS V2 (2026-12-19, owner "CINEMATIC ORBIT FINAL MASTER REVISION")
   The cards of the INDEX orbit ARE the entry films of their monuments. The old cover photographs are not shown any more.
   Size, 9:16 format, position, choreography, hover, swipe and selection belong to js/index-hauptmenu.js.
   - Same runtime file as the monument page (monuments.config.json -> monument.orbit_film.src). No copy, no new encode.
   - First picture = orbit_film.poster, an existing frame of the SAME film (set by js/index-hauptmenu.js). A card that rests
     keeps the last picture of its film; nothing ever fades back to another image.
   - Plays only: orbit on screen, tab visible, no timeline stage open. Up to five films on desktop, three on tablets, two on
     phones, one on weak devices; the front card first. The others rest on their picture and go on where they stopped.
   - Network: nothing before the orbit is on screen; one film downloads at a time, the front one first; an unfinished
     download is cancelled when the orbit is left or a timeline opens. Slow line / data saving: the still frame only.
   - Loop: on the canvas the last picture melts into the first one; plain <video>: short fade over the film's own frame.
   - Chromium halves the frame rate of the WHOLE page (60 -> 30) as soon as two videos are visible. There the films are
     decoded out of sight and drawn on a small canvas, so the ring keeps turning at full rate. Other browsers: plain <video>.
   - prefers-reduced-motion or refused autoplay: the still frame. Always muted. */
import { MONUMENTS_CONFIG_URL, ZT_PATHS } from "./zt-paths.js";

/* slow or data-saving line: measured on this visit first, the browser's own estimate only when nothing was measured
   (same rule as js/zt-media-priority.js, which belongs to the monument pages and is not loaded here) */
function slowNet() {
  const c = navigator.connection; if (c && c.saveData) return true; let m = 0;
  performance.getEntriesByType("resource").forEach((e) => { if (e.transferSize > 80000 && e.responseEnd > e.responseStart) m = Math.max(m, (e.transferSize * 8) / (e.responseEnd - e.responseStart) / 1000); });
  return m > 4 ? false : m > 0 && m < 1.5 ? true : !!c && /2g|3g/.test(c.effectiveType || "");
}

const DRAW = !!(navigator.userAgentData && HTMLVideoElement.prototype.requestVideoFrameCallback);
const IN = 0.5, OUT = 0.42, SEAM = 0.7; // depth where a film starts / rests; seconds of the fade at the loop seam
async function start() {
  let cfg; for (let k = 0; !cfg; k++) { try { cfg = await (await fetch(MONUMENTS_CONFIG_URL)).json(); } catch (e) { if (k > 1) return; await new Promise((r) => setTimeout(r, 600 * (k + 1))); } }
  const o = cfg.site && cfg.site.orbit_film; if (!o || o.enabled !== true) return;
  const host = document.getElementById("hmCards"), root = document.documentElement; if (!host) return;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  for (let i = 0; i < 100 && !host.querySelector(".hm__card"); i++) await new Promise((r) => setTimeout(r, 100));
  const F = cfg.monuments.filter((m) => m.orbit_film && m.orbit_film.src).map((m) => {
    const b = document.getElementById("hmTab-" + m.id); if (!b || b.classList.contains("hm__card--future")) return null;
    return { b, th: b.querySelector(".hm__card-thumb"), src: ZT_PATHS.webRoot + m.orbit_film.src, v: null, ready: false, bad: false, on: false, t0: 0 };
  }).filter(Boolean);
  if (!F.length) return;
  let seen = false, timer = 0, cap = navigator.deviceMemory && navigator.deviceMemory <= 2 ? 1 : navigator.deviceMemory <= 4 || navigator.hardwareConcurrency <= 2 ? 3 : 5;

  function make(f) {
    const v = document.createElement("video"); v.className = "zt-orbit-film"; v.muted = true; v.loop = true; v.playsInline = true; v.tabIndex = -1; v.disablePictureInPicture = true; v.disableRemotePlayback = true;
    ["muted", "playsinline", "loop"].forEach((a) => v.setAttribute(a, "")); v.setAttribute("aria-hidden", "true"); v.preload = "auto";
    v.addEventListener("canplaythrough", () => { f.ready = true; tick(); });
    v.addEventListener("error", () => { if (!v.getAttribute("src")) return; f.bad = true; show(f, false); });
    v.addEventListener("timeupdate", () => seam(f)); v.addEventListener("playing", () => seam(f));
    f.v = v; f.th.appendChild(v);
    if (DRAW) {
      v.className = "zt-orbit-source"; const c = document.createElement("canvas"), x = c.getContext("2d", { alpha: false }); let old = null; c.className = "zt-orbit-film"; c.setAttribute("aria-hidden", "true"); f.th.appendChild(c); f.drawn = false;
      const paint = () => { // one picture per film frame, never larger than the card on this screen
        if (v.videoWidth && (f.on || !f.drawn)) { const w = Math.min(v.videoWidth, Math.round(f.th.clientWidth * Math.min(devicePixelRatio || 1, 2))), h = Math.round(w * v.videoHeight / v.videoWidth); if (w && c.width !== w) { c.width = w; c.height = h; f.mix = 0; }
          const now = performance.now(), at = v.currentTime; if (f.drawn && at < f.at - 1) { old = old || document.createElement("canvas"); old.width = c.width; old.height = c.height; old.getContext("2d", { alpha: false }).drawImage(c, 0, 0); f.mix = now; } f.at = at; // loop: keep the last picture ...
          x.drawImage(v, 0, 0, c.width, c.height); if (f.mix) { const k = (now - f.mix) / (SEAM * 1000); if (k < 1) { x.globalAlpha = 1 - k * k * (3 - 2 * k); x.drawImage(old, 0, 0, c.width, c.height); x.globalAlpha = 1; } else { f.mix = 0; old = null; } } // ... and let it melt into the new start
          if (!f.drawn) { f.drawn = true; seam(f); } }
        v.requestVideoFrameCallback(paint);
      };
      v.requestVideoFrameCallback(paint);
    } else f.drawn = true;
  }
  const show = (f, on) => f.th.classList.toggle("is-film", on);
  function seam(f) { const v = f.v; if (!f.on || !f.drawn || v.paused || v.readyState < 3) return; show(f, DRAW || !(v.duration && v.duration - v.currentTime < SEAM)); }
  function load(f) { if (!f.v) make(f); delete f.v.dataset.ztSrc; f.v.src = f.src; f.t0 = performance.now(); }
  function play(f) { if (f.on && !f.v.paused) return; f.on = true; const p = f.v.play(); if (p && p.catch) p.catch((e) => { f.on = false; if (e && e.name === "NotAllowedError") f.wait = performance.now() + 4000; }); }
  function rest(f) { if (!f.v) return; f.on = false; if (!f.v.paused) f.v.pause(); }
  const whole = (v) => v.buffered.length && v.duration && v.buffered.end(v.buffered.length - 1) >= v.duration - 0.3;
  function drop(f) { if (f.v && f.v.getAttribute("src") && !whole(f.v)) { if (!DRAW) show(f, false); f.v.removeAttribute("src"); f.v.load(); f.ready = false; } } // give the connection back
  const active = () => seen && !document.hidden && !still.matches && !root.classList.contains("zt-stage-open");

  function tick() {
    if (!active()) { F.forEach(rest); return; }
    const max = Math.min(cap, innerWidth < 700 ? o.max_playing_small || 2 : innerWidth < 1100 ? o.max_playing_medium || 3 : o.max_playing || 3), all = max >= F.length, depth = (f) => parseFloat(f.b.style.getPropertyValue("--t")) || 0;
    const want = F.filter((f) => !f.bad && (all || depth(f) >= (f.on ? OUT : IN))).sort((a, b) => depth(b) - depth(a)).slice(0, max);
    F.forEach((f) => { if (f.on && !want.includes(f)) rest(f); });
    const busy = F.some((f) => f.v && f.v.getAttribute("src") && !f.ready);
    let go = !busy && !slowNet();
    for (const f of want) {
      if (f.v && f.v.getAttribute("src")) { if (f.v.readyState >= 3 && !(f.wait > performance.now())) play(f); }
      else if (go) { load(f); go = false; }
    }
    // a device that cannot keep up shows fewer films
    for (const f of want) { const q = f.on && f.v.getVideoPlaybackQuality && f.v.getVideoPlaybackQuality(); if (q && q.totalVideoFrames - (f.n || 0) > 120) { if ((q.droppedVideoFrames - (f.d || 0)) / (q.totalVideoFrames - (f.n || 0)) > 0.3 && cap > 1) cap--; f.n = q.totalVideoFrames; f.d = q.droppedVideoFrames; } }
  }
  // the ring must stay fluid: with more than three films, a page below 54 pictures per second gives one film up (its card keeps the frame)
  let fr = 0, ft = 0, loop = 0; const beat = () => { fr++; loop = timer ? requestAnimationFrame(beat) : 0; };
  function pace() { const now = performance.now(), n = F.filter((f) => f.on).length; if (now - ft < 3000) return; if (ft && now - ft < 4000 && n > 3 && (fr * 1000) / (now - ft) < 54) cap = n - 1; fr = 0; ft = now; }
  function wake() { clearInterval(timer); timer = 0; tick(); if (active()) { timer = setInterval(() => { tick(); pace(); }, 300); fr = 0; ft = performance.now(); if (!loop) beat(); } else F.forEach(drop); }
  new IntersectionObserver((es) => { const s = es[es.length - 1].isIntersecting; if (s !== seen) { seen = s; wake(); } }, { threshold: 0.25 }).observe(host);
  let open = false; new MutationObserver(() => { const s = root.classList.contains("zt-stage-open"); if (s !== open) { open = s; wake(); } }).observe(root, { attributes: true, attributeFilter: ["class"] });
  document.addEventListener("visibilitychange", () => { if (document.hidden) { clearInterval(timer); F.forEach(rest); } else wake(); }); still.addEventListener("change", wake);
}
start();
