/* eslint-disable */
// @ts-nocheck
/* Ported from logfish_scenery_realistic.html */
const LogScenery = (() => {
  const W = 1200, H = 500;
  let uid = 0;
  const SCENES = {};
  const f = n => Math.round(n * 10) / 10;
  const rng = seed => { let s = (seed >>> 0) || 1; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); };

  /* ---------------------------- styles (injected once) ---------------------------- */
  const CSS = `
.sc-layer{position:absolute;inset:0;z-index:0;pointer-events:none;overflow:hidden}
.sc-layer svg{display:block;width:100%;height:100%}
.sc-layer svg *{transform-box:fill-box}
.sc-sway{animation:sc-sway 5s ease-in-out infinite;transform-origin:50% 100%}
@keyframes sc-sway{0%,100%{transform:rotate(-3.5deg)}50%{transform:rotate(3.5deg)}}
.sc-sway2{animation:sc-sway2 3.2s ease-in-out infinite;transform-origin:50% 100%}
@keyframes sc-sway2{0%,100%{transform:rotate(-7deg)}50%{transform:rotate(7deg)}}
.sc-b{animation:sc-rise 9s linear infinite}
@keyframes sc-rise{0%{transform:translate(0,0);opacity:0}8%{opacity:.9}100%{transform:translate(var(--dx,12px),-560px);opacity:0}}
.sc-ray{animation:sc-ray 7s ease-in-out infinite;transform-origin:50% 0%}
@keyframes sc-ray{0%,100%{opacity:.5;transform:skewX(-2deg)}50%{opacity:1;transform:skewX(3deg)}}
.sc-swim{animation:sc-swim 40s linear infinite}
@keyframes sc-swim{from{transform:translateX(-180px)}to{transform:translateX(1380px)}}
.sc-swimL{animation:sc-swimL 46s linear infinite}
@keyframes sc-swimL{from{transform:translateX(1380px)}to{transform:translateX(-180px)}}
.sc-bob{animation:sc-bob 3s ease-in-out infinite}
@keyframes sc-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}
.sc-drift{animation:sc-drift 18s linear infinite}
@keyframes sc-drift{from{transform:translate(0,0);opacity:0}15%{opacity:.85}85%{opacity:.85}to{transform:translate(-40px,520px);opacity:0}}
.sc-rising{animation:sc-rise2 12s linear infinite}
@keyframes sc-rise2{0%{transform:translate(0,0);opacity:0}15%{opacity:1}100%{transform:translate(30px,-520px);opacity:0}}
.sc-pulse{animation:sc-pulse 3.2s ease-in-out infinite}
@keyframes sc-pulse{0%,100%{opacity:.35}50%{opacity:1}}
.sc-wave{animation:sc-wave 12s linear infinite}
@keyframes sc-wave{to{transform:translateX(-240px)}}
.sc-jelly{animation:sc-jelly 7s ease-in-out infinite}
@keyframes sc-jelly{0%,100%{transform:translate(0,0)}50%{transform:translate(24px,-70px)}}
.sc-smoke{animation:sc-smoke 8s ease-out infinite}
@keyframes sc-smoke{0%{transform:translateY(0) scale(.5);opacity:0}15%{opacity:.75}100%{transform:translateY(-330px) scale(2.4);opacity:0}}
.sc-fog{animation:sc-fog 40s ease-in-out infinite alternate}
@keyframes sc-fog{from{transform:translateX(-60px)}to{transform:translateX(60px)}}
.sc-layer.sc-paused *{animation-play-state:paused !important}
`;
  const injectCSS = () => { if (typeof document === "undefined" || document.getElementById("sc-style")) return; const s = document.createElement("style"); s.id = "sc-style"; s.textContent = CSS; document.head.appendChild(s); };

  /* ---------------------------- geometry helpers ---------------------------- */
  function smooth(pts, closed) {            // Catmull-Rom spline -> cubic Beziers
    const n = pts.length, get = i => closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))];
    let d = `M${f(pts[0][0])},${f(pts[0][1])}`;
    for (let i = 0, m = closed ? n : n - 1; i < m; i++) {
      const p0 = get(i - 1), p1 = get(i), p2 = get(i + 1), p3 = get(i + 2);
      d += ` C${f(p1[0] + (p2[0] - p0[0]) / 6)},${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)},${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])},${f(p2[1])}`;
    }
    return d + (closed ? " Z" : "");
  }
  function blob(cx, cy, rx, ry, r, n = 9, jit = .2) {
    const pts = [];
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, k = 1 + (r() - .5) * 2 * jit; pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]); }
    return smooth(pts, true);
  }
  const leaf = (x, y, ang, len, w) => {
    const a = ang * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), tx = x + ca * len, ty = y + sa * len, mx = x + ca * len * .5, my = y + sa * len * .5, px = -sa * w, py = ca * w;
    return `M${f(x)},${f(y)} Q${f(mx + px)},${f(my + py)} ${f(tx)},${f(ty)} Q${f(mx - px)},${f(my - py)} ${f(x)},${f(y)} Z`;
  };
  const grad = (c, name, stops, horiz) => { const id = c.p + name; c.defs.push(`<linearGradient id="${id}" x1="0" y1="0" x2="${horiz ? 1 : 0}" y2="${horiz ? 0 : 1}">${stops.map(([o, col, a]) => `<stop offset="${o}" stop-color="${col}"${a != null ? ` stop-opacity="${a}"` : ""}/>`).join("")}</linearGradient>`); return `url(#${id})`; };
  const rgrad = (c, name, stops, r = .5) => { const id = c.p + name; c.defs.push(`<radialGradient id="${id}" cx=".5" cy=".5" r="${r}">${stops.map(([o, col, a]) => `<stop offset="${o}" stop-color="${col}"${a != null ? ` stop-opacity="${a}"` : ""}/>`).join("")}</radialGradient>`); return `url(#${id})`; };
  const bgRect = fill => `<rect width="${W}" height="${H}" fill="${fill}"/>`;

  /* ---------------------------- layers / props ---------------------------- */
  const ridge0 = (c, y0, amp, fill, o = {}) => {
    const r = c.r, st = o.step || 150, pts = [];
    for (let x = -st; x <= W + st; x += st) pts.push([x, y0 + (r() - .5) * amp]);
    return `<path d="${smooth(pts, false)} L${W + st},${H + 30} L${-st},${H + 30} Z" fill="${fill}"${o.op ? ` opacity="${o.op}"` : ""}/>`;
  };
  const rock0 = (c, cx, cy, rx, ry, base, hi) => `<path d="${blob(cx, cy, rx, ry, c.r, 9, .2)}" fill="${base}"/><path d="${blob(cx - rx * .12, cy - ry * .24, rx * .7, ry * .52, c.r, 8, .18)}" fill="${hi}" opacity=".42"/>`;
  const vignette = (c, a = .34) => `<rect width="${W}" height="${H}" fill="${rgrad(c, "vg", [[.55, "#000", 0], [1, "#000", a]], .78)}"/>`;

  const rays = (c, n, o = {}) => {
    const r = c.r, [w0, w1] = o.w || [40, 100], x0 = o.x0 ?? 100, x1 = o.x1 ?? W - 100, col = o.col || "255,255,255";
    const g = grad(c, "ray" + (c.k++), [[0, `rgb(${col})`, o.op ?? .3], [1, `rgb(${col})`, 0]]);
    let s = "";
    for (let i = 0; i < n; i++) {
      const x = x0 + (i + r() * .6) / n * (x1 - x0), w = w0 + r() * (w1 - w0), sl = (o.slant ?? 80) * (.6 + r() * .8), sp = (o.spread ?? 120) * (.6 + r() * .8);
      s += `<path class="sc-ray" d="M${f(x)},0 L${f(x + w)},0 L${f(x + w + sl + sp)},${H} L${f(x + sl)},${H} Z" fill="${g}" style="animation-duration:${f(6 + r() * 6)}s;animation-delay:-${f(r() * 8)}s"/>`;
    }
    return s;
  };
  const surface = (c, col = "255,255,255", op = .3) => {
    let d = "M-240,18"; for (let i = 0; i < 29; i++) d += i ? " t60,0" : " q30,-12 60,0";
    const g = grad(c, "sf", [[0, `rgb(${col})`, op * .9], [1, `rgb(${col})`, 0]]);
    return `<rect width="${W}" height="90" fill="${g}"/><g class="sc-wave"><path d="${d}" stroke="rgba(${col},${op + .15})" stroke-width="3" fill="none"/></g><g transform="translate(0,16)"><g class="sc-wave" style="animation-duration:19s;animation-direction:reverse"><path d="${d}" stroke="rgba(${col},${op * .6})" stroke-width="2" fill="none"/></g></g>`;
  };
  const bubbles = (c, n, x0 = 0, x1 = W, col = "255,255,255") => {
    const r = c.r; let s = "";
    for (let i = 0; i < n; i++) s += `<circle class="sc-b" cx="${f(x0 + r() * (x1 - x0))}" cy="${f(H - 20 - r() * 90)}" r="${f(1.8 + r() * 4.2)}" fill="rgba(${col},.1)" stroke="rgba(${col},.55)" stroke-width="1" style="--dx:${f((r() - .5) * 50)}px;animation-duration:${f(7 + r() * 8)}s;animation-delay:-${f(r() * 14)}s"/>`;
    return s;
  };
  const particles = (c, n, col = "255,255,255", op = .6) => {
    const r = c.r; let s = "";
    for (let i = 0; i < n; i++) s += `<circle class="sc-drift" cx="${f(r() * W)}" cy="${f(r() * 40)}" r="${f(.8 + r() * 1.6)}" fill="rgba(${col},${op})" style="animation-duration:${f(14 + r() * 14)}s;animation-delay:-${f(r() * 24)}s"/>`;
    return s;
  };
  const embers = (c, n, col = "255,150,60") => {
    const r = c.r; let s = "";
    for (let i = 0; i < n; i++) s += `<circle class="sc-rising" cx="${f(r() * W)}" cy="${f(H - 30 - r() * 80)}" r="${f(1.2 + r() * 2.4)}" fill="rgb(${col})" style="animation-duration:${f(8 + r() * 8)}s;animation-delay:-${f(r() * 16)}s"/>`;
    return s;
  };

  /* fish silhouettes that swim across the scene. o: { col, op, s, dur, dir, spread, eye, stripe } */
  const fishD = (s, d) => { const X = v => f(v * s * d), Y = v => f(v * s); return `M${X(12)},0 C${X(6)},${Y(-7)} ${X(-4)},${Y(-7)} ${X(-10)},0 C${X(-4)},${Y(7)} ${X(6)},${Y(7)} ${X(12)},0 Z M${X(-9)},0 L${X(-19)},${Y(-6.5)} L${X(-16)},0 L${X(-19)},${Y(6.5)} Z`; };
  const school = (c, n, y, o) => {
    const r = c.r, dir = o.dir || (r() < .5 ? 1 : -1), dur = o.dur || 40, base = r() * dur, cls = dir > 0 ? "sc-swim" : "sc-swimL";
    let g = "";
    for (let i = 0; i < n; i++) {
      const s = o.s * (.85 + r() * .3), yy = y + (r() - .5) * (o.spread ?? 50), delay = -(base + i * (o.gap ?? .55) + r() * .5);
      g += `<g transform="translate(0,${f(yy)})"><g class="${cls}" style="animation-duration:${f(dur)}s;animation-delay:${f(delay)}s"><g class="sc-bob" style="animation-delay:-${f(r() * 3)}s"><path d="${fishD(s, dir)}" fill="${o.col}" opacity="${o.op ?? .5}"/>`
        + (o.stripe ? `<path d="M${f(2 * s * dir)},${f(-5.5 * s)} Q${f(-1 * s * dir)},0 ${f(2 * s * dir)},${f(5.5 * s)}" stroke="${o.stripe}" stroke-width="${f(2.2 * s)}" fill="none"/>` : "")
        + (o.eye ? `<circle cx="${f(7.5 * s * dir)}" cy="${f(-1.4 * s)}" r="${f(1.2 * s)}" fill="#fff"/>` : "") + `</g></g></g>`;
    }
    return g;
  };

  /* plants */
  const kelp0 = (c, x, base, h, col, o = {}) => {
    const r = c.r, n = 9, amp = o.amp ?? 18, ph = r() * 6, pts = [];
    for (let i = 0; i <= n; i++) { const t = i / n; pts.push([x + Math.sin(ph + t * 4.2) * amp * t, base - h * t]); }
    let leaves = "";
    for (let i = 2; i <= n; i++) { const p = pts[i], side = i % 2 ? 1 : -1; leaves += leaf(p[0], p[1], side > 0 ? -35 - r() * 20 : -145 + r() * 20, (o.leaf ?? 46) * (1 - i / (n * 1.6)), o.leafw ?? 9); }
    return `<g class="sc-sway" style="animation-duration:${f(4 + r() * 3)}s;animation-delay:-${f(r() * 6)}s"${o.op ? ` opacity="${o.op}"` : ""}><path d="${smooth(pts, false)}" stroke="${col}" stroke-width="${o.w ?? 7}" fill="none" stroke-linecap="round"/><path d="${leaves}" fill="${o.leafCol || col}"/></g>`;
  };
  const grass = (c, x, base, n, h, col, op = 1) => {
    const r = c.r; let g = "";
    for (let i = 0; i < n; i++) {
      const dx = (i - (n - 1) / 2) * 7 + (r() - .5) * 4, hh = h * (.6 + r() * .4), bend = (r() - .5) * 26, tip = [x + dx + bend * 1.8, base - hh];
      g += `<g class="sc-sway" style="animation-duration:${f(3 + r() * 3)}s;animation-delay:-${f(r() * 5)}s"><path d="M${f(x + dx - 3.2)},${base} Q${f(x + dx + bend * .5 - 2)},${f(base - hh * .55)} ${f(tip[0])},${f(tip[1])} Q${f(x + dx + bend * .5 + 3)},${f(base - hh * .5)} ${f(x + dx + 3.2)},${base} Z" fill="${col}"/></g>`;
    }
    return `<g opacity="${op}">${g}</g>`;
  };

  /* corals */
  const branch0 = (c, x, y, len, col, tip, o = {}) => {
    const r = c.r, D = o.depth || 4, out = Array.from({ length: D + 1 }, () => "");
    const rec = (px, py, ang, l, d) => {
      const nx = px + Math.cos(ang) * l, ny = py + Math.sin(ang) * l; out[d] += `M${f(px)},${f(py)} L${f(nx)},${f(ny)} `;
      if (d >= D) return;
      const k = d === 0 ? 2 : 2 + (r() < .45 ? 1 : 0);
      for (let i = 0; i < k; i++) rec(nx, ny, ang + (i - (k - 1) / 2) * (.55 + r() * .3) + (r() - .5) * .25, l * (.68 + r() * .12), d + 1);
    };
    rec(x, y, -Math.PI / 2 + (r() - .5) * .3, len * .42, 0);
    const wd = [10, 7, 5, 3.4, 2.2];
    return `<g${o.op ? ` opacity="${o.op}"` : ""}>` + out.map((d, i) => `<path d="${d}" stroke="${i >= D - 1 ? tip : col}" stroke-width="${f(wd[i] * (o.w || 1))}" stroke-linecap="round" fill="none"/>`).join("") + `</g>`;
  };
  const fan = (c, x, y, s, col, vein) => {
    let v = ""; for (let i = 0; i <= 9; i++) { const a = (-160 + i / 9 * 140) * Math.PI / 180; v += `M${f(x)},${f(y - s * .15)} L${f(x + Math.cos(a) * s * 1.15)},${f(y - s * .15 + Math.sin(a) * s * 1.15)} `; }
    return `<path d="M${f(x - s * .08)},${f(y)} L${f(x - s * 1.1)},${f(y - s * .85)} Q${f(x)},${f(y - s * 1.75)} ${f(x + s * 1.1)},${f(y - s * .85)} L${f(x + s * .08)},${f(y)} Z" fill="${col}" opacity=".9"/><path d="${v}" stroke="${vein}" stroke-width="1.6" opacity=".6" fill="none"/>`;
  };
  const tubes = (c, x, y, col, dark, n = 4) => {
    const r = c.r; let s = "";
    for (let i = 0; i < n; i++) { const tx = x + i * 13 + (r() - .5) * 4, h = 28 + r() * 50, w = 9; s += `<path d="M${f(tx - w / 2)},${y} L${f(tx - w / 2)},${f(y - h)} Q${f(tx)},${f(y - h - 6)} ${f(tx + w / 2)},${f(y - h)} L${f(tx + w / 2)},${y} Z" fill="${col}"/><ellipse cx="${f(tx)}" cy="${f(y - h)}" rx="${w / 2 - .6}" ry="2.6" fill="${dark}"/>`; }
    return s;
  };
  const dome0 = (c, x, y, rx, col, line) => {
    const ry = rx * .7; let s = `<path d="M${f(x - rx)},${y} A${f(rx)},${f(ry)} 0 0 1 ${f(x + rx)},${y} Z" fill="${col}"/>`;
    for (let k = .78; k > .2; k -= .2) s += `<path d="M${f(x - rx * k)},${y} A${f(rx * k)},${f(ry * k)} 0 0 1 ${f(x + rx * k)},${y}" stroke="${line}" stroke-width="2" fill="none" opacity=".55"/>`;
    return s;
  };
  const anemone = (c, x, y, col, tip, n = 15, len = 40) => {
    const r = c.r; let t = "";
    for (let i = 0; i < n; i++) {
      const dx = (i / (n - 1) - .5) * 40, l = len * (.7 + r() * .5), lean = (i / (n - 1) - .5) * 50 + (r() - .5) * 14;
      t += `<g class="sc-sway2" style="animation-duration:${f(2.4 + r() * 2)}s;animation-delay:-${f(r() * 3)}s"><path d="M${f(x + dx)},${y} Q${f(x + dx + lean * .4)},${f(y - l * .55)} ${f(x + dx + lean)},${f(y - l)}" stroke="${col}" stroke-width="4" stroke-linecap="round" fill="none"/><circle cx="${f(x + dx + lean)}" cy="${f(y - l)}" r="3.2" fill="${tip}"/></g>`;
    }
    return `<path d="M${x - 26},${y + 2} Q${x - 20},${y - 14} ${x},${y - 14} Q${x + 20},${y - 14} ${x + 26},${y + 2} Z" fill="${col}"/>${t}`;
  };
  const star = (x, y, R, col) => { let p = []; for (let i = 0; i < 10; i++) { const a = (-90 + i * 36) * Math.PI / 180, rr = i % 2 ? R * .45 : R; p.push(`${f(x + Math.cos(a) * rr)},${f(y + Math.sin(a) * rr)}`); } return `<path d="M${p.join(" L")} Z" fill="${col}" stroke="rgba(0,0,0,.15)" stroke-width="1"/>`; };
  const urchin = (x, y, R, col) => { let s = ""; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; s += `M${f(x + Math.cos(a) * R * .6)},${f(y + Math.sin(a) * R * .6)} L${f(x + Math.cos(a) * R * 1.5)},${f(y + Math.sin(a) * R * 1.5)} `; } return `<path d="${s}" stroke="${col}" stroke-width="2" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="${R}" fill="${col}"/>`; };
  const shell = (x, y, s, col) => { let v = ""; for (let i = 0; i <= 6; i++) { const a = (-165 + i * 25) * Math.PI / 180; v += `M${f(x)},${f(y)} L${f(x + Math.cos(a) * s)},${f(y + Math.sin(a) * s)} `; } return `<path d="M${f(x)},${f(y)} L${f(x - s * .98)},${f(y - s * .26)} Q${f(x)},${f(y - s * 1.3)} ${f(x + s * .98)},${f(y - s * .26)} Z" fill="${col}"/><path d="${v}" stroke="rgba(0,0,0,.2)" stroke-width="1.2" fill="none"/>`; };
  const jelly = (c, x, y, sz, col, glow, delay = 0) => {
    const r = c.r; let t = "";
    for (let i = 0; i < 6; i++) { const tx = x + (i - 2.5) * sz * .3, l = sz * (1.4 + r() * 1.1); t += `<path d="M${f(tx)},${f(y + sz * .1)} q${f((r() - .5) * 16)},${f(l * .4)} 0,${f(l * .6)} t${f((r() - .5) * 10)},${f(l * .45)}" stroke="${col}" stroke-width="2" fill="none" opacity=".7" stroke-linecap="round"/>`; }
    return `<g class="sc-jelly" style="animation-duration:${f(6 + r() * 4)}s;animation-delay:${f(delay)}s"><circle cx="${x}" cy="${f(y - sz * .3)}" r="${f(sz * 2.2)}" fill="${glow}"/>${t}<path d="M${f(x - sz)},${y} Q${f(x - sz)},${f(y - sz * 1.4)} ${x},${f(y - sz * 1.4)} Q${f(x + sz)},${f(y - sz * 1.4)} ${f(x + sz)},${y} Q${f(x + sz * .5)},${f(y + sz * .28)} ${x},${f(y + sz * .1)} Q${f(x - sz * .5)},${f(y + sz * .28)} ${f(x - sz)},${y} Z" fill="${col}" opacity=".62"/><path d="M${f(x - sz * .6)},${f(y - sz * .6)} Q${x},${f(y - sz * 1.1)} ${f(x + sz * .4)},${f(y - sz * .85)}" stroke="#fff" stroke-width="2" fill="none" opacity=".5" stroke-linecap="round"/></g>`;
  };
  const pillar = (c, x, base, w, h, col, hi, o = {}) => {
    const r = c.r; let fl = "";
    for (let i = 1; i < 5; i++) fl += `M${f(x + w * i / 5)},${f(base - h + 14)} L${f(x + w * i / 5)},${base} `;
    const top = o.broken ? `M${x},${f(base - h)} L${f(x + w * .25)},${f(base - h - 12)} L${f(x + w * .5)},${f(base - h + 4)} L${f(x + w * .78)},${f(base - h - 16)} L${f(x + w)},${f(base - h)}` : `M${x - 6},${f(base - h)} L${x + w + 6},${f(base - h)}`;
    return `<path d="M${x},${base} L${x},${f(base - h)} ${top.slice(top.indexOf("L"))} L${x + w},${base} Z" fill="${col}"/>${o.broken ? "" : `<rect x="${x - 6}" y="${f(base - h - 12)}" width="${w + 12}" height="12" fill="${hi}"/><rect x="${x - 4}" y="${base - 8}" width="${w + 8}" height="8" fill="${hi}"/>`}<path d="${fl}" stroke="rgba(255,255,255,.18)" stroke-width="2" fill="none"/><path d="M${f(x + w * .3)},${f(base - h * .6)} l6,12 l-4,10" stroke="rgba(0,0,0,.3)" stroke-width="1.5" fill="none"/>`;
  };

  /* ---------------------------- scenes ---------------------------- */

  /* ===== realism pass: textured rocks, rippled sand, tapered kelp, polyp corals ===== */
  const TEXC = {};
  function mkTex(kind) {                       // tileable noise baked once to a PNG (white = light, black = shade, via alpha)
    if (TEXC[kind] || typeof document === "undefined") return TEXC[kind] || "";
    const N = 192, cv = document.createElement("canvas"); cv.width = cv.height = N;
    const cx = cv.getContext("2d"), im = cx.createImageData(N, N), R = rng(kind === "sand" ? 5 : 9);
    const cfg = kind === "sand" ? [[24, .3], [48, .35], [96, .3], [192, .7]] : [[4, .5], [8, .4], [16, .3], [32, .22], [64, .16]];
    const G = cfg.map(([g, a]) => ({ g, a, v: Array.from({ length: g * g }, R) })), sm = t => t * t * (3 - 2 * t);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let n = 0, tot = 0;
      for (const { g, a, v } of G) {
        const u = x / N * g, w = y / N * g, i = Math.floor(u), j = Math.floor(w), fu = sm(u - i), fw = sm(w - j), at = (p, q) => v[(q % g) * g + (p % g)];
        n += a * ((at(i, j) * (1 - fu) + at(i + 1, j) * fu) * (1 - fw) + (at(i, j + 1) * (1 - fu) + at(i + 1, j + 1) * fu) * fw); tot += a;
      }
      n /= tot; let val = (n - .5) * (kind === "sand" ? 2.2 : 3.2);
      if (kind !== "sand") val -= Math.pow(1 - Math.abs(n - .5) * 2, 14) * .9;      // thin dark cracks
      const o = (y * N + x) * 4, L = val > 0;
      im.data[o] = im.data[o + 1] = im.data[o + 2] = L ? 255 : 0; im.data[o + 3] = Math.min(255, Math.abs(val) * 255 * (kind === "sand" ? (L ? .3 : .45) : (L ? .32 : .8)));
    }
    cx.putImageData(im, 0, 0); return (TEXC[kind] = cv.toDataURL());
  }
  const tp = (c, kind) => {                    // texture pattern fill (one per scene)
    const id = c.p + "tx" + kind; if (!c["t" + kind]) { c["t" + kind] = 1; c.defs.push(`<pattern id="${id}" patternUnits="userSpaceOnUse" width="${kind === "sand" ? 160 : 200}" height="${kind === "sand" ? 160 : 200}"><image href="${mkTex(kind)}" width="${kind === "sand" ? 160 : 200}" height="${kind === "sand" ? 160 : 200}"/></pattern>`); }
    return `url(#${id})`;
  };
  const lit = (c, name, a, b) => { const id = c.p + name; if (!c["l" + name]) { c["l" + name] = 1; c.defs.push(`<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="${a}"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="${b}"/></linearGradient>`); } return `url(#${id})`; };
  const tipUp = (c, nm) => { const id = c.p + nm; if (!c["u" + nm]) { c["u" + nm] = 1; c.defs.push(`<linearGradient id="${id}" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".35"/><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".18"/></linearGradient>`); } return `url(#${id})`; };

  const rock = (c, cx, cy, rx, ry, base, hi) => {
    const r = c.r, d = blob(cx, cy, rx, ry, r, 14, .22), d2 = blob(cx - rx * .15, cy - ry * .3, rx * .62, ry * .45, r, 10, .2);
    let cr = ""; for (let k = 0; k < 3; k++) { let x = cx + (r() - .5) * rx * 1.2, y = cy - ry * (.1 + r() * .5), p = `M${f(x)},${f(y)}`; for (let j = 0; j < 4; j++) { x += (r() - .4) * rx * .25; y += r() * ry * .22; p += ` L${f(x)},${f(y)}`; } cr += `<path d="${p}" stroke="rgba(0,0,0,.32)" stroke-width="1.3" fill="none"/><path d="${p}" transform="translate(1.2,1.4)" stroke="rgba(255,255,255,.13)" stroke-width="1" fill="none"/>`; }
    return `<ellipse cx="${f(cx)}" cy="${f(cy + ry * .8)}" rx="${f(rx * 1.08)}" ry="${f(ry * .2)}" fill="rgba(0,0,0,.28)"/><path d="${d}" fill="${base}"/><path d="${d2}" fill="${hi}" opacity=".38"/><path d="${d}" fill="${tp(c, "stone")}"/><path d="${d}" fill="${lit(c, "rl", .3, .42)}"/>${cr}<path d="${d}" fill="none" stroke="rgba(255,255,255,.13)" stroke-width="1.6"/>`;
  };
  const ridge = (c, y0, amp, fill, o = {}) => {
    const r = c.r, st = o.step || 150, pts = [];
    for (let x = -st; x <= W + st; x += st) pts.push([x, y0 + (r() - .5) * amp]);
    const top = smooth(pts, false), d = `${top} L${W + st},${H + 30} L${-st},${H + 30} Z`, op = o.op ?? 1; let rip = "";
    if (y0 >= 380) for (let i = 0; i < 4; i++) { const y = y0 + amp * .3 + 14 + i * 16 + r() * 6; let p = `M-20,${f(y)}`; for (let x = -20; x < W + 40; x += 110) p += ` q${f(25 + r() * 15)},${f(-4 - r() * 4)} 55,0 t55,0`; rip += `<path d="${p}" stroke="rgba(255,255,255,.16)" stroke-width="2" fill="none"/><path d="${p}" transform="translate(0,3)" stroke="rgba(0,0,0,.16)" stroke-width="2" fill="none"/>`; }
    return `<g${op < 1 ? ` opacity="${op}"` : ""}><path d="${d}" fill="${fill}"/><path d="${d}" fill="${tp(c, "sand")}" opacity=".7"/><path d="${d}" fill="${tipUp(c, "rg")}"/>${rip}<path d="${top}" stroke="rgba(255,255,255,.2)" stroke-width="2" fill="none"/></g>`;
  };
  const kelp = (c, x, base, h, col, o = {}) => {
    const r = c.r, n = 9, amp = o.amp ?? 18, ph = r() * 6, pts = [], w = o.w ?? 7;
    for (let i = 0; i <= n; i++) { const t = i / n; pts.push([x + Math.sin(ph + t * 4.2) * amp * t, base - h * t]); }
    let leaves = "", mid = "", bulbs = "";
    for (let i = 2; i <= n; i++) { const p = pts[i], side = i % 2 ? 1 : -1, ang = side > 0 ? -35 - r() * 20 : -145 + r() * 20, len = (o.leaf ?? 46) * (1 - i / (n * 1.6)), lw = o.leafw ?? 9; leaves += leaf(p[0], p[1], ang, len, lw); mid += leaf(p[0], p[1], ang, len * .92, lw * .22); bulbs += `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${f(w * .6)}"/>`; }
    const st = smooth(pts, false);
    return `<g class="sc-sway" style="animation-duration:${f(4 + r() * 3)}s;animation-delay:-${f(r() * 6)}s"${o.op ? ` opacity="${o.op}"` : ""}><path d="${st}" stroke="${col}" stroke-width="${w}" fill="none" stroke-linecap="round"/><path d="${leaves}" fill="${o.leafCol || col}"/><path d="${leaves}" fill="${tipUp(c, "kl")}"/><path d="${mid}" fill="rgba(255,255,200,.2)"/><path d="${st}" transform="translate(${f(-w * .18)},0)" stroke="rgba(255,255,210,.22)" stroke-width="${f(w * .3)}" fill="none" stroke-linecap="round"/><g fill="rgba(255,240,150,.3)">${bulbs}</g></g>`;
  };
  const branch = (c, x, y, len, col, tip, o = {}) => {
    const r = c.r, D = o.depth || 4, out = Array.from({ length: D + 1 }, () => ""), ends = [];
    const rec = (px, py, ang, l, d) => {
      const nx = px + Math.cos(ang) * l, ny = py + Math.sin(ang) * l; out[d] += `M${f(px)},${f(py)} L${f(nx)},${f(ny)} `;
      if (d >= D) { ends.push([nx, ny]); return; }
      const k = d === 0 ? 2 : 2 + (r() < .45 ? 1 : 0);
      for (let i = 0; i < k; i++) rec(nx, ny, ang + (i - (k - 1) / 2) * (.55 + r() * .3) + (r() - .5) * .25, l * (.68 + r() * .12), d + 1);
    };
    rec(x, y, -Math.PI / 2 + (r() - .5) * .3, len * .42, 0);
    const wd = [10, 7, 5, 3.4, 2.2], W_ = o.w || 1, pass = (st, extra, tr) => out.map((d, i) => `<path d="${d}" stroke="${st(i)}" stroke-width="${f(wd[i] * W_ * extra)}" stroke-linecap="round" fill="none"${tr ? ` transform="${tr}"` : ""}/>`).join("");
    const poly = ends.map(([ex, ey]) => `<circle cx="${f(ex)}" cy="${f(ey)}" r="${f(2.7 * W_)}"/>`).join("");
    return `<g${o.op ? ` opacity="${o.op}"` : ""}>${pass(() => "rgba(0,0,0,.35)", 1.15, "translate(2,2)")}${pass(i => i >= D - 1 ? tip : col, 1)}${pass(() => "rgba(255,255,255,.28)", .3, "translate(-1.2,-1)")}<g fill="${tip}">${poly}</g><g fill="rgba(255,255,255,.75)">${ends.map(([ex, ey]) => `<circle cx="${f(ex - .8)}" cy="${f(ey - .8)}" r="${f(.9 * W_)}"/>`).join("")}</g></g>`;
  };
  const dome = (c, x, y, rx, col, line) => {
    const ry = rx * .7, d = `M${f(x - rx)},${y} A${f(rx)},${f(ry)} 0 0 1 ${f(x + rx)},${y} Z`, id = c.p + "dm" + (c.k++);
    c.defs.push(`<radialGradient id="${id}" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="#fff" stop-opacity=".4"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></radialGradient>`);
    return dome0(c, x, y, rx, col, line) + `<path d="${d}" fill="url(#${id})"/><path d="${d}" fill="${tp(c, "stone")}" opacity=".55"/><ellipse cx="${f(x)}" cy="${y}" rx="${f(rx * 1.05)}" ry="${f(rx * .09)}" fill="rgba(0,0,0,.3)"/>`;
  };


  /* ===== props: sunken objects scattered on the floor, themed per scene ===== */
  const cfg = { props: true };
  const sh = (c, d, fill, tex) => `<path d="${d}" fill="${fill}"/>${tex ? `<path d="${d}" fill="${tp(c, "stone")}" opacity=".6"/>` : ""}<path d="${d}" fill="${lit(c, "rl", .38, .5)}"/>`;
  const PR = {
    amphora: c => sh(c, "M-13,-6 C-27,-12 -27,-36 -12,-44 L-8,-56 L8,-56 L12,-44 C27,-36 27,-12 13,-6 L8,0 L-8,0 Z", "#b5663a", 1) + `<path d="M-23,-30 Q0,-24 23,-30 M-21,-18 Q0,-12 21,-18" stroke="#5a2c18" stroke-width="2.2" fill="none"/><ellipse cx="0" cy="-56" rx="9" ry="3" fill="#6b3a20"/><path d="M-10,-52 Q-30,-52 -22,-36 M10,-52 Q30,-52 22,-36" stroke="#9c552e" stroke-width="4" fill="none"/>`,
    chest: c => `<ellipse cx="0" cy="-26" rx="22" ry="6" fill="#ffd45a" class="sc-pulse"/><circle cx="-8" cy="-27" r="4" fill="#ffe27a"/><circle cx="6" cy="-28" r="3.5" fill="#ffc83a"/>` + sh(c, "M-30,0 L-30,-26 L30,-26 L30,0 Z", "#7a4a26", 1) + `<path d="M-30,-26 L-24,-58 Q0,-66 24,-58 L30,-26 Z" fill="#6a3f20" transform="rotate(-14 -30 -26)"/><path d="M-30,-26 L-24,-58 Q0,-66 24,-58 L30,-26 Z" fill="${lit(c, "rl", .3, .5)}" transform="rotate(-14 -30 -26)"/><path d="M-30,-13 H30 M-14,-26 V0 M14,-26 V0" stroke="#3a3a40" stroke-width="3"/><rect x="-4" y="-22" width="8" height="9" fill="#d9b24a"/>` + [0, 1, 2].map(i => `<circle class="sc-b" cx="${-6 + i * 6}" cy="-30" r="${2 + i * .6}" fill="rgba(255,255,255,.1)" stroke="rgba(255,255,255,.6)" style="--dx:${i * 6 - 6}px;animation-duration:${6 + i * 2}s;animation-delay:-${i * 3}s"/>`).join(""),
    anchor: c => `<g stroke="#4a545c" fill="none" stroke-linecap="round"><path d="M0,-62 V-6 M-15,-50 H15" stroke-width="5"/><circle cx="0" cy="-66" r="5.5" stroke-width="3.5"/><path d="M-24,-20 Q-22,3 0,-3 Q22,3 24,-20" stroke-width="5"/><path d="M-30,-14 L-22,-24 L-17,-14 M30,-14 L22,-24 L17,-14" stroke-width="4"/></g><path d="M-1.5,-62 V-8" stroke="rgba(255,190,120,.35)" stroke-width="1.6"/><path d="M-3,-66 C-10,-40 8,-30 2,-10" stroke="#8a6a3a" stroke-width="2.4" fill="none" opacity=".7"/>`,
    barrel: c => sh(c, "M-18,0 C-25,-14 -25,-36 -18,-50 L18,-50 C25,-36 25,-14 18,0 Z", "#8a5a30", 1) + `<path d="M-9,-50 V0 M0,-50 V0 M9,-50 V0" stroke="rgba(0,0,0,.22)" stroke-width="1.2"/><g stroke="#33353c" stroke-width="3.2" fill="none"><path d="M-23,-12 Q0,-8 23,-12 M-24,-26 Q0,-22 24,-26 M-23,-40 Q0,-36 23,-40"/></g><ellipse cx="0" cy="-50" rx="18" ry="5" fill="#a97a46"/>`,
    crate: c => sh(c, "M-24,0 L-24,-38 L24,-38 L24,0 Z", "#9a7040", 1) + `<path d="M-24,-13 H24 M-24,-26 H24" stroke="rgba(0,0,0,.3)" stroke-width="1.5"/><path d="M-24,-38 L24,0 M-24,0 L24,-38" stroke="#6a4824" stroke-width="3" opacity=".8"/><rect x="-24" y="-38" width="48" height="38" fill="none" stroke="#5a3c1c" stroke-width="3"/>`,
    conch: c => sh(c, "M-28,-3 L-10,-36 C4,-34 22,-26 26,-12 C28,-2 12,3 -28,-3 Z", "#f2c6a4") + `<path d="M-10,-33 L-14,-4 M0,-32 L-3,-1 M10,-29 L8,1 M19,-22 L18,0" stroke="#c98e6a" stroke-width="1.6"/><ellipse cx="18" cy="-8" rx="7" ry="5" fill="#ee8f86" transform="rotate(-20 18 -8)"/>`,
    scallop: c => shell(0, 0, 20, "#f2a6a0") + `<path d="M-20,0 H20" stroke="rgba(0,0,0,.25)" stroke-width="2"/>`,
    sponge: c => sh(c, "M-17,0 C-24,-14 -19,-30 -15,-40 L15,-40 C19,-30 24,-14 17,0 Z", "#c0552f", 1) + `<ellipse cx="0" cy="-40" rx="15" ry="4.5" fill="#4a170c"/><g fill="rgba(60,15,5,.35)">${[[-9, -12], [6, -20], [-4, -28], [11, -9], [-12, -26]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.2"/>`).join("")}</g>`,
    bottle: c => `<path d="M-8,0 C-11,-4 -11,-24 -7,-30 L-4,-46 L4,-46 L7,-30 C11,-24 11,-4 8,0 Z" fill="rgba(90,190,150,.55)" stroke="rgba(190,255,230,.5)"/><path d="M-6,-6 V-24" stroke="rgba(255,255,255,.55)" stroke-width="2" stroke-linecap="round"/><rect x="-3.5" y="-52" width="7" height="7" fill="#a67c4a"/><path d="M-9,-12 H9" stroke="rgba(255,255,255,.2)"/>`,
    driftwood: c => sh(c, "M-44,-2 C-42,-18 -10,-20 22,-15 C40,-12 48,-6 44,0 Z", "#6b5238", 1) + `<path d="M-34,-8 Q-5,-14 34,-6 M-30,-13 Q0,-17 20,-12" stroke="rgba(0,0,0,.28)" stroke-width="1.2" fill="none"/><path d="M-10,-17 L-14,-30 L-8,-30 L-3,-17 Z" fill="#5a4430"/><ellipse cx="14" cy="-9" rx="4" ry="2.6" fill="rgba(0,0,0,.35)"/>`,
    helm: c => `<g transform="translate(0,-26)"><circle r="21" fill="none" stroke="#6b4a28" stroke-width="5"/><circle r="21" fill="none" stroke="rgba(255,220,160,.2)" stroke-width="1.6"/>${[0, 45, 90, 135].map(a => `<path d="M-30,0 H30" stroke="#7a5430" stroke-width="3.5" stroke-linecap="round" transform="rotate(${a})"/>`).join("")}<circle r="6" fill="#b98a3a"/><circle r="2.5" fill="#6b4a28"/></g>`,
    fishbone: c => `<g stroke="#e6e2d0" stroke-width="2.2" fill="none" stroke-linecap="round"><path d="M-30,-8 H26"/>${[-22, -14, -6, 2, 10, 18].map(x => `<path d="M${x},-8 Q${x + 2},-22 ${x + 8},-24 M${x},-8 Q${x + 2},-1 ${x + 6},0"/>`).join("")}<path d="M26,-8 L38,-18 M26,-8 L38,2"/></g><ellipse cx="-36" cy="-9" rx="8" ry="6" fill="#e6e2d0"/><circle cx="-38" cy="-10" r="1.8" fill="#222"/>`,
    column: c => sh(c, "M-15,0 L-13,-60 L-9,-66 L-3,-60 L4,-68 L13,-60 L15,0 Z", "#cbc6b6", 1) + `<path d="M-8,-4 V-58 M0,-4 V-58 M8,-4 V-58" stroke="rgba(0,0,0,.2)" stroke-width="1.6"/>` + sh(c, "M-22,0 L-20,-8 H20 L22,0 Z", "#b9b4a2", 1),
    buoy: c => `<path d="M0,0 Q-10,-20 0,-30 Q8,-40 0,-48" stroke="#7a6a50" stroke-width="2.4" fill="none"/><g class="sc-bob"><ellipse cx="0" cy="-58" rx="13" ry="15" fill="#d8402e"/><path d="M-13,-62 Q0,-56 13,-62 L12,-54 Q0,-48 -12,-54 Z" fill="#f4f1e8"/><ellipse cx="0" cy="-58" rx="13" ry="15" fill="${lit(c, "rl", .4, .5)}"/><circle cx="0" cy="-74" r="3" fill="none" stroke="#444" stroke-width="2"/></g>`,
    helmet: c => `<path d="M-20,0 H20 L18,-10 H-18 Z" fill="#8a6a2e"/>` + sh(c, "M-18,-10 C-24,-24 -14,-40 0,-40 C14,-40 24,-24 18,-10 Z", "#b98a3a") + `<circle cx="0" cy="-24" r="8" fill="#16384a" stroke="#6b4e1c" stroke-width="3"/><path d="M-4,-28 L1,-30" stroke="rgba(255,255,255,.7)" stroke-width="2"/><g fill="#6b4e1c">${[-13, 13].map(x => `<circle cx="${x}" cy="-14" r="1.6"/>`).join("")}</g>`,
    starfish: c => star(-14, -4, 9, "#ff8a4c") + star(8, -3, 11, "#ffb3c6") + star(24, -2, 7, "#f2d36a"),
    urchins: c => urchin(-10, -7, 7, "#3a2a5a") + urchin(9, -5, 5.5, "#5a2a4a"),
    pearl: c => shell(0, 0, 20, "#d9c7b0") + `<circle cx="0" cy="-8" r="5.2" fill="#f4efe6" class="sc-pulse"/><circle cx="-1.6" cy="-9.6" r="1.6" fill="#fff"/>`,
  };
  const prop = (c, n, x, y, s, o = {}) => `<g transform="translate(${f(x)},${f(y)}) rotate(${f(o.rot || 0)}) scale(${f((o.dir || 1) * s)},${f(s)})"><ellipse cx="0" cy="1" rx="26" ry="4.5" fill="rgba(0,0,0,.3)"/>${PR[n](c)}</g>`;
  const SETS = {
    reef: ["scallop", "conch", "amphora", "anchor", "starfish", "sponge", "bottle", "chest", "pearl", "urchins"],
    kelp: ["driftwood", "bottle", "barrel", "scallop", "urchins", "fishbone", "buoy", "starfish", "conch"],
    lagoon: ["conch", "scallop", "chest", "starfish", "driftwood", "sponge", "bottle", "pearl", "buoy"],
    twilight: ["anchor", "helm", "barrel", "crate", "bottle", "fishbone", "amphora", "urchins"],
    wreck: ["crate", "barrel", "chest", "anchor", "helm", "amphora", "bottle", "helmet", "fishbone"],
    ruins: ["amphora", "column", "chest", "amphora", "starfish", "column", "pearl", "bottle", "urchins"],
    ice: ["fishbone", "crate", "bottle", "scallop", "barrel", "anchor", "urchins"],
    abyss: ["fishbone", "anchor", "helmet", "bottle", "crate", "helm", "barrel"],
    volcano: ["fishbone", "amphora", "column", "urchins", "crate", "anchor"],
    classic: ["chest", "scallop", "anchor", "bottle", "driftwood", "buoy", "amphora", "starfish", "helmet", "sponge"],
  };
  const DIM = { twilight: .62, wreck: .78, ruins: .85, abyss: .48, volcano: .65, kelp: .95 };
  function propsLayer(c, id, seed) {
    if (!cfg.props) return "";
    const R = rng((seed || 1) * 13 + 5), set = SETS[id] || SETS.classic, B = DIM[id] ?? 1; let bg = "", fg = "";
    for (let i = 0; i < 8; i++) bg += prop(c, set[(i * 3 + Math.floor(R() * 3)) % set.length], 50 + (i + R() * .7) / 8 * (W - 100), 418 + R() * 30, .48 + R() * .2, { rot: (R() - .5) * 14, dir: R() < .5 ? -1 : 1 });
    for (let i = 0; i < 6; i++) fg += prop(c, set[(i * 2 + 1 + Math.floor(R() * 3)) % set.length], 45 + (i + R() * .7) / 6 * (W - 90), 464 + R() * 16, 1 + R() * .5, { rot: (R() - .5) * 18, dir: R() < .5 ? -1 : 1 });
    return `<g style="filter:brightness(${f(B * .8)}) saturate(.7)" opacity=".85">${bg}</g><g style="filter:brightness(${B})">${fg}</g>`;
  }

  const reg = (id, name, seed, build) => (SCENES[id] = { id, name, seed, build });

  reg("reef", "Coral Reef", 11, c => {
    const r = c.r; let s = bgRect(grad(c, "bg", [[0, "#58d8ca"], [.4, "#26a6b4"], [1, "#0c5a7c"]]));
    s += surface(c, "255,255,255", .3) + rays(c, 6, { op: .34, x0: 380, x1: 860, w: [40, 110], slant: 70, spread: 110 });
    s += `<path d="${blob(150, 10, 330, 130, r, 10, .12)}" fill="#1a7a90" opacity=".75"/><path d="${blob(1090, 0, 360, 130, r, 10, .12)}" fill="#15657e" opacity=".9"/>`;
    s += ridge(c, 300, 50, "#1a7690", { op: .5 });
    s += branch(c, 80, 390, 170, "#1b5470", "#2b6c8a", { op: .7 }) + branch(c, 250, 380, 120, "#1b5470", "#2b6c8a", { op: .6 }) + branch(c, 1010, 370, 150, "#1b5470", "#2b6c8a", { op: .7 });
    s += kelp(c, 30, 440, 300, "#1a4a66", { op: .6 }) + kelp(c, 1170, 440, 280, "#1a4a66", { op: .6 });
    s += school(c, 7, 200, { col: "#1b6280", op: .55, s: .8, dur: 55, spread: 70 }) + school(c, 3, 130, { col: "#ff8a3d", s: 1.3, dur: 48, dir: 1, eye: 1, spread: 26, op: 1 }) + school(c, 1, 250, { col: "#3d4fd0", stripe: "#e8f0ff", s: 2.1, dur: 62, dir: 1, eye: 1, op: 1 });
    s += ridge(c, 395, 40, "#16627c");
    s += rock(c, 190, 425, 210, 85, "#4a6f7a", "#7fa0a4") + rock(c, 350, 440, 120, 50, "#3f6672", "#6f9298") + rock(c, 1010, 425, 230, 90, "#4a6f7a", "#7fa0a4");
    s += branch(c, 190, 360, 130, "#ff8a4c", "#ffc27a") + branch(c, 330, 395, 90, "#ff6f91", "#ffb3c6") + tubes(c, 240, 400, "#a07ae0", "#4a2f80", 4) + fan(c, 930, 375, 55, "#ff7fa0", "#ffd0dc") + branch(c, 1080, 365, 100, "#ff8a4c", "#ffc27a") + dome(c, 1010, 395, 38, "#e8708c", "#ffc0d0");
    s += ridge(c, 455, 25, "#0d4a64");
    s += rock(c, 40, 505, 190, 100, "#0b3a52", "#2a6684") + rock(c, 1150, 505, 220, 90, "#0b3a52", "#2a6684") + rock(c, 600, 520, 300, 60, "#0b3f58", "#24607a");
    s += branch(c, 1070, 455, 190, "#ff7f45", "#ffd08a", { w: 1.15 }) + branch(c, 160, 470, 120, "#ff6f91", "#ffc0d0") + fan(c, 1150, 470, 60, "#c864e0", "#f0c0ff") + dome(c, 90, 465, 44, "#ffb347", "#fff0b0") + anemone(c, 330, 482, "#ff6aa8", "#ffe0ee", 14, 34);
    s += grass(c, 1000, 480, 9, 100, "#7a9a3a") + grass(c, 250, 485, 8, 80, "#6f9038") + kelp(c, 12, 500, 240, "#0f3550", { w: 8, leaf: 50 });
    s += star(560, 488, 14, "#ff8a4c") + star(870, 480, 11, "#ffb3c6");
    return s + bubbles(c, 18) + particles(c, 28) + vignette(c);
  });

  reg("kelp", "Kelp Forest", 22, c => {
    const r = c.r; let s = bgRect(grad(c, "bg", [[0, "#b4eaa0"], [.28, "#5cc09a"], [.7, "#208a88"], [1, "#0a415c"]]));
    s += surface(c, "255,255,220", .32) + rays(c, 8, { col: "255,244,170", op: .42, x0: 60, x1: 1060, w: [50, 130], slant: 90, spread: 130 });
    for (let i = 0; i < 16; i++) s += kelp(c, 40 + i * 76 + r() * 30, 430, 300 + r() * 120, "#1c7a72", { op: .5, w: 5, leaf: 36, leafw: 7, amp: 14 });
    s += school(c, 9, 170, { col: "#d8f0f8", op: .75, s: 1.1, dur: 38, dir: 1, spread: 90 }) + school(c, 6, 260, { col: "#cfe6ee", op: .6, s: .9, dur: 46, dir: -1, spread: 70 });
    for (let i = 0; i < 12; i++) s += kelp(c, 30 + i * 100 + r() * 50, 450, 340 + r() * 100, "#3f9d5c", { op: .85, w: 7, leaf: 48, leafw: 10, amp: 20 });
    s += ridge(c, 455, 30, "#d6c28a") + school(c, 3, 340, { col: "#ff9a2e", s: 1.8, dur: 52, dir: -1, eye: 1, op: 1, spread: 30 });
    s += rock(c, 140, 480, 170, 60, "#6a6a62", "#9a9a8a") + rock(c, 960, 485, 200, 60, "#6a6a62", "#9a9a8a");
    for (let i = 0; i < 7; i++) s += kelp(c, 70 + i * 180 + r() * 60, 500, 380 + r() * 90, i % 2 ? "#8cb33a" : "#b3b83a", { w: 10, leaf: 60, leafw: 13, amp: 26, leafCol: i % 2 ? "#9cc44a" : "#c8c84a" });
    s += urchin(420, 482, 11, "#7a3fa0") + urchin(445, 488, 8, "#7a3fa0") + star(700, 486, 15, "#ff8a4c") + star(1080, 490, 12, "#e85a5a");
    s += grass(c, 560, 495, 9, 70, "#5aa84a");
    return s + bubbles(c, 14) + particles(c, 40, "255,255,220", .5) + vignette(c, .3);
  });

  reg("lagoon", "Tropical Lagoon", 33, c => {
    const r = c.r; let s = bgRect(grad(c, "bg", [[0, "#a6f6ee"], [.32, "#48d4d8"], [1, "#1a8fc8"]]));
    s += `<rect width="${W}" height="${H}" fill="${rgrad(c, "sun", [[0, "#fff", .75], [1, "#fff", 0]], .55)}"/>`;
    s += surface(c, "255,255,255", .5) + rays(c, 9, { op: .38, x0: 80, x1: 1100, w: [60, 150], slant: 60, spread: 160 });
    s += ridge(c, 360, 40, "#3aa8c8", { op: .5 });
    s += school(c, 8, 190, { col: "#2a8cb8", op: .5, s: .9, dur: 50, spread: 80 }) + school(c, 2, 140, { col: "#ffd23a", s: 2.2, dur: 44, dir: 1, eye: 1, op: 1, spread: 20 }) + school(c, 3, 270, { col: "#ff7a2a", stripe: "#fff", s: 1.5, dur: 58, dir: -1, eye: 1, op: 1, spread: 30 });
    s += ridge(c, 440, 24, "#f2dca0") + ridge(c, 470, 20, "#e8cc88");
    let rip = ""; for (let i = 0; i < 6; i++) { let d = `M${-50 + i * 20},${448 + i * 10}`; for (let k = 0; k < 20; k++) d += ` q30,-6 60,0`; rip += `<path d="${d}" stroke="rgba(160,120,60,.22)" stroke-width="2" fill="none"/>`; }
    s += rip;
    for (let i = 0; i < 10; i++) s += `<ellipse class="sc-pulse" cx="${f(60 + r() * 1080)}" cy="${f(455 + r() * 40)}" rx="${f(26 + r() * 40)}" ry="${f(3 + r() * 3)}" fill="#fff" opacity=".28" style="animation-duration:${f(3 + r() * 3)}s;animation-delay:-${f(r() * 5)}s"/>`;
    s += branch(c, 200, 450, 120, "#ff9ab8", "#ffe0ea", { w: .9 }) + branch(c, 940, 455, 130, "#ffc83a", "#fff0a0", { w: .9 }) + branch(c, 1080, 465, 90, "#ff9ab8", "#ffe0ea", { w: .8 });
    s += dome(c, 560, 470, 44, "#ff8a8a", "#ffd0d0") + dome(c, 620, 478, 26, "#ffb347", "#ffe8a0") + fan(c, 760, 470, 44, "#b070e8", "#e8d0ff");
    s += grass(c, 70, 480, 12, 120, "#3fbf6a") + grass(c, 420, 485, 10, 90, "#4fcf7a") + grass(c, 1150, 480, 11, 110, "#3fbf6a");
    s += star(330, 488, 15, "#ff6a3a") + star(880, 490, 13, "#ffa33a") + shell(1000, 490, 16, "#ffd8c0") + shell(490, 492, 12, "#f8e8d0");
    return s + bubbles(c, 14) + particles(c, 24, "255,255,255", .5) + vignette(c, .16);
  });

  reg("twilight", "Twilight Sea", 44, c => {
    const r = c.r; let s = bgRect(grad(c, "bg", [[0, "#ffb870"], [.18, "#ec7a8a"], [.5, "#6a4aa0"], [1, "#0e1f48"]]));
    s += `<rect width="${W}" height="${H}" fill="${rgrad(c, "sun", [[0, "#fff6c8", .95], [.35, "#ffb870", .5], [1, "#ffb870", 0]], .5)}" transform="translate(300,-110)" style="transform-box:view-box"/>`;
    s += surface(c, "255,226,170", .5) + rays(c, 8, { col: "255,190,130", op: .42, x0: 560, x1: 1000, w: [40, 120], slant: -60, spread: 150 });
    s += ridge(c, 330, 60, "#3a2f7a", { op: .6 });
    for (let i = 0; i < 10; i++) s += kelp(c, 40 + i * 125 + r() * 40, 440, 320 + r() * 100, "#1a1a4a", { op: .55, w: 6, leaf: 40, amp: 16 });
    s += school(c, 6, 180, { col: "#2a2060", op: .6, s: 1, dur: 50, spread: 70 }) + school(c, 3, 120, { col: "#ffcf8a", op: .9, s: 1.4, dur: 42, dir: -1, eye: 1, spread: 24 });
    s += ridge(c, 440, 40, "#1c2258") + rock(c, 120, 480, 200, 80, "#12183e", "#3a3a80") + rock(c, 1040, 485, 230, 80, "#12183e", "#3a3a80");
    for (let i = 0; i < 6; i++) s += kelp(c, 60 + i * 210 + r() * 80, 500, 360 + r() * 90, "#0b0f30", { w: 9, leaf: 58, leafw: 12, amp: 24 });
    s += branch(c, 640, 470, 110, "#2a2a70", "#6a5ab0", { op: .9 });
    return s + bubbles(c, 14, 0, W, "255,220,180") + particles(c, 34, "255,220,180", .55) + vignette(c, .4);
  });

  reg("wreck", "Sunken Ship", 55, c => {
    const r = c.r; let s = bgRect(grad(c, "bg", [[0, "#5cb8b0"], [.5, "#2a7f8a"], [1, "#0d374a"]]));
    s += surface(c, "255,255,255", .22) + rays(c, 5, { op: .26, x0: 160, x1: 760, w: [50, 120], slant: 80, spread: 110 });
    s += ridge(c, 320, 50, "#1b6a78", { op: .6 });
    s += school(c, 6, 170, { col: "#1c5a6a", op: .55, s: .9, dur: 55, spread: 70 });
    /* the wreck */
    const hull = `M420,372 L452,306 L900,282 Q985,300 1010,356 L940,410 L470,418 Z`;
    s += `<path d="${hull}" fill="#3b2a22"/><path d="M452,306 L900,282 Q985,300 1010,356" stroke="#2f6b4a" stroke-width="12" fill="none" opacity=".6"/>`;
    for (let i = 0; i < 7; i++) s += `<path d="M${f(440 + i * 12)},${f(380 - i * 11)} Q${f(700)},${f(386 - i * 14)} ${f(980 - i * 4)},${f(372 - i * 11)}" stroke="#241812" stroke-width="2.2" fill="none" opacity=".7"/>`;
    for (let i = 0; i < 9; i++) { const x = 470 + i * 56, top = 300 - (x - 440) * .04 - (i % 3) * 14; s += `<path d="M${x},${f(top + 6)} L${x},${f(top - 26 - (i % 2) * 18)}" stroke="#2b1e18" stroke-width="9" stroke-linecap="round"/>`; }
    for (let i = 0; i < 4; i++) s += `<circle cx="${f(560 + i * 90)}" cy="${f(350 - i * 3)}" r="12" fill="#10242c" stroke="#b08a4a" stroke-width="4"/><circle cx="${f(560 + i * 90)}" cy="${f(350 - i * 3)}" r="6" fill="#4ad0d0" opacity=".25" class="sc-pulse"/>`;
    s += `<path d="M660,296 L588,70 L606,66 L684,292 Z" fill="#33231c"/><path d="M552,150 L650,132 L652,146 L554,166 Z" fill="#33231c"/>`;
    s += `<g class="sc-sway2" style="animation-duration:6s;transform-origin:50% 0%"><path d="M562,160 Q590,200 570,250 Q600,230 612,276 L640,150 Z" fill="#c9b894" opacity=".55"/></g>`;
    s += kelp(c, 700, 296, 70, "#2f6b4a", { w: 5, leaf: 24, amp: 8 }) + kelp(c, 900, 284, 60, "#2f6b4a", { w: 5, leaf: 24, amp: 8 });
    /* fog */
    s += `<g class="sc-fog"><rect x="-100" y="300" width="1400" height="120" fill="${grad(c, "fog", [[0, "#cfeeee", 0], [.5, "#cfeeee", .22], [1, "#cfeeee", 0]])}"/></g>`;
    s += ridge(c, 440, 26, "#b8a67a") + ridge(c, 472, 20, "#a39266");
    s += rock(c, 160, 480, 190, 70, "#4a5a5a", "#7a8a88") + rock(c, 1080, 490, 190, 60, "#4a5a5a", "#7a8a88");
    s += `<rect x="260" y="440" width="44" height="52" rx="8" fill="#6a4a2a"/><path d="M260,455 H304 M260,478 H304" stroke="#3a2a18" stroke-width="4"/><rect x="310" y="452" width="40" height="40" rx="7" fill="#5a3e22"/><path d="M310,466 H350" stroke="#3a2a18" stroke-width="4"/>`;
    s += `<path d="M120,430 L120,470 M96,444 H144 M96,470 Q120,492 144,470" stroke="#5a4a3a" stroke-width="7" fill="none" stroke-linecap="round"/>`;
    s += `<rect x="780" y="458" width="70" height="40" rx="6" fill="#6a4020"/><path d="M780,470 H850" stroke="#b08a2a" stroke-width="4"/><circle class="sc-pulse" cx="815" cy="458" r="46" fill="${rgrad(c, "gold", [[0, "#ffe27a", .75], [1, "#ffe27a", 0]])}"/><rect x="772" y="446" width="86" height="18" rx="9" fill="#7a4a24"/>`;
    s += grass(c, 520, 490, 8, 70, "#3f8a56") + grass(c, 980, 495, 9, 80, "#3f8a56");
    return s + bubbles(c, 14) + particles(c, 30, "230,255,250", .45) + vignette(c, .4);
  });

  reg("ruins", "Lost Ruins", 66, c => {
    const r = c.r; let s = bgRect(grad(c, "bg", [[0, "#4cc0cc"], [.45, "#217ca4"], [1, "#0b3558"]]));
    s += surface(c, "255,240,190", .3) + rays(c, 7, { col: "255,230,150", op: .34, x0: 220, x1: 920, w: [50, 120], slant: 60, spread: 130 });
    s += ridge(c, 330, 40, "#1d6c92", { op: .55 });
    for (let i = 0; i < 5; i++) s += pillar(c, 80 + i * 240, 400, 32, 150 + (i % 2) * 40, "#2a7a9a", "#3a8aaa", { broken: i % 2 === 1 });
    s += school(c, 7, 190, { col: "#1f6a90", op: .55, s: .9, dur: 52, spread: 70 }) + school(c, 4, 250, { col: "#ffd25a", s: 1.4, dur: 44, dir: 1, eye: 1, op: .95, spread: 30 });
    /* arch */
    s += pillar(c, 420, 440, 56, 250, "#7f9aa6", "#a4bbc4") + pillar(c, 724, 440, 56, 250, "#7f9aa6", "#a4bbc4");
    s += `<path d="M400,200 Q600,70 800,200 L800,226 Q600,110 400,226 Z" fill="#8ea8b2"/><path d="M400,226 Q600,110 800,226" stroke="rgba(0,0,0,.25)" stroke-width="3" fill="none"/>`;
    s += `<rect width="${W}" height="${H}" fill="${rgrad(c, "glow", [[0, "#ffe9a0", .35], [1, "#ffe9a0", 0]], .35)}" transform="translate(360,60)" style="transform-box:view-box"/>`;
    s += ridge(c, 448, 20, "#5f7e8c") + ridge(c, 478, 16, "#4a6a78");
    let tiles = ""; for (let i = 0; i < 9; i++) tiles += `M${-50 + i * 160},500 L${300 + i * 70},448 `; s += `<path d="${tiles}" stroke="rgba(0,0,0,.22)" stroke-width="2" fill="none"/>`;
    s += `<g class="sc-pulse"><ellipse cx="600" cy="462" rx="120" ry="30" fill="none" stroke="#7affea" stroke-width="3" opacity=".75"/><ellipse cx="600" cy="462" rx="78" ry="19" fill="none" stroke="#ffe27a" stroke-width="2.4" opacity=".85"/><path d="M600,434 L600,490 M522,462 L678,462 M546,445 L654,479 M654,445 L546,479" stroke="#7affea" stroke-width="2" opacity=".55"/></g>`;
    s += pillar(c, 150, 478, 46, 120, "#8ea8b2", "#a4bbc4", { broken: true }) + pillar(c, 980, 484, 50, 96, "#8ea8b2", "#a4bbc4", { broken: true });
    s += rock(c, 90, 495, 150, 50, "#4a6a78", "#7a9aa8") + rock(c, 1130, 495, 170, 50, "#4a6a78", "#7a9aa8");
    s += kelp(c, 438, 380, 150, "#2f8a56", { w: 5, leaf: 28, amp: 12 }) + kelp(c, 750, 400, 160, "#2f8a56", { w: 5, leaf: 28, amp: 12 }) + grass(c, 300, 490, 9, 80, "#3fa066") + grass(c, 880, 492, 10, 90, "#3fa066");
    s += `<path d="M164,420 q10,20 -6,34 M178,424 q8,18 -4,30" stroke="#2f8a56" stroke-width="4" fill="none"/>`;
    return s + bubbles(c, 12) + particles(c, 30, "255,240,190", .5) + vignette(c, .36);
  });

  reg("ice", "Ice Cavern", 77, c => {
    const r = c.r; let s = bgRect(grad(c, "bg", [[0, "#d6f8ff"], [.35, "#7fd0f2"], [1, "#1e5ea8"]]));
    s += `<path class="sc-pulse" d="M-20,120 Q300,40 600,110 T1220,90 L1220,190 Q900,230 600,170 T-20,200 Z" fill="${grad(c, "au1", [[0, "#7affc8", .0], [.5, "#7affc8", .4], [1, "#7affc8", 0]], true)}" style="animation-duration:8s"/><path class="sc-pulse" d="M-20,170 Q260,110 560,170 T1220,140 L1220,230 Q900,270 560,220 T-20,250 Z" fill="${grad(c, "au2", [[0, "#c88aff", 0], [.5, "#c88aff", .32], [1, "#c88aff", 0]], true)}" style="animation-duration:11s;animation-delay:-3s"/>`;
    s += rays(c, 6, { col: "220,250,255", op: .3, x0: 140, x1: 1000, w: [50, 120], slant: 50, spread: 120 });
    /* ice ceiling with icicles: a darker back layer and a bright front layer */
    const ceiling = (len, lo, hi) => { let d = "M-20,0 L-20,60", x = -20; while (x < W + 60) { const w = 36 + r() * 60, tip = lo + r() * (hi - lo); d += ` L${f(x + w * .35)},${f(46 + r() * 26)} L${f(x + w * .62)},${f(tip * len)} L${f(x + w)},${f(46 + r() * 26)}`; x += w; } return d + ` L${W + 60},0 Z`; };
    const back = ceiling(1, 90, 250), front = ceiling(1, 50, 170);
    s += `<path d="${back}" fill="#8fd4ee"/><path d="${back}" fill="${grad(c, "icb", [[0, "#5ab8e0", .0], [1, "#2a86c4", .6]])}"/>`;
    s += `<path d="${front}" fill="#eafcff"/><path d="${front}" fill="${grad(c, "icg", [[0, "#9fe0f5", .0], [1, "#3aa8d8", .5]])}"/><path d="${front}" fill="none" stroke="#fff" stroke-width="3" opacity=".7"/>`;
    s += school(c, 7, 230, { col: "#b8e6ff", op: .6, s: 1, dur: 50, spread: 70 }) + school(c, 3, 300, { col: "#e8fbff", s: 1.5, dur: 44, dir: -1, eye: 1, op: .9, spread: 30 });
    for (let i = 0; i < 5; i++) s += `<path d="${blob(120 + i * 250 + r() * 60, 150 + r() * 160, 26 + r() * 26, 16 + r() * 14, r, 7, .25)}" fill="#e6fbff" opacity=".35"/>`;
    s += ridge(c, 440, 34, "#4a86b8") + rock(c, 130, 485, 190, 70, "#3a6fa0", "#7ab0d8") + rock(c, 1040, 488, 220, 70, "#3a6fa0", "#7ab0d8");
    for (let i = 0; i < 4; i++) { const x = 300 + i * 200 + r() * 40, h = 60 + r() * 80; s += `<path d="M${x},490 L${x - 10},${490 - h * .6} L${x + 4},${490 - h} L${x + 20},${490 - h * .55} L${x + 28},490 Z" fill="#7aeaff" opacity=".85"/><path d="M${x + 4},${490 - h} L${x + 8},490 L${x + 20},${490 - h * .55} Z" fill="#fff" opacity=".4"/><circle class="sc-pulse" cx="${x + 10}" cy="${490 - h * .5}" r="${f(26 + h * .2)}" fill="${rgrad(c, "cr" + i, [[0, "#9ff4ff", .5], [1, "#9ff4ff", 0]])}" style="animation-delay:-${f(r() * 3)}s"/>`; }
    s += ridge(c, 480, 16, "#e8f6ff", { step: 90 });
    return s + bubbles(c, 12, 0, W, "220,250,255") + particles(c, 50, "255,255,255", .8) + vignette(c, .22);
  });

  reg("abyss", "Deep Abyss", 88, c => {
    const r = c.r; let s = bgRect(grad(c, "bg", [[0, "#041126"], [.6, "#051532"], [1, "#0a2450"]]));
    s += rays(c, 4, { col: "80,180,255", op: .1, x0: 200, x1: 1000, w: [60, 140], slant: 40, spread: 160 });
    s += ridge(c, 330, 60, "#06122a", { op: .9 });
    s += jelly(c, 230, 220, 34, "#37d6ff", rgrad(c, "j1", [[0, "#37d6ff", .35], [1, "#37d6ff", 0]]), -1) + jelly(c, 560, 150, 26, "#ff5ad2", rgrad(c, "j2", [[0, "#ff5ad2", .35], [1, "#ff5ad2", 0]]), -3) + jelly(c, 930, 240, 38, "#7a6aff", rgrad(c, "j3", [[0, "#7a6aff", .35], [1, "#7a6aff", 0]]), -2) + jelly(c, 760, 110, 18, "#37ffc8", rgrad(c, "j4", [[0, "#37ffc8", .3], [1, "#37ffc8", 0]]), -5);
    s += school(c, 5, 300, { col: "#1a3a6a", op: .6, s: 1.2, dur: 60, spread: 60 });
    s += `<g class="sc-bob"><path d="M1010,360 q30,-70 80,-50" stroke="#2a4a7a" stroke-width="3" fill="none"/><circle class="sc-pulse" cx="1090" cy="310" r="22" fill="${rgrad(c, "lure", [[0, "#aef", 1], [1, "#37d6ff", 0]])}"/><circle cx="1090" cy="310" r="5" fill="#fff"/></g>`;
    s += ridge(c, 430, 40, "#040c1e") + rock(c, 120, 480, 220, 90, "#030a18", "#10244a") + rock(c, 1060, 485, 240, 90, "#030a18", "#10244a") + rock(c, 600, 515, 320, 60, "#030a18", "#0e2040");
    for (let i = 0; i < 7; i++) { const x = 300 + i * 90 + r() * 30, h = 40 + r() * 60; s += `<path d="M${x},490 q-4,${-h * .5} 2,${-h} q6,${h * .5} 2,${h} Z" fill="#12244a"/><circle class="sc-pulse" cx="${x + 2}" cy="${490 - h}" r="5" fill="#ff5ad2" style="animation-delay:-${f(r() * 3)}s"/><circle class="sc-pulse" cx="${x + 2}" cy="${490 - h}" r="16" fill="${rgrad(c, "tw" + i, [[0, "#ff5ad2", .5], [1, "#ff5ad2", 0]])}" style="animation-delay:-${f(r() * 3)}s"/>`; }
    for (let i = 0; i < 26; i++) s += `<circle class="sc-pulse" cx="${f(r() * W)}" cy="${f(380 + r() * 120)}" r="${f(1.2 + r() * 2)}" fill="#37d6ff" style="animation-duration:${f(2 + r() * 3)}s;animation-delay:-${f(r() * 4)}s"/>`;
    return s + bubbles(c, 10, 0, W, "120,200,255") + particles(c, 60, "150,210,255", .55) + vignette(c, .5);
  });

  reg("volcano", "Volcanic Vents", 99, c => {
    const r = c.r; let s = bgRect(grad(c, "bg", [[0, "#080a16"], [.55, "#1b0c1c"], [1, "#4a1410"]]));
    s += `<rect width="${W}" height="${H}" fill="${rgrad(c, "heat", [[0, "#ff7a1a", .85], [1, "#ff7a1a", 0]], .5)}" transform="translate(0,230)" style="transform-box:view-box"/>`;
    s += ridge(c, 330, 60, "#12081a", { op: .85 });
    s += school(c, 4, 200, { col: "#3a1a2a", op: .7, s: 1.1, dur: 60, spread: 60 });
    const chim = (x, base, w, h) => {
      let sm = ""; for (let i = 0; i < 5; i++) sm += `<ellipse class="sc-smoke" cx="${x + w / 2 + (r() - .5) * 14}" cy="${base - h}" rx="${f(24 + r() * 14)}" ry="${f(18 + r() * 10)}" fill="${i % 2 ? "#5a4a50" : "#3a2a34"}" style="animation-delay:-${f(i * 1.6)}s;animation-duration:${f(7 + r() * 3)}s"/>`;
      return sm + `<path d="M${x},${base} L${x + w * .16},${base - h} L${x + w * .84},${base - h} L${x + w},${base} Z" fill="#14101a"/><path d="M${x + w * .16},${base - h} L${x + w * .84},${base - h}" stroke="#ff7a1a" stroke-width="5" class="sc-pulse"/><circle class="sc-pulse" cx="${x + w / 2}" cy="${base - h}" r="${f(w * .8)}" fill="${rgrad(c, "ch" + x, [[0, "#ff9a3a", .6], [1, "#ff9a3a", 0]])}"/>`;
    };
    s += chim(230, 460, 70, 190) + chim(560, 470, 54, 130) + chim(900, 460, 84, 230);
    s += ridge(c, 450, 30, "#1a1220") + rock(c, 110, 485, 200, 70, "#120c18", "#3a2030") + rock(c, 1090, 490, 220, 70, "#120c18", "#3a2030");
    let cr = ""; for (let i = 0; i < 6; i++) { let d = `M${-20 + i * 210},${492 + (i % 2) * 6}`; for (let k = 0; k < 4; k++) d += ` l${f(30 + r() * 30)},${f((r() - .5) * 20)}`; cr += d + " "; }
    s += `<path d="${cr}" stroke="#ff7a1a" stroke-width="14" fill="none" opacity=".35" stroke-linecap="round"/><path class="sc-pulse" d="${cr}" stroke="#ffd27a" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    for (let i = 0; i < 9; i++) { const x = 120 + i * 120 + r() * 40; s += `<path d="M${x},494 q-3,-26 2,-44" stroke="#e8e0d8" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M${x + 2},452 q2,-10 -1,-16" stroke="#ff3a2a" stroke-width="7" fill="none" stroke-linecap="round"/>`; }
    return s + embers(c, 36) + bubbles(c, 8, 0, W, "255,170,110") + particles(c, 30, "255,170,110", .5) + vignette(c, .5);
  });

  reg("classic", "Classic Tank", 100, c => {
    const r = c.r; let s = bgRect(grad(c, "bg", [[0, "#1b6a93"], [.55, "#0d3b59"], [1, "#072236"]]));
    s += surface(c, "255,255,255", .18) + rays(c, 4, { op: .16, x0: 200, x1: 900, w: [60, 130], slant: 50, spread: 120 });
    s += ridge(c, 462, 14, "#d8c28a") + ridge(c, 484, 10, "#a8935c");
    s += grass(c, 170, 480, 9, 100, "#2f9a6a") + grass(c, 560, 488, 8, 70, "#3fb07a") + grass(c, 1040, 482, 10, 110, "#2f9a6a");
    s += rock(c, 780, 488, 90, 34, "#5a6a72", "#8a9aa2") + rock(c, 330, 492, 70, 26, "#5a6a72", "#8a9aa2");
    return s + bubbles(c, 16) + particles(c, 20, "255,255,255", .4);
  });

  /* ---------------------------- public API ---------------------------- */
  function svg(id) {
    const sc = SCENES[id] || SCENES.classic, c = { p: "sc" + (++uid) + "_", defs: [], r: rng(sc.seed), k: 0 };
    const body = sc.build(c) + propsLayer(c, id, sc.seed);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" role="img" aria-label="${sc.name}"><defs>${c.defs.join("")}</defs>${body}</svg>`;
  }
  function mount(el, id, o = {}) {
    injectCSS();
    let layer = el.querySelector(":scope > .sc-layer");
    if (!layer) { layer = document.createElement("div"); layer.className = "sc-layer"; el.insertBefore(layer, el.firstChild); }
    layer.innerHTML = svg(id);
    layer.classList.toggle("sc-paused", !!o.paused);
    el.dataset.scenery = SCENES[id] ? id : "classic";
    return layer;
  }
  return {
    list: () => Object.values(SCENES).map(({ id, name }) => ({ id, name })),
    register: d => { SCENES[d.id] = { id: d.id, name: d.name, seed: d.seed || 1, build: d.build }; },
    helpers: { smooth, blob, leaf, grad, rgrad, bgRect, ridge, rock, rays, surface, bubbles, particles, school, kelp, grass, branch, fan, tubes, dome, anemone, star, urchin, shell, jelly, pillar, vignette },
    svg, mount, W, H, config: cfg,
  };
})();

