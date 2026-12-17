export const ENTRY_TYPE_VALUES = [
  "TASKS",
  "ISSUES",
  "NEXT",
  "TIME",
  "PROGRESS",
  "REMARKS",
] as const;

export type EntryType = (typeof ENTRY_TYPE_VALUES)[number];

export const DEFAULT_ENTRY_TYPE: EntryType = "TASKS";

export const ENTRY_TYPES: {
  value: EntryType;
  label: string;
  heading: string;
  color: string;
}[] = [
  { value: "TASKS", label: "Tasks Completed", heading: "Tasks Completed:", color: "#0f766e" },
  { value: "ISSUES", label: "Issues Encountered", heading: "Issues Encountered:", color: "#b45309" },
  { value: "NEXT", label: "Next Tasks", heading: "Next Tasks:", color: "#1d4ed8" },
  { value: "TIME", label: "Time Spent", heading: "Time Spent: ", color: "#7c3aed" },
  { value: "PROGRESS", label: "Progress (%)", heading: "Progress (%):", color: "#15803d" },
  { value: "REMARKS", label: "Remarks", heading: "Remarks:", color: "#64748b" },
];

const LEGACY_ENTRY_TYPES: Record<string, EntryType> = {
  TICKET: "TASKS",
  LEARNING: "TASKS",
  DB_CHANGE: "TASKS",
  SQL: "TASKS",
  SNIPPET: "TASKS",
};

export function normalizeEntryType(value: string): EntryType {
  if ((ENTRY_TYPE_VALUES as readonly string[]).includes(value)) {
    return value as EntryType;
  }
  return LEGACY_ENTRY_TYPES[value] ?? "TASKS";
}

export const TICKET_STATUS_VALUES = ["OPEN", "IN_PROGRESS", "DONE"] as const;

export type TicketStatus = (typeof TICKET_STATUS_VALUES)[number];

export const TICKET_STATUSES: {
  value: TicketStatus;
  label: string;
}[] = [
  { value: "OPEN", label: "Open" },
  { value: "IN_PROGRESS", label: "In Progress" },
  { value: "DONE", label: "Done" },
];

export const OPEN_TICKET_STATUSES: TicketStatus[] = ["OPEN", "IN_PROGRESS"];

export function typeMeta(type: EntryType) {
  return ENTRY_TYPES.find((t) => t.value === type) ?? ENTRY_TYPES[0];
}

export function statusMeta(status: TicketStatus | null | undefined) {
  if (!status) return null;
  return TICKET_STATUSES.find((s) => s.value === status) ?? null;
}

export function isTicketType(type: EntryType) {
  return type === "TASKS";
}

export function isOpenTicketStatus(status: TicketStatus | null | undefined) {
  return status === "OPEN" || status === "IN_PROGRESS";
}

export function parseTags(tags: string | null | undefined): string[] {
  if (!tags?.trim()) return [];
  return tags
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
}

export function formatTags(tags: string[]): string {
  return tags.join(", ");
}

export function startOfDay(date = new Date()) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function endOfDay(date = new Date()) {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
}

/** Parse YYYY-MM-DD as a local calendar day (avoids UTC shift). */
export function parseLocalDate(value: string) {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

/** Noon on a past or current day, so the log lands in that day's accomplishment. */
export function parseLoggedOn(
  value: string
): { ok: true; date: Date } | { ok: false; error: string } {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return { ok: false, error: "Enter a valid accomplishment date." };
  }
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(y, m - 1, d, 12, 0, 0, 0);
  if (
    date.getFullYear() !== y ||
    date.getMonth() !== m - 1 ||
    date.getDate() !== d
  ) {
    return { ok: false, error: "Enter a valid accomplishment date." };
  }
  if (date > endOfDay(new Date())) {
    return {
      ok: false,
      error: "The accomplishment date cannot be in the future.",
    };
  }
  return { ok: true, date };
}

export function formatDate(date: Date | string) {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString(undefined, {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function formatTime(date: Date | string) {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function isCodeType(_type: EntryType) {
  return false;
}
