/* ZEITSPRUNG — js/zt-transparency.js · UNIVERSAL HISTORICAL TRANSPARENCY V1 (2026-12-18)
   Discreet closing notice on every monument page (after the destination ending): how reconstructions are made
   (documented / interpretive / hypothetical), use of generative AI, third-party rights, and links to
   Quellen (#quellen, the existing per-page bibliography), Rekonstruktionshinweise + Bildrechte (legal/transparenz.html),
   Datenschutz and Impressum. DE / EN / ES follow <html lang>. No per-image badges (provenance stays internal).
   Never claims third-party rights for ZEITSPRUNG. Text subject to final legal review (owner).
   Usage: mountTransparency({ after: element })  — called by zt-sources.js, so every monument inherits it.
   Same file in every city (Regensburg, Lübeck, future). Standard: 01_ARCHITECTURE/ZEITSPRUNG_HISTORICAL_TRANSPARENCY_STANDARD_V1.md */
const T = {
  de: { eye: "TRANSPARENZ", lead: "ZEITSPRUNG verbindet gelesene Quellen mit visuellen Rekonstruktionen. Rekonstruktionen sind Annäherungen an die Vergangenheit, keine Fotografien.",
    lv: [["Dokumentiert", "gestützt auf gelesene Quellen, Pläne oder Befunde."], ["Interpretierend", "begründete Deutung, wo die Quellen Lücken lassen."], ["Hypothetisch", "mögliche Gestalt ohne direkten Beleg; in den Quellen als offener Punkt genannt."]],
    ai: "Einige Bilder und Filme wurden mit Hilfe generativer KI erstellt und anhand der Quellen redaktionell geprüft.",
    rights: "Rechte an Werken, Fotografien und Quellen Dritter liegen bei ihren jeweiligen Inhaberinnen und Inhabern.",
    nav: "Transparenz und rechtliche Hinweise", links: ["Quellen", "Rekonstruktionshinweise", "Bildrechte", "Datenschutz", "Impressum"] },
  en: { eye: "TRANSPARENCY", lead: "ZEITSPRUNG combines sources we have read with visual reconstructions. Reconstructions are approximations of the past, not photographs.",
    lv: [["Documented", "based on sources, plans or findings we have read."], ["Interpretive", "a reasoned reading where the sources leave gaps."], ["Hypothetical", "a possible form without direct evidence; listed as an open point in the sources."]],
    ai: "Some images and films were created with the help of generative AI and editorially checked against the sources.",
    rights: "Rights in third-party works, photographs and sources remain with their respective holders.",
    nav: "Transparency and legal information", links: ["Sources", "Reconstruction notes", "Image rights", "Privacy", "Legal notice"] },
  es: { eye: "TRANSPARENCIA", lead: "ZEITSPRUNG une fuentes leídas con reconstrucciones visuales. Las reconstrucciones son aproximaciones al pasado, no fotografías.",
    lv: [["Documentada", "basada en fuentes, planos o hallazgos que hemos leído."], ["Interpretativa", "lectura razonada donde las fuentes dejan huecos."], ["Hipotética", "forma posible sin prueba directa; figura como punto abierto en las fuentes."]],
    ai: "Algunas imágenes y películas se crearon con ayuda de IA generativa y se revisaron editorialmente con las fuentes.",
    rights: "Los derechos sobre obras, fotografías y fuentes de terceros pertenecen a sus respectivos titulares.",
    nav: "Transparencia e información legal", links: ["Fuentes", "Notas de reconstrucción", "Derechos de imagen", "Privacidad", "Aviso legal"] },
};
const mk = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const lang = () => { const l = (document.documentElement.lang || "de").slice(0, 2); return T[l] ? l : "de"; };
const legal = (f) => new URL("../legal/" + f, import.meta.url).href;

export function mountTransparency({ after }) {
  if (!after || document.getElementById("zt-transparenz")) return null;
  if (!document.querySelector('link[data-zt-transparency]')) { const k = document.createElement("link"); k.rel = "stylesheet"; k.href = new URL("../css/zt-transparency.css?v=20261218u", import.meta.url).href; k.dataset.ztTransparency = ""; document.head.append(k); }
  const f = mk("aside", "zt-tr"); f.id = "zt-transparenz"; after.after(f);
  const hrefs = ["#quellen", legal("transparenz.html#rekonstruktion"), legal("transparenz.html#bildrechte"), legal("datenschutz.html"), legal("impressum.html")];
  let drawn = "";
  const draw = () => {
    const l = lang(), u = T[l]; if (l === drawn) return; drawn = l;
    f.setAttribute("aria-label", u.nav);
    const w = mk("div", "zt-tr__in"); w.append(mk("p", "zt-tr__eye", u.eye), mk("p", "zt-tr__lead", u.lead));
    const dl = mk("dl", "zt-tr__lv"); u.lv.forEach(([k, v], i) => { const d = mk("div", "zt-tr__l"); d.dataset.level = ["documented", "interpretive", "hypothetical"][i]; d.append(mk("dt", "", k), mk("dd", "", v)); dl.append(d); }); w.append(dl);
    w.append(mk("p", "zt-tr__p", u.ai + " " + u.rights));
    const nav = mk("nav", "zt-tr__nav"); nav.setAttribute("aria-label", u.nav); const ul = mk("ul");
    u.links.forEach((t, i) => { const a = mk("a", "zt-tr__a", t); a.href = hrefs[i]; a.dataset.ztEvent = "transparency_link"; a.dataset.ztLabel = ["sources", "reconstruction", "image-rights", "privacy", "imprint"][i];
      if (i === 0) a.addEventListener("click", (e) => { const q = document.getElementById("quellen"); if (!q) return; e.preventDefault(); q.classList.add("is-in"); if (window.__ztScrollTo) window.__ztScrollTo(q); else q.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); q.focus({ preventScroll: true }); });
      const li = mk("li"); li.append(a); ul.append(li); });
    nav.append(ul); w.append(nav); f.replaceChildren(w);
  };
  draw(); new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  return f;
}
