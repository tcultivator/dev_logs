import fs from "fs";
import path from "path";

const root = path.resolve("c:/Users/IT PC/Desktop/dev_logs");
const downloads = "c:/Users/IT PC/Downloads";

function scriptBodies(html) {
  const out = [];
  const re = /<script>([\s\S]*?)<\/script>/g;
  let m;
  while ((m = re.exec(html))) out.push(m[1]);
  return out;
}

/** Find closing } matching openIdx, skipping strings/templates/comments. */
function findMatchingBrace(src, openIdx) {
  let depth = 0;
  let i = openIdx;
  while (i < src.length) {
    const ch = src[i];
    const next = src[i + 1];

    if (ch === "/" && next === "/") {
      i = src.indexOf("\n", i);
      if (i < 0) return -1;
      continue;
    }
    if (ch === "/" && next === "*") {
      i = src.indexOf("*/", i + 2);
      if (i < 0) return -1;
      i += 2;
      continue;
    }
    if (ch === "'" || ch === '"') {
      const q = ch;
      i += 1;
      while (i < src.length) {
        if (src[i] === "\\") {
          i += 2;
          continue;
        }
        if (src[i] === q) break;
        i += 1;
      }
      i += 1;
      continue;
    }
    if (ch === "`") {
      i += 1;
      while (i < src.length) {
        if (src[i] === "\\") {
          i += 2;
          continue;
        }
        if (src[i] === "`") break;
        // skip ${ ... } roughly by recursing braces inside template
        if (src[i] === "$" && src[i + 1] === "{") {
          const innerClose = findMatchingBrace(src, i + 1);
          i = innerClose < 0 ? src.length : innerClose + 1;
          continue;
        }
        i += 1;
      }
      i += 1;
      continue;
    }

    if (ch === "{") depth += 1;
    else if (ch === "}") {
      depth -= 1;
      if (depth === 0) return i;
    }
    i += 1;
  }
  return -1;
}

function extractRegister(src, idPrefix) {
  const marker = `id: "${idPrefix}"`;
  const idAt = src.indexOf(marker);
  if (idAt < 0) throw new Error(`missing ${idPrefix}`);
  const regAt = src.lastIndexOf("LogFish.register(", idAt);
  const open = src.indexOf("{", regAt);
  const close = findMatchingBrace(src, open);
  if (close < 0) throw new Error(`unclosed register ${idPrefix}`);
  // include trailing );
  let end = close + 1;
  if (src.slice(end, end + 2) === ");") end += 2;
  else if (src[end] === ")") end += 1;
  return src.slice(regAt, end);
}

/* ---------- scenery ---------- */
{
  const html = fs.readFileSync(
    path.join(downloads, "logfish_scenery_realistic.html"),
    "utf8"
  );
  const s = scriptBodies(html)[0];
  const start = s.indexOf("const LogScenery");
  const end = s.indexOf("/* =========================== DEMO");
  const body = s.slice(start, end).trim();
  const rlStyle = html.match(/<style id="rl-style">([\s\S]*?)<\/style>/);
  const rlFilter = html.match(
    /<svg width="0" height="0"[\s\S]*?<\/svg>/
  );

  const out = `/* eslint-disable */
// @ts-nocheck
/* Ported from logfish_scenery_realistic.html */
${body}

export const LOG_SCENERY_EXTRA_CSS = ${JSON.stringify(
    rlStyle ? rlStyle[1].trim() : ""
  )};
export const LOG_SCENERY_FILTER_SVG = ${JSON.stringify(
    rlFilter ? rlFilter[0] : ""
  )};

export default LogScenery;
export { LogScenery };
`;
  fs.writeFileSync(path.join(root, "src/lib/log-scenery.ts"), out);
  console.log("wrote log-scenery.ts", out.length);
}

/* ---------- fish lines ---------- */
{
  const html = fs.readFileSync(
    path.join(downloads, "logfish_collection_realistic.html"),
    "utf8"
  );
  const f = scriptBodies(html)[0];

  const classicBlock = extractRegister(f, "classic");
  const reefBlock = extractRegister(f, "reef");
  const legendBlock = extractRegister(f, "legend");

  // Helpers (lfRibbon / lfFeather / lfStar) sit just before the legend line.
  const legendRegAt = f.indexOf(legendBlock);
  const helperStart = f.indexOf("function lfRibbon");
  const helpers =
    helperStart > 0 && helperStart < legendRegAt
      ? f.slice(helperStart, legendRegAt).trim()
      : "";

  const out = `/* eslint-disable */
// @ts-nocheck
/* Ported from logfish_collection_realistic.html (realistic fish lines) */

export function eye(id, cx, cy, r, lid, iris = "#111", pupil = null) {
  return \`<circle cx="\${cx}" cy="\${cy}" r="\${r}" fill="url(#\${id}-eye)" stroke="rgba(0,0,0,.4)" stroke-width="1.4"/>
      <circle cx="\${cx + r * 0.25}" cy="\${cy}" r="\${r * 0.58}" fill="\${iris}"/>
      \${pupil ? \`<circle cx="\${cx + r * 0.3}" cy="\${cy}" r="\${r * 0.3}" fill="\${pupil}"/>\` : ""}
      <circle cx="\${cx + r * 0.5}" cy="\${cy - r * 0.32}" r="\${r * 0.22}" fill="#fff"/>
      <circle class="lf-eyelid" cx="\${cx}" cy="\${cy}" r="\${r}" fill="\${lid}"/>\`;
}

const _LINES = {};
const LogFish = {
  LINES: _LINES,
  register(def) {
    _LINES[def.id] = def;
    return def;
  },
};

${helpers}

${classicBlock}

${reefBlock}

${legendBlock}

export const FISH_LINES = {
  classic: _LINES.classic,
  reef: _LINES.reef,
  legend: _LINES.legend,
};

export default FISH_LINES;
`;

  fs.writeFileSync(path.join(root, "src/lib/logfish-lines.ts"), out);

  // quick sanity eval
  const mod = await import(
    pathToFileURL(path.join(root, "src/lib/logfish-lines.ts")).href
  ).catch(() => null);
  // ts can't import directly; instead count tier name fields in blocks
  console.log("wrote logfish-lines.ts", out.length);
  console.log("classic starts", classicBlock.slice(0, 80));
  console.log("reef starts", reefBlock.slice(0, 80));
  console.log("legend starts", legendBlock.slice(0, 80));
  console.log(
    "ends clean?",
    classicBlock.trim().endsWith(");"),
    reefBlock.trim().endsWith(");"),
    legendBlock.trim().endsWith(");")
  );
}

function pathToFileURL(p) {
  return { href: "file:///" + p.replace(/\\\\/g, "/") };
}
