import { NextResponse } from "next/server";
import { requireUser } from "@/lib/session";
import {
  cleanSystemName,
  cleanSystemNotes,
  deleteSystemLink,
  normalizeSystemUrl,
  readSystemKind,
  updateSystemLink,
} from "@/lib/system-links";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params) {
  try {
    const user = await requireUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json().catch(() => ({}));
    const patch: {
      name?: string;
      url?: string;
      notes?: string | null;
      kind?: ReturnType<typeof readSystemKind>;
    } = {};

    if (body.name !== undefined) {
      const name = cleanSystemName(body.name);
      if (!name) {
        return NextResponse.json(
          { error: "System name is required" },
          { status: 400 }
        );
      }
      patch.name = name;
    }
    if (body.url !== undefined) {
      const url = normalizeSystemUrl(body.url);
      if (!url) {
        return NextResponse.json(
          { error: "Enter a valid http or https link" },
          { status: 400 }
        );
      }
      patch.url = url;
    }
    if (body.notes !== undefined) {
      patch.notes = cleanSystemNotes(body.notes);
    }
    if (body.kind !== undefined) {
      patch.kind = readSystemKind(body.kind);
    }

    const link = await updateSystemLink(user.id, id, patch);
    if (!link) {
      return NextResponse.json({ error: "System not found" }, { status: 404 });
    }
    return NextResponse.json(link);
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Database error while updating the system link" },
      { status: 500 }
    );
  }
}

export async function DELETE(_request: Request, { params }: Params) {
  try {
    const user = await requireUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { id } = await params;
    const ok = await deleteSystemLink(user.id, id);
    if (!ok) {
      return NextResponse.json({ error: "System not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Database error while deleting the system link" },
      { status: 500 }
    );
  }
}
