/* ZEITSPRUNG — js/zt-consent.js · PRIOR CONSENT V1 (2026-12-19, owner order "CINEMATIC ORBIT FINAL MASTER REVISION" §6)
   The audience measurement (js/zt-analytics-core.js → Umami Cloud) is imported ONLY after the visitor has said yes.
   Until then the analytics core is not even downloaded and nothing is sent. The core itself is not changed (identical in every city).
   No question and no measurement at all when: the city switch is off (monuments.config.json → site.analytics.enabled = false), the page
   is local / a preview, the browser sends Do Not Track or Global Privacy Control, or the visitor has opted out (?zt-optout=1).
   "No" and "Yes" look the same, "no" is remembered too, the site works the same either way, and the choice can be changed at any time
   on legal/datenschutz.html ([data-zt-consent]). Stored in this browser only: zt:consent = {v, s: "granted" | "denied", d: date}; asked again after a year.
   The small card never lies over a decision: it is hidden on the orbit, on the timeline screen, on the entry screen of a monument and on its ending.
   Local test: ?zt-analytics-mock=1 (the core then records into window.__ZTA_LOG and contacts nobody). */
const CORE = "./zt-analytics-core.js?v=20261218v", KEY = "zt:consent", V = 1, YEAR = 365 * 864e5;
const LOCAL = /^(localhost|127(\.\d{1,3}){3}|0\.0\.0\.0|\[?::1\]?|.+\.local|.+\.test|.+\.localhost|10(\.\d{1,3}){3}|192\.168(\.\d{1,3}){2}|172\.(1[6-9]|2\d|3[01])(\.\d{1,3}){2})$/i;
const T = {
  de: { aria: "Einwilligung zur Statistik", t: "Dürfen wir messen, wie diese Website genutzt wird?", p: "Mit Umami Cloud, ohne Cookies und ohne Werbeprofile. Ihre Wahl können Sie jederzeit ändern.", more: "Datenschutz", no: "Ablehnen", yes: "Zustimmen", now: { granted: "Aktuell: Sie haben zugestimmt.", denied: "Aktuell: keine Messung.", "": "Aktuell: noch keine Auswahl, keine Messung.", dnt: "Ihr Browser sendet „Do Not Track“ oder „Global Privacy Control“: Es wird nicht gemessen." } },
  en: { aria: "Consent to statistics", t: "May we measure how this website is used?", p: "With Umami Cloud, without cookies or advertising profiles. You can change your choice at any time.", more: "Privacy", no: "Decline", yes: "Agree", now: { granted: "Currently: you have agreed.", denied: "Currently: no measurement.", "": "Currently: no choice yet, no measurement.", dnt: "Your browser sends “Do Not Track” or “Global Privacy Control”: nothing is measured." } },
  es: { aria: "Consentimiento para la estadística", t: "¿Podemos medir cómo se usa este sitio?", p: "Con Umami Cloud, sin cookies ni perfiles publicitarios. Puede cambiar su elección en cualquier momento.", more: "Privacidad", no: "Rechazar", yes: "Aceptar", now: { granted: "Ahora: usted ha aceptado.", denied: "Ahora: sin medición.", "": "Ahora: aún sin elegir, sin medición.", dnt: "Su navegador envía «Do Not Track» o «Global Privacy Control»: no se mide nada." } },
};
const lang = () => T[(document.documentElement.lang || "de").slice(0, 2).toLowerCase()] || T.de;
const mk = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const dnt = () => navigator.doNotTrack === "1" || window.doNotTrack === "1" || navigator.globalPrivacyControl === true;
function read() { try { if (localStorage.getItem("zt:optout") === "1") return "denied"; /* earlier opt-out stays valid */ const c = JSON.parse(localStorage.getItem(KEY) || "null"); if (c && c.v === V && (c.s === "granted" || c.s === "denied") && Date.now() - Date.parse(c.d) < YEAR) return c.s; } catch (e) {} return ""; }
function write(s) { try { localStorage.setItem(KEY, JSON.stringify({ v: V, s, d: new Date().toISOString().slice(0, 10) })); if (s === "granted") { localStorage.removeItem("zt:optout"); localStorage.removeItem("umami.disabled"); } else { localStorage.setItem("zt:optout", "1"); localStorage.setItem("umami.disabled", "1"); } return true; } catch (e) { return false; } }
const q = new URLSearchParams(location.search), o = q.get("zt-optout");
if (o === "1") write("denied");
if (o === "0") try { localStorage.removeItem("zt:optout"); localStorage.removeItem("umami.disabled"); localStorage.removeItem(KEY); } catch (e) {} // asks again: allowing needs a real yes
let loaded = false; const core = () => { if (loaded) return; loaded = true; import(CORE).catch(() => {}); };
const css = () => { if (document.querySelector("link[data-zt-consent-css]")) return; const l = mk("link"); l.rel = "stylesheet"; l.href = new URL("../css/zt-consent.css?v=20261219a", import.meta.url).href; l.dataset.ztConsentCss = ""; document.head.append(l); };
const pair = (u, done) => { const box = mk("div", "zt-consent__b"); [["denied", u.no], ["granted", u.yes]].forEach(([s, x]) => { const b = mk("button", "zt-consent__btn", x); b.type = "button"; b.dataset.choice = s; b.addEventListener("click", () => { write(s); done(s); }); box.append(b); }); return box; };

