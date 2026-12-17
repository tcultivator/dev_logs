/* eslint-disable */
// @ts-nocheck
/* Ported from logfish_collection_realistic.html (realistic fish lines) */

export function eye(id, cx, cy, r, lid, iris = "#111", pupil = null) {
  const x = Number(cx);
  const y = Number(cy);
  const rad = Number(r);
  const cross = Math.max(1.8, rad * 0.28).toFixed(1);
  // Tank-scale eyes are tiny in viewBox units — tears need a hard floor so they read.
  const drop = (ox, oy, s, cls) => {
    const w = Math.max(7.5, rad * 1.05) * s;
    const h = Math.max(14, rad * 2.1) * s;
    const px = x + ox;
    const py = y + oy;
    return `<g class="lf-tear ${cls}">
      <path d="M${px.toFixed(1)},${py.toFixed(1)}
        C${(px - w).toFixed(1)},${(py + h * 0.32).toFixed(1)} ${(px - w * 0.75).toFixed(1)},${(py + h * 0.78).toFixed(1)} ${px.toFixed(1)},${(py + h).toFixed(1)}
        C${(px + w * 0.75).toFixed(1)},${(py + h * 0.78).toFixed(1)} ${(px + w).toFixed(1)},${(py + h * 0.32).toFixed(1)} ${px.toFixed(1)},${py.toFixed(1)} Z"
        fill="url(#${id}-tear)" stroke="#ffffff" stroke-width="1.35"/>
      <ellipse cx="${px.toFixed(1)}" cy="${(py + h * 0.22).toFixed(1)}" rx="${(w * 0.28).toFixed(1)}" ry="${(h * 0.12).toFixed(1)}" fill="#fff" opacity="0.85"/>
    </g>`;
  };
  const poolW = Math.max(9, rad * 1.35);
  const poolY = y + rad * 0.72;
  const vx = x - rad * 0.15;
  const vy = y - rad * 1.35;
  const sw = Math.max(2.4, rad * 0.32).toFixed(1);
  const brow = Math.max(2.6, rad * 0.38).toFixed(1);
  return `<circle cx="${x}" cy="${y}" r="${rad}" fill="url(#${id}-eye)" stroke="rgba(0,0,0,.4)" stroke-width="1.4"/>
      <circle cx="${x + rad * 0.25}" cy="${y}" r="${rad * 0.58}" fill="${iris}"/>
      ${pupil ? `<circle cx="${x + rad * 0.3}" cy="${y}" r="${rad * 0.3}" fill="${pupil}"/>` : ""}
      <circle cx="${x + rad * 0.5}" cy="${y - rad * 0.32}" r="${rad * 0.22}" fill="#fff"/>
      <circle class="lf-eyelid" cx="${x}" cy="${y}" r="${rad}" fill="${lid}"/>
      <circle class="lf-eye-wet" cx="${x}" cy="${y}" r="${(rad * 1.12).toFixed(2)}" fill="none" stroke="#7fd4ff" stroke-width="${Math.max(2.2, rad * 0.28).toFixed(1)}" opacity="0"/>
      <circle class="lf-eye-rage" cx="${x}" cy="${y}" r="${(rad * 1.14).toFixed(2)}" fill="none" stroke="#ff3b4a" stroke-width="${Math.max(2.4, rad * 0.34).toFixed(1)}" opacity="0"/>
      <path class="lf-eye-pool" d="M${(x - poolW).toFixed(1)},${poolY.toFixed(1)}
        Q${x.toFixed(1)},${(poolY + Math.max(5, rad * 0.85)).toFixed(1)} ${(x + poolW).toFixed(1)},${poolY.toFixed(1)}
        Q${x.toFixed(1)},${(poolY + Math.max(2.2, rad * 0.35)).toFixed(1)} ${(x - poolW).toFixed(1)},${poolY.toFixed(1)} Z"
        fill="#9adcff" opacity="0"/>
      <g class="lf-tears" aria-hidden="true">
        ${drop(rad * 0.08, rad * 0.35, 1, "lf-tear--a")}
        ${drop(rad * 0.55, rad * 0.7, 0.88, "lf-tear--b")}
        ${drop(-rad * 0.22, rad * 1.05, 0.78, "lf-tear--c")}
        ${drop(rad * 0.28, rad * 1.45, 0.62, "lf-tear--d")}
      </g>
      <g class="lf-anger" aria-hidden="true">
        <path class="lf-brow" d="M${(x - rad * 1.15).toFixed(1)},${(y - rad * 1.05).toFixed(1)} Q${(x - rad * 0.15).toFixed(1)},${(y - rad * 1.55).toFixed(1)} ${(x + rad * 0.95).toFixed(1)},${(y - rad * 0.7).toFixed(1)}"
          fill="none" stroke="#1a0a0a" stroke-width="${brow}" stroke-linecap="round"/>
        <g class="lf-vein-burst">
          <path d="M${vx.toFixed(1)},${vy.toFixed(1)}
            C${(vx - rad * 0.2).toFixed(1)},${(vy + rad * 0.7).toFixed(1)} ${(vx - rad * 0.85).toFixed(1)},${(vy + rad * 1.05).toFixed(1)} ${(vx - rad * 1.45).toFixed(1)},${(vy + rad * 1.15).toFixed(1)}
            C${(vx - rad * 0.55).toFixed(1)},${(vy + rad * 1.35).toFixed(1)} ${(vx - rad * 0.05).toFixed(1)},${(vy + rad * 1.7).toFixed(1)} ${vx.toFixed(1)},${(vy + rad * 2.35).toFixed(1)}
            C${(vx + rad * 0.15).toFixed(1)},${(vy + rad * 1.7).toFixed(1)} ${(vx + rad * 0.75).toFixed(1)},${(vy + rad * 1.25).toFixed(1)} ${(vx + rad * 1.35).toFixed(1)},${(vy + rad * 1.05).toFixed(1)}
            C${(vx + rad * 0.55).toFixed(1)},${(vy + rad * 0.95).toFixed(1)} ${(vx + rad * 0.2).toFixed(1)},${(vy + rad * 0.55).toFixed(1)} ${vx.toFixed(1)},${vy.toFixed(1)} Z"
            fill="#ff2d55"/>
          <path d="M${(vx - rad * 0.55).toFixed(1)},${(vy + rad * 0.85).toFixed(1)} Q${(vx - rad * 0.95).toFixed(1)},${(vy + rad * 1.45).toFixed(1)} ${(vx - rad * 1.35).toFixed(1)},${(vy + rad * 1.95).toFixed(1)}
            M${(vx + rad * 0.35).toFixed(1)},${(vy + rad * 0.75).toFixed(1)} Q${(vx + rad * 0.85).toFixed(1)},${(vy + rad * 1.35).toFixed(1)} ${(vx + rad * 1.15).toFixed(1)},${(vy + rad * 1.9).toFixed(1)}
            M${vx.toFixed(1)},${(vy + rad * 0.55).toFixed(1)} L${vx.toFixed(1)},${(vy + rad * 1.85).toFixed(1)}"
            fill="none" stroke="#ff8fa3" stroke-width="${sw}" stroke-linecap="round"/>
        </g>
      </g>
      <g class="lf-xeye">
        <circle cx="${x}" cy="${y}" r="${(rad * 1.02).toFixed(2)}" fill="#cfd6dd" stroke="rgba(0,0,0,.45)" stroke-width="1.4"/>
        <path d="M${(x - rad * 0.55).toFixed(1)},${(y - rad * 0.55).toFixed(1)} L${(x + rad * 0.55).toFixed(1)},${(y + rad * 0.55).toFixed(1)} M${(x + rad * 0.55).toFixed(1)},${(y - rad * 0.55).toFixed(1)} L${(x - rad * 0.55).toFixed(1)},${(y + rad * 0.55).toFixed(1)}" stroke="#1a1a1a" stroke-width="${cross}" stroke-linecap="round"/>
      </g>`;
}

const _LINES = {};
const LogFish = {
  LINES: _LINES,
  register(def) {
    _LINES[def.id] = def;
    return def;
  },
};

function lfRibbon(segs, wf, N = 60) {
  const pt = typeof segs === "function" ? segs : u => {
    const k = Math.min(segs.length - 1, Math.floor(u * segs.length)), t = u * segs.length - k, m = 1 - t, [a, b, c, d] = segs[k];
    return [m*m*m*a[0] + 3*m*m*t*b[0] + 3*m*t*t*c[0] + t*t*t*d[0], m*m*m*a[1] + 3*m*m*t*b[1] + 3*m*t*t*c[1] + t*t*t*d[1]];
  };
  const L = [], R = [], C = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N, p = pt(u), q = pt(Math.min(1, u + .01)), o = pt(Math.max(0, u - .01));
    const dx = q[0] - o[0], dy = q[1] - o[1], m = Math.hypot(dx, dy) || 1, nx = -dy / m, ny = dx / m, w = wf(u) / 2;
    L.push([p[0] + nx * w, p[1] + ny * w]); R.push([p[0] - nx * w, p[1] - ny * w]); C.push(p);
  }
  const poly = [...L, ...R.reverse()];
  return { d: "M" + poly.map(p => p[0].toFixed(1) + "," + p[1].toFixed(1)).join(" L") + " Z", pt };
}
/* helper: leaf / flame shaped feather from (ox,oy) at angle (deg) */
function lfFeather(ox, oy, ang, len, w) {
  const a = ang * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), tx = ox + ca * len, ty = oy + sa * len, mx = ox + ca * len * .5, my = oy + sa * len * .5, px = -sa * w, py = ca * w, f = v => v.toFixed(1);
  return `M${f(ox + px * .5)},${f(oy + py * .5)} Q${f(mx + px * 1.6)},${f(my + py * 1.6)} ${f(tx)},${f(ty)} Q${f(mx - px * 1.6)},${f(my - py * 1.6)} ${f(ox - px * .5)},${f(oy - py * .5)} Z`;
}
function lfStar(x, y, r) { return `M${x},${y - r} L${x + r * .3},${y - r * .3} L${x + r},${y} L${x + r * .3},${y + r * .3} L${x},${y + r} L${x - r * .3},${y + r * .3} L${x - r},${y} L${x - r * .3},${y - r * .3} Z`; }

/* SMIL helper: animate a path's "d" through the given frames (looping) */
function lfSmilD(vals, dur) { return `<animate attributeName="d" dur="${dur}s" repeatCount="indefinite" values="${[...vals, vals[0]].join(";")}"/>`; }
/* SMIL helper: make a part follow a point of an undulating body (moves + turns with the body at u).
   Returns the point/angle at phase 0 (to place the part) and the <animateTransform>s that move it. */
function lfFollow(ptFn, u, dur, K = 8) {
  const ang = ph => { const q = ptFn(Math.min(1, u + .02), ph), o = ptFn(Math.max(0, u - .02), ph); return Math.atan2(q[1] - o[1], q[0] - o[0]) * 180 / Math.PI; };
  const P0 = ptFn(u, 0), a0 = ang(0), tr = [], rot = [];
  for (let k = 0; k <= K; k++) {
    const ph = 2 * Math.PI * (k % K) / K, p = ptFn(u, ph);
    tr.push(`${(p[0] - P0[0]).toFixed(1)},${(p[1] - P0[1]).toFixed(1)}`);
    rot.push(`${(ang(ph) - a0).toFixed(1)} ${P0[0].toFixed(1)} ${P0[1].toFixed(1)}`);
  }
  return { x: P0[0].toFixed(1), y: P0[1].toFixed(1), a0: a0.toFixed(1),
    anim: `<animateTransform attributeName="transform" type="translate" dur="${dur}s" repeatCount="indefinite" values="${tr.join(";")}"/>` +
          `<animateTransform attributeName="transform" type="rotate" additive="sum" dur="${dur}s" repeatCount="indefinite" values="${rot.join(";")}"/>` };
}

