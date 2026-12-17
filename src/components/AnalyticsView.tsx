"use client";

import { useEffect, useId, useMemo, useState, type MouseEvent } from "react";
import {
  ENTRY_TYPES,
  EntryType,
  TICKET_STATUSES,
  TicketStatus,
  isTicketType,
} from "@/lib/entries";
import { parseInputDate, toInputDate } from "@/lib/export";

type Project = {
  id: string;
  name: string;
};

type Entry = {
  id: string;
  type: EntryType;
  status: TicketStatus | null;
  createdAt: string;
  project: { id: string; name: string } | null;
};

const PRESETS = [
  { id: "7", days: 7, label: "7 days" },
  { id: "30", days: 30, label: "30 days" },
  { id: "90", days: 90, label: "90 days" },
  { id: "month", days: 0, label: "This month" },
];

const STATUS_COLOR: Record<TicketStatus, string> = {
  OPEN: "#ff9b73",
  IN_PROGRESS: "#8b7cff",
  DONE: "#b6e7a0",
};

const TYPE_COLOR: Record<EntryType, string> = {
  TASKS: "#8b7cff",
  ISSUES: "#ff9b73",
  NEXT: "#7dd3fc",
  TIME: "#c4b5fd",
  PROGRESS: "#b6e7a0",
  REMARKS: "#e7c15a",
};

const PROJECT_COLORS = ["#8b7cff", "#7dd3fc", "#b6e7a0", "#e7c15a", "#ff9b73", "#f0abfc"];

function daysAgoInput(days: number) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return toInputDate(date);
}

function startOfMonthInput() {
  const date = new Date();
  date.setDate(1);
  return toInputDate(date);
}

