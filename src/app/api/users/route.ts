import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/session";
import { listUsersWithLogCounts } from "@/lib/users";

export async function GET() {
  try {
    const admin = await requireAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const users = await listUsersWithLogCounts();
    return NextResponse.json(users);
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Database error. Is MySQL running and .env correct?" },
      { status: 500 }
    );
  }
}
