/* ZEITSPRUNG — legal/legal.js · one language at a time (shared zeitsprung_v2_lang), DE / EN / ES; no network, no tracking */
const K = "zeitsprung_v2_lang", L = ["de", "en", "es"];
const q = new URLSearchParams(location.search).get("lang");
let l = L.includes(q) ? q : (() => { try { return localStorage.getItem(K); } catch (e) { return null; } })(); if (!L.includes(l)) l = "de";
const set = (x) => { l = x; document.documentElement.lang = x; document.querySelectorAll("[data-l]").forEach((e) => { e.hidden = e.dataset.l !== x; });
  document.querySelectorAll(".lg__langs button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.set === x)));
  const t = document.querySelector('meta[name="zt-title-' + x + '"]'); if (t) document.title = t.content; try { localStorage.setItem(K, x); } catch (e) {} };
document.querySelectorAll(".lg__langs button").forEach((b) => b.addEventListener("click", () => set(b.dataset.set)));
document.querySelector(".lg__back").addEventListener("click", (e) => { if (history.length > 1 && document.referrer && new URL(document.referrer).origin === location.origin) { e.preventDefault(); history.back(); } });
set(l);
/* LEGAL OWNER CONFIG V1 (2026-12-18): operator data from ONE config (legal-owner.json, synced from
   01_ARCHITECTURE/legal/ZEITSPRUNG_LEGAL_OWNER_CONFIG_V1.json). CONFIRMED → value; PENDING → marked placeholder of the
   section's language. Same-origin file, no third party; if it cannot be read, the static text already in the page stays. */
fetch("legal-owner.json", { cache: "no-cache" }).then((r) => (r.ok ? r.json() : null)).then((cfg) => {
  if (!cfg || !cfg.fields) return;
  document.querySelectorAll("[data-legal]").forEach((el) => {
    const f = cfg.fields[el.dataset.legal]; if (!f) return; const sec = el.closest("[data-l]"); const lang = sec ? sec.dataset.l : "de";
    if (f.status === "CONFIRMED" && f.value) { el.textContent = typeof f.value === "object" ? f.value[lang] || f.value.de : f.value; }
    else if (f.pending) { const m = document.createElement("mark"); m.textContent = f.pending[lang] || f.pending.de; el.replaceChildren(m); }
  });
}).catch(() => {});
