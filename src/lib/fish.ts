import { FISH_LINES } from "@/lib/logfish-lines";

export type FishTier = number;

export type FishLineId = "classic" | "reef" | "legend";

export const FISH_LINE_IDS: FishLineId[] = ["classic", "reef", "legend"];

export type FishProgress = {
  level: number;
  tier: FishTier;
  lit: number;
  species: string;
  color: string;
  stageLabel: string;
  xp: number;
  need: number;
  ratio: number;
};

/** Max tiers across any line (legend). */
export const TIER_COUNT = 10;

/** Visual lit stages within a species (Classic / Reef). */
export const TIER_SIZE = 5;

/** Visual lit stages within a Legend species. */
export const LEGEND_TIER_SIZE = 3;

/** Last fish on every line unlocks at this many logs today. */
export const MAX_UNLOCK_LOGS = 25;

export function isFishLine(value: unknown): value is FishLineId {
  return value === "classic" || value === "reef" || value === "legend";
}

export function lineDef(line: FishLineId) {
  return FISH_LINES[line] || FISH_LINES.classic;
}

export function lineTier(line: FishLineId) {
  return lineDef(line).tiers as {
    name: string;
    color: string;
    palette: {
      body: [string, string];
      belly: string;
      fin: string;
      accent: string;
    };
    draw: (args: {
      id: string;
      lit: number;
      c: {
        body: [string, string];
        belly: string;
        fin: string;
        accent: string;
      };
      eye: typeof import("@/lib/logfish-lines").eye;
    }) => string;
  }[];
}

export function lineTierSize(line?: FishLineId) {
  return line === "legend" ? LEGEND_TIER_SIZE : TIER_SIZE;
}

export function lineTierCount(line: FishLineId) {
  return lineTier(line).length;
}

export function lineLabel(line: FishLineId) {
  if (line === "legend") return "Legend";
  if (line === "reef") return "Reef";
  return "Classic";
}

export function speciesName(line: FishLineId, tier: number) {
  return lineTier(line)[tier - 1]?.name || "Fish";
}

function lineColor(line: FishLineId, tier: number) {
  return lineTier(line)[tier - 1]?.color || "#18a0d8";
}

/** Logs today needed to unlock a species (tier 1 = 0, last tier = MAX_UNLOCK_LOGS). */
export function logsForTierUnlock(line: FishLineId, tier: number) {
  const count = lineTierCount(line);
  if (tier <= 1 || count <= 1) return 0;
  const safeTier = Math.min(count, Math.max(1, Math.floor(tier)));
  return Math.round(((safeTier - 1) / (count - 1)) * MAX_UNLOCK_LOGS);
}

export function tierFromLogs(logs: number, line: FishLineId = "classic") {
  const safe = Math.max(0, Math.floor(logs));
  const count = lineTierCount(line);
  let earned = 1;
  for (let tier = 2; tier <= count; tier += 1) {
    if (safe >= logsForTierUnlock(line, tier)) earned = tier;
  }
  return earned;
}

/** Preview level that stays inside a species (full-ish lit, never the next fish). */
export function previewLevelForTier(line: FishLineId, tier: number) {
  const size = lineTierSize(line);
  const count = lineTierCount(line);
  const safeTier = Math.min(count, Math.max(1, Math.floor(tier)));
  const start = logsForTierUnlock(line, safeTier);
  const end =
    safeTier < count
      ? logsForTierUnlock(line, safeTier + 1)
      : start + size;
  // level = logs + 1; use end so logs = end - 1 stays below the next unlock.
  return Math.max(start + 1, end);
}

export function fishForms(line: FishLineId) {
  return lineTier(line).map((tier, index) => {
    const tierNum = (index + 1) as FishTier;
    const logs = logsForTierUnlock(line, tierNum);
    return {
      tier: tierNum,
      label: tier.name,
      level: logs + 1,
      logs,
      litLevel: previewLevelForTier(line, tierNum),
      color: tier.color,
    };
  });
}

