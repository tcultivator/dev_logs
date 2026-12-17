import { randomUUID } from "crypto";
import { RowDataPacket } from "mysql2";
import { execute, query } from "@/lib/db";

export type AuthType = "google" | "gmail";
export type UserRole = "user" | "admin";

export type UserRecord = {
  id: string;
  email: string;
  name: string | null;
  image: string | null;
  password_hash: string | null;
  auth_type: AuthType;
  role: UserRole;
  created_at: Date;
  updated_at: Date;
};

type UserRow = RowDataPacket & UserRecord;

export function normalizeEmail(value: string) {
  return value.trim().toLowerCase();
}

export function isEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export async function findUserByEmail(email: string) {
  const rows = await query<UserRow[]>(
    `SELECT id, email, name, image, password_hash, auth_type, role, created_at, updated_at
     FROM users
     WHERE email = :email
     LIMIT 1`,
    { email: normalizeEmail(email) }
  );
  return rows[0] ?? null;
}

export async function findUserById(id: string) {
  const rows = await query<UserRow[]>(
    `SELECT id, email, name, image, password_hash, auth_type, role, created_at, updated_at
     FROM users
     WHERE id = :id
     LIMIT 1`,
    { id }
  );
  return rows[0] ?? null;
}

export async function listUsersForSelect() {
  const rows = await query<
    (RowDataPacket & {
      id: string;
      email: string;
      name: string | null;
      role: UserRole;
    })[]
  >(
    `SELECT id, email, name, role
     FROM users
     ORDER BY COALESCE(name, email) ASC`
  );

  return rows.map((row) => ({
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role === "admin" ? ("admin" as const) : ("user" as const),
  }));
}

export async function listUsersWithLogCounts() {
  const rows = await query<
    (RowDataPacket & {
      id: string;
      email: string;
      name: string | null;
      role: UserRole;
      log_count: number | string;
      latest_at: Date | string | null;
      created_at: Date;
    })[]
  >(
    `SELECT
       u.id,
       u.email,
       u.name,
       u.role,
       u.created_at,
       COUNT(e.id) AS log_count,
       MAX(e.updated_at) AS latest_at
     FROM users u
     LEFT JOIN entries e ON e.user_id = u.id
     GROUP BY u.id, u.email, u.name, u.role, u.created_at
     ORDER BY log_count DESC, u.email ASC`
  );

  return rows.map((row) => ({
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role === "admin" ? ("admin" as const) : ("user" as const),
    logCount: Number(row.log_count ?? 0),
    latestAt: row.latest_at
      ? new Date(row.latest_at).toISOString()
      : null,
    createdAt: new Date(row.created_at).toISOString(),
  }));
}

export async function createUser(input: {
  email: string;
  name?: string | null;
  image?: string | null;
  authType: AuthType;
  passwordHash?: string | null;
}) {
  const id = randomUUID();
  const email = normalizeEmail(input.email);
  await execute(
    `INSERT INTO users (id, email, name, image, password_hash, auth_type, role)
     VALUES (:id, :email, :name, :image, :passwordHash, :authType, 'user')`,
    {
      id,
      email,
      name: input.name ?? null,
      image: input.image ?? null,
      passwordHash: input.passwordHash ?? null,
      authType: input.authType,
    }
  );
  const user = await findUserById(id);
  if (!user) throw new Error("Could not create user");
  return user;
}

export function hasPassword(user: { password_hash: string | null }) {
  return typeof user.password_hash === "string" && user.password_hash.length > 0;
}