function prettyDate(iso: string) {
  return parseInputDate(iso).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

function eachDay(from: string, to: string) {
  const start = parseInputDate(from);
  const end = parseInputDate(to);
  const days: string[] = [];
  const cursor = new Date(start);
  while (cursor <= end && days.length < 400) {
    days.push(toInputDate(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }
  return days;
}

function weekStart(iso: string) {
  const date = parseInputDate(iso);
  const day = date.getDay();
  const mondayOffset = day === 0 ? -6 : 1 - day;
  date.setDate(date.getDate() + mondayOffset);
  return toInputDate(date);
}

function shortLabel(iso: string) {
  const date = parseInputDate(iso);
  return `${date.getMonth() + 1}/${date.getDate()}`;
}

function buildSeries(entries: Entry[], from: string, to: string) {
  const days = eachDay(from, to);
  const counts = new Map<string, number>();
  for (const entry of entries) {
    const key = toInputDate(new Date(entry.createdAt));
    counts.set(key, (counts.get(key) || 0) + 1);
  }

  if (days.length <= 42) {
    return {
      weekly: false,
      points: days.map((day) => ({
        key: day,
        label: shortLabel(day),
        full: prettyDate(day),
        value: counts.get(day) || 0,
      })),
    };
  }

  const weeks = new Map<string, number>();
  for (const day of days) {
    const week = weekStart(day);
    weeks.set(week, (weeks.get(week) || 0) + (counts.get(day) || 0));
  }
  return {
    weekly: true,
    points: [...weeks.entries()].map(([key, value]) => ({
      key,
      label: shortLabel(key),
      full: prettyDate(key),
      value,
    })),
  };
}

function axisMax(value: number) {
  if (value <= 5) return Math.max(1, value);
  const exp = 10 ** Math.floor(Math.log10(value));
  const fraction = value / exp;
  const nice = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 5 ? 5 : 10;
  return nice * exp;
}

function tickText(value: number) {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

function AreaChart({
  points,
  weekly,
}: {
  points: { key: string; label: string; full: string; value: number }[];
  weekly: boolean;
}) {
  const fillId = useId().replace(/:/g, "");
  const [hover, setHover] = useState<number | null>(null);
  const peakIndex = points.reduce(
    (best, point, index, all) => (point.value >= all[best].value ? index : best),
    0
  );
  const active = hover ?? (points.length ? peakIndex : null);
  const width = 720;
  const height = 248;
  const pad = { top: 18, right: 16, bottom: 32, left: 36 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const yMax = axisMax(Math.max(0, ...points.map((point) => point.value)));
  const step = Math.max(1, Math.ceil(points.length / 6));

  function xAt(index: number) {
    if (points.length <= 1) return pad.left + innerW / 2;
    return pad.left + (index / (points.length - 1)) * innerW;
  }

  function yAt(value: number) {
    return pad.top + innerH - (value / yMax) * innerH;
  }

  const coords = points.map((point, index) => ({
    x: xAt(index),
    y: yAt(point.value),
  }));
  const line = coords
    .map((point, index) => `${index === 0 ? "M" : "L"}${point.x.toFixed(1)},${point.y.toFixed(1)}`)
    .join(" ");
  const baseline = yAt(0).toFixed(1);
  const area =
    coords.length > 0
      ? `${line} L${coords[coords.length - 1].x.toFixed(1)},${baseline} L${coords[0].x.toFixed(1)},${baseline} Z`
      : "";
  const ticks = [yMax, yMax / 2, 0];
  const hovered = active == null ? null : points[active];

  function hoverAt(event: MouseEvent<SVGSVGElement>) {
    if (!points.length) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * width;
    if (points.length === 1) {
      setHover(0);
      return;
    }
    const ratio = (x - pad.left) / innerW;
    setHover(Math.max(0, Math.min(points.length - 1, Math.round(ratio * (points.length - 1)))));
  }

  return (
    <div className="area-chart">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Logs over time"
        onPointerMove={hoverAt}
        onPointerLeave={() => setHover(null)}
      >
        <defs>
          <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#8b7cff" stopOpacity="0.42" />
            <stop offset="100%" stopColor="#8b7cff" stopOpacity="0" />
          </linearGradient>
        </defs>
        {ticks.map((tick) => (
          <g key={tick}>
            <line
              x1={pad.left}
              x2={width - pad.right}
              y1={yAt(tick)}
              y2={yAt(tick)}
              className="area-grid"
            />
            <text x={pad.left - 8} y={yAt(tick) + 4} className="area-tick" textAnchor="end">
              {tickText(tick)}
            </text>
          </g>
        ))}
        {area ? <path d={area} fill={`url(#${fillId})`} /> : null}
        {line ? <path d={line} className="area-line" /> : null}
        {active != null && coords[active] ? (
          <g>
            <line
              x1={coords[active].x}
              x2={coords[active].x}
              y1={pad.top}
              y2={pad.top + innerH}
              className="area-guide"
            />
            <circle cx={coords[active].x} cy={coords[active].y} r="5" className="area-dot" />
          </g>
        ) : null}
        {points.map((point, index) => {
          const show = index === 0 || index === points.length - 1 || index % step === 0;
          if (!show) return null;
          return (
            <text
              key={point.key}
              x={xAt(index)}
              y={height - 8}
              className="area-label"
              textAnchor={index === 0 ? "start" : index === points.length - 1 ? "end" : "middle"}
            >
              {point.label}
            </text>
          );
        })}
      </svg>
      {hovered && active != null ? (
        <div
          className="area-tip"
          style={{
            left: `${Math.min(92, Math.max(8, (xAt(active) / width) * 100))}%`,
          }}
        >
          <strong>{hovered.value}</strong>
          <span>
            {hover == null ? "Busiest · " : weekly ? "Week of " : ""}
            {hovered.full}
          </span>
        </div>
      ) : null}
    </div>
  );
}

function Donut({
  rows,
  caption,
  selected,
  onSelect,
}: {
  rows: { key: string; label: string; value: number; color: string }[];
  caption: string;
  selected?: string;
  onSelect?: (key: string) => void;
}) {
  const total = rows.reduce((sum, row) => sum + row.value, 0);
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const parts = rows.filter((row) => row.value > 0);
  const gap = parts.length > 1 ? 3 : 0;
  let cursor = 0;

  return (
    <div className="donut-wrap">
      <svg className="donut" viewBox="0 0 120 120" role="img" aria-label={caption}>
        <circle cx="60" cy="60" r={radius} className="donut-track" />
        {parts.map((row) => {
          const length = Math.max(0, (row.value / total) * circumference - gap);
          const node = (
            <circle
              key={row.label}
              cx="60"
              cy="60"
              r={radius}
              className="donut-slice"
              stroke={row.color}
              strokeDasharray={`${length} ${circumference - length}`}
              strokeDashoffset={-cursor}
              transform="rotate(-90 60 60)"
            />
          );
          cursor += length + gap;
          return node;
        })}
        <text x="60" y="58" className="donut-total" textAnchor="middle">
          {total}
        </text>
        <text x="60" y="74" className="donut-caption" textAnchor="middle">
          {caption}
        </text>
      </svg>
      <ul className="donut-legend">
        {rows.map((row) => (
          <li key={row.key} className={row.value === 0 ? "is-zero" : ""}>
            <button
              type="button"
              aria-pressed={selected === row.key}
              onClick={() => onSelect?.(row.key)}
            >
              <i style={{ background: row.color }} />
              <span>{row.label}</span>
              <b>
                {row.value}
                <em>{total ? ` ${Math.round((row.value / total) * 100)}%` : ""}</em>
              </b>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function BarList({
  rows,
  selected,
  onSelect,
}: {
  rows: { id: string; label: string; value: number; color: string }[];
  selected?: string;
  onSelect?: (id: string) => void;
}) {
  const max = Math.max(1, ...rows.map((row) => row.value));
  const total = rows.reduce((sum, row) => sum + row.value, 0);
  return (
    <div className="bar-list">
      {rows.map((row) => (
        <button
          key={row.label}
          type="button"
          className="bar-row bar-hit"
          disabled={!row.id}
          aria-pressed={Boolean(row.id) && selected === row.id}
          onClick={() => row.id && onSelect?.(row.id)}
        >
          <span className="bar-label">{row.label}</span>
          <div className="bar-track" aria-hidden>
            <div
              className="bar-fill"
              style={{
                width: `${(row.value / max) * 100}%`,
                background: row.color,
              }}
            />
          </div>
          <b>
            {row.value}
            <em>{total ? ` ${Math.round((row.value / total) * 100)}%` : ""}</em>
          </b>
        </button>
      ))}
    </div>
  );
}

export default function AnalyticsView({ projects }: { projects: Project[] }) {
  const [preset, setPreset] = useState("30");
  const [from, setFrom] = useState(() => daysAgoInput(29));
  const [to, setTo] = useState(() => toInputDate());
  const [projectId, setProjectId] = useState("");
  const [type, setType] = useState("");
  const [status, setStatus] = useState<TicketStatus | "">("");
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const params = new URLSearchParams({ from, to });
        if (projectId) params.set("projectId", projectId);
        const res = await fetch(`/api/entries?${params}`);
        if (res.status === 401) {
          window.location.assign("/login");
          return;
        }
        if (res.status === 403) {
          throw new Error("You do not have access to that.");
        }
        if (!res.ok) throw new Error("Failed to load analytics");
        const data = (await res.json()) as Entry[];
        if (!cancelled) setEntries(data);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load analytics");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [from, to, projectId]);

  const visible = useMemo(() => {
    return entries.filter((entry) => {
      if (type && entry.type !== type) return false;
      if (status && (!isTicketType(entry.type) || (entry.status || "OPEN") !== status)) {
        return false;
      }
      return true;
    });
  }, [entries, type, status]);

  const series = useMemo(() => buildSeries(visible, from, to), [visible, from, to]);

  const typeRows = useMemo(
    () =>
      ENTRY_TYPES.map((item) => ({
        key: item.value,
        label: item.label,
        value: entries.filter((entry) => {
          if (status && (!isTicketType(entry.type) || (entry.status || "OPEN") !== status)) {
            return false;
          }
          return entry.type === item.value;
        }).length,
        color: TYPE_COLOR[item.value],
      })),
    [entries, status]
  );

  const statusRows = useMemo(() => {
    const tickets = entries.filter(
      (entry) => isTicketType(entry.type) && (!type || entry.type === type)
    );
    return TICKET_STATUSES.map((item) => ({
      key: item.value,
      label: item.label,
      value: tickets.filter((entry) => (entry.status || "OPEN") === item.value).length,
      color: STATUS_COLOR[item.value],
    }));
  }, [entries, type]);

  const projectRows = useMemo(() => {
    const counts = new Map<string, number>();
    for (const entry of visible) {
      const name = entry.project?.name || "No project";
      counts.set(name, (counts.get(name) || 0) + 1);
    }
    const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]);
    const top = sorted.slice(0, 6);
    const rest = sorted.slice(6).reduce((sum, [, count]) => sum + count, 0);
    const rows = top.map(([label, value], index) => ({
      id: projects.find((project) => project.name === label)?.id || "",
      label,
      value,
      color: PROJECT_COLORS[index % PROJECT_COLORS.length],
    }));
    if (rest > 0) rows.push({ id: "", label: "Other", value: rest, color: "#98a2b3" });
    return rows;
  }, [visible, projects]);

  const ticketCount = statusRows.reduce((sum, row) => sum + row.value, 0);
  const doneCount = visible.filter(
    (entry) => isTicketType(entry.type) && (entry.status || "OPEN") === "DONE"
  ).length;
  const openCount = visible.filter(
    (entry) => isTicketType(entry.type) && (entry.status || "OPEN") !== "DONE"
  ).length;
  const activeDays = series.points.filter((point) => point.value > 0).length;
  const peak = series.points.reduce(
    (best, point) => (point.value > best.value ? point : best),
    series.points[0] || { label: "—", value: 0, key: "" }
  );

  function applyPreset(id: string, days: number) {
    setPreset(id);
    setFrom(id === "month" ? startOfMonthInput() : daysAgoInput(days - 1));
    setTo(toInputDate());
  }

  function toggle(current: string, next: string, set: (value: string) => void) {
    set(current === next ? "" : next);
  }

  function pickStatus(key: string) {
    setStatus((current) => (current === key ? "" : (key as TicketStatus)));
  }

  function clearFilters() {
    setProjectId("");
    setType("");
    setStatus("");
  }

  const projectName = projects.find((project) => project.id === projectId)?.name;
  const typeName = ENTRY_TYPES.find((item) => item.value === type)?.label;
  const statusName = TICKET_STATUSES.find((item) => item.value === status)?.label;
  const hasFilters = Boolean(projectId || type || status);

  function onFrom(value: string) {
    setPreset("custom");
    setFrom(value);
    if (value && to && value > to) setTo(value);
  }

  function onTo(value: string) {
    setPreset("custom");
    setTo(value);
    if (value && from && value < from) setFrom(value);
  }

  return (
    <div className="analytics">
      <header className="page-hero">
        <div className="page-hero-text">
          <h1>Analytics</h1>
          <p>See when logs were added, then narrow them by project, type, or status.</p>
        </div>
      </header>

      <div className="filter-panel">
        <div className="preset-row">
          {PRESETS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`preset${preset === item.id ? " preset--active" : ""}`}
              onClick={() => applyPreset(item.id, item.days)}
            >
              {item.label}
            </button>
          ))}
          <span className="analytics-range">
            {prettyDate(from)} – {prettyDate(to)}
          </span>
        </div>
        <div className="filters">
          <label className="field">
            <span>From</span>
            <input type="date" value={from} onChange={(e) => onFrom(e.target.value)} />
          </label>
          <label className="field">
            <span>To</span>
            <input type="date" value={to} onChange={(e) => onTo(e.target.value)} />
          </label>
          <label className="field">
            <span>Project</span>
            <select
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
            >
              <option value="">All projects</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Type</span>
            <select value={type} onChange={(e) => setType(e.target.value)}>
              <option value="">All types</option>
              {ENTRY_TYPES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        {hasFilters ? (
          <div className="filter-chips">
            {projectName ? (
              <button type="button" className="filter-chip" onClick={() => setProjectId("")}>
                Project: {projectName} ×
              </button>
            ) : null}
            {typeName ? (
              <button type="button" className="filter-chip" onClick={() => setType("")}>
                Type: {typeName} ×
              </button>
            ) : null}
            {statusName ? (
              <button type="button" className="filter-chip" onClick={() => setStatus("")}>
                Status: {statusName} ×
              </button>
            ) : null}
            <button type="button" className="filter-chip filter-chip--clear" onClick={clearFilters}>
              Clear
            </button>
          </div>
        ) : null}
      </div>

      {error ? <div className="error">{error}</div> : null}

      <div className="metric-row">
        <div className="metric">
          <b>{visible.length}</b>
          <span>Logs in this view</span>
        </div>
        <div className="metric">
          <b>{doneCount}</b>
          <span>Finished</span>
        </div>
        <div className="metric">
          <b>{openCount}</b>
          <span>Still open</span>
        </div>
        <div className="metric">
          <b>{peak.value}</b>
          <span>
            Busiest {series.weekly ? "week" : "day"}
            {peak.value ? ` · ${prettyDate(peak.key)}` : ""}
          </span>
        </div>
      </div>

      {loading && entries.length === 0 ? (
        <p className="empty">Loading your logs…</p>
      ) : visible.length === 0 ? (
        <div className="empty analytics-empty">
          <p>
            {entries.length === 0
              ? `No logs from ${prettyDate(from)} to ${prettyDate(to)}.`
              : "Nothing matches these filters."}
          </p>
          <div className="btn-row">
            {entries.length === 0 ? (
              <button type="button" className="btn" onClick={() => applyPreset("90", 90)}>
                Show the last 90 days
              </button>
            ) : null}
            {hasFilters ? (
              <button type="button" className="btn btn--ghost" onClick={clearFilters}>
                Clear filters
              </button>
            ) : null}
          </div>
        </div>
      ) : (
        <>
          <section className="section panel">
            <div className="section-head">
              <div>
                <h2>Activity</h2>
                <p className="chart-note">
                  {series.weekly
                    ? "A long range is grouped by week. "
                    : "Each point is one day. "}
                  Move across the line to read a count. The marker starts on the busiest{" "}
                  {series.weekly ? "week" : "day"}.
                  {loading ? " Updating…" : ""}
                  {activeDays
                    ? ` ${activeDays} ${series.weekly ? "weeks" : "days"} have logs.`
                    : ""}
                </p>
              </div>
            </div>
            <AreaChart points={series.points} weekly={series.weekly} />
          </section>

          <div className="chart-grid">
            <section className="section panel">
              <div className="section-head">
                <div>
                  <h2>By type</h2>
                  <p className="chart-note">Click a type to focus the page on it.</p>
                </div>
              </div>
              <Donut
                rows={typeRows}
                caption="Logs"
                selected={type}
                onSelect={(key) => toggle(type, key, setType)}
              />
            </section>
            <section className="section panel">
              <div className="section-head">
                <div>
                  <h2>Log status</h2>
                  <p className="chart-note">
                    {ticketCount} work logs. Click a status to focus the other charts.
                  </p>
                </div>
              </div>
              <Donut
                rows={statusRows}
                caption="Status"
                selected={status}
                onSelect={pickStatus}
              />
            </section>
          </div>

          <section className="section panel">
            <div className="section-head">
              <div>
                <h2>By project</h2>
                <p className="chart-note">Click a project to show only that one.</p>
              </div>
            </div>
            {projectRows.length === 0 ? (
              <p className="empty">No project data.</p>
            ) : (
              <BarList
                rows={projectRows}
                selected={projectId}
                onSelect={(id) => toggle(projectId, id, setProjectId)}
              />
            )}
          </section>
        </>
      )}
    </div>
  );
}
