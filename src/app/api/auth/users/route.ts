import { NextResponse } from "next/server";
import { listUsersForSelect } from "@/lib/users";

export const runtime = "nodejs";

export async function GET() {
  try {
    const users = await listUsersForSelect();
    return NextResponse.json(users);
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Database error. Is MySQL running and .env correct?" },
      { status: 500 }
    );
  }
}
