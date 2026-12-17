import { eye, FISH_LINES } from "@/lib/logfish-lines";

/** @deprecated Prefer FISH_LINES.classic via fish.ts / logfish-lines.ts */
export type FishColors = {
  body: [string, string];
  belly: string;
  fin: string;
  accent: string;
};

export const CLASSIC_FISH = FISH_LINES.classic.tiers as {
  name: string;
  color: string;
  palette: FishColors;
  draw: (args: {
    id: string;
    lit: number;
    c: FishColors;
    eye: typeof eye;
  }) => string;
}[];

export function drawClassic(
  tier: number,
  args: { id: string; lit: number; c: FishColors }
) {
  const fish = CLASSIC_FISH[tier - 1] || CLASSIC_FISH[0];
  return fish.draw({ ...args, c: args.c || fish.palette, eye });
}