LogFish.register({
  id: "classic", name: "Classic Line",
  tiers: [
    /* ---------------- TIER 1: GUPPY ---------------- */
    { name: "Guppy", color: "#ff9a3c", palette: { body: ["#ffc067", "#ff7a1a"], belly: "#ffe9c2", fin: "#37c8ff", accent: "#ff4fa3" },
      draw({ id, lit, c, eye }) {
        const L = 46 + lit * 13, x0 = 80, B = `M80,100 C98,74 168,68 224,92 C236,97 236,103 224,108 C168,132 98,126 80,100 Z`;
        let tailSpots = "", bodySpots = "";
        if (lit >= 2) for (let i = 0; i < lit - 1; i++) tailSpots += `<circle cx="${(x0 - L * (0.35 + i * 0.12)).toFixed(1)}" cy="${(100 + (i % 2 ? 1 : -1) * L * 0.2).toFixed(1)}" r="${3 + (i % 2)}" fill="${c.accent}" opacity=".8"/>`;
        for (let i = 0; i < lit * 2; i++) bodySpots += `<circle cx="${110 + i * 9}" cy="${96 + Math.sin(i * 1.7) * 9}" r="${2 + (i % 3) * 0.6}" fill="#7a2d00" opacity=".28"/>`;
        const dH = 20 + lit * 5;
        return `
<defs><clipPath id="${id}-clip"><path d="${B}"/></clipPath></defs>
<g class="lf-bob">
  <g class="lf-tail">
    <path d="M${x0},100 C${x0 - L * .3},${100 - L * .15} ${x0 - L * .85},${100 - L * .95} ${x0 - L},${100 - L * .6} C${x0 - L * .72},${100 - L * .2} ${x0 - L * .72},${100 + L * .2} ${x0 - L},${100 + L * .6} C${x0 - L * .85},${100 + L * .95} ${x0 - L * .3},${100 + L * .15} ${x0},100 Z" fill="url(#${id}-fin)"/>
    <path d="M${x0 - 4},100 L${x0 - L * .9},${100 - L * .5} M${x0 - 4},100 L${x0 - L * .95},100 M${x0 - 4},100 L${x0 - L * .9},${100 + L * .5}" stroke="#fff" stroke-width="1.2" opacity=".4" fill="none"/>
    ${tailSpots}
  </g>
  <g class="lf-dorsal"><path d="M128,77 C134,${77 - dH} 158,${77 - dH - 6} 176,73 Z" fill="url(#${id}-fin)"/></g>
  <path d="${B}" fill="url(#${id}-body)"/>
  <g clip-path="url(#${id}-clip)">
    <path d="M80,108 C130,128 200,126 240,106 L240,140 L80,140 Z" fill="${c.belly}" opacity=".8"/>
    ${bodySpots}
    <path d="M100,86 C140,72 190,74 220,90" stroke="#fff" stroke-width="4" fill="none" opacity=".25" stroke-linecap="round"/>
  </g>
  <path d="${B}" fill="none" stroke="rgba(0,0,0,.25)" stroke-width="1.4"/>
  <path d="M196,84 C190,96 190,106 196,116" stroke="rgba(0,0,0,.3)" stroke-width="2" fill="none" stroke-linecap="round"/>
  <path d="M233,100 q-4,3 -8,1" stroke="rgba(0,0,0,.45)" stroke-width="1.8" fill="none" stroke-linecap="round"/>
  <g class="lf-pec"><path d="M176,106 C164,104 156,114 154,126 C166,126 176,118 180,110 Z" fill="${c.fin}" opacity=".9"/></g>
  ${eye(id, 212, 95, 8.5, c.body[1])}
</g>`;
      } },

    /* ---------------- TIER 2: ANGELFISH ---------------- */
    { name: "Angelfish", color: "#7fc8ff", palette: { body: ["#f3f8fc", "#9db8cc"], belly: "#ffffff", fin: "#bfe0f5", accent: "#2b4a66" },
      draw({ id, lit, c, eye }) {
        const B = `M226,100 C214,72 184,52 156,50 C124,52 104,76 98,100 C104,124 124,148 156,150 C184,148 214,128 226,100 Z`;
        const D = 26 + lit * 10, T = 40 + lit * 5;
        const dors = `M128,56 Q112,${56 - D * .8} 98,${56 - D} Q150,${56 - D * .35} 198,64 Z`;
        const anal = `M128,144 Q112,${144 + D * .8} 98,${144 + D} Q150,${144 + D * .35} 198,136 Z`;
        let stripes = "";
        const n = Math.min(4, 1 + lit);
        for (let i = 0; i < n; i++) {
          const x = 176 - i * 28;
          stripes += `<path d="M${x},-10 C${x - 8},50 ${x - 8},150 ${x},210 L${x + 12},210 C${x + 4},150 ${x + 4},50 ${x + 12},-10 Z" fill="${c.accent}" opacity=".55"/>`;
        }
        const fil = 22 + lit * 10;
        return `
<defs><clipPath id="${id}-clip"><path d="${B}"/><path d="${dors}"/><path d="${anal}"/></clipPath></defs>
<g class="lf-bob">
  <g class="lf-tail"><path d="M100,100 C${100 - T * .4},${100 - T * .35} ${100 - T * .8},${100 - T * .6} ${100 - T},${100 - T * .5} C${100 - T * .8},${100 - T * .15} ${100 - T * .8},${100 + T * .15} ${100 - T},${100 + T * .5} C${100 - T * .8},${100 + T * .6} ${100 - T * .4},${100 + T * .35} 100,100 Z" fill="url(#${id}-fin)"/></g>
  <g class="lf-pel"><path d="M188,138 Q184,${150 + fil * .5} 174,${138 + fil}" stroke="${c.fin}" stroke-width="2.8" fill="none" stroke-linecap="round"/>
                    <path d="M176,142 Q172,${152 + fil * .4} 164,${142 + fil * .8}" stroke="${c.fin}" stroke-width="2.2" fill="none" stroke-linecap="round"/></g>
  <g class="lf-dorsal"><path d="${dors}" fill="url(#${id}-fin)"/></g>
  <g class="lf-anal"><path d="${anal}" fill="url(#${id}-fin)"/></g>
  <path d="${B}" fill="url(#${id}-body)"/>
  <g clip-path="url(#${id}-clip)">
    ${stripes}
    <path d="M110,84 C140,58 190,62 214,88" stroke="#fff" stroke-width="5" fill="none" opacity=".35" stroke-linecap="round"/>
  </g>
  <path d="${B}" fill="none" stroke="rgba(0,0,0,.25)" stroke-width="1.4"/>
  <path d="${dors}" fill="none" stroke="rgba(0,0,0,.18)" stroke-width="1.2"/>
  <path d="${anal}" fill="none" stroke="rgba(0,0,0,.18)" stroke-width="1.2"/>
  <path d="M225,100 q-4,3 -9,1" stroke="rgba(0,0,0,.45)" stroke-width="1.8" fill="none" stroke-linecap="round"/>
  <g class="lf-pec"><path d="M184,108 C172,110 164,118 162,128 C174,126 184,120 188,112 Z" fill="${c.fin}" opacity=".9"/></g>
  ${eye(id, 206, 88, 9, c.body[1])}
</g>`;
      } },

    /* ---------------- TIER 3: PUFFERFISH ---------------- */
    { name: "Pufferfish", color: "#ffd24a", palette: { body: ["#ffe27a", "#f2b632"], belly: "#fff6cf", fin: "#f7c948", accent: "#d98c00" },
      draw({ id, lit, c, eye }) {
        const CX = 150, CY = 100, RX = 86, RY = 72, count = lit * 6, len = 9 + lit * 2.4;
        let spikes = "", n = 0;
        for (let i = 0; i < count * 3 && n < count; i++) {
          const th = (i / (count * 3)) * Math.PI * 2;
          const px = CX + RX * Math.cos(th), py = CY + RY * Math.sin(th);
          if (px > 208 && py > 62 && py < 128) continue;
          if (px < 78 && Math.abs(py - CY) < 26) continue;
          if (i % 3) continue;
          let nx = Math.cos(th) / RX, ny = Math.sin(th) / RY; const m = Math.hypot(nx, ny); nx /= m; ny /= m;
          const tx = -ny, ty = nx, w = 4.2;
          spikes += `<path d="M${(px + tx * w - nx * 3).toFixed(1)},${(py + ty * w - ny * 3).toFixed(1)} L${(px + nx * len).toFixed(1)},${(py + ny * len).toFixed(1)} L${(px - tx * w - nx * 3).toFixed(1)},${(py - ty * w - ny * 3).toFixed(1)} Z" fill="${c.accent}"/>`;
          n++;
        }
        let spots = "";
        for (let i = 0; i < lit * 3; i++) {
          const a = i * 2.399, r = 0.25 + ((i * 37) % 60) / 100;
          spots += `<circle cx="${(140 + Math.cos(a) * 62 * r).toFixed(1)}" cy="${(84 + Math.sin(a) * 44 * r).toFixed(1)}" r="${(2.2 + (i % 3)).toFixed(1)}" fill="#000" opacity=".2"/>`;
        }
        const tail = lit >= 3
          ? `<path d="M74,100 C46,66 8,40 -8,48 C6,78 6,122 -8,152 C8,160 46,134 74,100 Z" fill="url(#${id}-fin)"/><path d="M66,100 C40,86 14,66 0,60 M66,100 L4,100 M66,100 C40,114 14,134 0,140" stroke="#fff" stroke-width="1.3" fill="none" opacity=".4"/>`
          : `<path d="M74,100 C58,78 40,68 30,72 C40,90 40,110 30,128 C40,132 58,122 74,100 Z" fill="url(#${id}-fin)"/><path d="M68,100 L36,100 M68,100 C54,90 44,84 36,82 M68,100 C54,110 44,116 36,118" stroke="#fff" stroke-width="1.2" fill="none" opacity=".4"/>`;
        return `
<defs><clipPath id="${id}-clip"><ellipse cx="150" cy="100" rx="86" ry="72"/></clipPath></defs>
<g class="lf-bob">
  <g class="lf-tail">${tail}</g>
  <g class="lf-dorsal"><path d="M118,34 C122,14 142,10 150,22 C140,24 130,28 128,38 Z" fill="url(#${id}-fin)"/></g>
  <g class="lf-anal"><path d="M118,166 C122,186 142,190 150,178 C140,176 130,172 128,162 Z" fill="url(#${id}-fin)"/></g>
  <g class="lf-breathe">
    ${spikes}
    <ellipse cx="150" cy="100" rx="86" ry="72" fill="url(#${id}-body)"/>
    <g clip-path="url(#${id}-clip)">
      <path d="M60,118 C110,150 200,150 240,112 L240,180 L60,180 Z" fill="${c.belly}" opacity=".85"/>
      ${spots}
      <path d="M92,66 C130,38 190,40 226,66" stroke="#fff" stroke-width="6" fill="none" opacity=".2" stroke-linecap="round"/>
    </g>
    <ellipse cx="150" cy="100" rx="86" ry="72" fill="none" stroke="rgba(0,0,0,.25)" stroke-width="1.6"/>
    <ellipse cx="205" cy="112" rx="11" ry="7" fill="#ff7a8a" opacity=".45"/>
    <g class="lf-mouth">
      <ellipse cx="238" cy="106" rx="7" ry="5" fill="#a8434f" stroke="rgba(0,0,0,.4)"/>
      <rect x="233" y="103" width="4" height="6" rx="1" fill="#fff" stroke="rgba(0,0,0,.3)" stroke-width=".6"/>
      <rect x="238" y="103" width="4" height="6" rx="1" fill="#fff" stroke="rgba(0,0,0,.3)" stroke-width=".6"/>
    </g>
    <g class="lf-pecfast"><path d="M172,108 C158,100 146,110 146,124 C160,126 172,120 176,112 Z" fill="${c.fin}" opacity=".95"/></g>
    ${eye(id, 214, 82, 15, c.body[1])}
  </g>
</g>`;
      } },

    /* ---------------- TIER 4: KOI ---------------- */
    { name: "Koi", color: "#ff6a1a", palette: { body: ["#ffffff", "#e8e2d8"], belly: "#ffffff", fin: "#ffd9c0", accent: "#ff6a1a" },
      draw({ id, lit, c, eye }) {
        const B = `M62,100 C90,74 172,68 238,90 C251,95 251,105 238,110 C172,132 90,126 62,100 Z`;
        const T = 58 + lit * 9, x0 = 66, OR = "#ff6a1a", BK = "#1e1e24";
        let patches = "";
        if (lit >= 1) patches += `<ellipse cx="162" cy="84" rx="34" ry="15" transform="rotate(-8 162 84)" fill="${OR}"/>`;
        if (lit >= 2) patches += `<ellipse cx="108" cy="103" rx="24" ry="14" fill="${OR}"/>`;
        if (lit >= 3) patches += `<ellipse cx="192" cy="100" rx="14" ry="9" fill="${BK}"/><ellipse cx="132" cy="90" rx="9" ry="6" fill="${BK}"/>`;
        if (lit >= 4) patches += `<ellipse cx="218" cy="90" rx="19" ry="12" fill="#e02a12"/>`;
        if (lit >= 5) patches += `<path d="M70,100 C110,80 190,76 240,94" stroke="#ffe38a" stroke-width="7" fill="none" opacity=".55"/><circle cx="130" cy="108" r="2.5" fill="#fff6c0"/><circle cx="175" cy="112" r="2" fill="#fff6c0"/><circle cx="95" cy="92" r="2" fill="#fff6c0"/>`;
        let scales = "";
        for (let r = 0; r < 4; r++) for (let k = 0; k < 14; k++) scales += `<path d="M${74 + k * 12 + (r % 2 ? 6 : 0)},${82 + r * 11} q4,5 8,0" fill="none" stroke="#000" stroke-width=".9" opacity=".12"/>`;
        return `
<defs><clipPath id="${id}-clip"><path d="${B}"/></clipPath></defs>
<g class="lf-bob">
  <g class="lf-tail">
    <path d="M${x0},100 C${x0 - T * .3},${100 - T * .2} ${x0 - T * .8},${100 - T * .9} ${x0 - T},${100 - T * .5} C${x0 - T * .8},${100 - T * .2} ${x0 - T * .6},${100 - T * .05} ${x0 - T * .55},100 C${x0 - T * .6},${100 + T * .05} ${x0 - T * .8},${100 + T * .2} ${x0 - T},${100 + T * .5} C${x0 - T * .8},${100 + T * .9} ${x0 - T * .3},${100 + T * .2} ${x0},100 Z" fill="url(#${id}-fin)" opacity=".92"/>
    <path d="M${x0 - 4},100 C${x0 - T * .4},${100 - T * .2} ${x0 - T * .7},${100 - T * .4} ${x0 - T * .9},${100 - T * .45} M${x0 - 4},100 C${x0 - T * .4},${100 + T * .2} ${x0 - T * .7},${100 + T * .4} ${x0 - T * .9},${100 + T * .45}" stroke="#fff" stroke-width="1.2" fill="none" opacity=".5"/>
  </g>
  <g class="lf-dorsal"><path d="M108,79 C132,54 184,56 208,84 Z" fill="url(#${id}-fin)"/></g>
  <path d="${B}" fill="url(#${id}-body)"/>
  <g clip-path="url(#${id}-clip)">
    ${patches}${scales}
    <path d="M62,110 C120,132 200,130 250,108 L250,140 L62,140 Z" fill="#fff" opacity=".35"/>
    <path d="M90,84 C140,70 200,72 232,88" stroke="#fff" stroke-width="4" fill="none" opacity=".35" stroke-linecap="round"/>
  </g>
  <path d="${B}" fill="none" stroke="rgba(0,0,0,.22)" stroke-width="1.4"/>
  <path d="M205,84 C199,96 199,106 205,118" stroke="rgba(0,0,0,.25)" stroke-width="2" fill="none" stroke-linecap="round"/>
  <g class="lf-whisk">
    <path d="M243,102 C252,108 258,106 262,113" stroke="#c9a37a" stroke-width="2" fill="none" stroke-linecap="round"/>
    <path d="M243,98 C252,92 258,94 262,87" stroke="#c9a37a" stroke-width="2" fill="none" stroke-linecap="round"/>
  </g>
  <g class="lf-pec"><path d="M196,108 C178,112 160,130 150,146 C176,142 194,128 202,112 Z" fill="${c.fin}" opacity=".95"/></g>
  ${eye(id, 224, 93, 7.5, c.body[1])}
</g>`;
      } },

    /* ---------------- TIER 5: DRAGONFISH ---------------- */
    { name: "Dragonfish", color: "#2ee6c8", palette: { body: ["#7ff0e0", "#1a9bb8"], belly: "#e8fffb", fin: "#ffd166", accent: "#ffc400" },
      draw({ id, lit, c, eye }) {
        const B = `M56,100 C84,72 172,64 240,88 C254,93 256,104 240,111 C172,138 84,128 56,100 Z`;
        let crest = "", scales = "";
        const nC = 4 + lit * 2;
        for (let i = 0; i < nC; i++) {
          const x = 100 + (i / Math.max(1, nC - 1)) * 100, topY = 84 - 10 * Math.sin(Math.PI * (x - 60) / 190), h = 12 + lit * 2.5 + (i % 2) * 4;
          crest += `<path d="M${x.toFixed(1)},${(topY + 3).toFixed(1)} Q${(x - 4).toFixed(1)},${(topY - h * .6).toFixed(1)} ${(x - 14).toFixed(1)},${(topY - h).toFixed(1)} Q${(x + 2).toFixed(1)},${(topY - h * .4).toFixed(1)} ${(x + 10).toFixed(1)},${(topY + 3).toFixed(1)} Z" fill="${c.fin}"/>`;
        }
        for (let r = 0; r < 6; r++) for (let k = 0; k < 14; k++) scales += `<path d="M${64 + k * 14 + (r % 2 ? 7 : 0)},${72 + r * 11} q5,6 10,0" fill="none" stroke="#fff" stroke-width="1.2" opacity=".35"/>`;
        const hornA = `M206,80 C206,${60 - lit * 2} 216,${44 - lit * 3} 234,${38 - lit * 3} C222,${52 - lit * 2} 220,66 220,82 Z`;
        const hornB = `M192,78 C190,${62 - lit} 198,${52 - lit * 2} 210,${48 - lit * 2} C202,${58 - lit} 202,68 204,80 Z`;
        const branch = lit >= 4 ? `<path d="M222,${58 - lit * 2} L236,${54 - lit * 2}" stroke="#d99a00" stroke-width="3" stroke-linecap="round"/>` : "";
        const halo = lit >= 5
          ? `<g class="lf-crown"><ellipse cx="216" cy="6" rx="27" ry="7" fill="none" stroke="#ffd700" stroke-width="4"/><ellipse cx="216" cy="6" rx="27" ry="7" fill="none" stroke="#fff6a8" stroke-width="1.4"/></g>` : "";
        return `
<ellipse class="lf-aura" cx="150" cy="100" rx="${140 + lit * 3}" ry="100" fill="url(#${id}-aura)" opacity="${0.5 + lit * 0.1}"/>
<defs><clipPath id="${id}-clip"><path d="${B}"/></clipPath></defs>
<g class="lf-bob">
  <g class="lf-tail">
    <path d="M62,100 C36,86 14,70 ${-14 - lit * 5},58 C${-4 - lit * 3},78 20,96 62,100 Z" fill="url(#${id}-fin)"/>
    <path d="M62,100 C36,114 14,130 ${-14 - lit * 5},142 C${-4 - lit * 3},122 20,104 62,100 Z" fill="url(#${id}-fin)"/>
  </g>
  <g class="lf-dorsal">${crest}</g>
  <path d="${B}" fill="url(#${id}-body)"/>
  <g clip-path="url(#${id}-clip)">
    <path d="M56,112 C120,140 200,138 250,110 L250,150 L56,150 Z" fill="${c.belly}" opacity=".85"/>
    ${scales}
    <path d="M80,82 C130,66 200,68 236,88" stroke="#fff" stroke-width="5" fill="none" opacity=".3" stroke-linecap="round"/>
  </g>
  <path d="${B}" fill="none" stroke="rgba(0,0,0,.25)" stroke-width="1.5"/>
  <path d="M208,80 C201,94 201,108 208,120" stroke="rgba(0,0,0,.3)" stroke-width="2.4" fill="none" stroke-linecap="round"/>
  <path d="${hornB}" fill="#e8b84a"/>
  <path d="${hornA}" fill="#ffd166" stroke="#b8860b" stroke-width="1"/>
  ${branch}
  <g class="lf-whisk">
    <path d="M242,102 C264,108 270,124 ${264 + lit * 2},${142 + lit * 4}" stroke="${c.fin}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    <path d="M242,98 C262,90 272,96 ${272 + lit * 2},${112 + lit * 3}" stroke="${c.fin}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
  </g>
  <g class="lf-pec"><path d="M186,110 C170,114 154,130 148,146 C172,142 190,128 196,114 Z" fill="${c.fin}" opacity=".95"/></g>
  ${eye(id, 224, 92, 8.5, c.body[1], "#ffbf00", "#111")}
  ${halo}
</g>`;
      } },
  ],
});

