/* ZEITSPRUNG UNIVERSAL CORE — js/engines/zt-muse.js (ORDEN 037 → ORDEN 038)
   ONE museographic plate component for every image department, now with ONE global sticky scrollytelling engine:
   - d.sticky: the section gets a tall scroll track; a sticky viewport (below the nav) holds every plate stacked;
     each scroll step (one per plate) crossfades image + intro text + boxes + hotspots + gold lines (~260 ms;
     d.fast → 200 ms for the museum) and updates the progress rail. Scrolling up goes back; after the last plate the
     sticky viewport releases naturally (CSS sticky — no pinning library, no scroll hijacking, no wheel listeners).
   - ONE passive scroll listener + ONE resize listener for ALL instances, rAF-throttled; instances off-screen are skipped
     (IntersectionObserver). Only transform/opacity are animated.
   - Selective preload: only the active plate and its neighbours get a src; the next image is decoded early.
   Mobile (< 900 px): image centred on top; intro + numbered compact boxes below (descriptions collapsible on tap); no lines.
   Data: plates[] = { img, w, h, eyebrow?, title, text, ev[], ref, hotspots[{x,y,t,d}] }.
   Without d.sticky the ORDEN 037 vertical plate list is kept (fallback).
   ORDEN 043 (mobile first): image dominant (full width, original ratio via --arw/--arh), compact intro that expands on tap,
   hotspot details as a single popover, longer steps (1.1 × stable viewport), stable small-viewport height (no relayout when
   the browser bars slide), native proximity snap per step with scroll-snap-stop so a fling never skips scenes. */
const mk = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const SVGNS = "http://www.w3.org/2000/svg";
const MQ = window.matchMedia("(max-width: 899px)");
const RM = window.matchMedia("(prefers-reduced-motion: reduce)");
// ORDEN 043: stable small-viewport height (100svh) — does not change while mobile browser bars slide in/out
let SVH = null; const svh = () => { if (!SVH) { SVH = document.createElement("div"); SVH.setAttribute("aria-hidden", "true"); SVH.style.cssText = "position:fixed;top:0;left:-9px;width:1px;height:100vh;height:100svh;visibility:hidden;pointer-events:none"; document.body.append(SVH); } return SVH.offsetHeight || innerHeight; };

/* ---------- the single global scroll engine ---------- */
const ENGINE = { list: new Set(), live: new Set(), raf: 0, wired: false };
function tick() { ENGINE.raf = 0; ENGINE.live.forEach((inst) => inst.update()); }
function schedule() { if (!ENGINE.raf) ENGINE.raf = requestAnimationFrame(tick); }
function wireEngine() {
  if (ENGINE.wired) return; ENGINE.wired = true;
  addEventListener("scroll", schedule, { passive: true });
  let lastW = innerWidth; addEventListener("resize", () => { const wc = innerWidth !== lastW; lastW = innerWidth; ENGINE.list.forEach((i) => { if (wc || !MQ.matches || Math.abs(svh() - (i.vh || 0)) > 2) i.layout(); }); schedule(); }, { passive: true });
  if (MQ.matches) document.documentElement.classList.add("zt-snap");
  if (MQ.addEventListener) MQ.addEventListener("change", () => { document.documentElement.classList.toggle("zt-snap", MQ.matches); ENGINE.list.forEach((i) => i.layout()); schedule(); });
  window.__ZT_SCROLLY = { get instances() { return [...ENGINE.list].map((i) => ({ id: i.id, idx: i.idx, n: i.n })); } };
}
const navH = () => { const n = document.querySelector(".navbar, .zt-nav, header.nav"); const h = n ? Math.round(n.getBoundingClientRect().bottom) : 0; return h >= 30 ? h : 60; }; // app may still be hidden at mount → sane default, re-measured on scroll

