/* ZEITSPRUNG UNIVERSAL CORE — js/engines/story-gallery.js
   ============================================================================
   F22 (Lübeck, 2026-12-04): extracted from the Regensburg page module
   STEINERNE_BRUECKE/js/craft-gallery.js (WARNING 2 of the CORE export).
   Behaviour, DOM and CSS classes (.craft__*) are unchanged: one sticky 9:16
   image stage, scrolling advances the steps, chapter/title/text/reference
   change with the image, click opens the shared photo viewer.
   What changed: the content is no longer inline. Each instance receives
     { host, chapters:[{title:{de,en,es}}], steps:[{ch, img, title, text,
       ref, ev:[{de,en,es}], note:{de,en,es}, fit:"contain"|"cover"}], next }
   so every department of every monument can mount its own gallery.
   Images keep their own proportion: fit "contain" (default) never crops.
   ============================================================================ */
import { openPhoto } from "../zs-media-viewer.js";

export function initStoryGallery({ host, chapters, steps, t, getLang, next }) {
  const CHAPTERS = chapters || [];
  const STEPS = steps || [];
  if (!host || !STEPS.length) return null;
  const mk = (tag, cls) => { const e = document.createElement(tag); if (cls) e.className = cls; return e; };
  const n = STEPS.length;
  const track = mk("div", "craft__track"); track.style.height = "calc(" + n + " * 72svh + 100svh)";
  const sticky = mk("div", "craft__sticky");
  const stage = mk("button", "craft__stage"); stage.type = "button";
  const layers = STEPS.map((s, i) => { const img = mk("img", "craft__layer" + (s.fit === "cover" ? "" : " craft__layer--contain")); img.src = s.img; if (s.w) { img.width = s.w; img.height = s.h; } img.decoding = "async"; img.loading = i < 2 ? "eager" : "lazy"; stage.appendChild(img); return img; });
  const cap = mk("div", "craft__cap"); const capIn = mk("div", "craft__cap-in");
  const chap = mk("p", "craft__cap-chapter"); const ev = mk("p", "craft__cap-ev"); const ti = mk("h4", "craft__cap-title"); const tx = mk("p", "craft__cap-text"); const nt = mk("p", "craft__cap-note"); const rf = mk("p", "craft__cap-ref");
  capIn.appendChild(chap); capIn.appendChild(ev); capIn.appendChild(ti); capIn.appendChild(tx); capIn.appendChild(nt); capIn.appendChild(rf); cap.appendChild(capIn);
  const count = mk("div", "craft__count"); const rail = mk("div", "craft__rail"); rail.setAttribute("aria-hidden", "true");
  STEPS.forEach((s, i) => { const d = mk("i"); if (i === 0 || STEPS[i - 1].ch !== s.ch) d.className = "is-chapter"; rail.appendChild(d); });
  sticky.appendChild(stage); sticky.appendChild(cap); sticky.appendChild(count); sticky.appendChild(rail);
  track.appendChild(sticky); host.appendChild(track);
  const nextA = mk("a", "craft__next"); nextA.href = (next && next.href) || "#"; if (next) host.appendChild(nextA);

  let cur = -1, timer = 0;
  const pad = (x) => String(x).padStart(2, "0");
  const fill = () => {
    const l = getLang(), s = STEPS[cur], c = CHAPTERS[s.ch];
    chap.textContent = pad(s.ch + 1) + " · " + ((c && (c.title[l] || c.title.de)) || "");
    ti.textContent = s.title[l] || s.title.de; tx.textContent = (s.text && (s.text[l] || s.text.de)) || "";
    const pk = (o) => (o && (o[l] || o.de)) || "";
    rf.textContent = s.ref || ""; rf.hidden = !rf.textContent;
    ev.textContent = (s.ev || []).map(pk).join(" · "); ev.hidden = !ev.textContent;
    nt.textContent = pk(s.note); nt.hidden = !nt.textContent;
    stage.setAttribute("aria-label", t(l, "craftEnlarge") + ": " + (s.title[l] || s.title.de));
    count.textContent = pad(cur + 1) + " / " + pad(n);
  };
  function show(i) {
    if (i === cur) return; const first = cur < 0; cur = i;
    layers.forEach((img, k) => { img.classList.toggle("is-on", k === i); if (Math.abs(k - i) <= 1) img.loading = "eager"; });
    [...rail.children].forEach((d, k) => d.classList.toggle("is-on", k === i));
    if (first) { fill(); return; }
    capIn.classList.add("is-out"); clearTimeout(timer); timer = setTimeout(() => { fill(); capIn.classList.remove("is-out"); }, 200);
  }
  stage.addEventListener("click", () => { const img = layers[cur]; openPhoto({ src: img.src, alt: img.alt }); });
  let raf = 0;
  const measure = () => { raf = 0; const h = track.offsetHeight; if (!h) return; const r = track.getBoundingClientRect(); if (r.bottom < -innerHeight || r.top > innerHeight * 2) return; const tot = h - innerHeight; const p = Math.min(0.9999, Math.max(0, -r.top / tot)); show(Math.floor(p * n)); };
  const onScroll = () => { if (!raf) raf = requestAnimationFrame(measure); };
  addEventListener("scroll", onScroll, { passive: true }); addEventListener("resize", onScroll);
  show(0);
  const refreshLabels = () => { const l = getLang(); layers.forEach((img, k) => { img.alt = (STEPS[k].title[l] || STEPS[k].title.de); }); if (next) nextA.textContent = (next.label && (next.label[l] || next.label.de)) || ""; fill(); };
  refreshLabels();
  return { refreshLabels };
}
