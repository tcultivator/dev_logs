"use client";

import {
  FormEvent,
  PointerEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { signOut, useSession } from "next-auth/react";
import {
  DEFAULT_ENTRY_TYPE,
  ENTRY_TYPES,
  EntryType,
  TICKET_STATUSES,
  TicketStatus,
  formatDate,
  formatTime,
  isCodeType,
  isOpenTicketStatus,
  isTicketType,
  parseTags,
  statusMeta,
  typeMeta,
} from "@/lib/entries";
import AdminFrame, { NAV } from "@/components/AdminFrame";
import AnalyticsView from "@/components/AnalyticsView";
import FishTank, { type TankPellet } from "@/components/FishTank";
import HomeViewToggle from "@/components/HomeViewToggle";
import SystemCivilization from "@/components/SystemCivilization";
import { io } from "socket.io-client";
import { isTankCatch, isTankFeed, isTankFish, isTankNotice } from "@/lib/tank-live";
import type { TankNotice } from "@/lib/tank-live";
import { speciesName } from "@/lib/fish";
import type { TankMate } from "@/lib/models";
import ScratchPad from "@/components/ScratchPad";
import ConsolidatedFormatModal from "@/components/ConsolidatedFormatModal";
import {
  buildConsolidatedWeeks,
  downloadConsolidatedDocx,
  type ConsolidatedWeek,
} from "@/lib/consolidated";
import type { ReportFormat } from "@/lib/report-format";
import {
  buildDailyAccomplishmentText,
  downloadTextFile,
  parseInputDate,
  toInputDate,
} from "@/lib/export";

type Project = {
  id: string;
  name: string;
  description: string | null;
  _count?: { entries: number };
};

type Entry = {
  id: string;
  title: string;
  body: string;
  type: EntryType;
  tags: string | null;
  done: boolean;
  status: TicketStatus | null;
  resolvedAt: string | null;
  projectId: string | null;
  createdAt: string;
  project: Project | null;
};

type Page =
  | "dashboard"
  | "analytics"
  | "capture"
  | "logs"
  | "projects"
  | "scratch"
  | "users";

type AdminUser = {
  id: string;
  email: string;
  name: string | null;
  role: "user" | "admin";
  logCount: number;
  latestAt: string | null;
  createdAt: string;
};

/** users.name only — used to auto-fill / default the export name field. */
function nameColumnFromUser(user?: { name?: string | null } | null) {
  return user?.name?.trim() || "";
}

function emailUsernameFromUser(user?: { email?: string | null } | null) {
  return (user?.email ?? "").trim().split("@")[0] || "";
}

const emptyForm = {
  title: "",
  body: "",
  type: DEFAULT_ENTRY_TYPE as EntryType,
  status: "OPEN" as TicketStatus,
  tags: "",
  projectId: "",
  loggedOn: "",
};

function freshForm() {
  return { ...emptyForm, loggedOn: toInputDate() };
}

function accomplishmentTemplate(name = "") {
  return `DAILY ACCOMPLISHMENT

Name: ${name}
Date: 

Tasks Completed:

`;
}

function accomplishmentName(text: string) {
  const match = text.match(/^Name:\s*(.*)$/im);
  return match?.[1].trim() || "";
}

function entryLogDate(entry: Entry) {
  const source =
    entry.status === "DONE" && entry.resolvedAt
      ? entry.resolvedAt
      : entry.createdAt;
  return toInputDate(new Date(source));
}

function daysAgoInput(days: number) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return toInputDate(d);
}

function upperTitle(value: string) {
  return value.toUpperCase();
}

function toExportEntry(entry: Entry) {
  return {
    title: entry.title,
    body: entry.body,
    type: entry.type,
    done: entry.done,
    status: entry.status,
    projectName: entry.project?.name ?? null,
  };
}

function statusChipClass(status: TicketStatus | null | undefined) {
  const key = (status || "OPEN").toLowerCase();
  return `chip chip--status-${key}`;
}

async function apiFetch(input: string, init?: RequestInit) {
  const res = await fetch(input, init);
  if (res.status === 401) {
    window.location.assign("/login");
    throw new Error("Sign in required");
  }
  if (res.status === 403) {
    throw new Error("You do not have access to that.");
  }
  return res;
}

