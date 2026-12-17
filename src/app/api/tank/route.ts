import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { isFishLine } from "@/lib/fish";
import { listTankMates, setFishChoice } from "@/lib/models";
import { requireUser } from "@/lib/session";
import { feederName } from "@/lib/tank-live";
import { emitTankCatch, emitTankFish, emitTankNotice } from "@/lib/tank-live-server";

const NOTICE_TEXT = {
  export_txt: "exported a daily accomplishment",
  export_txt_range: "exported a date-range accomplishment",
  export_docx: "exported a consolidated report",
} as const;

export async function GET() {
  try {
    const user = await requireUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const fish = await listTankMates();
    return NextResponse.json({ fish });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Database error. Is MySQL running and .env correct?" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await requireUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const body = await request.json().catch(() => ({}));
    const line = isFishLine(body.line) ? body.line : undefined;
    const hasTier = body.tier !== undefined && body.tier !== null;
    if (!line && !hasTier) {
      return NextResponse.json({ error: "Choose a fish line." }, { status: 400 });
    }
    const saved = await setFishChoice(user.id, {
      line,
      tier: hasTier ? Number(body.tier) : undefined,
    });
    if (!saved) {
      return NextResponse.json(
        { error: "That fish is still locked." },
        { status: 400 }
      );
    }
    await emitTankFish({
      userId: user.id,
      tier: saved.worn,
      choice: saved.tier,
      line: saved.line,
      name: feederName(user),
    });
    return NextResponse.json({ ok: true, tier: saved.tier, line: saved.line });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Database error. Is MySQL running and .env correct?" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const body = await request.json().catch(() => ({}));
    if (typeof body.catch === "boolean") {
      await emitTankCatch({
        userId: user.id,
        name: feederName(user),
        active: body.catch,
      });
      return NextResponse.json({ ok: true });
    }
    const kind = String(body.kind || "");
    const text = NOTICE_TEXT[kind as keyof typeof NOTICE_TEXT];
    if (!text) {
      return NextResponse.json({ error: "Unknown notice." }, { status: 400 });
    }
    await emitTankNotice({
      id: randomUUID(),
      userId: user.id,
      name: feederName(user),
      text,
      kind: "export",
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Could not share that notice." },
      { status: 500 }
    );
  }
}
