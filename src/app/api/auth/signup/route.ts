import { NextResponse } from "next/server";
import { createUser, findUserByEmail, isEmail } from "@/lib/users";

export const runtime = "nodejs";

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const name = text(body?.name);
    const email = text(body?.email).toLowerCase();

    if (!name || name.length > 191) {
      return NextResponse.json(
        { error: "Enter a name." },
        { status: 400 }
      );
    }
    if (!isEmail(email) || email.length > 191) {
      return NextResponse.json(
        { error: "Enter a valid email." },
        { status: 400 }
      );
    }

    const existing = await findUserByEmail(email);
    if (existing) {
      return NextResponse.json(
        { error: "That email already has an account. Pick it on the sign-in screen." },
        { status: 409 }
      );
    }

    const user = await createUser({
      email,
      name,
      authType: "gmail",
    });

    return NextResponse.json({
      id: user.id,
      email: user.email,
      name: user.name,
    });
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (code === "ER_DUP_ENTRY") {
      return NextResponse.json(
        { error: "That email already has an account. Pick it on the sign-in screen." },
        { status: 409 }
      );
    }
    console.error(error);
    return NextResponse.json(
      { error: "Could not create the account." },
      { status: 500 }
    );
  }
}
