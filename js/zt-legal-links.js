/* ZEITSPRUNG — js/zt-legal-links.js · INDEX LEGAL LINKS V1 (2026-12-18, owner order "BETA TECHNICAL CLOSURE")
   Discreet "Datenschutz · Impressum" line on the INDEX: under the orbit (reachable while the page is gated) and in the footer.
   DE / EN / ES follow <html lang>. Same file in every city. Monument pages keep the links of js/zt-transparency.js;
   a page without that notice gets the line from <div data-zt-legal></div> (2026-12-19). */
const T = { de: ["Rechtliche Hinweise", "Datenschutz", "Impressum"], en: ["Legal information", "Privacy", "Legal notice"], es: ["Información legal", "Privacidad", "Aviso legal"] };
const FILES = ["datenschutz.html", "impressum.html"];
const css = document.createElement("link"); css.rel = "stylesheet"; css.href = new URL("../css/zt-legal-links.css?v=20261218a", import.meta.url).href; document.head.append(css);
const navs = [];
function add(host, mod) {
  if (!host || host.querySelector(":scope > .zt-legal")) return;
  const n = document.createElement("nav"); n.className = "zt-legal zt-legal--" + mod;
  FILES.forEach((f) => { const a = document.createElement("a"); a.className = "zt-legal__a"; a.href = new URL("../legal/" + f, import.meta.url).href; n.append(a); });
  host.append(n); navs.push(n); draw();
}
function draw() {
  const t = T[(document.documentElement.lang || "de").slice(0, 2).toLowerCase()] || T.de;
  navs.forEach((n) => { n.setAttribute("aria-label", t[0]); [...n.children].forEach((a, i) => { a.textContent = t[i + 1]; }); });
}
function mount() { add(document.querySelector("#hauptmenu .hm__gate"), "gate"); add(document.querySelector(".site-footer"), "footer"); add(document.querySelector("[data-zt-legal]"), "footer"); return !!document.querySelector("#hauptmenu .hm__gate"); }
new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
if (!mount()) { const hm = document.getElementById("hauptmenu"); if (hm) { const o = new MutationObserver(() => { if (mount()) o.disconnect(); }); o.observe(hm, { childList: true, subtree: true }); } }