LogFish.register({
  id: "reef", name: "Reef Line",
  tiers: [
    /* ---------------- TIER 1: CLOWNFISH ---------------- */
    { name: "Clownfish", color: "#ff8a2a", palette: { body: ["#ff9a3c", "#ff5a0a"], belly: "#ffd0a0", fin: "#ff7a1a", accent: "#161616" },
      draw({ id, lit, c, eye }) {
        const B = `M70,100 C80,62 170,50 226,86 C240,96 240,104 226,114 C170,150 80,138 70,100 Z`;
        const T = 24 + lit * 5, x0 = 74, dH = 24 + lit * 5;
        const nb = lit >= 4 ? 3 : lit >= 2 ? 2 : 1, bx = [186, 138, 96];
        let bands = "";
        for (let i = 0; i < nb; i++) {
          const x = bx[i];
          bands += `<path d="M${x},30 C${x - 10},70 ${x - 10},130 ${x},170 L${x + 14},170 C${x + 4},130 ${x + 4},70 ${x + 14},30 Z" fill="#fff"/>
                    <path d="M${x},30 C${x - 10},70 ${x - 10},130 ${x},170 M${x + 14},30 C${x + 4},70 ${x + 4},130 ${x + 14},170" stroke="#161616" stroke-width="2.6" fill="none"/>`;
        }
        const aura = lit >= 5 ? `<ellipse class="lf-aura" cx="150" cy="100" rx="130" ry="92" fill="url(#${id}-aura)"/>` : "";
        return `
${aura}
<defs><clipPath id="${id}-clip"><path d="${B}"/></clipPath></defs>
<g class="lf-bob">
  <g class="lf-tail"><path d="M${x0},100 C${x0 - T * .4},${100 - T * .6} ${x0 - T * .9},${100 - T * .7} ${x0 - T},${100 - T * .45} C${x0 - T * .7},${100 - T * .15} ${x0 - T * .7},${100 + T * .15} ${x0 - T},${100 + T * .45} C${x0 - T * .9},${100 + T * .7} ${x0 - T * .4},${100 + T * .6} ${x0},100 Z" fill="url(#${id}-fin)" stroke="#161616" stroke-width="2.4"/></g>
  <g class="lf-dorsal"><path d="M104,72 C110,${72 - dH} 176,${68 - dH} 200,74 Z" fill="url(#${id}-fin)" stroke="#161616" stroke-width="2.4"/></g>
  <g class="lf-anal"><path d="M118,130 C124,${130 + dH * .6} 168,${130 + dH * .6} 182,128 Z" fill="url(#${id}-fin)" stroke="#161616" stroke-width="2.2"/></g>
  <path d="${B}" fill="url(#${id}-body)"/>
  <g clip-path="url(#${id}-clip)">
    <path d="M70,112 C120,150 200,146 240,116 L240,160 L70,160 Z" fill="${c.belly}" opacity=".55"/>
    ${bands}
    <path d="M96,76 C140,58 190,62 220,86" stroke="#fff" stroke-width="5" fill="none" opacity=".28" stroke-linecap="round"/>
  </g>
  <path d="${B}" fill="none" stroke="#161616" stroke-width="2.4"/>
  <path d="M232,102 q-4,3 -9,1" stroke="rgba(0,0,0,.6)" stroke-width="2" fill="none" stroke-linecap="round"/>
  <g class="lf-pec"><path d="M172,108 C158,104 146,114 146,126 C160,128 172,122 176,112 Z" fill="url(#${id}-fin)" stroke="#161616" stroke-width="2"/></g>
  ${eye(id, 214, 92, 8.5, c.body[1])}
</g>`;
      } },

    /* ---------------- TIER 2: BLUE TANG ---------------- */
    { name: "Blue Tang", color: "#4db3ff", palette: { body: ["#4db3ff", "#1a45d0"], belly: "#8fd0ff", fin: "#ffd23f", accent: "#0a1840" },
      draw({ id, lit, c, eye }) {
        const B = `M72,100 C96,52 190,44 232,92 C238,98 238,102 232,108 C190,156 96,148 72,100 Z`;
        const T = 30 + lit * 6, pw = 4 + lit * 1.8, x0 = 76;
        return `
<defs><clipPath id="${id}-clip"><path d="${B}"/></clipPath></defs>
<g class="lf-bob">
  <g class="lf-tail">
    <path d="M${x0},100 C${x0 - T * .3},${100 - T * .5} ${x0 - T * .8},${100 - T} ${x0 - T},${100 - T * 1.05} C${x0 - T * .6},${100 - T * .5} ${x0 - T * .6},${100 + T * .5} ${x0 - T},${100 + T * 1.05} C${x0 - T * .8},${100 + T} ${x0 - T * .3},${100 + T * .5} ${x0},100 Z" fill="#ffd23f"/>
    <path d="M${x0 - 4},100 L${x0 - T * .85},${100 - T * .85} M${x0 - 4},100 L${x0 - T * .85},${100 + T * .85}" stroke="#fff" stroke-width="1.2" opacity=".5" fill="none"/>
  </g>
  <g class="lf-dorsal"><path d="M92,68 C120,${36 - lit * 3} 186,${34 - lit * 3} 214,72 Z" fill="#2c64ff" stroke="${c.accent}" stroke-width="2"/></g>
  <g class="lf-anal"><path d="M92,132 C120,${164 + lit * 3} 186,${166 + lit * 3} 214,128 Z" fill="#2c64ff" stroke="${c.accent}" stroke-width="2"/></g>
  <path d="${B}" fill="url(#${id}-body)"/>
  <g clip-path="url(#${id}-clip)">
    <path d="M72,112 C120,156 200,150 240,114 L240,170 L72,170 Z" fill="${c.belly}" opacity=".45"/>
    <path d="M208,88 C178,62 126,68 98,98 C126,92 176,98 208,110" stroke="${c.accent}" stroke-width="${pw}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    ${lit >= 2 ? `<ellipse cx="90" cy="100" rx="8" ry="11" fill="#ffd23f"/>` : ""}
    ${lit >= 4 ? `<path d="M92,68 C120,${36 - lit * 3} 186,${34 - lit * 3} 214,72" stroke="#ffd23f" stroke-width="3" fill="none"/>` : ""}
    <path d="M100,76 C140,56 192,60 220,84" stroke="#fff" stroke-width="5" fill="none" opacity=".25" stroke-linecap="round"/>
  </g>
  <path d="${B}" fill="none" stroke="rgba(0,0,0,.3)" stroke-width="1.5"/>
  <path d="M232,101 q-4,3 -8,1" stroke="rgba(0,0,0,.5)" stroke-width="1.8" fill="none" stroke-linecap="round"/>
  <g class="lf-pec"><path d="M182,108 C168,106 156,118 154,132 C168,132 180,124 186,114 Z" fill="#ffd23f" opacity=".95"/></g>
  ${eye(id, 214, 92, 7.5, c.accent)}
</g>`;
      } },

    /* ---------------- TIER 3: LIONFISH ---------------- */
    { name: "Lionfish", color: "#ff6a4a", palette: { body: ["#f0603f", "#8f1d12"], belly: "#ffd8c8", fin: "#ff9a7a", accent: "#fff2e0" },
      draw({ id, lit, c, eye }) {
        const B = `M70,100 C86,70 176,64 232,92 C242,98 242,102 232,108 C176,136 86,130 70,100 Z`;
        const ns = 4 + lit, T = 36 + lit * 4, x0 = 74;
        let stripes = "";
        for (let i = 0; i < ns; i++) {
          const x = 84 + i * (140 / ns);
          stripes += `<path d="M${x.toFixed(1)},56 C${(x - 6).toFixed(1)},90 ${(x - 6).toFixed(1)},112 ${x.toFixed(1)},144 L${(x + 8).toFixed(1)},144 C${(x + 2).toFixed(1)},112 ${(x + 2).toFixed(1)},90 ${(x + 8).toFixed(1)},56 Z" fill="${c.accent}" opacity=".92"/>`;
        }
        /* venomous dorsal spines + membrane */
        const nsp = 5 + lit, pts = [];
        for (let i = 0; i < nsp; i++) {
          const bx = 104 + i * (84 / (nsp - 1)), by = 82 - 8 * Math.sin(Math.PI * (bx - 70) / 165);
          const len = 34 + lit * 5 + (i % 2) * 8;
          pts.push({ bx, by: by + 2, tx: bx - 10 - (i % 2) * 4, ty: by - len });
        }
        let spines = "";
        for (let i = 0; i < pts.length; i++) {
          const p = pts[i];
          spines += `<path d="M${p.bx.toFixed(1)},${p.by.toFixed(1)} L${p.tx.toFixed(1)},${p.ty.toFixed(1)}" stroke="${c.fin}" stroke-width="2" stroke-linecap="round"/>`;
          if (i < pts.length - 1) { const q = pts[i + 1]; spines += `<path d="M${p.bx.toFixed(1)},${p.by.toFixed(1)} L${p.tx.toFixed(1)},${p.ty.toFixed(1)} L${q.tx.toFixed(1)},${q.ty.toFixed(1)} L${q.bx.toFixed(1)},${q.by.toFixed(1)} Z" fill="${c.fin}" opacity=".3"/>`; }
        }
        /* big fan-like pectoral fin */
        const rn = 7 + lit, Lr = 70 + lit * 8, ax = 186, ay = 106, tips = [];
        let rays = "";
        for (let k = 0; k < rn; k++) {
          const a = (120 + k * (80 / (rn - 1))) * Math.PI / 180, tx = ax + Math.cos(a) * Lr, ty = ay + Math.sin(a) * Lr;
          tips.push([tx, ty]);
          rays += `<path d="M${ax},${ay} L${tx.toFixed(1)},${ty.toFixed(1)}" stroke="${c.accent}" stroke-width="1.6" opacity=".85" stroke-linecap="round"/>`;
        }
        const fan = `<path d="M${ax},${ay} ${tips.map(t => `L${t[0].toFixed(1)},${t[1].toFixed(1)}`).join(" ")} Z" fill="${c.fin}" opacity=".38"/>`;
        return `
<defs><clipPath id="${id}-clip"><path d="${B}"/></clipPath></defs>
<g class="lf-bob">
  <g class="lf-tail"><path d="M${x0},100 C${x0 - T * .4},${100 - T * .5} ${x0 - T * .85},${100 - T * .8} ${x0 - T},${100 - T * .6} C${x0 - T * .8},${100 - T * .2} ${x0 - T * .8},${100 + T * .2} ${x0 - T},${100 + T * .6} C${x0 - T * .85},${100 + T * .8} ${x0 - T * .4},${100 + T * .5} ${x0},100 Z" fill="url(#${id}-fin)"/>
    <path d="M${x0 - 4},100 L${x0 - T * .9},${100 - T * .5} M${x0 - 4},100 L${x0 - T * .95},100 M${x0 - 4},100 L${x0 - T * .9},${100 + T * .5}" stroke="${c.accent}" stroke-width="1.2" opacity=".7" fill="none"/></g>
  <g class="lf-dorsal">${spines}</g>
  <path d="${B}" fill="url(#${id}-body)"/>
  <g clip-path="url(#${id}-clip)">
    ${stripes}
    <path d="M70,112 C120,136 200,134 244,110 L244,160 L70,160 Z" fill="${c.belly}" opacity=".35"/>
  </g>
  <path d="${B}" fill="none" stroke="rgba(0,0,0,.3)" stroke-width="1.5"/>
  <g class="lf-pec">${fan}${rays}</g>
  <path d="M231,101 q-4,3 -9,1" stroke="rgba(0,0,0,.55)" stroke-width="1.8" fill="none" stroke-linecap="round"/>
  <g class="lf-whisk"><path d="M222,78 L217,64" stroke="${c.accent}" stroke-width="2" stroke-linecap="round"/><path d="M229,80 L232,64" stroke="${c.accent}" stroke-width="2" stroke-linecap="round"/></g>
  ${eye(id, 222, 90, 8, c.body[1], "#111")}
</g>`;
      } },

    /* ---------------- TIER 4: SHARK ---------------- */
    { name: "Shark", color: "#9fb4c8", palette: { body: ["#a9bccb", "#5d7384"], belly: "#f2f8fc", fin: "#8fb4d4", accent: "#e8f2fa" },
      draw({ id, lit, c, eye }) {
        const B = `M48,100 C90,66 190,58 252,98 C240,104 236,106 230,108 C180,140 90,136 48,100 Z`;
        const dH = 30 + lit * 7, x0 = 56;
        let gills = "", teeth = "", scars = "";
        for (let i = 0; i < 4; i++) gills += `<path d="M${196 + i * 6},84 q-3,10 0,22" stroke="rgba(0,0,0,.35)" stroke-width="2" fill="none" stroke-linecap="round"/>`;
        if (lit >= 2) for (let i = 0; i < lit + 1; i++) { const x = 247 - i * 7, y = 103 + i * 1.1; teeth += `<path d="M${x},${y} l3,6 l3,-6 z" fill="#fff"/>`; }
        if (lit >= 4) scars += `<path d="M120,96 l14,-8 M128,104 l14,-8 M136,112 l12,-6" stroke="#fff" stroke-width="1.8" opacity=".5" stroke-linecap="round"/>`;
        const aura = lit >= 5 ? `<ellipse class="lf-aura" cx="150" cy="100" rx="160" ry="100" fill="url(#${id}-aura)"/>` : "";
        return `
${aura}
<defs><clipPath id="${id}-clip"><path d="${B}"/></clipPath></defs>
<g class="lf-bob">
  <g class="lf-tailv">
    <path d="M${x0},100 C36,84 24,62 14,36 C40,46 56,62 74,92 Z" fill="${c.body[1]}"/>
    <path d="M${x0},102 C44,116 36,130 30,146 C48,138 64,124 76,108 Z" fill="${c.body[1]}" opacity=".9"/>
  </g>
  <g class="lf-dorsal"><path d="M124,76 C136,${76 - dH} 154,${72 - dH} 164,${72 - dH - 6} C160,${72 - dH * .3} 170,70 190,76 Z" fill="${c.body[1]}"/></g>
  <path d="M96,122 C90,132 84,138 78,142 C94,142 108,134 114,126 Z" fill="${c.body[1]}" opacity=".85"/>
  <path d="${B}" fill="url(#${id}-body)"/>
  <g clip-path="url(#${id}-clip)">
    <path d="M48,104 C100,124 200,122 258,100 L258,160 L48,160 Z" fill="${c.belly}"/>
    ${scars}
    <path d="M70,86 C120,66 190,66 236,88" stroke="#fff" stroke-width="4" fill="none" opacity=".22" stroke-linecap="round"/>
  </g>
  <path d="${B}" fill="none" stroke="rgba(0,0,0,.28)" stroke-width="1.5"/>
  ${gills}
  <path d="M250,102 C238,108 224,110 208,108" stroke="rgba(0,0,0,.6)" stroke-width="2" fill="none" stroke-linecap="round"/>
  ${teeth}
  <g class="lf-pec"><path d="M172,108 C152,118 130,142 122,164 C152,152 178,130 192,112 Z" fill="${c.body[1]}"/></g>
  ${eye(id, 232, 90, 5.5, c.body[1], lit >= 5 ? "#e8242a" : "#111")}
</g>`;
      } },

    /* ---------------- TIER 5: WHALE SHARK ---------------- */
    { name: "Whale Shark", color: "#6fa8ff", palette: { body: ["#4f78b0", "#1e3454"], belly: "#dfeeff", fin: "#6f93c4", accent: "#e6f6ff" },
      draw({ id, lit, c, eye }) {
        const B = `M44,100 C70,52 190,44 248,84 C260,92 260,108 248,116 C190,156 70,148 44,100 Z`;
        const x0 = 50;
        let spots = "", count = 0;
        const total = lit * 8;
        for (let r = 0; r < 4 && count < total; r++) for (let k = 0; k < 11 && count < total; k++) {
          const x = 78 + k * 15 + (r % 2 ? 7 : 0), y = 70 + r * 17;
          spots += `<circle cx="${x}" cy="${y}" r="${2 + (k % 2)}" fill="${c.accent}" opacity=".95"/>`; count++;
        }
        let lines = "";
        for (let i = 0; i < 9; i++) lines += `<path d="M${84 + i * 18},56 C${78 + i * 18},86 ${78 + i * 18},116 ${84 + i * 18},146" stroke="${c.accent}" stroke-width="1.4" fill="none" opacity=".16"/>`;
        let gills = "";
        for (let i = 0; i < 5; i++) gills += `<path d="M${190 + i * 5},80 q-3,12 0,26" stroke="rgba(0,0,0,.35)" stroke-width="2" fill="none" stroke-linecap="round"/>`;
        const aura = lit >= 3 ? `<ellipse class="lf-aura" cx="150" cy="100" rx="${150 + lit * 2}" ry="104" fill="url(#${id}-aura)" opacity="${0.35 + lit * 0.1}"/>` : "";
        return `
${aura}
<defs><clipPath id="${id}-clip"><path d="${B}"/></clipPath></defs>
<g class="lf-bob">
  <g class="lf-tailv">
    <path d="M${x0},100 C30,84 20,56 ${14 - lit},${28 - lit * 2} C40,40 60,64 76,92 Z" fill="${c.body[1]}"/>
    <path d="M${x0},102 C34,120 28,138 22,${158 + lit} C50,146 66,126 78,108 Z" fill="${c.body[1]}" opacity=".92"/>
  </g>
  <g class="lf-dorsal"><path d="M136,62 C146,44 168,40 178,54 C166,56 150,60 136,62 Z" fill="${c.body[1]}"/></g>
  <path d="${B}" fill="url(#${id}-body)"/>
  <g clip-path="url(#${id}-clip)">
    <path d="M44,106 C100,136 200,136 262,110 L262,160 L44,160 Z" fill="${c.belly}" opacity=".9"/>
    ${lines}${spots}
    <path d="M70,76 C120,54 196,56 238,80" stroke="#fff" stroke-width="5" fill="none" opacity=".18" stroke-linecap="round"/>
  </g>
  <path d="${B}" fill="none" stroke="rgba(0,0,0,.3)" stroke-width="1.6"/>
  ${gills}
  <path d="M256,100 C242,112 224,112 204,106" stroke="rgba(0,0,0,.6)" stroke-width="2.2" fill="none" stroke-linecap="round"/>
  <g class="lf-pec"><path d="M170,116 C150,128 130,150 122,170 C152,160 180,140 192,120 Z" fill="${c.fin}"/></g>
  ${eye(id, 230, 88, 5, c.body[1], "#0a1426")}
</g>`;
      } },

    /* ---------------- TIER 6: KRAKEN ---------------- */
    { name: "Kraken", color: "#ff4fa3", palette: { body: ["#b0306a", "#4a0f3a"], belly: "#ff9ac8", fin: "#ff5aa0", accent: "#7dffd9" },
      draw({ id, lit, c, eye }) {
        const n = 5 + lit;                                   // 6..10 tentacles
        const bz = (a, b, cc, d, t) => { const m = 1 - t; return [m*m*m*a[0] + 3*m*m*t*b[0] + 3*m*t*t*cc[0] + t*t*t*d[0], m*m*m*a[1] + 3*m*m*t*b[1] + 3*m*t*t*cc[1] + t*t*t*d[1]]; };
        let tents = "", suckers = "";
        for (let i = 0; i < n; i++) {
          const x0 = 138 + i * (96 / (n - 1)), y0 = 126;
          const len = 90 + (i % 3) * 22 + lit * 9, dir = (i % 2 ? 1 : -1);
          const p0 = [x0, y0], p1 = [x0 - len * .3, y0 + 30 + dir * 20], p2 = [x0 - len * .65, y0 + 10 - dir * 30], p3 = [x0 - len, y0 + 6 + (i % 5) * 24];
          let sk = "";
          for (const t of [.22, .42, .62, .82]) { const q = bz(p0, p1, p2, p3, t); sk += `<circle cx="${q[0].toFixed(1)}" cy="${(q[1] + 2).toFixed(1)}" r="${(2.6 - t).toFixed(1)}" fill="${c.belly}" opacity=".85"/>`; }
          tents += `<g class="lf-tent" style="transform-box:view-box;transform-origin:${x0.toFixed(1)}px ${y0}px;animation-duration:${(2 + (i % 4) * .4).toFixed(2)}s;animation-delay:${(-i * .41).toFixed(2)}s">
            <path d="M${p0} C${p1} ${p2} ${p3}" stroke="${c.body[1]}" stroke-width="13" fill="none" stroke-linecap="round"/>
            <path d="M${p0} C${p1} ${p2} ${p3}" stroke="${c.body[0]}" stroke-width="9" fill="none" stroke-linecap="round"/>${sk}</g>`;
        }
        const B = `M118,128 C100,50 180,22 236,64 C262,86 256,122 232,130 C190,138 150,134 118,128 Z`;
        let spots = "", crown = "";
        for (let i = 0; i < lit * 4; i++) spots += `<circle cx="${(150 + (i * 23) % 80).toFixed(1)}" cy="${(60 + (i * 17) % 50).toFixed(1)}" r="${2 + (i % 3)}" fill="#000" opacity=".2"/>`;
        if (lit >= 3) for (let i = 0; i < lit; i++) { const x = 150 + i * 16; crown += `<path d="M${x},${46 - i % 2 * 4} l5,-${16 + lit * 2} l5,${16 + lit * 2} z" fill="${c.fin}"/>`; }
        const aura = lit >= 4 ? `<ellipse class="lf-aura" cx="150" cy="100" rx="${150 + lit * 2}" ry="104" fill="url(#${id}-aura)"/>` : "";
        const runes = lit >= 5 ? `<path d="M150,66 l8,10 l8,-10 M182,60 l0,16 M200,66 l8,10 l8,-10" stroke="${c.accent}" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".9"/>` : "";
        return `
${aura}
<defs><clipPath id="${id}-clip"><path d="${B}"/></clipPath></defs>
<g class="lf-bob">
  <g>${tents}</g>
  <g class="lf-dorsal">${crown}</g>
  <path d="${B}" fill="url(#${id}-body)"/>
  <g clip-path="url(#${id}-clip)">
    <path d="M110,116 C160,140 230,140 270,116 L270,160 L110,160 Z" fill="${c.belly}" opacity=".4"/>
    ${spots}
    <path d="M140,56 C180,34 226,44 246,74" stroke="#fff" stroke-width="5" fill="none" opacity=".2" stroke-linecap="round"/>
  </g>
  <path d="${B}" fill="none" stroke="rgba(0,0,0,.3)" stroke-width="1.6"/>
  ${runes}
  <path d="M244,112 l12,6 l-4,-12 z" fill="#2a0a20"/>
  ${eye(id, 226, 90, 12, c.body[1], c.accent, "#111")}
  <path d="M212,72 q14,-8 28,0" stroke="rgba(0,0,0,.45)" stroke-width="3" fill="none" stroke-linecap="round"/>
</g>`;
      } },
  ],
});

