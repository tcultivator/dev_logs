import type { NextAuthConfig } from "next-auth";
import { NextResponse } from "next/server";

const publicPages = new Set(["/login", "/signup"]);

export const authConfig = {
  trustHost: true,
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [],
  callbacks: {
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub || "";
        session.user.role = token.role === "admin" ? "admin" : "user";
        // users.name from login (null stays empty so export can fall back cleanly)
        session.user.name =
          typeof token.name === "string" ? token.name : null;
        if (typeof token.email === "string") {
          session.user.email = token.email;
        }
      }
      return session;
    },
    authorized({ auth, request }) {
      const { pathname } = request.nextUrl;
      if (pathname.startsWith("/api/auth")) return true;

      const isLoggedIn = Boolean(auth?.user?.id);
      const isPublic = publicPages.has(pathname);

      if (!isLoggedIn) {
        if (isPublic) return true;
        if (pathname.startsWith("/api/")) {
          return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }
        return false;
      }

      if (isPublic) {
        return NextResponse.redirect(new URL("/", request.nextUrl));
      }

      return true;
    },
  },
} satisfies NextAuthConfig;
