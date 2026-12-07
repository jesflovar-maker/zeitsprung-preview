/* ZEITSPRUNG — js/zt-quellen-grid.js (ORDEN 037)
   QUELLEN as a grid of grouped interactive cards; each card opens a panel (dialog) with its entries:
   reference, author, year, link, licence and documentary class. Replaces the vertical list (zt-sources.js keeps
   working as the data layer: zt-sources-data.js). Documentary photographs live ONLY here (Bildnachweise).
   Usage: mountQuellenGrid(sectionEl, d, { pick, getLang, relabelers })  — creates #quellen inside the section. */
import { sourceById, OPEN } from "./zt-sources-data.js?v=20261125d";
const mk = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const UI = {
  de: { open: "Öffnen", close: "Schließen", link: "Quelle öffnen ↗", entries: "Einträge", openPts: "Offene Punkte", lic: "Lizenz", HISTORICAL: "Geschichte", ARCHITECTURAL: "Architektur", ARCHAEOLOGICAL: "Archäologie", VISUAL_REFERENCE: "Bildquelle", photo: "Originalfoto", recon: "Digitale Rekonstruktion" },
  en: { open: "Open", close: "Close", link: "Open source ↗", entries: "entries", openPts: "Open points", lic: "Licence", HISTORICAL: "History", ARCHITECTURAL: "Architecture", ARCHAEOLOGICAL: "Archaeology", VISUAL_REFERENCE: "Visual source", photo: "Original photograph", recon: "Digital reconstruction" },
  es: { open: "Abrir", close: "Cerrar", link: "Abrir fuente ↗", entries: "entradas", openPts: "Puntos abiertos", lic: "Licencia", HISTORICAL: "Historia", ARCHITECTURAL: "Arquitectura", ARCHAEOLOGICAL: "Arqueología", VISUAL_REFERENCE: "Fuente visual", photo: "Fotografía original", recon: "Reconstrucción digital" },
};
const LIC = { ALL_RIGHTS_RESERVED: "© all rights reserved", UNKNOWN: "—", NOT_APPLICABLE: "n/a", CC_BY_SA_4_0: "CC BY-SA 4.0" };
const ORDER = ["architektur", "historisch", "bild", "handwerk", "digital", "institutionen"];

export function mountQuellenGrid(sec, d, { pick, getLang, relabelers }) {
  const G = d.groups || {}; const keys = ORDER.filter((k) => G[k]);
  const wrap = mk("div", "qg"); wrap.id = "quellen"; wrap.tabIndex = -1;
  const grid = mk("div", "qg__grid"); wrap.append(grid); sec.append(wrap);
  const panel = mk("div", "qg__panel"); panel.setAttribute("role", "dialog"); panel.setAttribute("aria-modal", "true");
  const sheet = mk("div", "qg__sheet"); const close = mk("button", "qg__close", "×"); close.type = "button";
  const ph = mk("h3", "qg__h"); ph.id = "qgTitle"; panel.setAttribute("aria-labelledby", "qgTitle"); const pl = mk("p", "qg__lead"); const list = mk("ul", "qg__list"); const extra = mk("div", "qg__open");
  sheet.append(close, ph, pl, list, extra); panel.append(sheet); document.body.append(panel);
  let current = null, lastFocus = null;
  const entriesOf = (k) => {
    const g = G[k]; const out = [];
    (g.ids || []).forEach((id) => { const s = sourceById(id); if (s) out.push({ type: "src", s }); });
    if (g.credits) (d[g.credits] || []).forEach((c) => out.push({ type: "img", c }));
    if (g.digital) { (d.credits || []).forEach((c) => out.push({ type: "txt", c })); (d.evidence_legend || []).forEach((c) => out.push({ type: "legend", c })); }
    return out;
  };
  const cards = keys.map((k, i) => {
    const b = mk("button", "qg__card"); b.type = "button"; b.dataset.group = k; b.setAttribute("aria-haspopup", "dialog");
    const n = mk("span", "qg__n"), t = mk("h4", "qg__t"), p = mk("p", "qg__p"), more = mk("span", "qg__more");
    b.append(n, t, p, more); grid.append(b);
    b.addEventListener("click", () => open(k, b));
    return { k, b, n, t, p, more, i };
  });
  function label() {
    const l = getLang(), u = UI[l] || UI.de;
    cards.forEach((c) => { const cnt = entriesOf(c.k).length; c.n.textContent = String(c.i + 1).padStart(2, "0") + " · " + cnt + " " + u.entries; c.t.textContent = pick(G[c.k].t, l); c.p.textContent = pick(G[c.k].p, l); c.more.textContent = u.open + " →"; });
    close.setAttribute("aria-label", u.close);
    if (current) fill(current);
  }
  function fill(k) {
    const l = getLang(), u = UI[l] || UI.de, g = G[k];
    ph.textContent = pick(g.t, l); pl.textContent = pick(g.p, l); list.replaceChildren(); extra.replaceChildren();
    entriesOf(k).forEach((e) => {
      const li = mk("li", "qg__item"); const body = mk("div");
      if (e.type === "src") {
        const s = e.s; body.append(mk("p", "qg__kind", u[s.kind] || s.kind), Object.assign(mk("p", "qg__it", s.title), { lang: "de" }), mk("p", "qg__by", [s.by, s.y, s.id, u.lic + ": " + (LIC[s.lic] || s.lic || "—")].filter(Boolean).join(" · ")));
        if (s.url) { const a = mk("a", "qg__a", u.link); a.href = s.url; a.target = "_blank"; a.rel = "noopener noreferrer"; body.append(a); }
      } else if (e.type === "img") {
        const c = e.c; const im = mk("img", "qg__thumb"); im.src = c.img; im.alt = ""; im.loading = "lazy"; li.append(im);
        body.append(mk("p", "qg__kind", u.photo), mk("p", "qg__it", c.title ? pick(c.title, l) : ""), mk("p", "qg__by", c.text ? pick(c.text, l) : ""), mk("p", "qg__by", c.ref || ""));
      } else if (e.type === "txt") { body.append(mk("p", "qg__kind", e.c.kind ? pick(e.c.kind, l) : u.recon), mk("p", "qg__by", pick(e.c.t, l))); // ORDEN 042: optional own label (e.g. Datenschutz)
      } else { body.append(mk("p", "qg__kind", "●"), mk("p", "qg__by", pick(e.c.t, l))); }
      li.append(body); list.append(li);
    });
    if (g.open && OPEN[d.monument || "holstentor"]) { const op = OPEN[d.monument || "holstentor"][l] || []; if (op.length) { extra.append(mk("p", "qg__kind", u.openPts)); const ul = mk("ul"); op.forEach((x) => ul.append(mk("li", "", x))); extra.append(ul); } }
  }
  function open(k, from) { current = k; lastFocus = from; fill(k); panel.classList.add("is-open"); document.documentElement.classList.add("zs-viewer-open"); setTimeout(() => close.focus(), 30); }
  function shut() { if (!current) return; current = null; panel.classList.remove("is-open"); document.documentElement.classList.remove("zs-viewer-open"); if (lastFocus) lastFocus.focus({ preventScroll: true }); }
  close.addEventListener("click", shut);
  panel.addEventListener("click", (e) => { if (e.target === panel) shut(); });
  addEventListener("keydown", (e) => { if (e.key === "Escape") shut(); });
  relabelers.push(label); label();
  return { open, shut };
}
