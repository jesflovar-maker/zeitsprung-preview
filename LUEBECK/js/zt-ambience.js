/* ZEITSPRUNG — js/zt-ambience.js (ORDEN 037 → 038)
   ORDEN 038: file-based museum ambience + soft SFX (assets/audio/*.m4a, normalised derivatives of the internal ZEITSPRUNG
   SFX library), decoded lazily ONLY after the visitor turns sound on. The Web Audio synthesis stays as fallback.
   Ducking: while any <video> plays with sound, the ambience bus drops to ~15 % (soft 0.5 s ramps).
   - Starts MUTED. Sound only after the visitor turns it on (button) — a real user gesture.
   - Preference shared across pages via sessionStorage "zeitsprung:soundEnabled" (same key as the CORE sound controls);
     on a new page the AudioContext resumes only at the first pointer/key gesture.
   - ONE AudioContext, ONE ambience bus: never two ambiences at once; SFX are short and rate-limited.
   - Suspended when the tab is hidden.
   Usage: mountAmbience({ button })  — `button` is an existing toggle (index #navSoundToggle) or null (a .zt-snd is created
   inside `.navbar__lang`). SFX: clicks on buttons/links → tick; [data-scroll-to] → whoosh; [data-sfx="hotspot"] → chime. */
const KEY = "zeitsprung:soundEnabled";
let on = false; try { on = sessionStorage.getItem(KEY) === "1"; } catch (e) {}
let ctx = null, master = null, ambBus = null, ambNodes = [], gestured = false, lastSfx = 0, noiseBuf = null;
const AUDIO_BASE = new URL("../assets/audio/", import.meta.url).href;
const FILES = { amb: "amb_museum_loop.m4a", reveal: "sfx_reveal.m4a", whoosh: "sfx_whoosh.m4a", tap: "sfx_tap.m4a" };
const bufs = {}; let loading = null, ducked = false;
const AMB_LEVEL = 0.42, DUCK_LEVEL = 0.06;
function loadFiles() {
  if (loading || !ctx) return loading;
  loading = Promise.all(Object.entries(FILES).map(([k, f]) => fetch(AUDIO_BASE + f + "?v=43a").then((r) => { if (!r.ok) throw 0; return r.arrayBuffer(); })
    .then((ab) => new Promise((res, rej) => ctx.decodeAudioData(ab, res, rej))).then((b) => { bufs[k] = b; }).catch(() => {})));
  return loading;
}
const L10N = { de: ["Ton an", "Ton aus"], en: ["Sound on", "Sound off"], es: ["Activar sonido", "Silenciar"] };
const lang = () => (document.documentElement.lang || "de").slice(0, 2);

