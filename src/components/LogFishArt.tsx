import { memo, useLayoutEffect, useMemo, useRef } from "react";
import { tierInfo, type FishLineId, lineTier } from "@/lib/fish";
import { eye } from "@/lib/logfish-lines";

function markup(
  id: string,
  colors: { body: readonly string[]; fin: string },
  art: string
) {
  return `
    <defs>
      <linearGradient id="${id}-body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${colors.body[0]}"/><stop offset="1" stop-color="${colors.body[1]}"/></linearGradient>
      <linearGradient id="${id}-fin" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${colors.fin}" stop-opacity=".95"/><stop offset="1" stop-color="${colors.fin}" stop-opacity=".5"/></linearGradient>
      <radialGradient id="${id}-aura"><stop offset="0" stop-color="${colors.fin}" stop-opacity="0"/><stop offset=".7" stop-color="${colors.fin}" stop-opacity=".18"/><stop offset="1" stop-color="${colors.fin}" stop-opacity=".55"/></radialGradient>
      <radialGradient id="${id}-eye"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#dfe9f3"/></radialGradient>
      <linearGradient id="${id}-tear" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity="0.98"/><stop offset="0.4" stop-color="#9adcff"/><stop offset="1" stop-color="#2f92d8"/></linearGradient>
    </defs>
    ${art}`;
}

function LogFishArt({
  level,
  id,
  line = "classic",
}: {
  level: number;
  id: string;
  line?: FishLineId;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const drawn = useRef("");

  const html = useMemo(() => {
    try {
      const info = tierInfo(level, line);
      const tiers = lineTier(line);
      const tier = tiers[Math.max(0, info.tier - 1)] || tiers[0];
      if (!tier?.draw) return "";
      const art = tier.draw({
        id,
        lit: info.lit,
        c: tier.palette,
        eye,
      });
      return markup(id, tier.palette, art);
    } catch (error) {
      console.error("LogFishArt draw failed", { level, line, id }, error);
      return "";
    }
  }, [level, line, id]);

  // Only rewrite SVG markup when the fish look actually changes.
  // Parent keystrokes re-render the tank; rewriting would restart swim CSS/SMIL.
  useLayoutEffect(() => {
    const svg = svgRef.current;
    if (!svg || drawn.current === html) return;
    svg.innerHTML = html;
    drawn.current = html;
  }, [html]);

  return (
    <div className="lf-flip">
      <span className="lf-pitch">
        <svg
          ref={svgRef}
          className="logfish-svg"
          viewBox="-40 -30 360 260"
          aria-hidden
        />
      </span>
    </div>
  );
}

export default memo(LogFishArt);
