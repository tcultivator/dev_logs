import { randomUUID } from "crypto";
import { RowDataPacket } from "mysql2";
import { execute, query } from "@/lib/db";

export const SYSTEM_KINDS = ["live", "staging", "local", "other"] as const;
export type SystemKind = (typeof SYSTEM_KINDS)[number];

export type SystemLink = {
  id: string;
  name: string;
  url: string;
  notes: string | null;
  kind: SystemKind;
  createdAt: string;
  updatedAt: string;
};

type SystemLinkRow = RowDataPacket & {
  id: string;
  name: string;
  url: string;
  notes: string | null;
  kind: string | null;
  created_at: Date | string;
  updated_at: Date | string;
};

let tableReady = false;

function toIso(value: Date | string) {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

export function isSystemKind(value: unknown): value is SystemKind {
  return (
    typeof value === "string" &&
    (SYSTEM_KINDS as readonly string[]).includes(value)
  );
}

export function readSystemKind(value: unknown): SystemKind {
  return isSystemKind(value) ? value : "other";
}

export function normalizeSystemUrl(raw: unknown) {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const withScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)
    ? trimmed
    : `http://${trimmed}`;
  try {
    const parsed = new URL(withScheme);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    if (!parsed.hostname) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function cleanSystemName(raw: unknown) {
  if (typeof raw !== "string") return "";
  return raw.trim().slice(0, 191);
}

export function cleanSystemNotes(raw: unknown) {
  if (raw == null) return null;
  if (typeof raw !== "string") return null;
  const notes = raw.trim().slice(0, 500);
  return notes || null;
}

function mapLink(row: SystemLinkRow): SystemLink {
  return {
    id: String(row.id),
    name: row.name,
    url: row.url,
    notes: row.notes,
    kind: readSystemKind(row.kind),
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
  };
}

export async function ensureSystemLinksTable() {
  if (tableReady) return;
  await execute(
    `CREATE TABLE IF NOT EXISTS system_links (
      id VARCHAR(36) NOT NULL,
      user_id VARCHAR(36) NOT NULL,
      name VARCHAR(191) NOT NULL,
      url VARCHAR(2048) NOT NULL,
      notes VARCHAR(500) NULL,
      kind VARCHAR(32) NULL,
      created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
      PRIMARY KEY (id),
      KEY system_links_user_id_idx (user_id),
      CONSTRAINT system_links_user_id_fkey
        FOREIGN KEY (user_id) REFERENCES users (id)
        ON DELETE CASCADE
        ON UPDATE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci`
  );
  tableReady = true;
}

export async function listSystemLinks(userId: string) {
  await ensureSystemLinksTable();
  const rows = await query<SystemLinkRow[]>(
    `SELECT id, name, url, notes, kind, created_at, updated_at
     FROM system_links
     WHERE user_id = :userId
     ORDER BY name ASC, created_at ASC`,
    { userId }
  );
  return rows.map(mapLink);
}

export async function getSystemLink(userId: string, id: string) {
  await ensureSystemLinksTable();
  const rows = await query<SystemLinkRow[]>(
    `SELECT id, name, url, notes, kind, created_at, updated_at
     FROM system_links
     WHERE id = :id AND user_id = :userId`,
    { id, userId }
  );
  return rows[0] ? mapLink(rows[0]) : null;
}

export async function createSystemLink(
  userId: string,
  input: { name: string; url: string; notes: string | null; kind: SystemKind }
) {
  await ensureSystemLinksTable();
  const id = randomUUID();
  await execute(
    `INSERT INTO system_links (id, user_id, name, url, notes, kind)
     VALUES (:id, :userId, :name, :url, :notes, :kind)`,
    { id, userId, ...input }
  );
  return getSystemLink(userId, id);
}

export async function updateSystemLink(
  userId: string,
  id: string,
  input: Partial<{
    name: string;
    url: string;
    notes: string | null;
    kind: SystemKind;
  }>
) {
  const current = await getSystemLink(userId, id);
  if (!current) return null;

  const fields: string[] = [];
  const params: Record<string, string | null> = { id, userId };

  if (input.name !== undefined) {
    fields.push("name = :name");
    params.name = input.name;
  }
  if (input.url !== undefined) {
    fields.push("url = :url");
    params.url = input.url;
  }
  if (input.notes !== undefined) {
    fields.push("notes = :notes");
    params.notes = input.notes;
  }
  if (input.kind !== undefined) {
    fields.push("kind = :kind");
    params.kind = input.kind;
  }
  if (!fields.length) return current;

  await execute(
    `UPDATE system_links SET ${fields.join(", ")} WHERE id = :id AND user_id = :userId`,
    params
  );
  return getSystemLink(userId, id);
}

export async function deleteSystemLink(userId: string, id: string) {
  await ensureSystemLinksTable();
  const result = await execute(
    `DELETE FROM system_links WHERE id = :id AND user_id = :userId`,
    { id, userId }
  );
  return result.affectedRows > 0;
}
