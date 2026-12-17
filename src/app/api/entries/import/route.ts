import { NextResponse } from "next/server";
import { saveAccomplishmentImport } from "@/lib/accomplishment-import";
import { countEntries } from "@/lib/models";
import { requireUser } from "@/lib/session";
import { feederName } from "@/lib/tank-live";
import { emitTankFeed } from "@/lib/tank-live-server";

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const text = String(body.text || "");
    if (!text.trim()) {
      return NextResponse.json(
        { error: "Paste a daily accomplishment first." },
        { status: 400 }
      );
    }

    const result = await saveAccomplishmentImport(user.id, text);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    const stats = await countEntries(user.id, { day: "today" });
    const start = Math.max(0, stats.total - result.entries.length);
    const name = feederName(user);
    for (let index = 0; index < result.entries.length; index += 1) {
      const entry = result.entries[index];
      await emitTankFeed({
        id: entry.id,
        title: entry.title,
        userId: user.id,
        name,
        logs: start + index + 1,
      });
    }

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Could not create logs from that accomplishment." },
      { status: 500 }
    );
  }
}