export const LOG_SCENERY_EXTRA_CSS = ".logfish svg, .cell svg { filter:url(#rl-fish); }\n/* sunlight caustics on the floor, only in the bright shallow scenes */\n.sc-layer::before { display:none; content:\"\"; position:absolute; top:0; bottom:0; left:0; right:-520px; z-index:1; pointer-events:none;\n  background:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%27%20width%3D%27520%27%20height%3D%27520%27%3E%3Cfilter%20id%3D%27c%27%20x%3D%270%27%20y%3D%270%27%20width%3D%27100%25%27%20height%3D%27100%25%27%3E%3CfeTurbulence%20type%3D%27fractalNoise%27%20baseFrequency%3D%27.011%20.017%27%20numOctaves%3D%273%27%20seed%3D%277%27%20stitchTiles%3D%27stitch%27%2F%3E%3CfeColorMatrix%20values%3D%270%200%200%200%201%200%200%200%200%201%200%200%200%200%201%201%200%200%200%200%27%2F%3E%3CfeComponentTransfer%3E%3CfeFuncA%20type%3D%27table%27%20tableValues%3D%270%200%200%200%200%200%200%20.25%201%20.25%200%200%200%200%200%200%200%27%2F%3E%3C%2FfeComponentTransfer%3E%3CfeGaussianBlur%20stdDeviation%3D%27.7%27%2F%3E%3C%2Ffilter%3E%3Crect%20width%3D%27520%27%20height%3D%27520%27%20filter%3D%27url%28%23c%29%27%2F%3E%3C%2Fsvg%3E\") 0 0/520px 520px; mix-blend-mode:soft-light; opacity:.8;\n  -webkit-mask-image:linear-gradient(transparent 50%,#000 100%); mask-image:linear-gradient(transparent 50%,#000 100%); animation:rl-caustic 22s linear infinite; }\n[data-scenery=\"reef\"] > .sc-layer::before, [data-scenery=\"lagoon\"] > .sc-layer::before, [data-scenery=\"kelp\"] > .sc-layer::before, [data-scenery=\"classic\"] > .sc-layer::before { display:block; }\n.thumb .sc-layer::before { animation:none; }\n@keyframes rl-caustic { to { transform:translateX(-520px); } }\n@media (prefers-reduced-motion:reduce) { .sc-layer::before { animation:none; } }";
export const LOG_SCENERY_FILTER_SVG = "<svg width=\"0\" height=\"0\" style=\"position:absolute\" aria-hidden=\"true\"><defs>\n<filter id=\"rl-fish\" x=\"-20%\" y=\"-20%\" width=\"140%\" height=\"140%\" color-interpolation-filters=\"sRGB\">\n <feGaussianBlur in=\"SourceAlpha\" stdDeviation=\"3\" result=\"b\"/>\n <feDiffuseLighting in=\"b\" surfaceScale=\"5\" diffuseConstant=\"1.25\" lighting-color=\"#fff\" result=\"d\"><feDistantLight azimuth=\"270\" elevation=\"55\"/></feDiffuseLighting>\n <feComposite in=\"SourceGraphic\" in2=\"d\" operator=\"arithmetic\" k1=\"1\" k2=\"0\" k3=\"0\" k4=\"0\" result=\"lit\"/>\n <feSpecularLighting in=\"b\" surfaceScale=\"6\" specularConstant=\".8\" specularExponent=\"24\" lighting-color=\"#eaffff\" result=\"sp\"><feDistantLight azimuth=\"270\" elevation=\"50\"/></feSpecularLighting>\n <feComposite in=\"sp\" in2=\"SourceAlpha\" operator=\"in\" result=\"sp2\"/>\n <feComposite in=\"lit\" in2=\"sp2\" operator=\"arithmetic\" k1=\"0\" k2=\"1\" k3=\".5\" k4=\"0\"/>\n</filter></defs></svg>";

export default LogScenery;
export { LogScenery };