/* settings on the privacy page: current state + the same two buttons; never loads the core there */
function settings(hosts) { css(); const draw = () => hosts.forEach((h) => { const sec = h.closest("[data-l]"), u = T[sec ? sec.dataset.l : "de"], s = read(); h.replaceChildren(mk("p", "zt-consent__now", dnt() ? u.now.dnt : u.now[s])); h.firstChild.setAttribute("role", "status"); if (!dnt()) { const p = pair(u, draw); [...p.children].forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.choice === s))); h.append(p); } }); draw(); }

async function ask() {
  const mock = LOCAL.test(location.hostname) && q.get("zt-analytics-mock") === "1";
  if (!mock && (location.protocol !== "https:" || location.port || LOCAL.test(location.hostname))) return;
  if (dnt()) return; const s = read(); if (s === "denied") return;
  let a; try { a = (await (await fetch(new URL("../monuments.config.json", import.meta.url))).json()).site.analytics; } catch (e) { return; }
  if (!a || a.enabled !== true || !a.websiteId || (!mock && !(a.domains || []).includes(location.hostname))) return; // switched off: no question, no measurement
  if (s === "granted") return core();
  css(); const c = mk("aside", "zt-consent"), root = document.documentElement; c.setAttribute("role", "region"); let shown = "";
  const draw = () => { const u = lang(); if (shown === u.aria) return; shown = u.aria; c.setAttribute("aria-label", u.aria); const a = mk("a", "zt-consent__more", u.more); a.href = new URL("../legal/datenschutz.html", import.meta.url).href; const p = mk("p", "zt-consent__p", u.p + " "); p.append(a);
    c.replaceChildren(mk("p", "zt-consent__t", u.t), p, pair(u, (s) => { c.remove(); off(); if (s === "granted") core(); })); };
  const place = () => { rq = 0; const g = document.getElementById("hmGate"); let ok = !root.classList.contains("zt-stage-open") && !document.fullscreenElement; if (ok && g) { const r = g.getBoundingClientRect(); ok = r.top > innerHeight * 0.45 || r.bottom < innerHeight * 0.3; } else if (ok) { const e = document.querySelector(".sb-end, .dend, .pend, .aend, .nend"); ok = scrollY > innerHeight * 0.9 && !(e && e.getBoundingClientRect().top < innerHeight * 0.9); } c.hidden = !ok; };
  let rq = 0; const soon = () => { if (!rq) rq = requestAnimationFrame(place); }; const mo = new MutationObserver(() => { draw(); soon(); }); mo.observe(root, { attributes: true, attributeFilter: ["lang", "class"] });
  addEventListener("scroll", soon, { passive: true }); addEventListener("resize", soon); document.addEventListener("fullscreenchange", soon);
  const off = () => { mo.disconnect(); removeEventListener("scroll", soon); removeEventListener("resize", soon); document.removeEventListener("fullscreenchange", soon); };
  draw(); c.hidden = true; document.body.append(c); setTimeout(place, 2500);
}
const hosts = document.querySelectorAll("[data-zt-consent]");
if (hosts.length) settings([...hosts]); else ask();
