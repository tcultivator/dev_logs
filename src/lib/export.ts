import { ENTRY_TYPES, EntryType, TicketStatus, formatDate } from "@/lib/entries";

export type ExportEntry = {
  title: string;
  body: string;
  type: EntryType;
  done: boolean;
  status?: TicketStatus | null;
  projectName?: string | null;
};

function stripBulletPrefix(line: string) {
  return line.replace(/^\s*(?:[-*•–—▪▸►●○]|[\d]+[.)])\s+/, "").trim();
}

function toBulletLines(note: string) {
  return note
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => `- ${stripBulletPrefix(line)}`);
}

function sectionText(entries: ExportEntry[], type: EntryType) {
  const groups = new Map<string, { project: string; blocks: string[] }>();

  for (const entry of entries) {
    if (entry.type !== type) continue;
    if (type === "TASKS" && entry.status !== "DONE" && !entry.done) continue;

    const title = entry.title.trim();
    const body = entry.body.trim();
    const notes =
      body && body !== title ? toBulletLines(body) : toBulletLines(title || body);
    if (!notes.length) continue;

    const project = entry.projectName?.trim() || "";
    const key = project.toLowerCase();
    let group = groups.get(key);
    if (!group) {
      group = { project, blocks: [] };
      groups.set(key, group);
    }

    group.blocks.push(
      title && body && body !== title ? `${title}\n${notes.join("\n")}` : notes.join("\n")
    );
  }

  return Array.from(groups.values())
    .map((group) => {
      const body = group.blocks.join("\n\n");
      return group.project ? `[${group.project}]\n\n${body}` : body;
    })
    .join("\n\n");
}

function sectionBlock(heading: string, body: string) {
  const text = body.trim();
  return text ? `${heading}\n\n${text}` : `${heading}\n`;
}

export function buildDailyAccomplishmentText(options: {
  name?: string;
  date: Date | string;
  dateEnd?: Date | string;
  entries: ExportEntry[];
}) {
  const startLabel = formatDate(options.date);
  const endLabel = options.dateEnd ? formatDate(options.dateEnd) : null;
  const reportDate =
    endLabel && endLabel !== startLabel
      ? `${startLabel} - ${endLabel}`
      : startLabel;
  const name = options.name?.trim() || "";
  const logs = options.entries;

  return [
    "DAILY ACCOMPLISHMENT",
    "",
    `Name: ${name}`,
    `Date: ${reportDate}`,
    "",
    ...ENTRY_TYPES.map((section) =>
      sectionBlock(section.heading, sectionText(logs, section.value))
    ),
    "",
  ].join("\n");
}

export function downloadTextFile(filename: string, content: string) {
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function toInputDate(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function parseInputDate(value: string) {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, m - 1, d);
}
