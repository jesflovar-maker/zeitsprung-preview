/* ZEITSPRUNG V2 — js/zt-cover-fx.js — ZEITSPRUNG DESIGN REVISION · COVER FX V1 (2026-12-18, LOCAL OWNER REVIEW)
   One small WebGL layer (light, mist, dust, cinema colour, slow push-in) over the SELECTED card of the INDEX orbit.
   The effects and values are the ones approved in the private effects lab (owner selection Steinerne B, Dom A, Porta A,
   Rathaus A, Neupfarrplatz B). All values come from monuments.config.json -> site.cover_fx. If enabled is false,
   or WebGL is missing, nothing is created.
   Rules kept:
   - The photograph is never changed and stays underneath as the fallback (the canvas is a sibling overlay; no new image
     is downloaded: the canvas reads the card's own, already loaded <img>).
   - One canvas, one owner (this file). It moves with the card because it lives inside it; the orbit engine is not edited.
   - It runs only while the orbit is on screen, the tab is visible and the timeline stage is closed.
   - prefers-reduced-motion: one still frame, no animation.
   - The canvas always keeps the photo's sharpness (device pixel ratio, max 2). On a slow device the effect stops moving
     and stays as one still frame instead of losing sharpness; if the context is lost the canvas is removed. */
import { MONUMENTS_CONFIG_URL } from "./zt-paths.js";

const V = "attribute vec2 p;varying vec2 u;void main(){u=p*.5+.5;gl_Position=vec4(p,0,1);}";
const F = `precision mediump float;varying vec2 u;uniform sampler2D t;uniform float T,light,mist,dust,grade,cam,hz,ar,ia,fx,fy;uniform vec2 sun;
vec2 fit(vec2 c){if(ia>ar){float s=ar/ia;return vec2(c.x*s+(1.-s)*fx,c.y);}float s=ia/ar;return vec2(c.x,c.y*s+(1.-s)*fy);}
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){return .5*n(p)+.25*n(p*2.1)+.125*n(p*4.3);}
void main(){vec2 q=vec2(u.x,1.-u.y);float z=1.+cam*.035*(.5-.5*cos(T*.12));vec2 c=(q-.5)/z+.5;vec3 o=texture2D(t,fit(c)).rgb;float L=dot(o,vec3(.2126,.7152,.0722));
float d=distance(q*vec2(ar,1.),(sun+vec2(.05*sin(T*.21),.02*cos(T*.17)))*vec2(ar,1.));o+=o*light*vec3(.42,.27,.10)*exp(-d*d*5.)*(1.+.08*sin(T*.7))*(1.-.92*smoothstep(.5,.95,L));o*=1.-light*.16*smoothstep(.45,1.05,d);
float f=fb(vec2(q.x*2.2-T*.018,q.y*4.+T*.006))*exp(-pow((q.y-hz)*3.6,2.));o=mix(o,mix(vec3(.62,.64,.66),vec3(.95,.84,.68),.55),f*mist*.55);
if(dust>0.){for(int i=0;i<3;i++){float s=9.+float(i)*6.;vec2 g=vec2(q.x*s*ar,q.y*s)+vec2(T*.05,T*(-.04-.015*float(i)));vec2 e=floor(g);float r=h(e+float(i)*7.);vec2 w=fract(g)-vec2(.2+.6*h(e+3.),.2+.6*h(e+5.));o+=vec3(1.,.86,.62)*dust*.40*step(.72,r)*smoothstep(.055,.0,length(w))*(.5+.5*sin(T*.8+r*40.))*(1.-.6*smoothstep(0.,.9,d));}}
vec3 sh=mix(vec3(.94,1.,1.05),vec3(1.06,1.01,.92),smoothstep(.15,.75,L));vec3 y=mix(vec3(dot(o,vec3(.2126,.7152,.0722))),o,.94)*sh;y=mix(y,y*y*(3.-2.*y),.35);o=mix(o,y*(1.-.18*smoothstep(.45,.95,distance(u,vec2(.5)))),grade);gl_FragColor=vec4(o,1.);}`;
const KEYS = ["light", "mist", "dust", "grade", "cam"];
const FADE_S = 1.2; // the effect fades in over the plain photo when a card becomes the selected one (same "fade" as now)