export function mountMuse(sec, d, { pick, getLang, relabelers }) {
  const lang = () => getLang();
  const sticky = !!d.sticky;
  const host = mk("div", "muse__plates"); sec.append(host);
  let track = null, view = null, rail = null, railN = null, railDots = [];
  if (sticky) {
    sec.classList.add("muse--sticky"); if (d.fast) sec.classList.add("muse--fast");
    track = mk("div", "muse__track"); view = mk("div", "muse__view"); host.append(track); track.append(view);
    rail = mk("nav", "muse__rail"); rail.setAttribute("aria-label", "Progress"); railN = mk("span", "muse__rail-n"); rail.append(railN);
  }
  const plates = [];
  const N = (d.plates || []).length;
  (d.plates || []).forEach((p, pi) => {
    const art = mk("article", "muse__plate"); art.style.setProperty("--ar", (p.w || 941) + " / " + (p.h || 1672)); art.style.setProperty("--arw", String(p.w || 941)); art.style.setProperty("--arh", String(p.h || 1672));
    const stage = mk("div", "muse__stage");
    const intro = mk("div", "muse__intro zs-glass");
    const count = mk("p", "muse__count", String(pi + 1).padStart(2, "0") + " / " + String(N).padStart(2, "0"));
    const ey = mk("p", "muse__eyebrow"); const h = mk("h4", "muse__title"); const tx = mk("p", "muse__text"); const ev = mk("p", "muse__ev"); const ref = mk("p", "muse__ref", p.ref || "");
    ref.hidden = !p.ref;
    const more = mk("span", "muse__more"); more.setAttribute("aria-hidden", "true"); // ORDEN 043: mobile expand cue
    intro.append(count, ey, h, more, tx, ev, ref);
    intro.addEventListener("click", (e) => { if (!MQ.matches || e.target.closest("a")) return; const on = !intro.classList.contains("is-open"); intro.classList.toggle("is-open", on); intro.setAttribute("aria-expanded", String(on)); if (on) items.forEach((it) => it.box.classList.remove("is-open")); });
    intro.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && MQ.matches) { e.preventDefault(); intro.click(); } });
    const fig = mk("figure", "muse__fig"); const img = mk("img", "muse__img"); img.alt = ""; img.decoding = "async"; img.draggable = false;
    // ORDEN 039: WebP derivative + 540 px variant for small viewports (masters stay on disk)
    const ss = /\.webp$/.test(p.img) ? p.img.replace(/\.webp$/, ".540.webp") + " 540w, " + p.img + " " + (p.w || 941) + "w" : "";
    if (ss) img.sizes = "(max-width: 899px) 96vw, 470px";
    if (sticky) { img.dataset.src = p.img; if (ss) img.dataset.srcset = ss; if (pi === 0) { if (ss) img.srcset = ss; img.src = p.img; } }
    else { if (pi > 0) img.loading = "lazy"; if (ss) img.srcset = ss; img.src = p.img; }
    fig.append(img);
    const colL = mk("div", "muse__col muse__col--l"), colR = mk("div", "muse__col muse__col--r");
    const svg = document.createElementNS(SVGNS, "svg"); svg.setAttribute("class", "muse__lines"); svg.setAttribute("aria-hidden", "true");
    const items = (p.hotspots || []).map((hs, i) => {
      const n = String(i + 1);
      const dot = mk("button", "muse__hot"); dot.type = "button"; dot.dataset.sfx = "hotspot"; dot.style.left = hs.x * 100 + "%"; dot.style.top = hs.y * 100 + "%";
      dot.append(mk("span", "muse__hot-n", n)); fig.append(dot);
      const box = mk("div", "muse__box zs-glass"); box.style.setProperty("--d", (0.08 + i * 0.07).toFixed(2) + "s"); box.style.setProperty("--o", String(i));
      const bn = mk("span", "muse__box-n", n), bt = mk("b", "muse__box-t"), bd = mk("p", "muse__box-d"); box.append(bn, bt, bd);
      (hs.x < 0.5 ? colL : colR).append(box);
      const path = document.createElementNS(SVGNS, "path"); path.setAttribute("class", "muse__line"); path.style.setProperty("--d", (0.12 + i * 0.07).toFixed(2) + "s"); svg.append(path);
      const hot = (on) => { dot.classList.toggle("is-hot", on); box.classList.toggle("is-hot", on); path.classList.toggle("is-hot", on); };
      [dot, box].forEach((el) => { el.addEventListener("pointerenter", () => hot(true)); el.addEventListener("pointerleave", () => hot(false)); el.addEventListener("focusin", () => hot(true)); el.addEventListener("focusout", () => hot(false)); });
      box.tabIndex = 0;
      // mobile: compact boxes — the description opens on tap (box or hotspot), one at a time per plate
      const open = () => { if (!MQ.matches) return; intro.classList.remove("is-open"); intro.setAttribute("aria-expanded", "false"); items.forEach((it) => { const on = it.box === box && !box.classList.contains("is-open"); it.box.classList.toggle("is-open", on); it.dot.classList.toggle("is-sel", on); }); };
      box.addEventListener("click", open);
      dot.addEventListener("click", () => { hot(true); setTimeout(() => hot(false), 1600); if (MQ.matches) { open(); if (!sticky) box.scrollIntoView({ behavior: "smooth", block: "nearest" }); } });
      return { hs, dot, box, bt, bd, path, left: hs.x < 0.5 };
    });
    stage.append(intro, colL, fig, colR); art.append(stage, svg); (sticky ? view : host).append(art);
    const label = () => {
      const l = lang(); ey.textContent = p.eyebrow ? pick(p.eyebrow, l) : ""; ey.hidden = !p.eyebrow; h.textContent = pick(p.title, l); tx.textContent = pick(p.text, l);
      ev.replaceChildren(...(p.ev || []).map((x) => mk("span", "muse__chip", pick(x, l))));
      items.forEach((it) => { it.bt.textContent = pick(it.hs.t, l); it.bd.textContent = pick(it.hs.d, l); it.dot.setAttribute("aria-label", it.dot.textContent + " — " + pick(it.hs.t, l)); });
      if (railDots[pi]) railDots[pi].setAttribute("aria-label", String(pi + 1).padStart(2, "0") + " — " + pick(p.title, l));
      requestAnimationFrame(() => draw(plate));
    };
    intro.setAttribute("aria-expanded", "false"); if (MQ.matches) intro.tabIndex = 0;
    const plate = { art, stage, fig, img, svg, items, intro };
    plates.push(plate);
    if (sticky) { const dotB = mk("button", "muse__rail-dot"); dotB.type = "button"; dotB.dataset.sfx = "step"; dotB.addEventListener("click", () => inst.goTo(pi)); rail.append(dotB); railDots.push(dotB); }
    relabelers.push(label); label();
    img.addEventListener("load", () => draw(plate));
  });
  if (sticky) view.append(rail);

  /* connector lines: from the inner edge of each box to its hotspot (elbow at the figure edge) */
  function draw(pl) {
    const { art, fig, svg, items } = pl; if (!art.isConnected) return;
    if (sticky && !art.classList.contains("is-active")) return;
    const ra = art.getBoundingClientRect(); svg.setAttribute("viewBox", `0 0 ${Math.round(ra.width)} ${Math.round(ra.height)}`);
    if (MQ.matches) { items.forEach((it) => it.path.setAttribute("d", "")); return; }
    const rf = fig.getBoundingClientRect();
    items.forEach((it) => {
      const rb = it.box.getBoundingClientRect(); const rd = it.dot.getBoundingClientRect();
      const x1 = (it.left ? rb.right : rb.left) - ra.left, y1 = rb.top + rb.height / 2 - ra.top;
      const xe = (it.left ? rf.left - 14 : rf.right + 14) - ra.left;
      const x2 = rd.left + rd.width / 2 - ra.left, y2 = rd.top + rd.height / 2 - ra.top;
      it.path.setAttribute("d", `M${x1.toFixed(1)} ${y1.toFixed(1)} H${xe.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)}`);
      const len = Math.hypot(xe - x1, 0) + Math.hypot(x2 - xe, y2 - y1); it.path.style.setProperty("--len", len.toFixed(0));
    });
  }

  if (!sticky) {
    let rq = 0; const redraw = () => { cancelAnimationFrame(rq); rq = requestAnimationFrame(() => plates.forEach(draw)); };
    addEventListener("resize", redraw, { passive: true }); if (MQ.addEventListener) MQ.addEventListener("change", redraw);
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); redraw(); io.unobserve(e.target); } }), { threshold: 0.28 });
    plates.forEach((p) => io.observe(p.art));
    return { redraw };
  }

  /* ---------- sticky scrollytelling instance ---------- */
  wireEngine();
  // ORDEN 043: one snap marker per step (proximity snapping on phones only, see css .zt-snap)
  const snaps = Array.from({ length: N }, () => { const m = mk("i", "muse__snap"); m.setAttribute("aria-hidden", "true"); track.append(m); return m; });
  const ensureImg = (i) => { const pl = plates[i]; if (!pl) return; const im = pl.img; if (!im.getAttribute("src") && im.dataset.src) { if (im.dataset.srcset) im.srcset = im.dataset.srcset; im.src = im.dataset.src; if (im.decode) im.decode().catch(() => {}); } };
  const inst = {
    id: d.anchor || d.id, idx: -1, n: N, stepLen: 0,
    layout() {
      const nh = navH(); this.nh = nh; sec.style.setProperty("--zt-nav-h", nh + "px");
      const vh = MQ.matches ? svh() : window.innerHeight; this.vh = vh; this.viewH = vh - nh;
      this.stepLen = Math.round(Math.max(320, vh * (MQ.matches ? 1.1 : 0.72)));   // ORDEN 043: slower, museum pace on phones
      track.style.height = (this.viewH + N * this.stepLen) + "px";
      snaps.forEach((m, k) => { m.style.top = (k * this.stepLen + 2) + "px"; });
      if (this.idx >= 0) requestAnimationFrame(() => draw(plates[this.idx]));
    },
    update() {
      const nh = navH(); if (nh !== this.nh || (!MQ.matches && window.innerHeight !== this.vh)) this.layout();
      const r = track.getBoundingClientRect();
      const scrolled = nh - r.top;                                     // px scrolled into the track
      const i = Math.max(0, Math.min(N - 1, Math.floor(scrolled / this.stepLen)));
      this.set(i);
    },
    set(i, silent) {
      if (i === this.idx) return; const prev = this.idx; this.idx = i;
      ensureImg(i); ensureImg(i + 1); ensureImg(i - 1);
      plates.forEach((pl, k) => { const on = k === i; if (!on) { pl.intro.classList.remove("is-open"); pl.intro.setAttribute("aria-expanded", "false"); pl.items.forEach((it) => { it.box.classList.remove("is-open"); it.dot.classList.remove("is-sel"); }); } pl.art.classList.toggle("is-active", on); pl.art.setAttribute("aria-hidden", String(!on)); pl.art.inert = !on; if (on) pl.art.classList.add("is-in"); });
      railDots.forEach((b, k) => { b.classList.toggle("is-on", k === i); b.setAttribute("aria-current", String(k === i)); });
      railN.textContent = String(i + 1).padStart(2, "0") + " / " + String(N).padStart(2, "0");
      sec.dataset.step = String(i);
      requestAnimationFrame(() => draw(plates[i]));
      if (prev >= 0 && !silent && window.__ZT_AMBIENCE && window.__ZT_AMBIENCE.sfx) window.__ZT_AMBIENCE.sfx("step");
      if (!silent || prev < 0) try { dispatchEvent(new CustomEvent("zt:step", { detail: { section: this.id, idx: i, image: (plates[i].img.dataset.src || plates[i].img.getAttribute("src") || "").split("/").pop() } })); } catch (e) {} // ZT_ANALYTICS_CORE
    },
    goTo(i) {                                                            // rail click: a normal (smooth) document scroll, never hijacking
      const top = track.getBoundingClientRect().top + window.scrollY - navH() + i * this.stepLen + this.stepLen * 0.35;
      window.scrollTo({ top, behavior: RM.matches ? "auto" : "smooth" });
    },
  };
  ENGINE.list.add(inst);
  inst.layout(); inst.set(0, true);
  new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { ENGINE.live.add(inst); ensureImg(1); schedule(); } else ENGINE.live.delete(inst); }), { rootMargin: "50% 0px 50% 0px" }).observe(track);
  if (window.ResizeObserver) new ResizeObserver(() => { if (inst.idx >= 0) requestAnimationFrame(() => draw(plates[inst.idx])); }).observe(view);
  return { redraw: () => draw(plates[inst.idx]), inst };
}