/** Daily XP: each of today's logs raises one level (resets with the calendar day). */
export function levelFromLogs(logs: number) {
  return 1 + Math.max(0, Math.floor(logs));
}

export function logsForLevel(level: number) {
  return Math.max(0, level - 1);
}

export function sizeFor(level: number) {
  const capped = Math.max(1, level);
  return (
    0.6 +
    0.03 * (Math.min(capped, 30) - 1) +
    0.006 * (Math.min(Math.max(capped, 30), 50) - 30)
  );
}

export function logfishBox(level: number) {
  const size = sizeFor(level);
  return {
    width: Math.round(360 * size * 0.82),
    height: Math.round(260 * size * 0.82),
  };
}

export function tierInfo(level: number, line: FishLineId = "classic") {
  const count = lineTierCount(line);
  const size = lineTierSize(line);
  const logs = Math.max(0, Math.floor(level) - 1);
  const tier = tierFromLogs(logs, line);
  const start = logsForTierUnlock(line, tier);
  const end =
    tier < count ? logsForTierUnlock(line, tier + 1) : start + size;
  const span = Math.max(1, end - start);
  const lit = Math.min(
    size,
    Math.floor(((logs - start) / span) * size) + 1
  );
  return {
    tier,
    lit,
    species: speciesName(line, tier),
    color: lineColor(line, tier),
  };
}

export function chosenTier(
  logs: number,
  selected: number | null,
  line: FishLineId = "classic"
) {
  const earned = tierFromLogs(Math.max(0, Math.floor(logs)), line);
  if (
    selected != null &&
    Number.isInteger(selected) &&
    selected >= 1 &&
    selected <= earned
  ) {
    return selected;
  }
  return earned;
}

export function appearanceLevel(
  logs: number,
  selected: number | null,
  line: FishLineId = "classic"
) {
  const safe = Math.max(0, Math.floor(logs));
  const earnedLevel = levelFromLogs(safe);
  const tier = chosenTier(safe, selected, line);
  // Current unlocked tip: grow with today's logs. Older pick: pin that species' look.
  if (tier === tierFromLogs(safe, line)) return earnedLevel;
  return previewLevelForTier(line, tier);
}

export type FishMood = "ok" | "hungry" | "weak" | "angry" | "sick" | "dying";

const HOUR_MS = 60 * 60 * 1000;

export function fishMood(
  lastFedAt: string | null | undefined,
  now: number,
  hasFood: boolean
): FishMood {
  if (hasFood || lastFedAt === undefined) return "ok";
  if (lastFedAt === null) return "hungry";
  const elapsed = now - new Date(lastFedAt).getTime();
  if (!Number.isFinite(elapsed) || elapsed < HOUR_MS) return "ok";
  if (elapsed < 3 * HOUR_MS) return "hungry";
  if (elapsed < 6 * HOUR_MS) return "weak";
  if (elapsed < 8 * HOUR_MS) return "angry";
  if (elapsed < 12 * HOUR_MS) return "sick";
  return "dying";
}

export function moodPace(mood: FishMood) {
  if (mood === "hungry") return 0.72;
  if (mood === "weak") return 0.5;
  if (mood === "angry") return 0.36;
  if (mood === "sick") return 0.2;
  if (mood === "dying") return 0;
  return 1;
}

export function fishProgress(
  logs: number,
  line: FishLineId = "classic"
): FishProgress {
  const safe = Math.max(0, Math.floor(logs));
  const level = levelFromLogs(safe);
  const info = tierInfo(level, line);
  const cur = logsForLevel(level);
  const next = logsForLevel(level + 1);
  const need = Math.max(1, next - cur);
  const xp = Math.max(0, safe - cur);
  return {
    level,
    ...info,
    stageLabel: info.species,
    xp,
    need,
    ratio: Math.min(1, xp / need),
  };
}