function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
  ctx = new AC(); master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
  ambBus = ctx.createGain(); ambBus.gain.value = 0.0; ambBus.connect(master);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const ch = noiseBuf.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
  return ctx;
}
function rampAmb(v, d) { if (!ctx) return; const t = ctx.currentTime; ambBus.gain.cancelScheduledValues(t); ambBus.gain.setValueAtTime(ambBus.gain.value, t); ambBus.gain.linearRampToValueAtTime(v, t + d); }
function startAmbience() {
  if (!ensure() || ambNodes.length) return;
  loadFiles().then(() => {
    if (ambNodes.length) return;
    if (bufs.amb) { const n = ctx.createBufferSource(); n.buffer = bufs.amb; n.loop = true; n.connect(ambBus); n.start(); ambNodes.push(n); rampAmb(ducked ? DUCK_LEVEL : AMB_LEVEL, 2.4); window.__ZT_AMBIENCE_SRC = "file"; }
    else startSynth();
  });
}
function startSynth() {
  if (ambNodes.length) return; window.__ZT_AMBIENCE_SRC = "synth";
  const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 520; lp.Q.value = 0.4; lp.connect(ambBus);
  [[55, "sine", 0.32], [82.41, "triangle", 0.12], [110.3, "sine", 0.08], [164.8, "sine", 0.035]].forEach(([f, type, g]) => {
    const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; const gg = ctx.createGain(); gg.gain.value = g; o.connect(gg); gg.connect(lp); o.start(); ambNodes.push(o);
  });
  const n = ctx.createBufferSource(); n.buffer = noiseBuf; n.loop = true; const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 700; bp.Q.value = 0.7;
  const ng = ctx.createGain(); ng.gain.value = 0.018; n.connect(bp); bp.connect(ng); ng.connect(ambBus); n.start(); ambNodes.push(n);
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.045; const lg = ctx.createGain(); lg.gain.value = 180; lfo.connect(lg); lg.connect(lp.frequency); lfo.start(); ambNodes.push(lfo);
  const t = ctx.currentTime; ambBus.gain.cancelScheduledValues(t); ambBus.gain.setValueAtTime(0, t); ambBus.gain.linearRampToValueAtTime(ducked ? DUCK_LEVEL : 0.5, t + 2.2);
}
function audible() { return on && gestured; }
function apply() {
  if (audible()) {
    if (!ensure()) return; ctx.resume().catch(() => {}); startAmbience();
    const t = ctx.currentTime; master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(master.gain.value, t); master.gain.linearRampToValueAtTime(0.9, t + 0.6);
  } else if (ctx) {
    const t = ctx.currentTime; master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(master.gain.value, t); master.gain.linearRampToValueAtTime(0, t + 0.4);
    setTimeout(() => { if (!audible() && ctx) ctx.suspend().catch(() => {}); }, 480);
  }
  paint();
}
export function sfx(kind) {
  if (!audible() || !ctx || ctx.state !== "running") return;
  const now = performance.now(); if (now - lastSfx < (kind === "step" ? 450 : 90)) return; lastSfx = now;
  const fileKey = kind === "whoosh" ? "whoosh" : kind === "step" || kind === "hotspot" ? "reveal" : "tap";
  if (bufs[fileKey]) { const n = ctx.createBufferSource(), g = ctx.createGain(); n.buffer = bufs[fileKey];
    g.gain.value = kind === "step" ? 0.28 : kind === "hotspot" ? 0.4 : kind === "whoosh" ? 0.55 : 0.45; if (kind === "hotspot") n.playbackRate.value = 1.25;
    n.connect(g); g.connect(master); n.start(); return; }
  if (kind === "step") kind = "whoosh";
  const t = ctx.currentTime, g = ctx.createGain(); g.connect(master);
  if (kind === "whoosh") {
    const n = ctx.createBufferSource(); n.buffer = noiseBuf; const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.Q.value = 1.2;
    f.frequency.setValueAtTime(380, t); f.frequency.exponentialRampToValueAtTime(1500, t + 0.32);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.07, t + 0.1); g.gain.linearRampToValueAtTime(0, t + 0.38);
    n.connect(f); f.connect(g); n.start(t); n.stop(t + 0.4);
  } else {
    const o = ctx.createOscillator(); o.type = "sine"; const hi = kind === "hotspot";
    o.frequency.setValueAtTime(hi ? 1046 : 740, t); o.frequency.exponentialRampToValueAtTime(hi ? 784 : 520, t + 0.12);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(hi ? 0.06 : 0.035, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + (hi ? 0.45 : 0.16));
    o.connect(g); o.start(t); o.stop(t + 0.5);
  }
}
const btns = new Set();
function paint() { const [lOn, lOff] = L10N[lang()] || L10N.de; btns.forEach((b) => { b.classList.toggle("is-on", on); b.setAttribute("aria-pressed", String(on)); b.setAttribute("aria-label", on ? lOff : lOn); b.title = on ? lOff : lOn; }); }
function setOn(v) { on = !!v; try { sessionStorage.setItem(KEY, on ? "1" : "0"); } catch (e) {} apply(); }

export function mountAmbience({ button } = {}) {
  let b = button;
  if (b) {
    // the index toggle is driven by index-main.js (aria-pressed); follow it instead of fighting it
    new MutationObserver(() => { const v = b.getAttribute("aria-pressed") === "true"; if (v !== on) { gestured = true; on = v; try { sessionStorage.setItem(KEY, on ? "1" : "0"); } catch (e) {} apply(); } }).observe(b, { attributes: true, attributeFilter: ["aria-pressed"] });
    b.hidden = false;
  } else {
    const host = document.querySelector(".navbar__lang"); if (!host) return;
    b = document.createElement("button"); b.type = "button"; b.className = "zt-snd"; b.textContent = "♪"; host.append(b); btns.add(b);
    b.addEventListener("click", () => { gestured = true; setOn(!on); });
  }
  const arm = () => { if (gestured) return; gestured = true; apply(); };
  addEventListener("pointerdown", arm, { capture: true, once: true }); addEventListener("keydown", arm, { capture: true, once: true });
  document.addEventListener("click", (e) => {
    const el = e.target.closest && e.target.closest("button, a, [data-sfx]"); if (!el || el === b) return;
    sfx(el.dataset.sfx === "hotspot" ? "hotspot" : el.hasAttribute("data-scroll-to") || el.classList.contains("hm__cta") ? "whoosh" : "tick");
  }, true);
  document.addEventListener("visibilitychange", () => { if (!ctx) return; if (document.hidden) ctx.suspend().catch(() => {}); else if (audible()) ctx.resume().catch(() => {}); });
  new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  // ORDEN 038 — duck the ambience while any video plays WITH sound (trailer); restore softly afterwards
  const reduck = () => { const v = [...document.querySelectorAll("video")].some((x) => !x.paused && !x.ended && !x.muted && x.volume > 0); if (v === ducked) return; ducked = v; if (ctx && ambNodes.length) rampAmb(v ? DUCK_LEVEL : (window.__ZT_AMBIENCE_SRC === "file" ? AMB_LEVEL : 0.5), 0.5); };
  ["play", "pause", "ended", "volumechange", "emptied"].forEach((ev) => document.addEventListener(ev, (e) => { if (e.target && e.target.tagName === "VIDEO") reduck(); }, true));
  paint();
  window.__ZT_AMBIENCE = { get on() { return on; }, get state() { return ctx ? ctx.state : "none"; }, get ducked() { return ducked; }, get level() { return ambBus ? ambBus.gain.value : 0; }, get src() { return window.__ZT_AMBIENCE_SRC || "none"; }, sfx };
}