async function start() {
  let cfg;
  try { cfg = (await (await fetch(MONUMENTS_CONFIG_URL)).json()).site.cover_fx; } catch (e) { return; }
  if (!cfg || cfg.enabled !== true || !cfg.monuments) return;
  const hm = document.getElementById("hauptmenu"); if (!hm) return;
  const cv = document.createElement("canvas"); cv.className = "zt-cover-fx"; cv.setAttribute("aria-hidden", "true");
  const g = cv.getContext("webgl", { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "low-power", preserveDrawingBuffer: false });
  if (!g) return; // no WebGL: the photo alone, exactly as before
  const sh = (type, src) => { const x = g.createShader(type); g.shaderSource(x, src); g.compileShader(x); return g.getShaderParameter(x, g.COMPILE_STATUS) ? x : null; };
  const vs = sh(g.VERTEX_SHADER, V), fs = sh(g.FRAGMENT_SHADER, F); if (!vs || !fs) return;
  const pr = g.createProgram(); g.attachShader(pr, vs); g.attachShader(pr, fs); g.linkProgram(pr); if (!g.getProgramParameter(pr, g.LINK_STATUS)) return; g.useProgram(pr);
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
  const loc = g.getAttribLocation(pr, "p"); g.enableVertexAttribArray(loc); g.vertexAttribPointer(loc, 2, g.FLOAT, false, 0, 0);
  const U = {}; ["t", "T", "sun", "hz", "ar", "ia", "fx", "fy", ...KEYS].forEach((k) => (U[k] = g.getUniformLocation(pr, k)));
  const tex = g.createTexture(); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, tex);
  [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR]].forEach((a) => g.texParameteri(g.TEXTURE_2D, ...a));
  g.uniform1i(U.t, 0);

  const still = matchMedia("(prefers-reduced-motion: reduce)"), root = document.documentElement;
  let cur = null, ready = false, ia = 1, focus = [0.5, 0.5], vis = false, raf = 0, last = 0, clock = 0, k = 1, slowRuns = 0, slow = false, acc = 0, nf = 0, dead = false;
  const io = new IntersectionObserver((es) => { vis = es[es.length - 1].isIntersecting; go(); });
  cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); dead = true; cancelAnimationFrame(raf); cv.remove(); });

  function parseFocus(img) { const m = (img.style.objectPosition || "").match(/(-?[\d.]+)%\s+(-?[\d.]+)%/); return m ? [Math.min(1, Math.max(0, +m[1] / 100)), Math.min(1, Math.max(0, +m[2] / 100))] : [0.5, 0.5]; }
  function attach(card) {
    const id = card.id.replace(/^hmTab-/, ""), c = cfg.monuments[id], thumb = card.querySelector(".hm__card-thumb"), img = thumb && thumb.querySelector("img");
    if (!c || !img || card.classList.contains("hm__card--future") || card.classList.contains("hm__card--film") /* 2026-12-19: film cards show only their film */) { cur = null; ready = false; io.disconnect(); cv.remove(); return; }
    cur = c; ready = false; k = 0; focus = parseFocus(img);
    if (cv.parentNode !== thumb) { io.disconnect(); thumb.insertBefore(cv, img.nextSibling); io.observe(cv); }
    cv.classList.remove("is-on");
    const up = () => { if (dead || cur !== c) return; try { g.bindTexture(g.TEXTURE_2D, tex); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, img); } catch (e) { cv.remove(); return; } ia = img.naturalWidth / img.naturalHeight; ready = true; if (still.matches) k = 1; draw(); cv.classList.add("is-on"); go(); };
    if (img.complete && img.naturalWidth) up(); else img.addEventListener("load", up, { once: true });
  }
  function draw() {
    if (!ready || dead || !cur) return;
    const dpr = Math.min(devicePixelRatio || 1, 2), w = Math.max(1, Math.round(cv.clientWidth * dpr)), h = Math.max(1, Math.round(cv.clientHeight * dpr));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; g.viewport(0, 0, w, h); }
    const e = k * k * (3 - 2 * k); // eased fade-in
    g.uniform1f(U.T, clock); g.uniform2f(U.sun, cur.sun[0], cur.sun[1]); g.uniform1f(U.hz, cur.hz); g.uniform1f(U.ar, w / h); g.uniform1f(U.ia, ia); g.uniform1f(U.fx, focus[0]); g.uniform1f(U.fy, focus[1]);
    KEYS.forEach((key, i) => g.uniform1f(U[key], (cur.v[i] || 0) * e));
    g.drawArrays(g.TRIANGLES, 0, 3);
  }
  const running = () => vis && !document.hidden && !still.matches && !slow && !root.classList.contains("zt-stage-open") && ready && !dead && !(cv.parentNode && cv.parentNode.classList.contains("is-film")); // ORBIT FILMS V1: rests while the film covers the photo
  function tick(t) {
    raf = 0; if (!running()) { last = 0; return; }
    const dt = last ? Math.min(t - last, 50) : 16; last = t; clock += dt / 1000; if (k < 1) k = Math.min(1, k + dt / 1000 / FADE_S);
    acc += dt; nf++; if (acc > 1500) { slowRuns = (1000 * nf) / acc < 30 ? slowRuns + 1 : 0; acc = nf = 0; if (slowRuns >= 3) { slow = true; k = 1; draw(); return; } } // slow device: one sharp still frame
    draw(); raf = requestAnimationFrame(tick);
  }
  function go() { if (still.matches || slow) { k = 1; draw(); return; } if (!raf && running()) raf = requestAnimationFrame(tick); }
  document.addEventListener("visibilitychange", go); still.addEventListener("change", go);
  new MutationObserver(go).observe(root, { attributes: true, attributeFilter: ["class"] });
  new ResizeObserver(() => { if (ready) draw(); }).observe(hm);

  const pick = () => { const s = hm.querySelector(".hm__card.is-selected"); if (s && (!cv.parentNode || !s.contains(cv) || !cur)) attach(s); };
  new MutationObserver(() => { pick(); if (!raf && running()) go(); }).observe(hm, { subtree: true, attributes: true, attributeFilter: ["class"] });
  pick();
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true }); else start();
