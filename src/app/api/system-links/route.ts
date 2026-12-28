import { NextResponse } from "next/server";
import { requireUser } from "@/lib/session";
import {
  cleanSystemName,
  cleanSystemNotes,
  createSystemLink,
  listSystemLinks,
  normalizeSystemUrl,
  readSystemKind,
} from "@/lib/system-links";

export async function GET() {
  try {
    const user = await requireUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const links = await listSystemLinks(user.id);
    return NextResponse.json(links);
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
    const name = cleanSystemName(body.name);
    const url = normalizeSystemUrl(body.url);
    const notes = cleanSystemNotes(body.notes);
    const kind = readSystemKind(body.kind);

    if (!name) {
      return NextResponse.json({ error: "System name is required" }, { status: 400 });
    }
    if (!url) {
      return NextResponse.json(
        { error: "Enter a valid http or https link" },
        { status: 400 }
      );
    }

    const link = await createSystemLink(user.id, { name, url, notes, kind });
    return NextResponse.json(link, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Database error while saving the system link" },
      { status: 500 }
    );
  }
}
