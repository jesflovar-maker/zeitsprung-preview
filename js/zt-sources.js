/* ZEITSPRUNG V2 — js/zt-sources.js (07D · animated 2026-12-16) — QUELLEN / SOURCES / FUENTES: one shared museum section per monument.
   Order on every page: last content -> trailer (where available) -> THIS -> destination ending. One bibliography per page:
   every "Quellen" button on a monument scrolls here. Data: js/zt-sources-data.js. Styling: css/zt-sources.css.
   Animated cards: one per kind of evidence (pattern of the Lübeck Quellen grid); a card opens its sources in place, so every entry
   keeps its id (src-<id>) and works without a dialog. Motion: cards rise, a gold line is drawn; none with prefers-reduced-motion.
   Usage: mountSources({ monument, before: endingElement })  (creates <section id="quellen">) */
import { sourcesFor, OPEN } from "./zt-sources-data.js?v=20261125d";
import { mountTransparency } from "./zt-transparency.js?v=20261218t"; // UNIVERSAL HISTORICAL TRANSPARENCY V1: closing notice after the ending
const UI = {
  de: { eyebrow: "QUELLEN", h: "Woher wir das wissen", p: "Gelesene Quellen zu diesem Monument. Titel bleiben im Original.", open: "Offene Punkte", link: "Quelle öffnen", ext: "öffnet in neuem Tab", one: "Quelle", many: "Quellen", pts: "Punkte", HISTORICAL: "Geschichte", ARCHAEOLOGICAL: "Archäologie", ARCHITECTURAL: "Architektur", VISUAL_REFERENCE: "Bildquelle", OPEN: "Was wir noch nicht sicher wissen.",
    pk: "Datenschutz & Statistik", pt: "Diese Website nutzt Umami Cloud für anonyme Reichweitenmessung: ohne Cookies; die IP-Adresse wird nicht in den Statistikdaten gespeichert. Ausgewertet werden nur zusammengefasste Seitenaufrufe und Interaktionen. Do-Not-Track und Global Privacy Control werden respektiert. Widerspruch: Seite mit ?zt-optout=1 aufrufen." },
  en: { eyebrow: "SOURCES", h: "How we know this", p: "Sources we have read for this monument. Titles stay in the original language.", open: "Open points", link: "Open source", ext: "opens in a new tab", one: "source", many: "sources", pts: "points", HISTORICAL: "History", ARCHAEOLOGICAL: "Archaeology", ARCHITECTURAL: "Architecture", VISUAL_REFERENCE: "Visual source", OPEN: "What we do not know for certain yet.",
    pk: "Privacy & statistics", pt: "This website uses Umami Cloud for anonymous audience measurement: no cookies, and the IP address is not stored in the statistics. Only aggregated page views and interactions are evaluated. Do-Not-Track and Global Privacy Control are respected. To opt out, open the page with ?zt-optout=1." },
  es: { eyebrow: "FUENTES", h: "Cómo lo sabemos", p: "Fuentes leídas sobre este monumento. Los títulos se mantienen en el idioma original.", open: "Puntos abiertos", link: "Abrir fuente", ext: "se abre en una pestaña nueva", one: "fuente", many: "fuentes", pts: "puntos", HISTORICAL: "Historia", ARCHAEOLOGICAL: "Arqueología", ARCHITECTURAL: "Arquitectura", VISUAL_REFERENCE: "Fuente visual", OPEN: "Lo que aún no sabemos con certeza.",
    pk: "Privacidad y estadística", pt: "Este sitio usa Umami Cloud para medir la audiencia de forma anónima: sin cookies; la dirección IP no se guarda en los datos estadísticos. Solo se evalúan visitas e interacciones agregadas. Se respetan Do-Not-Track y Global Privacy Control. Para oponerse, abra la página con ?zt-optout=1." },
};
const ORDER = ["HISTORICAL", "ARCHITECTURAL", "ARCHAEOLOGICAL", "VISUAL_REFERENCE"];
const lang = () => { const l = (document.documentElement.lang || "de").slice(0, 2); return UI[l] ? l : "de"; };
const mk = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export function mountSources({ monument, before }) {
  if (!before || document.getElementById("quellen")) return null;
  const s = mk("section", "zt-src"); s.id = "quellen"; s.setAttribute("aria-labelledby", "quellenTitle"); s.tabIndex = -1;
  before.before(s); mountTransparency({ after: before });
  const all = sourcesFor(monument); const opened = new Set(); let drawn = "", stats = false;
  const item = (x, l, u) => {
    const li = mk("li", "zt-src__item"); li.id = "src-" + x.id;
    const t = mk("p", "zt-src__t", x.title); if (x.id !== "UNESCO1155" && !/English edition|^Old town hall|^document Imp|^Neupfarrplatz$/.test(x.title)) t.lang = "de"; li.append(t);
    li.append(mk("p", "zt-src__by", [x.by, x.y, x.ref && x.ref[monument], x.doc].filter(Boolean).join(" · ")), mk("p", "zt-src__n", x.n[l]));
    if (x.url) { const a = mk("a", "zt-src__a", u.link + " ↗"); a.href = x.url; a.target = "_blank"; a.rel = "noopener noreferrer"; a.dataset.ztEvent = "source_open"; a.dataset.ztLabel = x.id; a.setAttribute("aria-label", u.link + ": " + x.title + " (" + u.ext + ")"); li.append(a); }
    return li;
  };
  const draw = () => {
    const l = lang(), u = UI[l]; if (l === drawn) return; drawn = l;
    const w = mk("div", "zt-src__in"); const h = mk("h2", "zt-src__h", u.h); h.id = "quellenTitle";
    w.append(mk("p", "zt-src__eyebrow", u.eyebrow), h, mk("p", "zt-src__lead", u.p));
    const grid = mk("div", "zt-src__grid");
    const groups = ORDER.map((k) => ({ k, t: u[k], list: all.filter((x) => x.kind === k) })).filter((g) => g.list.length);
    const op = (OPEN[monument] && OPEN[monument][l]) || []; if (op.length) groups.push({ k: "OPEN", t: u.open, open: op });
    groups.forEach((g, i) => {
      const c = mk("div", "zt-src__card" + (g.open ? " zt-src__card--open" : "")); c.style.setProperty("--i", i); c.dataset.kind = g.k;
      const n = g.open ? g.open.length : g.list.length, id = "srcg-" + g.k, hd = mk("h3", "zt-src__hd");
      const b = mk("button", "zt-src__btn"); b.type = "button"; b.setAttribute("aria-controls", id); b.dataset.ztEvent = "source_group"; b.dataset.ztLabel = g.k;
      b.append(mk("span", "zt-src__kind", n + " " + (g.open ? u.pts : n === 1 ? u.one : u.many)), mk("span", "zt-src__gt", g.t), mk("span", "zt-src__gp", g.open ? u.OPEN : [...new Set(g.list.map((x) => x.by.split(" · ")[0]))].slice(0, 3).join(" · ")), mk("i", "zt-src__plus")); b.lastChild.setAttribute("aria-hidden", "true");
      const box = mk("div", "zt-src__box"); box.id = id; const inner = mk("div", "zt-src__boxin");
      if (g.open) { const ul = mk("ul", "zt-src__pts"); g.open.forEach((x) => ul.append(mk("li", "", x))); inner.append(ul); } else { const ol = mk("ol", "zt-src__list"); g.list.forEach((x) => ol.append(item(x, l, u))); inner.append(ol); }
      hd.append(b); box.append(inner); c.append(hd, box); grid.append(c);
      const set = (v) => { c.classList.toggle("is-open", v); b.setAttribute("aria-expanded", String(v)); box.inert = !v; v ? opened.add(g.k) : opened.delete(g.k); };
      b.addEventListener("click", () => set(!c.classList.contains("is-open"))); c.ztOpen = () => set(true); set(opened.has(g.k));
    });
    w.append(grid);
    const d = mk("details", "zt-src__privacy"); d.hidden = !stats; d.append(mk("summary", "", u.pk), mk("p", "", u.pt)); w.append(d);
    s.replaceChildren(w);
  };
  // the privacy note about statistics only appears when statistics are really switched on (monuments.config.json)
  fetch(new URL("../monuments.config.json", import.meta.url)).then((r) => r.json()).then((c) => { const a = c.site && c.site.analytics; stats = !!(a && a.enabled && a.websiteId); const d = s.querySelector(".zt-src__privacy"); if (d) d.hidden = !stats; }).catch(() => {});
  draw(); new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  if (calm() || !("IntersectionObserver" in window)) s.classList.add("is-in");
  else { s.classList.add("is-anim"); const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { s.classList.add("is-in"); io.disconnect(); } }, { threshold: 0, rootMargin: "0px 0px -12% 0px" }); io.observe(s); }
  return s;
}
/** every in-page "Quellen" button uses this (one bibliography per page); with an id the card of that source opens first */
export function goToSources(id) {
  const x = id && document.getElementById("src-" + id); const t = x || document.getElementById("quellen"); if (!t) return;
  const s = document.getElementById("quellen"); if (s) s.classList.add("is-in");
  const go = () => { if (window.__ztScrollTo) window.__ztScrollTo(t); else t.scrollIntoView({ behavior: calm() ? "auto" : "smooth", block: "start" }); if (s) s.focus({ preventScroll: true }); };
  const c = x && x.closest(".zt-src__card");
  if (c && c.ztOpen && !c.classList.contains("is-open")) { c.ztOpen(); setTimeout(go, calm() ? 0 : 380); } else go();
  if (x) { x.classList.remove("is-hit"); void x.offsetWidth; x.classList.add("is-hit"); }
}