export default function HomePage() {
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === "admin";
  const fishKey = session?.user?.id || session?.user?.email || "angler";
  const [widgetMode] = useState(() => {
    if (typeof window === "undefined") return false;
    return new URLSearchParams(window.location.search).has("widget");
  });
  const [harborOpen, setHarborOpen] = useState(false);
  const [page, setPage] = useState<Page>(() => {
    if (typeof window === "undefined") return "dashboard";
    const params = new URLSearchParams(window.location.search);
    const p = params.get("page");
    if (
      p &&
      [
        "dashboard",
        "analytics",
        "capture",
        "logs",
        "projects",
        "scratch",
        "users",
      ].includes(p)
    ) {
      return p as Page;
    }
    return params.has("widget") ? "capture" : "dashboard";
  });
  const [entries, setEntries] = useState<Entry[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [form, setForm] = useState(freshForm);
  const [today, setToday] = useState(() => toInputDate());
  const todayRef = useRef(today);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [viewingEntry, setViewingEntry] = useState<Entry | null>(null);
  const [viewingUser, setViewingUser] = useState<AdminUser | null>(null);
  const [adminUsers, setAdminUsers] = useState<AdminUser[]>([]);
  const [projectName, setProjectName] = useState("");
  const [projectTitles, setProjectTitles] = useState<string[]>([]);
  const [titleMenuOpen, setTitleMenuOpen] = useState(false);
  const [exportName, setExportName] = useState("");
  const [tankExportFrom, setTankExportFrom] = useState(() => toInputDate());
  const [tankExportTo, setTankExportTo] = useState(() => toInputDate());
  const [tankCatch, setTankCatch] = useState(false);
  const [remoteCatches, setRemoteCatches] = useState<string[]>([]);
  const pendingCatchEnd = useRef(new Set<string>());
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [projectFilter, setProjectFilter] = useState("");
  const [dateFrom, setDateFrom] = useState(() => toInputDate());
  const [dateTo, setDateTo] = useState(() => toInputDate());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [importText, setImportText] = useState(() => accomplishmentTemplate());
  const [importing, setImporting] = useState(false);
  const [importNotice, setImportNotice] = useState("");
  const [error, setError] = useState("");
  const [alerts, setAlerts] = useState<Entry[]>([]);
  const [logTotal, setLogTotal] = useState(0);
  const [tankMates, setTankMates] = useState<TankMate[]>([]);
  const [lastFedAt, setLastFedAt] = useState<string | null | undefined>(
    undefined
  );
  const [tankFood, setTankFood] = useState<TankPellet[]>([]);
  const [notices, setNotices] = useState<TankNotice[]>([]);
  const [tankMenuOpen, setTankMenuOpen] = useState(false);
  const tankMenuRef = useRef<HTMLDivElement>(null);
  const logTotalReq = useRef(0);
  const [unassigned, setUnassigned] = useState({ projects: 0, entries: 0 });
  const [claiming, setClaiming] = useState(false);
  const [preparingReport, setPreparingReport] = useState(false);
  const [reportWeeks, setReportWeeks] = useState<ConsolidatedWeek[] | null>(null);
  const viewingOtherUser =
    Boolean(viewingUser) && viewingUser?.id !== session?.user?.id;

  const loadProjects = useCallback(async () => {
    const res = await apiFetch("/api/projects");
    if (!res.ok) throw new Error("Failed to load projects");
    setProjects(await res.json());
  }, []);

  const loadAlerts = useCallback(async () => {
    const res = await apiFetch("/api/entries?type=TASKS&status=open");
    if (!res.ok) return;
    const tickets = (await res.json()) as Entry[];
    const open = tickets
      .filter((e) => isOpenTicketStatus(e.status))
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    setAlerts(open);
  }, []);

  const loadLogTotal = useCallback(async () => {
    const req = ++logTotalReq.current;
    const res = await apiFetch("/api/entries?count=1&scope=today");
    if (!res.ok) return;
    const data = await res.json();
    const total = Number(data.total);
    if (!Number.isFinite(total) || req !== logTotalReq.current) return;
    setLogTotal(total);
    setLastFedAt(typeof data.latestAt === "string" ? data.latestAt : null);
  }, []);

  const loadTankMates = useCallback(async () => {
    const res = await apiFetch("/api/tank");
    if (!res.ok) return;
    const data = await res.json();
    if (!Array.isArray(data.fish)) return;
    setTankMates(data.fish);
  }, []);

  const loadAdminUsers = useCallback(async () => {
    if (!isAdmin) {
      setAdminUsers([]);
      return;
    }
    const res = await apiFetch("/api/users");
    if (!res.ok) throw new Error("Failed to load users");
    setAdminUsers(await res.json());
  }, [isAdmin]);

  const loadEntries = useCallback(async () => {
    if (page === "scratch" || page === "analytics" || page === "users") return;

    const params = new URLSearchParams();

    if (page === "dashboard") {
      params.set("from", daysAgoInput(6));
      params.set("to", toInputDate());
    } else if (page === "capture") {
      params.set("from", toInputDate());
      params.set("to", toInputDate());
    } else if (page === "logs") {
      if (
        viewingUser &&
        viewingUser.id !== session?.user?.id
      ) {
        params.set("userId", viewingUser.id);
      }
      if (dateFrom || dateTo) {
        if (dateFrom) params.set("from", dateFrom);
        if (dateTo) params.set("to", dateTo);
        if (dateFrom && !dateTo) params.set("to", dateFrom);
        if (!dateFrom && dateTo) params.set("from", dateTo);
      }
      if (query.trim()) params.set("q", query.trim());
      if (typeFilter) params.set("type", typeFilter);
      if (projectFilter) params.set("projectId", projectFilter);
    }

    const res = await apiFetch(`/api/entries?${params.toString()}`);
    if (!res.ok) throw new Error("Failed to load entries");
    setEntries(await res.json());
  }, [
    page,
    query,
    typeFilter,
    projectFilter,
    dateFrom,
    dateTo,
    viewingUser,
    session?.user?.id,
  ]);

  const refresh = useCallback(async () => {
    setError("");
    setLoading(true);
    try {
      const unassignedRes = await apiFetch("/api/account/unassigned");
      const [unassignedData] = await Promise.all([
        unassignedRes.ok
          ? unassignedRes.json()
          : Promise.resolve({ projects: 0, entries: 0 }),
        loadProjects(),
        loadEntries(),
        loadAlerts(),
        loadLogTotal(),
        loadTankMates(),
        page === "users" ? loadAdminUsers() : Promise.resolve(),
      ]);
      setUnassigned(unassignedData);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Could not reach the API. Is MySQL running and .env set?"
      );
    } finally {
      setLoading(false);
    }
  }, [
    loadProjects,
    loadEntries,
    loadAlerts,
    loadLogTotal,
    loadTankMates,
    loadAdminUsers,
    page,
  ]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    try {
      if (localStorage.getItem("devlog-home-view") === "harbor") {
        setHarborOpen(true);
      }
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    if (page === "users" && session?.user && !isAdmin) {
      setPage("dashboard");
    }
  }, [page, session?.user, isAdmin]);

  const editingRef = useRef(editingId);
  editingRef.current = editingId;

  const rollToday = useCallback(() => {
    const next = toInputDate();
    const previous = todayRef.current;
    if (previous === next) return;
    todayRef.current = next;
    setToday(next);
    setLogTotal(0);
    // Keep date pickers on “today” when the calendar day rolls forward.
    setTankExportFrom((value) => (value === previous ? next : value));
    setTankExportTo((value) => (value === previous ? next : value));
    setDateFrom((value) => (value === previous ? next : value));
    setDateTo((value) => (value === previous ? next : value));
    if (!editingRef.current) {
      setForm((fields) =>
        fields.loggedOn === previous ? { ...fields, loggedOn: next } : fields
      );
    }
    void loadLogTotal();
    void loadTankMates();
  }, [loadLogTotal, loadTankMates]);

  function applyDateMax(root: ParentNode | null) {
    const next = toInputDate();
    root
      ?.querySelectorAll<HTMLInputElement>('input[type="date"]')
      .forEach((input) => {
        input.max = next;
      });
    rollToday();
  }

  function prepareDateLimit(event: PointerEvent<HTMLFormElement>) {
    applyDateMax(event.currentTarget);
  }

  useLayoutEffect(() => {
    rollToday();
    let midnightTimer = 0;
    function armMidnight() {
      const now = new Date();
      const at = new Date(now);
      at.setHours(24, 0, 5, 0);
      midnightTimer = window.setTimeout(() => {
        rollToday();
        armMidnight();
      }, Math.max(1000, at.getTime() - now.getTime()));
    }
    function onVisible() {
      if (document.visibilityState === "visible") rollToday();
    }
    armMidnight();
    const timer = window.setInterval(rollToday, 30000);
    window.addEventListener("focus", rollToday);
    window.addEventListener("pageshow", rollToday);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(midnightTimer);
      window.removeEventListener("focus", rollToday);
      window.removeEventListener("pageshow", rollToday);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [rollToday]);

  useEffect(() => {
    if (page !== "dashboard") return;
    const timer = window.setInterval(loadTankMates, 20000);
    return () => window.clearInterval(timer);
  }, [page, loadTankMates]);

  const pageRef = useRef(page);
  pageRef.current = page;
  const userIdRef = useRef(session?.user?.id || "");
  userIdRef.current = session?.user?.id || "";
  const tankMatesRef = useRef(tankMates);
  tankMatesRef.current = tankMates;

  function pushNotice(notice: TankNotice) {
    setNotices((list) => {
      if (list.some((item) => item.id === notice.id)) return list;
      if (
        notice.kind === "export" &&
        list.some((item) => item.kind === "export" && item.text === notice.text)
      ) {
        return list;
      }
      return [...list, notice].slice(-3);
    });
    window.setTimeout(() => {
      setNotices((list) => list.filter((item) => item.id !== notice.id));
    }, 5600);
  }

  const pushNoticeRef = useRef(pushNotice);
  pushNoticeRef.current = pushNotice;

  useEffect(() => {
    const userId = session?.user?.id;
    if (!userId) return;

    const socket = io({
      path: "/socket.io",
      withCredentials: true,
    });

    socket.on("tank:fish", (payload: unknown) => {
      if (!isTankFish(payload)) return;
      if (!tankMatesRef.current.some((mate) => mate.id === payload.userId)) {
        void loadTankMates();
      }
      const line =
        payload.line === "legend" ||
        payload.line === "classic" ||
        payload.line === "reef"
          ? payload.line
          : undefined;
      const choice: number | null =
        payload.choice === null
          ? null
          : typeof payload.choice === "number"
            ? payload.choice
            : payload.tier;
      setTankMates((list) =>
        list.map((mate) =>
          mate.id === payload.userId
            ? {
                ...mate,
                fishTier: choice,
                fishLine: line ?? mate.fishLine,
              }
            : mate
        )
      );
      const species = speciesName(line ?? "classic", payload.tier);
      const known = tankMatesRef.current.find((mate) => mate.id === payload.userId);
      pushNoticeRef.current({
        id: `fish-${payload.userId}-${payload.tier}-${Date.now()}`,
        name: payload.name || known?.name || "Someone",
        text: `is swimming as a ${species}`,
        kind: "fish",
      });
    });

    socket.on("tank:notice", (payload: unknown) => {
      if (!isTankNotice(payload)) return;
      pushNoticeRef.current(payload);
    });

    socket.on("tank:catch", (payload: unknown) => {
      if (!isTankCatch(payload)) return;
      if (payload.userId === userIdRef.current) return;
      setRemoteCatches((ids) => {
        const has = ids.includes(payload.userId);
        if (payload.active) {
          if (pendingCatchEnd.current.has(payload.userId)) {
            pendingCatchEnd.current.delete(payload.userId);
            return ids;
          }
          return has ? ids : [...ids, payload.userId];
        }
        if (!has) {
          pendingCatchEnd.current.add(payload.userId);
          return ids;
        }
        return ids.filter((id) => id !== payload.userId);
      });
    });

    socket.on("tank:feed", (payload: unknown) => {
      if (!isTankFeed(payload)) return;
      const mine = payload.userId === userIdRef.current;
      if (mine) {
        setLogTotal((current) => Math.max(current, payload.logs));
        setLastFedAt(new Date().toISOString());
      }
      if (!tankMatesRef.current.some((mate) => mate.id === payload.userId)) {
        void loadTankMates();
      }
      setTankMates((list) =>
        list.map((mate) =>
          mate.id === payload.userId
            ? {
                ...mate,
                logs: Math.max(mate.logs, payload.logs),
                latestAt: new Date().toISOString(),
              }
            : mate
        )
      );
      const title = payload.title.trim() || "Log";
      pushNoticeRef.current({
        id: `log-${payload.id}`,
        name: payload.name,
        text: `fed “${title.length > 42 ? `${title.slice(0, 42)}…` : title}”`,
        kind: "log",
      });
      if (pageRef.current !== "dashboard") return;
      setTankFood((list) =>
        list.some((item) => item.id === payload.id)
          ? list
          : [
              ...list,
              {
                id: payload.id,
                title: mine ? title : `${payload.name}: ${title}`,
                ownerId: payload.userId,
              },
            ]
      );
    });

    return () => {
      socket.close();
    };
  }, [session?.user?.id, loadTankMates]);

  // Auto-fill Export name from users.name when present; otherwise leave blank for typing.
  const nameColumnDefault = useMemo(
    () =>
      viewingOtherUser
        ? nameColumnFromUser(viewingUser)
        : nameColumnFromUser(session?.user),
    [viewingOtherUser, viewingUser?.name, session?.user?.name]
  );

  useEffect(() => {
    const name = nameColumnFromUser(session?.user);
    if (!name) return;
    setImportText((current) =>
      current === accomplishmentTemplate() ? accomplishmentTemplate(name) : current
    );
  }, [session?.user?.name]);

  useEffect(() => {
    setExportName(nameColumnDefault);
  }, [nameColumnDefault]);

  useEffect(() => {
    const projectId = form.projectId;
    if (!projectId) {
      setProjectTitles([]);
      setTitleMenuOpen(false);
      return;
    }
    let cancelled = false;
    void (async () => {
      const res = await apiFetch(
        `/api/entries?projectId=${encodeURIComponent(projectId)}&titles=1`
      );
      if (!res.ok || cancelled) return;
      const data = await res.json().catch(() => null);
      if (cancelled || !data || !Array.isArray(data.titles)) return;
      setProjectTitles(
        data.titles
          .map((value: unknown) =>
            typeof value === "string" ? value.trim() : ""
          )
          .filter(Boolean)
      );
    })();
    return () => {
      cancelled = true;
    };
  }, [form.projectId]);

  const tankTitleSuggestions = useMemo(() => {
    const q = form.title.trim().toUpperCase();
    if (!q) return projectTitles;
    return projectTitles.filter((title) => title.toUpperCase().includes(q));
  }, [form.title, projectTitles]);

  useEffect(() => {
    if (!viewingEntry) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setViewingEntry(null);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [viewingEntry]);

  useEffect(() => {
    if (!tankMenuOpen) return;
    function onPointer(event: MouseEvent) {
      if (!tankMenuRef.current?.contains(event.target as Node)) {
        setTankMenuOpen(false);
      }
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setTankMenuOpen(false);
    }
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [tankMenuOpen]);

  // Prefer the live clock so a long-lived tab cannot leave max stuck
  // on an older day (e.g. 19th when today is 21st).
  const liveToday = toInputDate();
  const dateMax = liveToday > today ? liveToday : today;
  const todayKey = dateMax;

  const todayEntries = useMemo(
    () =>
      entries.filter((e) => toInputDate(new Date(e.createdAt)) === todayKey),
    [entries, todayKey]
  );

  const openTickets = alerts;

  const activeDateLabel = useMemo(() => {
    const from = dateFrom || toInputDate();
    const to = dateTo || dateFrom || toInputDate();
    const fromLabel = formatDate(parseInputDate(from));
    const toLabel = formatDate(parseInputDate(to));
    return from === to ? fromLabel : `${fromLabel} – ${toLabel}`;
  }, [dateFrom, dateTo]);

  const viewingUserLabel =
    emailUsernameFromUser(viewingUser) || viewingUser?.email || "user";

  const pageTitle = {
    dashboard: "Tank",
    analytics: "Analytics",
    capture: editingId ? "Edit log" : "New log",
    logs: viewingOtherUser ? `${viewingUserLabel}'s logs` : "Work logs",
    projects: "Projects",
    scratch: "Scratch paper",
    users: "Users",
  }[page];

  const pageSub = {
    dashboard: "Log work to feed your fish",
    analytics: "Charts for the logs in a date range",
    capture:
      "Paste a daily accomplishment and the logs are created on that date",
    logs: viewingOtherUser
      ? `Viewing ${viewingUser?.email || viewingUserLabel} · ${activeDateLabel}`
      : `Browsing ${activeDateLabel}`,
    projects: "Group your logs and notes by project / repo",
    scratch: "Dump thoughts here — organized, no save",
    users: "Log counts and open another user’s logs",
  }[page];

  function goPage(next: Page) {
    if (next !== "logs") setViewingUser(null);
    setPage(next);
  }

  function goLogsToday() {
    setViewingUser(null);
    const today = toInputDate();
    setDateFrom(today);
    setDateTo(today);
    goPage("logs");
  }

  function goAllLogs() {
    if (!viewingOtherUser) setViewingUser(null);
    setDateFrom("");
    setDateTo("");
    setQuery("");
    setTypeFilter("");
    setProjectFilter("");
    setPage("logs");
  }

  function openUserLogs(user: AdminUser) {
    setViewingUser(user);
    setExportName(
      user.name?.trim() || user.email.split("@")[0] || user.email
    );
    setDateFrom("");
    setDateTo("");
    setQuery("");
    setTypeFilter("");
    setProjectFilter("");
    setPage("logs");
  }

  function exitViewingUser() {
    setViewingUser(null);
    setPage("users");
  }

  function onDateFromChange(value: string) {
    setDateFrom(value);
    if (value && dateTo && value > dateTo) setDateTo(value);
  }

  function onDateToChange(value: string) {
    setDateTo(value);
    if (value && dateFrom && value < dateFrom) setDateFrom(value);
  }

  function announceTank(
    kind: "export_txt" | "export_txt_range" | "export_docx"
  ) {
    void apiFetch("/api/tank", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind }),
    });
  }

  function signalCatch(active: boolean) {
    void apiFetch("/api/tank", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ catch: active }),
    });
  }

  async function exportNotepad(range?: { from: string; to: string }) {
    const fromValue = range?.from || dateFrom || dateTo || toInputDate();
    const toValue = range?.to || dateTo || dateFrom || toInputDate();
    void signalCatch(true);

    try {
      const params = new URLSearchParams({
        from: fromValue,
        to: toValue,
      });

      const res = await apiFetch(`/api/entries?${params}`);
      if (!res.ok) {
        throw new Error("Failed to load logs for export");
      }

      const logs = (await res.json()) as Entry[];

      const text = buildDailyAccomplishmentText({
        name: exportName.trim(),
        date: parseInputDate(fromValue),
        dateEnd: parseInputDate(toValue),
        entries: logs.map(toExportEntry),
      });
      const filename =
        fromValue === toValue
          ? `daily-accomplishment-${fromValue}.txt`
          : `daily-accomplishment-${fromValue}_to_${toValue}.txt`;
      downloadTextFile(filename, text);
      void announceTank(
        fromValue === toValue ? "export_txt" : "export_txt_range"
      );
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Export failed");
      return false;
    } finally {
      window.setTimeout(() => signalCatch(false), 700);
    }
  }

  function onTankExportFromChange(value: string) {
    setTankExportFrom(value);
    if (value && tankExportTo && value > tankExportTo) setTankExportTo(value);
  }

  function onTankExportToChange(value: string) {
    setTankExportTo(value);
    if (value && tankExportFrom && value < tankExportFrom) {
      setTankExportFrom(value);
    }
  }

  async function exportFromTank() {
    if (tankCatch) return;
    const from = tankExportFrom || tankExportTo || toInputDate();
    const to = tankExportTo || tankExportFrom || toInputDate();
    setTankCatch(true);
    const started = Date.now();
    let saved = false;
    try {
      saved = await exportNotepad({ from, to });
      if (saved) {
        pushNotice({
          id: `export-${Date.now()}`,
          name:
            session?.user?.name?.trim() ||
            session?.user?.email?.split("@")[0] ||
            "You",
          text:
            from === to
              ? "exported a daily accomplishment"
              : "exported a date-range accomplishment",
          kind: "export",
        });
      }
    } finally {
      const bite = 1600 - (Date.now() - started);
      if (bite > 0) {
        await new Promise((resolve) => window.setTimeout(resolve, bite));
      }
      setTankCatch(false);
    }
  }

  async function exportConsolidated() {
    setPreparingReport(true);
    setError("");
    try {
      const doneParams = new URLSearchParams({
        type: "TASKS",
        status: "DONE",
        dateField: "resolved_at",
      });
      if (viewingOtherUser && viewingUser) {
        doneParams.set("userId", viewingUser.id);
      }
      const doneRes = await apiFetch(`/api/entries?${doneParams}`);
      if (!doneRes.ok) {
        throw new Error("Failed to load logs for the consolidated report");
      }

      const completedTickets = (await doneRes.json()) as Entry[];
      const weeks = buildConsolidatedWeeks(
        completedTickets.map((entry) => ({
          projectName: entry.project?.name ?? null,
          title: entry.title,
          body: entry.body,
          at: entry.resolvedAt || entry.createdAt,
        }))
      );

      if (!weeks.length) {
        setError("No accomplishments to consolidate.");
        return;
      }

      setReportWeeks(weeks);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Consolidated export failed");
    } finally {
      setPreparingReport(false);
    }
  }

  async function exportChosenFormat(format: ReportFormat) {
    if (!reportWeeks?.length) return;
    const name = exportName.trim();
    const fromValue = toInputDate(reportWeeks[0].start);
    const toValue = toInputDate(reportWeeks[reportWeeks.length - 1].end);
    const filename =
      fromValue === toValue
        ? `consolidated-${fromValue}.docx`
        : `consolidated-${fromValue}_to_${toValue}.docx`;
    await downloadConsolidatedDocx(filename, name, reportWeeks, format);
    if (!viewingOtherUser) void announceTank("export_docx");
    setReportWeeks(null);
  }

  function startEdit(entry: Entry) {
    setViewingEntry(null);
    setEditingId(entry.id);
    setForm({
      title: upperTitle(entry.title),
      body: entry.body,
      type: entry.type,
      status: entry.status ?? "OPEN",
      tags: entry.tags || "",
      projectId: entry.projectId || "",
      loggedOn: entryLogDate(entry),
    });
    setPage("capture");
  }

  function openView(entry: Entry) {
    setViewingEntry(entry);
  }

  function closeView() {
    setViewingEntry(null);
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(freshForm());
  }

  async function onImportAccomplishment(e: FormEvent) {
    e.preventDefault();
    setImporting(true);
    setError("");

    try {
      const res = await apiFetch("/api/entries/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: importText }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not create logs");
      }

      const keptName =
        accomplishmentName(importText) || session?.user?.name?.trim() || "";
      const fromLabel = formatDate(parseInputDate(data.from));
      const toLabel = formatDate(parseInputDate(data.to));
      const when = data.from === data.to ? fromLabel : `${fromLabel} – ${toLabel}`;
      setImportNotice(
        `Created ${data.created} log${data.created === 1 ? "" : "s"} for ${when}.`
      );
      setImportText(accomplishmentTemplate(keptName));
      setDateFrom(data.from);
      setDateTo(data.to);
      await loadProjects();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create logs");
    } finally {
      setImporting(false);
    }
  }

  async function onSaveEntry(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");

    if (isTicketType(form.type) && !form.projectId) {
      setError("Project is required for logs");
      setSaving(false);
      return;
    }

    if (form.loggedOn && form.loggedOn > toInputDate()) {
      setError("The accomplishment date cannot be in the future.");
      setSaving(false);
      return;
    }

    const kept = {
      title: upperTitle(form.title),
      type: form.type,
      status: form.status,
      projectId: form.projectId,
      loggedOn: form.loggedOn,
    };

    try {
      const payload = {
        title: kept.title,
        body: form.body,
        type: form.type,
        tags: form.tags,
        projectId: form.projectId || null,
        loggedOn: form.loggedOn,
        ...(isTicketType(form.type)
          ? { status: editingId ? form.status : "DONE" }
          : {}),
      };

      const creating = !editingId;
      const res = await apiFetch(
        editingId ? `/api/entries/${editingId}` : "/api/entries",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      const saved = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(saved.error || "Failed to save entry");
      }

      if (
        creating &&
        page === "dashboard" &&
        typeof saved.id === "string"
      ) {
        const req = ++logTotalReq.current;
        const countRes = await apiFetch("/api/entries?count=1&scope=today");
        const countData = countRes.ok
          ? await countRes.json().catch(() => null)
          : null;
        const total = Number(countData?.total);
        setTankFood((list) =>
          list.some((item) => item.id === saved.id)
            ? list
            : [...list, { id: saved.id, title: kept.title, ownerId: fishKey }]
        );
        setLastFedAt(new Date().toISOString());
        if (req === logTotalReq.current) {
          if (Number.isFinite(total)) setLogTotal(total);
          else setLogTotal((current) => current + 1);
        }
      }

      setForm({
        ...emptyForm,
        title: kept.title,
        type: kept.type,
        status: kept.status,
        projectId: kept.projectId,
        loggedOn: kept.loggedOn || toInputDate(),
      });
      if (kept.projectId && kept.title) {
        setProjectTitles((list) =>
          list.includes(kept.title) ? list : [kept.title, ...list]
        );
      }
      setTitleMenuOpen(false);
      setEditingId(null);
      await loadEntries();
      await loadProjects();
      await loadAlerts();
      if (!(creating && page === "dashboard")) {
        await loadLogTotal();
      }
      if (isTicketType(kept.type) && kept.loggedOn === toInputDate()) {
        goPage("dashboard");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  async function onCreateProject(e: FormEvent) {
    e.preventDefault();
    if (!projectName.trim()) return;
    setError("");
    try {
      const res = await apiFetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: projectName.trim() }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to create project");
      }
      setProjectName("");
      await loadProjects();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Project create failed");
    }
  }

  async function setTicketStatus(entry: Entry, status: TicketStatus) {
    const res = await apiFetch(`/api/entries/${entry.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      const updated = (await res.json()) as Entry;
      if (viewingEntry?.id === entry.id) setViewingEntry(updated);
      await loadEntries();
      await loadAlerts();
    }
  }

  async function removeEntry(id: string) {
    if (!confirm("Delete this entry?")) return;
    const res = await apiFetch(`/api/entries/${id}`, { method: "DELETE" });
    if (res.ok) {
      await loadEntries();
      await loadAlerts();
      if (viewingEntry?.id === id) closeView();
    }
  }

  async function removeProject(id: string) {
    if (!confirm("Delete this project? Entries stay, but become unassigned."))
      return;
    const res = await apiFetch(`/api/projects/${id}`, { method: "DELETE" });
    if (res.ok) {
      await loadProjects();
      await loadEntries();
    }
  }

  async function copyBody(text: string) {
    await navigator.clipboard.writeText(text);
  }

  function ticketStatusActions(entry: Entry) {
    if (!isTicketType(entry.type)) return null;
    const status = entry.status ?? "OPEN";
    return (
      <>
        {status === "OPEN" ? (
          <button
            className="btn btn--ghost"
            type="button"
            onClick={() => setTicketStatus(entry, "IN_PROGRESS")}
          >
            Start
          </button>
        ) : null}
        {status === "IN_PROGRESS" ? (
          <button
            className="btn btn--ghost"
            type="button"
            onClick={() => setTicketStatus(entry, "OPEN")}
          >
            Reopen
          </button>
        ) : null}
        {status !== "DONE" ? (
          <button
            className="btn btn--ghost"
            type="button"
            onClick={() => setTicketStatus(entry, "DONE")}
          >
            Mark done
          </button>
        ) : (
          <button
            className="btn btn--ghost"
            type="button"
            onClick={() => setTicketStatus(entry, "OPEN")}
          >
            Reopen
          </button>
        )}
      </>
    );
  }

  function renderEntryCard(entry: Entry) {
    const meta = typeMeta(entry.type);
    const tags = parseTags(entry.tags);
    const code = isCodeType(entry.type);
    const ticketDone = isTicketType(entry.type) && entry.status === "DONE";
    const statusLabel = statusMeta(entry.status)?.label;
    return (
      <article
        key={entry.id}
        className={`entry-card${code ? " is-code" : ""}${
          ticketDone ? " done" : ""
        }`}
        style={{ ["--chip" as string]: meta.color }}
      >
        <div className="entry-head">
          <button
            type="button"
            className="entry-title-btn"
            onClick={() => openView(entry)}
          >
            <h3 className="entry-title">{entry.title}</h3>
          </button>
          <span className="muted">
            {formatDate(entry.createdAt)} · {formatTime(entry.createdAt)}
          </span>
        </div>
        <div className="meta">
          <span
            className="chip chip--type"
            style={{ ["--chip" as string]: meta.color }}
          >
            {meta.label}
          </span>
          {statusLabel ? (
            <span className={statusChipClass(entry.status)}>{statusLabel}</span>
          ) : null}
          {entry.project ? (
            <span className="chip">{entry.project.name}</span>
          ) : null}
          {tags.map((tag) => (
            <span key={tag} className="chip">
              #{tag}
            </span>
          ))}
        </div>
        <div className={`entry-body${code ? " code" : ""}`}>{entry.body}</div>
        <div className="btn-row">
          <button className="btn" type="button" onClick={() => openView(entry)}>
            View
          </button>
          {!viewingOtherUser ? (
            <button
              className="btn btn--ghost"
              type="button"
              onClick={() => startEdit(entry)}
            >
              Edit
            </button>
          ) : null}
          {code ? (
            <button
              className="btn btn--ghost"
              type="button"
              onClick={() => copyBody(entry.body)}
            >
              Copy
            </button>
          ) : null}
          {!viewingOtherUser ? ticketStatusActions(entry) : null}
          {!viewingOtherUser ? (
            <button
              className="btn btn--danger"
              type="button"
              onClick={() => removeEntry(entry.id)}
            >
              Delete
            </button>
          ) : null}
        </div>
      </article>
    );
  }

  function captureForm() {
    const ticket = isTicketType(form.type);
    return (
      <form
        onPointerDown={prepareDateLimit}
        onSubmit={onSaveEntry}
        onKeyDown={(e) => {
          if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
          const target = e.target as HTMLElement;
          if (target.tagName === "TEXTAREA") {
            if (e.shiftKey) return;
            e.preventDefault();
            if (!saving) e.currentTarget.requestSubmit();
            return;
          }
          if (target.tagName === "INPUT") {
            e.preventDefault();
            if (!saving) e.currentTarget.requestSubmit();
          }
        }}
      >
        <p className="muted">
          Tip: Enter saves · Shift+Enter new line · Type, title, project, and
          date stay after save so you can add the rest of that day.
        </p>
        <div className={ticket ? "row" : ""}>
          <div className="field">
            <label htmlFor="loggedOn">Accomplishment date</label>
            <input
              id="loggedOn"
              type="date"
              max={dateMax}
              value={form.loggedOn}
              onChange={(e) =>
                setForm((f) => ({ ...f, loggedOn: e.target.value }))
              }
              required
            />
            <p className="muted" style={{ margin: "4px 0 0" }}>
              Pick the day this work belongs to. A past date, such as 10 Aug
              2026, files the log on that day.
              {!editingId
                ? ticket
                  ? " A new Tasks Completed log is saved as done, so export lists it under Tasks Completed."
                  : " Export lists this log under the heading you selected."
                : ""}
            </p>
          </div>
          {ticket && editingId ? (
            <div className="field">
              <label htmlFor="status">Status</label>
              <select
                id="status"
                value={form.status}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    status: e.target.value as TicketStatus,
                  }))
                }
              >
                {TICKET_STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
              <p className="muted" style={{ margin: "4px 0 0" }}>
                Done on the accomplishment date is listed under Tasks Completed.
              </p>
              {form.status !== "DONE" ? (
                <button
                  className="btn btn--ghost"
                  type="button"
                  style={{ marginTop: 8, alignSelf: "flex-start" }}
                  onClick={() => setForm((f) => ({ ...f, status: "DONE" }))}
                >
                  {form.loggedOn === toInputDate()
                    ? "Mark as done today"
                    : "Mark as done on this date"}
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
        <div className="row">
          <div className="field">
            <label htmlFor="type">Type</label>
            <select
              id="type"
              value={form.type}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  type: e.target.value as EntryType,
                }))
              }
            >
              {ENTRY_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="project">
              Project{ticket ? " *" : ""}
            </label>
            <select
              id="project"
              value={form.projectId}
              onChange={(e) =>
                setForm((f) => ({ ...f, projectId: e.target.value }))
              }
              required={ticket}
            >
              <option value="">
                {ticket ? "Select project..." : "No project"}
              </option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="field">
          <label htmlFor="title">Title</label>
          <input
            id="title"
            className="title-upper"
            value={form.title}
            onChange={(e) =>
              setForm((f) => ({ ...f, title: upperTitle(e.target.value) }))
            }
            placeholder={
              ticket ? "Fix auth middleware" : "Auth middleware fixed"
            }
            required
          />
        </div>

        <div className="field">
          <label htmlFor="body">
            {isCodeType(form.type)
              ? "Code / SQL"
              : ticket
                ? "Features / work items"
                : "Notes"}
          </label>
          <textarea
            id="body"
            className={isCodeType(form.type) ? "code-input" : ""}
            value={form.body}
            onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))}
            placeholder={
              isCodeType(form.type)
                ? "Paste SQL or snippet..."
                : ticket
                  ? "- Add login rate limit\n- Fix session cookie flags\n- Update tests"
                  : "What you finished or learned..."
            }
            required
          />
        </div>

        <div className="field">
          <label htmlFor="tags">Tags (comma separated)</label>
          <input
            id="tags"
            value={form.tags}
            onChange={(e) => setForm((f) => ({ ...f, tags: e.target.value }))}
            placeholder="auth, mysql, nextjs"
          />
        </div>

        <div className="btn-row">
          <button className="btn" type="submit" disabled={saving}>
            {saving
              ? "Saving..."
              : editingId
                ? ticket
                  ? "Update log"
                  : "Update entry"
                : ticket
                  ? "Save log"
                  : "Save entry"}
          </button>
          {editingId ? (
            <button
              className="btn btn--ghost"
              type="button"
              onClick={cancelEdit}
              disabled={saving}
            >
              Cancel
            </button>
          ) : null}
        </div>
      </form>
    );
  }

  function tankFeed() {
    const ticket = isTicketType(form.type);
    return (
      <div className="tank-log">
        {widgetMode ? null : (
          <div className="tank-side-menu" ref={tankMenuRef}>
            <button
              type="button"
              className="tank-menu-btn"
              aria-expanded={tankMenuOpen}
              aria-haspopup="menu"
              onClick={() => setTankMenuOpen((open) => !open)}
            >
              Menu
            </button>
            {tankMenuOpen ? (
              <div className="tank-menu-pop" role="menu">
                {NAV.filter((item) => item.id !== "users" || isAdmin).map(
                  (item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="menuitem"
                    className={page === item.id ? "is-active" : undefined}
                    onClick={() => {
                      setTankMenuOpen(false);
                      if (item.id === "logs") goLogsToday();
                      else goPage(item.id);
                    }}
                  >
                    {item.label}
                    {item.id === "dashboard" && openTickets.length > 0 ? (
                      <span className="desk-count">{openTickets.length}</span>
                    ) : null}
                  </button>
                )
                )}
                <button
                  type="button"
                  role="menuitem"
                  className="tank-menu-signout"
                  onClick={() => signOut({ callbackUrl: "/login" })}
                >
                  Sign out
                </button>
              </div>
            ) : null}
          </div>
        )}
        <div className="tank-log-head">
          <h2>Drop a log</h2>
          <p>It falls in the tank and your fish eats it.</p>
        </div>
        {projects.length === 0 ? (
          <p className="muted">Tasks Completed logs need a project first.</p>
        ) : null}
        <form
          className="tank-log-form"
          onPointerDown={prepareDateLimit}
          onSubmit={onSaveEntry}
          onKeyDown={(e) => {
            if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
            const target = e.target as HTMLElement;
            if (target.tagName === "TEXTAREA") {
              if (e.shiftKey) return;
              e.preventDefault();
              if (!saving) e.currentTarget.requestSubmit();
              return;
            }
            if (target.tagName === "INPUT") {
              e.preventDefault();
              if (!saving) e.currentTarget.requestSubmit();
            }
          }}
        >
          <div className="tank-log-row">
            <div className="field">
              <label htmlFor="tank-loggedOn">Date</label>
              <input
                id="tank-loggedOn"
                type="date"
                max={dateMax}
                value={form.loggedOn}
                onChange={(e) =>
                  setForm((f) => ({ ...f, loggedOn: e.target.value }))
                }
                required
              />
            </div>
            <div className="field">
              <label htmlFor="tank-type">Type</label>
              <select
                id="tank-type"
                value={form.type}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    type: e.target.value as EntryType,
                  }))
                }
              >
                {ENTRY_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="field">
            <label htmlFor="tank-project">Project{ticket ? " *" : ""}</label>
            <select
              id="tank-project"
              value={form.projectId}
              onChange={(e) => {
                const projectId = e.target.value;
                setForm((f) => ({ ...f, projectId, title: "" }));
                setTitleMenuOpen(false);
              }}
              required={ticket}
            >
              <option value="">
                {ticket ? "Select project..." : "No project"}
              </option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <div className="field tank-title-field">
            <label htmlFor="tank-title">Title</label>
            <input
              id="tank-title"
              className="title-upper"
              value={form.title}
              onChange={(e) => {
                setForm((f) => ({
                  ...f,
                  title: upperTitle(e.target.value),
                }));
                if (form.projectId) setTitleMenuOpen(true);
              }}
              onFocus={() => {
                if (form.projectId && projectTitles.length) {
                  setTitleMenuOpen(true);
                }
              }}
              onClick={() => {
                if (form.projectId && projectTitles.length) {
                  setTitleMenuOpen(true);
                }
              }}
              onBlur={() => {
                window.setTimeout(() => setTitleMenuOpen(false), 120);
              }}
              placeholder={
                form.projectId
                  ? projectTitles.length
                    ? "Type or pick a title"
                    : "Type a title"
                  : ticket
                    ? "Pick a project first"
                    : "Fix auth middleware"
              }
              required={!ticket || Boolean(form.projectId)}
              disabled={ticket && !form.projectId}
              autoComplete="off"
              role="combobox"
              aria-expanded={titleMenuOpen}
              aria-controls="tank-title-list"
              aria-autocomplete="list"
            />
            {titleMenuOpen &&
            form.projectId &&
            tankTitleSuggestions.length > 0 ? (
              <ul
                id="tank-title-list"
                className="tank-title-suggest"
                role="listbox"
              >
                {tankTitleSuggestions.map((title) => (
                  <li key={title} role="option">
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        setForm((f) => ({ ...f, title }));
                        setTitleMenuOpen(false);
                      }}
                    >
                      {title}
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          <div className="field">
            <label htmlFor="tank-body">Notes</label>
            <textarea
              id="tank-body"
              value={form.body}
              onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))}
              placeholder="What you finished"
              required
            />
          </div>
          <button className="btn tank-feed-save" type="submit" disabled={saving}>
            {saving ? "Saving..." : "Drop log"}
          </button>
        </form>
        <div
          className="tank-export"
          onPointerDown={(event) => applyDateMax(event.currentTarget)}
          onFocusCapture={(event) => applyDateMax(event.currentTarget)}
        >
          <div className="tank-log-row">
            <div className="field">
              <label htmlFor="tank-export-from">Export from</label>
              <input
                id="tank-export-from"
                type="date"
                max={dateMax}
                value={tankExportFrom}
                onChange={(e) => onTankExportFromChange(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="tank-export-to">Export to</label>
              <input
                id="tank-export-to"
                type="date"
                max={dateMax}
                value={tankExportTo}
                onChange={(e) => onTankExportToChange(e.target.value)}
              />
            </div>
          </div>
          <button
            type="button"
            className="btn tank-export-btn"
            disabled={tankCatch || !tankExportFrom || !tankExportTo}
            onClick={() => void exportFromTank()}
          >
            {tankCatch
              ? "Reeling..."
              : tankExportFrom &&
                  tankExportTo &&
                  tankExportFrom !== tankExportTo
                ? "Export range .txt"
                : "Export .txt"}
          </button>
        </div>
        <div className="tank-log-links">
          {projects.length === 0 ? (
            <button type="button" onClick={() => goPage("projects")}>
              Add project
            </button>
          ) : null}
          <button type="button" onClick={() => goPage("capture")}>
            Full form
          </button>
          <button type="button" onClick={goLogsToday}>
            Today’s logs
          </button>
        </div>
      </div>
    );
  }

  return (
    <AdminFrame
      widgetMode={widgetMode}
      page={page}
      title={pageTitle}
      email={session?.user?.email}
      openCount={openTickets.length}
      isAdmin={isAdmin}
      onNavigate={(next) => {
        if (next === "logs") goLogsToday();
        else goPage(next);
      }}
      onSearch={(value) => {
        setViewingUser(null);
        setQuery(value);
        setDateFrom("");
        setDateTo("");
        setTypeFilter("");
        setProjectFilter("");
        setPage("logs");
      }}
      onSignOut={() => signOut({ callbackUrl: "/login" })}
    >
        {error ? <div className="error">{error}</div> : null}
        {viewingOtherUser && page === "logs" ? (
          <div className="claim-banner">
            <p>
              Viewing logs for{" "}
              <strong>
                {viewingUser?.name?.trim() || viewingUser?.email}
              </strong>
              {viewingUser?.name?.trim() ? ` (${viewingUser.email})` : ""}.
              Read-only — you can consolidate and export.
            </p>
            <button
              type="button"
              className="btn btn--tiny"
              onClick={exitViewingUser}
            >
              Back to Users
            </button>
          </div>
        ) : null}
        {unassigned.projects + unassigned.entries > 0 ? (
          <div className="claim-banner">
            <p>
              {unassigned.entries} logs and {unassigned.projects} projects were
              saved before accounts existed. They are hidden until you attach
              them to this account.
            </p>
            <button
              type="button"
              className="btn btn--tiny"
              disabled={claiming}
              onClick={async () => {
                setClaiming(true);
                setError("");
                try {
                  const res = await apiFetch("/api/account/unassigned", {
                    method: "POST",
                  });
                  const data = await res.json();
                  if (!res.ok) {
                    setError(data.error || "Could not attach the old logs");
                    return;
                  }
                  await refresh();
                } catch (e) {
                  setError(
                    e instanceof Error ? e.message : "Could not attach the old logs"
                  );
                } finally {
                  setClaiming(false);
                }
              }}
            >
              {claiming ? "Attaching…" : "Add them to my account"}
            </button>
          </div>
        ) : null}

        {page === "dashboard" ? (
          <div className={`home-stage${harborOpen ? " is-civ" : ""}`}>
            <HomeViewToggle
              harbor={harborOpen}
              onToggle={() => {
                setHarborOpen((open) => {
                  const next = !open;
                  try {
                    localStorage.setItem(
                      "devlog-home-view",
                      next ? "harbor" : "tank"
                    );
                  } catch {
                    /* ignore */
                  }
                  return next;
                });
              }}
            />
            {harborOpen ? (
              <SystemCivilization />
            ) : (
          <FishTank
            userKey={fishKey}
            displayName={
              session?.user?.email?.split("@")[0] || "Your fish"
            }
            eatenLogs={Math.max(
              0,
              logTotal -
                tankFood.filter((item) => item.ownerId === fishKey).length
            )}
            lastFedAt={lastFedAt}
            selectedTier={
              tankMates.find((mate) => mate.id === session?.user?.id)?.fishTier ??
              null
            }
            selectedLine={
              tankMates.find((mate) => mate.id === session?.user?.id)?.fishLine ??
              "classic"
            }
            onSelectLine={(line) => {
              const id = session?.user?.id;
              if (id) {
                setTankMates((list) =>
                  list.map((mate) =>
                    mate.id === id
                      ? { ...mate, fishLine: line, fishTier: null }
                      : mate
                  )
                );
              }
              void apiFetch("/api/tank", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ line }),
              }).then((res) => {
                if (!res.ok) void loadTankMates();
              });
            }}
            onSelectFish={(tier, line) => {
              const id = session?.user?.id;
              if (id) {
                setTankMates((list) =>
                  list.map((mate) =>
                    mate.id === id ? { ...mate, fishTier: tier, fishLine: line } : mate
                  )
                );
              }
              void apiFetch("/api/tank", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ tier, line }),
              }).then((res) => {
                if (!res.ok) void loadTankMates();
              });
            }}
            mates={tankMates.filter((mate) => mate.id !== session?.user?.id)}
            pellets={tankFood}
            notices={notices}
            catching={tankCatch}
            catchingMates={remoteCatches}
            onEat={(id) =>
              setTankFood((list) => list.filter((item) => item.id !== id))
            }
          >
            {tankFeed()}
          </FishTank>
            )}
          </div>
        ) : null}

        {page === "capture" ? (
          <>
            {!widgetMode ? (
              <header className="page-hero">
                <div className="page-hero-text">
                  <h2>{pageTitle}</h2>
                  <p className="muted">{pageSub}</p>
                </div>
              </header>
            ) : null}

            {!editingId ? (
              <section className="compose panel">
                <div className="section-head">
                  <h3>Paste accomplishment</h3>
                </div>
                <form onSubmit={onImportAccomplishment}>
                  <p className="muted">
                    The header is already filled in. Add the date, then paste
                    the tasks under Tasks Completed. Each task is created as
                    Done. A range such as Aug 10–15, 2026 files those tasks on
                    the first day, so opening that range brings the
                    accomplishment back.
                  </p>
                  {importNotice ? <p className="import-notice">{importNotice}</p> : null}
                  <div className="field">
                    <label htmlFor="accomplishment">Daily accomplishment</label>
                    <textarea
                      id="accomplishment"
                      className="import-input"
                      value={importText}
                      onChange={(e) => {
                        setImportNotice("");
                        setImportText(e.target.value);
                      }}
                    />
                  </div>
                  <div className="btn-row">
                    <button className="btn" type="submit" disabled={importing}>
                      {importing ? "Creating logs..." : "Create logs"}
                    </button>
                  </div>
                </form>
              </section>
            ) : null}

            <section className="compose panel">
              <div className="section-head">
                <h3>{editingId ? "Edit" : "New log"}</h3>
              </div>
              {captureForm()}
            </section>

            <section className="section">
              <div className="section-head">
                <h3>Today</h3>
                <button
                  className="btn btn--ghost"
                  type="button"
                  onClick={goLogsToday}
                >
                  View all logs
                </button>
              </div>
              {loading ? (
                <p className="empty">Loading...</p>
              ) : todayEntries.length === 0 ? (
                <p className="empty">Nothing logged today yet.</p>
              ) : (
                <div className="entry-list">
                  {todayEntries.map(renderEntryCard)}
                </div>
              )}
            </section>
          </>
        ) : null}

        {page === "users" && isAdmin ? (
          <>
            {!widgetMode ? (
              <header className="page-hero">
                <div className="page-hero-text">
                  <h2>{pageTitle}</h2>
                  <p className="muted">{pageSub}</p>
                </div>
              </header>
            ) : null}
            <section className="section panel">
              <div className="section-head">
                <h3>All users</h3>
                <span className="muted">{adminUsers.length} accounts</span>
              </div>
              {loading ? (
                <p className="empty">Loading...</p>
              ) : adminUsers.length === 0 ? (
                <p className="empty">No users found.</p>
              ) : (
                <div className="users-list">
                  {adminUsers.map((user) => {
                    const label =
                      user.name?.trim() || user.email.split("@")[0] || user.email;
                    return (
                      <article key={user.id} className="users-row">
                        <div className="users-row-main">
                          <strong>{label}</strong>
                          <span className="muted">{user.email}</span>
                          <div className="meta">
                            <span className="chip">
                              {user.role === "admin" ? "admin" : "user"}
                            </span>
                            <span className="chip">
                              {user.logCount}{" "}
                              {user.logCount === 1 ? "log" : "logs"}
                            </span>
                            {user.latestAt ? (
                              <span className="muted">
                                Last {formatDate(user.latestAt)}
                              </span>
                            ) : (
                              <span className="muted">No activity</span>
                            )}
                          </div>
                        </div>
                        <button
                          className="btn"
                          type="button"
                          onClick={() => openUserLogs(user)}
                        >
                          View logs
                        </button>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        ) : null}

        {page === "logs" ? (
          <>
            {!widgetMode ? (
              <header className="page-hero">
                <div className="page-hero-text">
                  <h2>{pageTitle}</h2>
                  <p className="muted">{pageSub}</p>
                </div>
                <div className="page-hero-actions">
                  <button
                    className="btn btn--ghost"
                    type="button"
                    onClick={() => {
                      if (viewingOtherUser && viewingUser) {
                        const day = toInputDate();
                        setDateFrom(day);
                        setDateTo(day);
                        setPage("logs");
                      } else {
                        goLogsToday();
                      }
                    }}
                  >
                    Today
                  </button>
                  <button
                    className="btn btn--ghost"
                    type="button"
                    onClick={goAllLogs}
                  >
                    All logs
                  </button>
                  <button
                    className="btn"
                    type="button"
                    onClick={() => exportNotepad()}
                    disabled={loading}
                  >
                    Export .txt
                  </button>
                  <button
                    className="btn"
                    type="button"
                    onClick={exportConsolidated}
                    disabled={loading || preparingReport}
                  >
                    {preparingReport ? "Opening..." : "Consolidated"}
                  </button>
                  {!viewingOtherUser ? (
                    <button
                      className="btn"
                      type="button"
                      onClick={() => goPage("capture")}
                    >
                      New log
                    </button>
                  ) : null}
                </div>
              </header>
            ) : null}

            <section className="section panel">
              <div className="section-head">
                <h3>Filter & export</h3>
                <span className="muted">{entries.length} entries</span>
              </div>
              <p className="muted">
                {viewingOtherUser
                  ? `Consolidated opens a preview of ${viewingUserLabel}'s done logs. Pick a format, then export the Word file.`
                  : "Consolidated opens a preview of all your done logs. Pick a format, then export the Word file. A week with no work is included in a neighboring week that has work."}
              </p>
              {widgetMode ? (
                <div className="btn-row">
                  <button
                    className="btn"
                    type="button"
                    onClick={exportConsolidated}
                    disabled={loading || preparingReport}
                  >
                    {preparingReport ? "Opening..." : "Consolidated"}
                  </button>
                </div>
              ) : null}

              <div className="filters">
                <label className="field">
                  <span>From</span>
                  <input
                    type="date"
                    value={dateFrom}
                    onChange={(e) => onDateFromChange(e.target.value)}
                  />
                </label>
                <label className="field">
                  <span>To</span>
                  <input
                    type="date"
                    value={dateTo}
                    onChange={(e) => onDateToChange(e.target.value)}
                  />
                </label>
                <label className="field">
                  <span>Export name</span>
                  <input
                    value={exportName}
                    onChange={(e) => setExportName(e.target.value)}
                    placeholder={
                      nameColumnDefault || "Type a name for the export"
                    }
                  />
                </label>
                <label className="field">
                  <span>Search</span>
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Title, body, tags"
                  />
                </label>
                <label className="field">
                  <span>Type</span>
                  <select
                    value={typeFilter}
                    onChange={(e) => setTypeFilter(e.target.value)}
                  >
                    <option value="">All types</option>
                    {ENTRY_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </label>
                {!viewingOtherUser ? (
                  <label className="field">
                    <span>Project</span>
                    <select
                      value={projectFilter}
                      onChange={(e) => setProjectFilter(e.target.value)}
                    >
                      <option value="">All projects</option>
                      {projects.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : null}
                {dateFrom || dateTo ? (
                  <div className="field">
                    <span aria-hidden="true">&nbsp;</span>
                    <button
                      className="btn btn--ghost"
                      type="button"
                      onClick={goAllLogs}
                    >
                      Clear dates
                    </button>
                  </div>
                ) : null}
              </div>

              {loading ? (
                <p className="empty">Loading...</p>
              ) : entries.length === 0 ? (
                <p className="empty">No entries in this range.</p>
              ) : (
                <div className="entry-list">
                  {entries.map(renderEntryCard)}
                </div>
              )}
            </section>
          </>
        ) : null}

        {page === "analytics" ? <AnalyticsView projects={projects} /> : null}

        {page === "projects" ? (
          <>
            {!widgetMode ? (
              <header className="page-hero">
                <div className="page-hero-text">
                  <h2>{pageTitle}</h2>
                  <p className="muted">{pageSub}</p>
                </div>
                <div className="page-hero-actions">
                  <button
                    className="btn"
                    type="button"
                    onClick={() => goPage("capture")}
                  >
                    New log
                  </button>
                </div>
              </header>
            ) : null}

            <section className="section panel">
              <div className="section-head">
                <h3>Add project</h3>
              </div>
              <form onSubmit={onCreateProject}>
                <div className="field">
                  <label htmlFor="projectName">Project name</label>
                  <input
                    id="projectName"
                    value={projectName}
                    onChange={(e) => setProjectName(e.target.value)}
                    placeholder="inventory-api"
                    required
                  />
                </div>
                <button className="btn" type="submit">
                  Add project
                </button>
              </form>
            </section>

            <section className="section panel">
              <div className="section-head">
                <h3>All projects</h3>
                <span className="muted">{projects.length} total</span>
              </div>
              {projects.length === 0 ? (
                <p className="empty">No projects yet.</p>
              ) : (
                projects.map((p) => (
                  <div key={p.id} className="ticket-row">
                    <div className="ticket-row__main">
                      <strong>{p.name}</strong>
                      <div className="muted">
                        {p._count?.entries ?? 0} entries
                      </div>
                    </div>
                    <div className="ticket-row__actions">
                      <button
                        className="btn btn--danger"
                        type="button"
                        onClick={() => removeProject(p.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))
              )}
            </section>
          </>
        ) : null}

        {page === "scratch" ? (
          <>
            {!widgetMode ? (
              <header className="page-hero">
                <div className="page-hero-text">
                  <h2>{pageTitle}</h2>
                  <p className="muted">{pageSub}</p>
                </div>
              </header>
            ) : null}
            <ScratchPad key={session?.user?.id || "scratch"} />
          </>
        ) : null}

      {reportWeeks ? (
        <ConsolidatedFormatModal
          weeks={reportWeeks}
          personName={exportName.trim()}
          onClose={() => setReportWeeks(null)}
          onExport={exportChosenFormat}
        />
      ) : null}

      {viewingEntry ? (
        <div
          className="modal-backdrop"
          onClick={closeView}
          role="presentation"
        >
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="view-entry-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="section-head">
              <h3 id="view-entry-title">{viewingEntry.title}</h3>
              <button
                className="btn btn--ghost"
                type="button"
                onClick={closeView}
              >
                Close
              </button>
            </div>

            <div className="meta">
              <span
                className="chip chip--type"
                style={{
                  ["--chip" as string]: typeMeta(viewingEntry.type).color,
                }}
              >
                {typeMeta(viewingEntry.type).label}
              </span>
              {statusMeta(viewingEntry.status) ? (
                <span className={statusChipClass(viewingEntry.status)}>
                  {statusMeta(viewingEntry.status)?.label}
                </span>
              ) : null}
              {viewingEntry.project ? (
                <span className="chip">{viewingEntry.project.name}</span>
              ) : null}
              {parseTags(viewingEntry.tags).map((tag) => (
                <span key={tag} className="chip">
                  #{tag}
                </span>
              ))}
            </div>

            <p className="muted meta">
              {formatDate(viewingEntry.createdAt)} ·{" "}
              {formatTime(viewingEntry.createdAt)}
              {viewingEntry.resolvedAt
                ? ` · Resolved ${formatDate(viewingEntry.resolvedAt)}`
                : ""}
            </p>

            <div
              className={`entry-body view-body${
                isCodeType(viewingEntry.type) ? " code" : ""
              }`}
            >
              {viewingEntry.body}
            </div>

            <div className="btn-row">
              {!viewingOtherUser ? (
                <button
                  className="btn"
                  type="button"
                  onClick={() => startEdit(viewingEntry)}
                >
                  Edit
                </button>
              ) : null}
              {!viewingOtherUser ? ticketStatusActions(viewingEntry) : null}
              {isCodeType(viewingEntry.type) ? (
                <button
                  className="btn btn--ghost"
                  type="button"
                  onClick={() => copyBody(viewingEntry.body)}
                >
                  Copy
                </button>
              ) : null}
              <button
                className="btn btn--ghost"
                type="button"
                onClick={closeView}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </AdminFrame>
  );
}
