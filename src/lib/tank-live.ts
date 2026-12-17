import { TIER_COUNT, isFishLine, type FishLineId } from "@/lib/fish";

export type TankFeed = {
  id: string;
  title: string;
  userId: string;
  name: string;
  logs: number;
};

export type TankFish = {
  userId: string;
  tier: number;
  line?: FishLineId;
  choice?: number | null;
  name?: string;
};

export type TankNoticeKind = "log" | "export" | "fish";

export type TankNotice = {
  id: string;
  name: string;
  text: string;
  kind?: TankNoticeKind;
};

export type TankCatch = {
  userId: string;
  name: string;
  active: boolean;
};

export function isTankCatch(value: unknown): value is TankCatch {
  if (!value || typeof value !== "object") return false;
  const haul = value as TankCatch;
  return (
    typeof haul.userId === "string" &&
    haul.userId.length > 0 &&
    typeof haul.name === "string" &&
    typeof haul.active === "boolean"
  );
}

/** Tank / notice label from email local-part (users.name is export-only). */
export function emailUsername(email?: string | null) {
  const local = (email ?? "").trim().split("@")[0] || "";
  return local || "Fish";
}

export function feederName(user: {
  name?: string | null;
  email?: string | null;
}) {
  return emailUsername(user.email);
}

export function isTankFeed(value: unknown): value is TankFeed {
  if (!value || typeof value !== "object") return false;
  const feed = value as TankFeed;
  return (
    typeof feed.id === "string" &&
    feed.id.length > 0 &&
    typeof feed.title === "string" &&
    typeof feed.userId === "string" &&
    feed.userId.length > 0 &&
    typeof feed.name === "string" &&
    typeof feed.logs === "number" &&
    Number.isFinite(feed.logs)
  );
}

export function isTankFish(value: unknown): value is TankFish {
  if (!value || typeof value !== "object") return false;
  const fish = value as TankFish;
  return (
    typeof fish.userId === "string" &&
    fish.userId.length > 0 &&
    Number.isInteger(fish.tier) &&
    fish.tier >= 1 &&
    fish.tier <= TIER_COUNT &&
    (fish.line === undefined || isFishLine(fish.line)) &&
    (fish.choice === undefined ||
      fish.choice === null ||
      (Number.isInteger(fish.choice) &&
        fish.choice >= 1 &&
        fish.choice <= TIER_COUNT)) &&
    (fish.name === undefined || typeof fish.name === "string")
  );
}

export function isTankNotice(value: unknown): value is TankNotice {
  if (!value || typeof value !== "object") return false;
  const notice = value as TankNotice;
  return (
    typeof notice.id === "string" &&
    notice.id.length > 0 &&
    typeof notice.name === "string" &&
    notice.name.length > 0 &&
    typeof notice.text === "string" &&
    notice.text.length > 0 &&
    notice.text.length <= 140 &&
    (notice.kind === undefined ||
      notice.kind === "log" ||
      notice.kind === "export" ||
      notice.kind === "fish")
  );
}
