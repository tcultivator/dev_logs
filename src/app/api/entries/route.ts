import { NextResponse } from "next/server";
import {
  DEFAULT_ENTRY_TYPE,
  ENTRY_TYPE_VALUES,
  EntryType,
  TICKET_STATUS_VALUES,
  TicketStatus,
  endOfDay,
  isTicketType,
  parseLocalDate,
  parseLoggedOn,
  startOfDay,
} from "@/lib/entries";
import { feederName } from "@/lib/tank-live";
import { emitTankFeed } from "@/lib/tank-live-server";
import {
  countEntries,
  createEntry,
  listEntries,
  listProjectTitles,
} from "@/lib/models";
import { requireUser } from "@/lib/session";

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const scopedUserId = searchParams.get("userId")?.trim() || "";
    if (scopedUserId && scopedUserId !== user.id) {
      if (user.role !== "admin") {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    }
    const targetUserId = scopedUserId || user.id;

    if (searchParams.get("count") === "1") {
      const scope = searchParams.get("scope");
      const stats = await countEntries(
        targetUserId,
        scope === "today" ? { day: "today" } : undefined
      );
      return NextResponse.json(stats);
    }
    if (searchParams.get("titles") === "1") {
      const projectId = searchParams.get("projectId")?.trim() || "";
      if (!projectId) {
        return NextResponse.json(
          { error: "projectId is required for titles" },
          { status: 400 }
        );
      }
      const titles = await listProjectTitles(targetUserId, projectId);
      return NextResponse.json({ titles });
    }
    const q = searchParams.get("q")?.trim() || undefined;
    const typeParam = searchParams.get("type");
    const statusParam = searchParams.get("status");
    const projectId = searchParams.get("projectId") || undefined;
    const today = searchParams.get("today") === "1";
    const date = searchParams.get("date");
    const fromParam = searchParams.get("from");
    const toParam = searchParams.get("to");
    const dateFieldParam = searchParams.get("dateField");

    const type =
      typeParam && ENTRY_TYPE_VALUES.includes(typeParam as EntryType)
        ? typeParam
        : undefined;

    let status: TicketStatus | TicketStatus[] | undefined;
    if (statusParam) {
      if (statusParam === "open") {
        status = ["OPEN", "IN_PROGRESS"];
      } else {
        const parts = statusParam
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean) as TicketStatus[];
        const valid = parts.filter((s) =>
          TICKET_STATUS_VALUES.includes(s)
        );
        if (valid.length === 1) status = valid[0];
        else if (valid.length > 1) status = valid;
      }
    }

    const dateField =
      dateFieldParam === "resolved_at" ? "resolved_at" : "created_at";

    let from: Date | undefined;
    let to: Date | undefined;

    if (fromParam || toParam) {
      const start = parseLocalDate(fromParam || toParam || toInputFallback());
      const end = parseLocalDate(toParam || fromParam || toInputFallback());
      from = startOfDay(start <= end ? start : end);
      to = endOfDay(start <= end ? end : start);
    } else if (today || date) {
      const base = date ? parseLocalDate(date) : new Date();
      from = startOfDay(base);
      to = endOfDay(base);
    }

    const entries = await listEntries({
      userId: targetUserId,
      q,
      type,
      status,
      projectId,
      from,
      to,
      dateField,
    });
    return NextResponse.json(entries);
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Database error. Is MySQL running and .env correct?" },
      { status: 500 }
    );
  }
}

function toInputFallback() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const title = String(body.title || "").trim().toUpperCase();
    const content = String(body.body || "").trim();
    const type = (body.type as EntryType) || DEFAULT_ENTRY_TYPE;
    const tags = body.tags ? String(body.tags).trim() : null;
    const projectId = body.projectId || null;
    const status =
      body.status && TICKET_STATUS_VALUES.includes(body.status)
        ? (body.status as TicketStatus)
        : undefined;
    const loggedOnResult = body.loggedOn
      ? parseLoggedOn(String(body.loggedOn))
      : null;
    if (loggedOnResult && !loggedOnResult.ok) {
      return NextResponse.json({ error: loggedOnResult.error }, { status: 400 });
    }

    if (!title || !content || !type) {
      return NextResponse.json(
        { error: "title, body, and type are required" },
        { status: 400 }
      );
    }

    if (!ENTRY_TYPE_VALUES.includes(type)) {
      return NextResponse.json({ error: "invalid type" }, { status: 400 });
    }

    if (isTicketType(type) && !projectId) {
      return NextResponse.json(
        { error: "project is required for logs" },
        { status: 400 }
      );
    }

    const entry = await createEntry({
      userId: user.id,
      title,
      body: content,
      type,
      tags,
      projectId,
      status,
      loggedOn: loggedOnResult?.ok ? loggedOnResult.date : null,
    });
    const stats = await countEntries(user.id, { day: "today" });
    await emitTankFeed({
      id: entry.id,
      title: entry.title,
      userId: user.id,
      name: feederName(user),
      logs: stats.total,
    });

    return NextResponse.json(entry, { status: 201 });
  } catch (error) {
    console.error(error);
    if (error instanceof Error && error.message === "PROJECT_NOT_FOUND") {
      return NextResponse.json({ error: "Project not found" }, { status: 400 });
    }
    return NextResponse.json(
      { error: "Database error while creating entry" },
      { status: 500 }
    );
  }
}
