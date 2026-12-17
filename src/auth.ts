import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { authConfig } from "@/auth.config";
import { LoginError } from "@/lib/login-error";
import { findUserById } from "@/lib/users";

function text(value: unknown) {
  return typeof value === "string" ? value : "";
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: {
        userId: {},
      },
      authorize: async (credentials) => {
        const userId = text(credentials?.userId).trim();
        if (!userId) throw new LoginError("invalid_user");

        const existing = await findUserById(userId);
        if (!existing) throw new LoginError("invalid_user");

        return {
          id: existing.id,
          email: existing.email,
          name: existing.name,
          role: existing.role === "admin" ? "admin" : "user",
        };
      },
    }),
  ],
  callbacks: {
    ...authConfig.callbacks,
    async jwt({ token, user }) {
      if (user) {
        token.sub = user.id;
        token.email = user.email;
        token.name = user.name; // users.name column
        token.role = user.role === "admin" ? "admin" : "user";
      }
      return token;
    },
  },
});
