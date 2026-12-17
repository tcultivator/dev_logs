import { NextResponse } from "next/server";

export const runtime = "nodejs";

/** Password signup is disabled; accounts are chosen from the user list. */
export async function POST() {
  return NextResponse.json(
    { error: "Sign-up with email and password is disabled. Pick a user on the start screen." },
    { status: 410 }
  );
}
