import type { TankFeed, TankFish, TankNotice } from "@/lib/tank-live";

async function publish(body: unknown) {
  const secret = process.env.AUTH_SECRET;
  if (!secret) return;
  const port = process.env.PORT || "3000";
  try {
    await fetch(`http://127.0.0.1:${port}/tank-live`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-tank-secret": secret,
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(2000),
    });
  } catch (error) {
    console.error("Could not publish the tank update", error);
  }
}

export function emitTankFeed(feed: TankFeed) {
  return publish(feed);
}

export function emitTankFish(fish: TankFish) {
  return publish({ event: "tank:fish", ...fish });
}

export function emitTankCatch(haul: { userId: string; name: string; active: boolean }) {
  return publish({ event: "tank:catch", ...haul });
}

export function emitTankNotice(notice: TankNotice & { userId: string }) {
  return publish({ event: "tank:notice", ...notice });
}