LogFish.register({
  id: "legend", name: "Legend Line (10 tiers)",
  tiers: [
    /* ---------------- TIER 1: BETTA ---------------- */
    { name: "Betta", color: "#ff4d7a", palette: { body: ["#ff6b8a", "#a3123f"], belly: "#ffc2d1", fin: "#ff3d6e", accent: "#7fe3ff" },
      draw({ id, lit, c, eye }) {
        const B = `M96,100 C112,82 180,78 230,96 C238,99 238,101 230,104 C180,122 112,118 96,100 Z`;
        const T = 46 + lit * 13, ox = 96, nr = 5 + lit;
        let rays = "", sc = "";
        for (let i = 0; i < nr; i++) { const k = (i / (nr - 1)) * 2 - 1; rays += `<path d="M${ox - 2},100 Q${ox - T * .5},${100 + k * T * .35} ${(ox - T * .95).toFixed(1)},${(100 + k * T * .62).toFixed(1)}" stroke="#fff" stroke-width="1.2" fill="none" opacity=".45"/>`; }
        if (lit >= 3) for (let i = 0; i < 10; i++) sc += `<path d="M${112 + i * 11},${94 + (i % 2) * 5} q4,5 8,0" stroke="${c.accent}" stroke-width="1.3" fill="none" opacity=".6"/>`;
        const aura = lit >= 5 ? `<ellipse class="lf-aura" cx="150" cy="104" rx="150" ry="96" fill="url(#${id}-aura)"/>` : "";
        return `
${aura}
<g class="lf-bob">
  <g class="lf-tail"><path d="M${ox},100 C${ox - T * .25},${100 - T * .9} ${ox - T * .85},${100 - T * 1.1} ${ox - T},${100 - T * .55} C${ox - T * 1.06},${100 - T * .15} ${ox - T * 1.06},${100 + T * .15} ${ox - T},${100 + T * .55} C${ox - T * .85},${100 + T * 1.1} ${ox - T * .25},${100 + T * .9} ${ox},100 Z" fill="url(#${id}-fin)"/>${rays}</g>
  <g class="lf-dorsal"><path d="M176,82 C168,${52 - lit * 5} 134,${44 - lit * 6} 112,${64 - lit * 4} C130,70 152,78 176,82 Z" fill="url(#${id}-fin)"/></g>
  <g class="lf-anal"><path d="M198,112 C178,${126 + lit * 5} 134,${142 + lit * 9} ${100 - lit * 3},${126 + lit * 8} C134,122 168,118 198,112 Z" fill="url(#${id}-fin)" opacity=".9"/></g>
  <path d="${B}" fill="url(#${id}-body)"/>
  <path d="M100,102 C134,114 200,114 234,102" stroke="${c.belly}" stroke-width="6" fill="none" opacity=".45" stroke-linecap="round"/>
  ${sc}
  <path d="${B}" fill="none" stroke="rgba(0,0,0,.28)" stroke-width="1.4"/>
  <path d="M196,86 C190,96 190,104 196,114" stroke="rgba(0,0,0,.3)" stroke-width="2" fill="none" stroke-linecap="round"/>
  <g class="lf-pec"><path d="M184,104 C172,102 164,110 162,120 C174,120 184,114 188,108 Z" fill="${c.fin}" opacity=".9"/></g>
  ${eye(id, 214, 93, 7, c.body[1])}
</g>`;
      } },

    /* ---------------- TIER 2: GOLDFISH ---------------- */
    { name: "Goldfish", color: "#ffa51f", palette: { body: ["#ffc04d", "#ff6a00"], belly: "#ffe7b8", fin: "#ffb347", accent: "#fff3c8" },
      draw({ id, lit, c, eye }) {
        const B = `M84,100 C90,64 178,54 222,84 C236,94 236,106 222,116 C178,146 90,136 84,100 Z`;
        const T = 38 + lit * 9, ox = 88;
        let scales = "", bubbles = "";
        for (let r = 0; r < 4; r++) for (let k = 0; k < 9; k++) scales += `<path d="M${100 + k * 13 + (r % 2 ? 6 : 0)},${78 + r * 14} q5,6 10,0" fill="none" stroke="#fff" stroke-width="1.2" opacity=".35"/>`;
        if (lit >= 5) for (let i = 0; i < 6; i++) bubbles += `<circle cx="${250 + (i % 3) * 8}" cy="${62 - i * 9}" r="${3 + (i % 3)}" fill="none" stroke="#fff" stroke-width="1.3" opacity=".6"/>`;
        const hood = lit >= 4 ? `<ellipse cx="212" cy="72" rx="18" ry="12" fill="${c.body[0]}" stroke="rgba(0,0,0,.25)" stroke-width="1.2"/><path d="M200,70 q10,-8 22,0" stroke="#fff" stroke-width="2" fill="none" opacity=".4"/>` : "";
        return `
<defs><clipPath id="${id}-clip"><path d="${B}"/></clipPath></defs>
<g class="lf-bob">
  <g class="lf-tail">
    <path d="M${ox},100 C${ox - T * .3},${100 - T * .9} ${ox - T * 1.0},${100 - T * 1.1} ${ox - T},${100 - T * .55} C${ox - T * .6},${100 - T * .35} ${ox - T * .5},${100 - T * .1} ${ox - T * .45},100 C${ox - T * .5},${100 + T * .1} ${ox - T * .6},${100 + T * .35} ${ox - T},${100 + T * .55} C${ox - T * 1.0},${100 + T * 1.1} ${ox - T * .3},${100 + T * .9} ${ox},100 Z" fill="url(#${id}-fin)"/>
    <path d="M${ox - 4},100 L${ox - T * .9},${100 - T * .55} M${ox - 4},100 L${ox - T * .9},${100 + T * .55} M${ox - 4},96 L${ox - T * .5},${100 - T * .15} M${ox - 4},104 L${ox - T * .5},${100 + T * .15}" stroke="#fff" stroke-width="1.2" opacity=".45" fill="none"/>
  </g>
  <g class="lf-dorsal"><path d="M120,68 C124,${66 - 30 - lit * 5} 172,${60 - 34 - lit * 5} 198,78 Z" fill="url(#${id}-fin)"/></g>
  <g class="lf-anal"><path d="M130,132 C134,${132 + 18 + lit * 3} 164,${132 + 20 + lit * 3} 176,128 Z" fill="url(#${id}-fin)"/></g>
  <path d="${B}" fill="url(#${id}-body)"/>
  <g clip-path="url(#${id}-clip)">
    <path d="M84,112 C130,140 200,140 240,112 L240,150 L84,150 Z" fill="${c.belly}" opacity=".6"/>
    ${scales}
    <path d="M100,80 C140,62 190,66 216,86" stroke="#fff" stroke-width="5" fill="none" opacity=".28" stroke-linecap="round"/>
  </g>
  <path d="${B}" fill="none" stroke="rgba(0,0,0,.25)" stroke-width="1.4"/>
  ${hood}
  <path d="M200,84 C194,96 194,106 200,116" stroke="rgba(0,0,0,.28)" stroke-width="2" fill="none" stroke-linecap="round"/>
  <path d="M233,102 q-4,3 -8,1" stroke="rgba(0,0,0,.5)" stroke-width="1.8" fill="none" stroke-linecap="round"/>
  <g class="lf-pec"><path d="M178,108 C160,106 146,120 142,140 C164,140 180,128 186,114 Z" fill="${c.fin}" opacity=".92"/></g>
  ${eye(id, 214, 92, 9, c.body[1])}
  ${bubbles}
</g>`;
      } },

    /* ---------------- TIER 3: SEAHORSE ---------------- */
    { name: "Seahorse", color: "#ffd24a", palette: { body: ["#ffd24a", "#e08a00"], belly: "#fff0b8", fin: "#ffe9a0", accent: "#c25a00" },
      draw({ id, lit, c, eye }) {
        const P = "M184,64 C160,70 150,96 160,124 C168,146 156,166 138,168", tl = "M138,168 C120,172 108,156 120,146 C128,140 138,148 132,154";
        let spines = "", crown = "";
        for (let i = 0; i < 2 + lit; i++) { const y = 74 + i * (50 / (1 + lit)); spines += `<path d="M${150 - (i % 3) * 1},${y} l-${9 + lit},-3 l${1},${9} z" fill="${c.accent}"/>`; }
        for (let i = 0; i < lit; i++) crown += `<path d="M${178 + i * 7},42 l3,-${10 + lit * 2} l4,${10 + lit * 2} z" fill="${c.accent}"/>`;
        const aura = lit >= 5 ? `<ellipse class="lf-aura" cx="170" cy="110" rx="110" ry="100" fill="url(#${id}-aura)"/>` : "";
        return `
${aura}
<g class="lf-bob">
  <g class="lf-curl" style="transform-box:view-box;transform-origin:138px 168px">
    <path d="${tl}" stroke="${c.accent}" stroke-width="12" fill="none" stroke-linecap="round"/>
    <path d="${tl}" stroke="${c.body[0]}" stroke-width="8" fill="none" stroke-linecap="round"/>
  </g>
  <g class="lf-dorsal"><path d="M158,86 C128,80 124,118 158,120 C146,110 146,96 158,86 Z" fill="url(#${id}-fin)" stroke="rgba(0,0,0,.2)" stroke-width="1"/>
    <path d="M150,92 L134,98 M150,100 L132,104 M150,108 L134,112" stroke="#fff" stroke-width="1" opacity=".5"/></g>
  ${spines}
  <path d="${P}" stroke="${c.accent}" stroke-width="35" fill="none" stroke-linecap="round"/>
  <path d="${P}" stroke="${c.body[0]}" stroke-width="29" fill="none" stroke-linecap="round"/>
  <path d="${P}" stroke="#000" stroke-width="29" fill="none" opacity=".16" stroke-dasharray="2 9"/>
  <path d="M190,66 C172,72 166,96 172,120" stroke="${c.belly}" stroke-width="9" fill="none" opacity=".6" stroke-linecap="round"/>
  ${lit >= 3 ? `<ellipse cx="172" cy="124" rx="13" ry="17" fill="${c.belly}" opacity=".75"/>` : ""}
  ${crown}
  <ellipse cx="194" cy="56" rx="24" ry="18" transform="rotate(-12 194 56)" fill="${c.body[0]}" stroke="${c.accent}" stroke-width="1.6"/>
  <path d="M210,54 L250,60 Q256,64 250,69 L210,70 Z" fill="${c.body[0]}" stroke="${c.accent}" stroke-width="1.6" stroke-linejoin="round"/>
  <path d="M232,66 L246,66" stroke="rgba(0,0,0,.4)" stroke-width="1.6" stroke-linecap="round"/>
  <g class="lf-pec"><path d="M186,72 C176,66 168,70 166,80 C176,82 184,78 188,74 Z" fill="${c.fin}"/></g>
  ${eye(id, 196, 52, 6.5, c.body[1], "#111")}
</g>`;
      } },

    /* ---------------- TIER 4: SWORDFISH ---------------- */
    { name: "Swordfish", color: "#5aa0ff", palette: { body: ["#6f9bd6", "#1c3f78"], belly: "#e8f3ff", fin: "#2a4f8f", accent: "#cfe6ff" },
      draw({ id, lit, c, eye }) {
        const B = `M58,100 C96,72 188,66 226,100 C188,134 96,128 58,100 Z`, bl = 40 + lit * 8;
        let lines = "", speed = "";
        for (let i = 0; i < lit + 1; i++) lines += `<path d="M${84 + i * 4},${88 + i * 7} C130,${80 + i * 7} 180,${82 + i * 6} 214,${94 + i * 3}" stroke="${c.accent}" stroke-width="1.8" fill="none" opacity=".45" stroke-linecap="round"/>`;
        if (lit >= 4) for (let i = 0; i < 4; i++) speed += `<path d="M${40 - i * 4},${60 + i * 26} h${-30 - i * 6}" stroke="#fff" stroke-width="2" opacity=".35" stroke-linecap="round"/>`;
        const aura = lit >= 5 ? `<ellipse class="lf-aura" cx="170" cy="100" rx="160" ry="84" fill="url(#${id}-aura)"/>` : "";
        return `
${aura}
<defs><clipPath id="${id}-clip"><path d="${B}"/></clipPath></defs>
<g class="lf-bob">
  ${speed}
  <g class="lf-tailv"><path d="M62,100 C46,84 34,62 22,34 C46,50 62,64 84,90 Z" fill="${c.fin}"/><path d="M62,100 C46,116 34,138 22,166 C46,150 62,136 84,110 Z" fill="${c.fin}"/></g>
  <g class="lf-dorsal"><path d="M110,78 C120,${74 - 28 - lit * 5} 160,${68 - 32 - lit * 5} 196,82 Z" fill="${c.fin}"/></g>
  <path d="M226,98 L${226 + bl},100 L226,102 Z" fill="#c9d6e6" stroke="rgba(0,0,0,.35)" stroke-width="1"/>
  <path d="${B}" fill="url(#${id}-body)"/>
  <g clip-path="url(#${id}-clip)">
    <path d="M58,106 C110,126 190,126 232,108 L232,150 L58,150 Z" fill="${c.belly}" opacity=".85"/>
    ${lines}
    <path d="M80,88 C130,72 190,74 220,92" stroke="#fff" stroke-width="4" fill="none" opacity=".22" stroke-linecap="round"/>
  </g>
  <path d="${B}" fill="none" stroke="rgba(0,0,0,.28)" stroke-width="1.4"/>
  <path d="M192,84 C186,96 186,106 192,116" stroke="rgba(0,0,0,.3)" stroke-width="2" fill="none" stroke-linecap="round"/>
  <g class="lf-pec"><path d="M170,108 C156,116 146,130 142,144 C160,138 176,124 184,112 Z" fill="${c.fin}"/></g>
  ${eye(id, 204, 94, 7, c.body[1])}
</g>`;
      } },

    /* ---------------- TIER 5: MANTA RAY ---------------- */
    { name: "Manta Ray", color: "#7aa8ff", palette: { body: ["#8fb4e8", "#2f5a9a"], belly: "#e6f0fa", fin: "#a9ccff", accent: "#ffffff" },
      draw({ id, lit, c, eye }) {
        const W = `M252,100 C228,74 176,26 96,30 C124,56 142,82 150,100 C142,118 124,144 96,170 C176,174 228,126 252,100 Z`;
        let spots = "";
        for (let i = 0; i < lit * 3; i++) { const a = i * 2.1; spots += `<circle cx="${(156 + (i % 6) * 12).toFixed(1)}" cy="${(100 + Math.sin(a) * (14 + (i % 5) * 8)).toFixed(1)}" r="${1.8 + (i % 3) * .7}" fill="${c.accent}" opacity=".7"/>`; }
        const edge = lit >= 4 ? `<path d="${W}" fill="none" stroke="${c.fin}" stroke-width="3" opacity=".8"/>` : "";
        const aura = lit >= 5 ? `<ellipse class="lf-aura" cx="160" cy="100" rx="160" ry="100" fill="url(#${id}-aura)"/>` : "";
        return `
${aura}
<g class="lf-bob">
  <path d="M150,100 C110,98 70,106 ${40 - lit * 3},100" stroke="${c.body[0]}" stroke-width="4" fill="none" stroke-linecap="round"/>
  <g class="lf-flap">
    <path d="${W}" fill="url(#${id}-body)"/>
    <path d="${W}" fill="none" stroke="rgba(190,220,255,.7)" stroke-width="2"/>
    ${edge}
    ${lit >= 2 ? `<path d="M206,76 C224,86 224,114 206,124" stroke="${c.accent}" stroke-width="5" fill="none" opacity=".55" stroke-linecap="round"/>` : ""}
    ${spots}
    <path d="M230,84 C200,60 150,44 112,40" stroke="#fff" stroke-width="3" fill="none" opacity=".18" stroke-linecap="round"/>
  </g>
  <path d="M248,88 C256,80 264,82 264,89 C259,92 254,93 250,93 Z" fill="${c.body[0]}" stroke="rgba(0,0,0,.3)"/>
  <path d="M248,112 C256,120 264,118 264,111 C259,108 254,107 250,107 Z" fill="${c.body[0]}" stroke="rgba(0,0,0,.3)"/>
  <circle cx="232" cy="86" r="4.2" fill="#0a0f18"/><circle cx="233.4" cy="84.8" r="1.4" fill="#fff"/>
  <circle cx="232" cy="114" r="4.2" fill="#0a0f18"/><circle cx="233.4" cy="112.8" r="1.4" fill="#fff"/>
  <path d="M252,96 q4,4 0,8" stroke="rgba(0,0,0,.5)" stroke-width="2" fill="none" stroke-linecap="round"/>
</g>`;
      } },

    /* ---------------- TIER 6: ANGLERFISH ---------------- */
    { name: "Anglerfish", color: "#7dfcff", palette: { body: ["#4a3a6a", "#1a1230"], belly: "#6a5a9a", fin: "#6a4aa0", accent: "#7dfcff" },
      draw({ id, lit, c, eye }) {
        const nT = 4 + lit * 2;
        let teeth = "", dots = "";
        for (let i = 0; i < nT; i++) { const x = 234 - i * (70 / nT), y = 108 + (234 - x) * .24; teeth += `<path d="M${x.toFixed(1)},${y.toFixed(1)} l3.4,13 l3.4,-13 z" fill="#fff"/><path d="M${(x + 2).toFixed(1)},${(y + 24).toFixed(1)} l3.4,-12 l3.4,12 z" fill="#fff" opacity=".9"/>`; }
        for (let i = 0; i < lit * 3; i++) dots += `<circle cx="${(96 + i * 9).toFixed(1)}" cy="${(132 + Math.sin(i) * 3).toFixed(1)}" r="2" fill="${c.accent}" opacity=".85"/>`;
        const g = 14 + lit * 5, bulb = 5 + lit;
        const aura = lit >= 4 ? `<ellipse class="lf-aura" cx="170" cy="90" rx="150" ry="100" fill="url(#${id}-aura)"/>` : "";
        return `
${aura}
<defs><radialGradient id="${id}-glow"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="${c.accent}"/><stop offset="1" stop-color="${c.accent}" stop-opacity="0"/></radialGradient></defs>
<g class="lf-bob">
  <g class="lf-tail"><path d="M74,104 C52,86 36,84 26,76 C34,100 34,112 26,134 C38,126 54,122 74,104 Z" fill="url(#${id}-fin)"/></g>
  <g class="lf-dorsal"><path d="M120,56 l-6,-18 l16,12 l4,-20 l12,18 l10,-12 l2,22 Z" fill="${c.fin}"/></g>
  <ellipse cx="150" cy="104" rx="84" ry="62" fill="url(#${id}-body)"/>
  <ellipse cx="146" cy="128" rx="62" ry="24" fill="${c.belly}" opacity=".28"/>
  ${dots}
  <path d="M236,106 C250,108 252,128 226,140 C196,152 150,152 112,142 C150,136 200,132 236,106 Z" fill="#12091f"/>
  <path d="M236,106 C214,126 170,134 124,132" stroke="#0a0514" stroke-width="3" fill="none"/>
  ${teeth}
  <ellipse cx="150" cy="104" rx="84" ry="62" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="1.6"/>
  <path d="M196,52 C206,22 236,8 ${252 + lit * 2},26" stroke="${c.fin}" stroke-width="3" fill="none" stroke-linecap="round"/>
  <g class="lf-aura"><circle cx="${252 + lit * 2}" cy="26" r="${g}" fill="url(#${id}-glow)" opacity=".7"/></g>
  <circle cx="${252 + lit * 2}" cy="26" r="${bulb}" fill="#fff"/>
  <circle cx="${252 + lit * 2}" cy="26" r="${bulb * .62}" fill="${c.accent}"/>
  ${eye(id, 214, 80, 9, c.body[1], "#e6c200", "#111")}
</g>`;
      } },

    /* ---------------- TIER 7: JELLYFISH ---------------- */
    { name: "Jellyfish", color: "#ff9be6", palette: { body: ["#ffc2f0", "#a24bff"], belly: "#fff", fin: "#ffb8f0", accent: "#ffffff" },
      draw({ id, lit, c, eye }) {
        const bell = `M70,100 C70,30 230,30 230,100 C214,88 196,108 176,98 C164,92 136,92 124,98 C104,108 86,88 70,100 Z`;
        const nt = 4 + lit * 2;
        let tents = "", rings = "", dots = "", arms = "";
        for (let i = 0; i < nt; i++) { const x = 92 + i * (116 / (nt - 1)), l = 58 + (i % 3) * 14 + lit * 5; tents += `<path d="M${x.toFixed(1)},98 C${(x - 12).toFixed(1)},${98 + l * .35} ${(x + 12).toFixed(1)},${98 + l * .7} ${x.toFixed(1)},${98 + l}" stroke="${c.fin}" stroke-width="2.6" fill="none" stroke-linecap="round" opacity=".85"/>`; }
        for (let i = 0; i < 3; i++) { const x = 126 + i * 24; arms += `<path d="M${x},98 C${x - 14},${130 + i * 4} ${x + 14},${150} ${x - 4},${160 + lit * 5 + i * 4}" stroke="${c.body[1]}" stroke-width="7" fill="none" stroke-linecap="round" opacity=".5"/>`; }
        for (let i = 0; i < lit; i++) rings += `<path d="M${92 + i * 6},${88 - i * 7} C124,${50 - i * 7} 176,${50 - i * 7} ${208 - i * 6},${88 - i * 7}" stroke="#fff" stroke-width="1.6" fill="none" opacity=".4"/>`;
        for (let i = 0; i < lit * 3; i++) dots += `<circle cx="${(100 + (i * 29) % 100).toFixed(1)}" cy="${(52 + (i * 19) % 30).toFixed(1)}" r="${2 + i % 3}" fill="#fff" opacity=".5"/>`;
        const aura = lit >= 3 ? `<ellipse class="lf-aura" cx="150" cy="96" rx="150" ry="110" fill="url(#${id}-aura)"/>` : "";
        const halo = lit >= 5 ? `<g class="lf-crown"><ellipse cx="150" cy="14" rx="30" ry="7" fill="none" stroke="#ffd700" stroke-width="4"/></g>` : "";
        return `
${aura}
<g class="lf-bob">
  <g class="lf-dangle">${arms}${tents}</g>
  <g class="lf-pulse">
    <path d="${bell}" fill="url(#${id}-body)" opacity=".88"/>
    ${rings}${dots}
    <path d="M88,74 C110,44 150,36 180,46" stroke="#fff" stroke-width="5" fill="none" opacity=".35" stroke-linecap="round"/>
    <path d="${bell}" fill="none" stroke="rgba(255,255,255,.5)" stroke-width="1.6"/>
    ${eye(id, 126, 74, 6.5, c.body[1])}${eye(id, 172, 74, 6.5, c.body[1])}
    <path d="M142,88 q8,6 16,0" stroke="rgba(0,0,0,.4)" stroke-width="2" fill="none" stroke-linecap="round"/>
  </g>
  ${halo}
</g>`;
      } },

    /* ---------------- TIER 8: ELECTRIC EEL (body waves like a real swimmer) ---------------- */
    { name: "Electric Eel", color: "#fff35a", palette: { body: ["#7aa84a", "#243a14"], belly: "#e8f58a", fin: "#fff35a", accent: "#fff35a" },
      draw({ id, lit, c, eye }) {
        const DUR = 1.8, K = 8, TAU = Math.PI * 2, VB = 'style="transform-box:view-box"';
        const ptFn = (u, ph) => { const x = 24 + 226 * u, A = 30 * (1 - .55 * u); return [x, 126 - 36 * u + A * Math.sin(TAU * 1.55 * u + ph)]; };
        const wB = u => 6 + 30 * Math.pow(Math.min(1, u * 1.6), .8), wBel = u => 3 + 12 * Math.pow(Math.min(1, u * 1.6), .8);
        const F = Array.from({ length: K }, (_, k) => { const f = u => ptFn(u, TAU * k / K); return { R: lfRibbon(f, wB), Rb: lfRibbon(f, wBel), Rf: lfRibbon(f, () => 3.4) }; });
        const body = key => F.map(f => f[key].d);
        let bolts = "";
        for (let i = 0; i < lit + 1; i++) {
          const u = .22 + i * (.66 / (lit + 1)), up = (i % 2 ? 1 : -1);
          const ds = F.map(f => { const p = f.R.pt(u); return `M${p[0].toFixed(1)},${(p[1] + up * 26).toFixed(1)} l9,${-15 * up} l-8,0 l12,${-18 * up}`; });
          bolts += `<path d="${ds[0]}" stroke="#fff6a0" stroke-width="3.6" fill="none" stroke-linejoin="round" stroke-linecap="round">${lfSmilD(ds, DUR)}</path>`;
        }
        const head = lfFollow(ptFn, 1, DUR);
        const aura = lit >= 4 ? `<ellipse class="lf-aura" cx="150" cy="100" rx="160" ry="90" fill="url(#${id}-aura)"/>` : "";
        return `
${aura}
<g class="lf-bob">
  <path d="${F[0].R.d}" fill="${c.body[1]}" stroke="${c.body[1]}" stroke-width="3" stroke-linejoin="round">${lfSmilD(body("R"), DUR)}</path>
  <path d="${F[0].R.d}" fill="url(#${id}-body)">${lfSmilD(body("R"), DUR)}</path>
  <g transform="translate(0,5)"><path d="${F[0].Rb.d}" fill="${c.belly}" opacity=".55">${lfSmilD(body("Rb"), DUR)}</path></g>
  <g transform="translate(0,-9)"><path d="${F[0].Rf.d}" fill="${c.fin}" opacity=".85">${lfSmilD(body("Rf"), DUR)}</path></g>
  <g ${VB}>${head.anim}
    <g transform="translate(${head.x} ${head.y}) rotate(${head.a0})" ${VB}>
      <ellipse cx="6" cy="1" rx="13" ry="11" fill="${c.body[0]}" stroke="${c.body[1]}" stroke-width="2"/>
      <path d="M16,6 q-6,4 -14,2" stroke="rgba(0,0,0,.55)" stroke-width="2" fill="none" stroke-linecap="round"/>
      ${eye(id, 4, -5, 6.5, c.body[1])}
    </g>
  </g>
  <g class="lf-aura">${bolts}</g>
</g>`;
      } },

    /* ---------------- TIER 9: SEA SERPENT (humps travel along the body) ---------------- */
    { name: "Sea Serpent", color: "#2fe0a0", palette: { body: ["#2fbf8a", "#0b5a4a"], belly: "#c8ffe8", fin: "#ffd166", accent: "#ffc400" },
      draw({ id, lit, c, eye }) {
        const DUR = 2.2, K = 8, TAU = Math.PI * 2, VB = 'style="transform-box:view-box"';
        const ptFn = (u, ph) => { const x = 10 + 226 * u, env = u < .55 ? 1 : 1 - .7 * ((u - .55) / .45); return [x, 108 + 34 * env * Math.cos(TAU * 2.05 * u + ph)]; };
        const wB = u => 4 + 24 * Math.min(1, u * 2.4), wBel = u => 2 + 10 * Math.min(1, u * 2.4);
        const F = Array.from({ length: K }, (_, k) => { const f = u => ptFn(u, TAU * k / K); return { R: lfRibbon(f, wB), Rb: lfRibbon(f, wBel) }; });
        const body = key => F.map(f => f[key].d);
        const ns = 8 + lit * 3;
        let spines = "";
        for (let i = 0; i < ns; i++) {
          const u = .1 + (i / (ns - 1)) * .84, h = 8 + lit * 2.6 + (i % 2) * 4, w = wB(u) / 2;
          const ds = F.map(f => {
            const R = f.R, p = R.pt(u), q = R.pt(Math.min(1, u + .01)), o = R.pt(Math.max(0, u - .01));
            let dx = q[0] - o[0], dy = q[1] - o[1], m = Math.hypot(dx, dy) || 1, nx = -dy / m, ny = dx / m; if (ny > 0) { nx = -nx; ny = -ny; }
            const bx = p[0] + nx * (w - 2), by = p[1] + ny * (w - 2);
            return `M${(bx - dy / m * 4).toFixed(1)},${(by + dx / m * 4).toFixed(1)} L${(bx + nx * h - dy / m * 5).toFixed(1)},${(by + ny * h + dx / m * 5).toFixed(1)} L${(bx + dy / m * 4).toFixed(1)},${(by - dx / m * 4).toFixed(1)} Z`;
          });
          spines += `<path d="${ds[0]}" fill="${c.fin}">${lfSmilD(ds, DUR)}</path>`;
        }
        const head = lfFollow(ptFn, 1, DUR), tail = lfFollow(ptFn, 0, DUR);
        const horns = `<path d="M4,-18 C2,${-34 - lit * 2} 10,${-46 - lit * 3} 22,${-50 - lit * 3} C16,${-38 - lit * 2} 16,-28 14,-16 Z" fill="${c.accent}" stroke="#b8860b" stroke-width="1"/>`;
        const flame = lit >= 5 ? `<path d="M26,-4 q16,-4 22,-14 q-2,14 8,22 q-16,0 -30,-8 Z" fill="#ff7a1a" opacity=".9"/>` : "";
        const aura = lit >= 4 ? `<ellipse class="lf-aura" cx="150" cy="100" rx="160" ry="90" fill="url(#${id}-aura)"/>` : "";
        return `
${aura}
<g class="lf-bob">
  <g ${VB}>${tail.anim}
    <g transform="translate(${tail.x} ${tail.y}) rotate(${tail.a0})" ${VB}>
      <g class="lf-tailv"><path d="M8,0 C-6,-12 -22,${-20 - lit * 3} -34,${-30 - lit * 4} C-26,-12 -26,12 -34,${30 + lit * 4} C-22,${20 + lit * 3} -6,12 8,0 Z" fill="${c.fin}"/><path d="M4,0 L-26,${-16 - lit * 2} M4,0 L-28,0 M4,0 L-26,${16 + lit * 2}" stroke="#fff" stroke-width="1.2" opacity=".5" fill="none"/></g>
    </g>
  </g>
  <path d="${F[0].R.d}" fill="${c.body[1]}" stroke="${c.body[1]}" stroke-width="3" stroke-linejoin="round">${lfSmilD(body("R"), DUR)}</path>
  <path d="${F[0].R.d}" fill="url(#${id}-body)">${lfSmilD(body("R"), DUR)}</path>
  <g transform="translate(0,5)"><path d="${F[0].Rb.d}" fill="${c.belly}" opacity=".6">${lfSmilD(body("Rb"), DUR)}</path></g>
  ${spines}
  <g ${VB}>${head.anim}
    <g transform="translate(${head.x} ${head.y}) rotate(${head.a0})" ${VB}>
      <ellipse cx="10" cy="-6" rx="20" ry="14" fill="${c.body[0]}" stroke="${c.body[1]}" stroke-width="2"/>
      <path d="M22,0 L48,4 Q52,8 46,12 L22,12 Z" fill="${c.body[0]}" stroke="${c.body[1]}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M26,8 L46,8" stroke="rgba(0,0,0,.45)" stroke-width="1.8" stroke-linecap="round"/>
      ${horns}${flame}
      <g class="lf-whisk"><path d="M26,12 C36,22 34,32 26,40" stroke="${c.fin}" stroke-width="2.4" fill="none" stroke-linecap="round"/></g>
      ${eye(id, 14, -12, 6.5, c.body[1], "#ffbf00", "#111")}
    </g>
  </g>
</g>`;
      } },

    /* ---------------- TIER 10: PHOENIX ---------------- */
    { name: "Phoenix", color: "#ff7a2a", palette: { body: ["#ffe27a", "#ff4a2a"], belly: "#fff6c8", fin: "#ff9a3c", accent: "#fff1a8" },
      draw({ id, lit, c, eye }) {
        const B = `M60,100 C88,70 176,62 238,90 C252,95 254,105 238,112 C176,140 88,132 60,100 Z`;
        const nf = 3 + lit, cols = [c.fin, "#ff5a2a", c.accent];
        let wingU = "", wingL = "", tail = "", crest = "", stars = "";
        for (let i = 0; i < nf; i++) {
          const k = i / (nf - 1);
          wingU += `<path d="${lfFeather(186, 98, 198 + k * 52, 60 + lit * 10 + (i % 2) * 14, 7)}" fill="${cols[i % 3]}" opacity=".92"/>`;
          wingL += `<path d="${lfFeather(186, 104, 162 - k * 50, 46 + lit * 7 + (i % 2) * 10, 6)}" fill="${cols[(i + 1) % 3]}" opacity=".85"/>`;
        }
        const ang = [180, 150, 210, 165, 195, 135, 225];
        const nt = lit >= 5 ? 7 : lit >= 3 ? 5 : 3;
        for (let i = 0; i < nt; i++) tail += `<path d="${lfFeather(66, 100, ang[i], 70 + lit * 10 - (i ? i * 3 : 0), 10)}" fill="${cols[i % 3]}" opacity=".92"/>`;
        for (let i = 0; i < 3 + (lit >= 3 ? 2 : 0); i++) crest += `<path d="${lfFeather(214, 82, 250 + i * 20 - (lit >= 3 ? 20 : 0), 22 + lit * 4, 4)}" fill="${cols[i % 3]}"/>`;
        if (lit >= 5) for (let i = 0; i < 5; i++) stars += `<path d="${lfStar(80 + i * 46, 18 + (i % 2) * 14, 6)}" fill="#fff6a8" opacity=".9"/>`;
        const aura = lit >= 2 ? `<ellipse class="lf-aura" cx="150" cy="96" rx="${150 + lit * 3}" ry="${96 + lit * 2}" fill="url(#${id}-aura)"/>` : "";
        const halo = lit >= 4 ? `<g class="lf-crown"><ellipse cx="216" cy="44" rx="26" ry="6.5" fill="none" stroke="#ffd700" stroke-width="4"/><ellipse cx="216" cy="44" rx="26" ry="6.5" fill="none" stroke="#fff6a8" stroke-width="1.3"/></g>` : "";
        return `
${aura}
<defs><clipPath id="${id}-clip"><path d="${B}"/></clipPath></defs>
<g class="lf-bob">
  <g class="lf-tail">${tail}</g>
  <g class="lf-pel">${wingL}</g>
  <path d="${B}" fill="url(#${id}-body)"/>
  <g clip-path="url(#${id}-clip)">
    <path d="M60,108 C120,136 200,136 256,108 L256,150 L60,150 Z" fill="${c.belly}" opacity=".6"/>
    <path d="M70,92 C120,78 190,78 240,96" stroke="#fff" stroke-width="4" fill="none" opacity=".35" stroke-linecap="round"/>
  </g>
  <path d="${B}" fill="none" stroke="rgba(120,20,0,.35)" stroke-width="1.5"/>
  <g class="lf-pec">${wingU}</g>
  <g class="lf-dorsal">${crest}</g>
  <path d="M244,100 L262,104 L244,108 Z" fill="#ffb02a" stroke="rgba(120,60,0,.5)" stroke-width="1"/>
  ${eye(id, 224, 92, 7.5, c.body[1], "#ff3a1a", "#111")}
  ${halo}${stars}
</g>`;
      } },
  ],
});

export const FISH_LINES = {
  classic: _LINES.classic,
  reef: _LINES.reef,
  legend: _LINES.legend,
};

export default FISH_LINES;
