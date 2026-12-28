"use client";

import {
  FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import "./system-orrery.css";

type SystemKind = "live" | "staging" | "local" | "other";

type SystemLink = {
  id: string;
  name: string;
  url: string;
  notes: string | null;
  kind: SystemKind;
  createdAt?: string;
};

const KINDS: { value: SystemKind; label: string }[] = [
  { value: "live", label: "Live" },
  { value: "staging", label: "Staging" },
  { value: "local", label: "Local" },
  { value: "other", label: "Other" },
];

const DISTANT = [
  { left: "4%", height: 78, width: 36 },
  { left: "11%", height: 112, width: 44 },
  { left: "19%", height: 64, width: 28 },
  { left: "27%", height: 96, width: 40 },
  { left: "36%", height: 54, width: 32 },
  { left: "58%", height: 70, width: 34 },
  { left: "67%", height: 108, width: 46 },
  { left: "76%", height: 60, width: 30 },
  { left: "84%", height: 88, width: 38 },
  { left: "93%", height: 72, width: 34 },
];

const emptyForm = {
  name: "",
  url: "",
  notes: "",
  kind: "live" as SystemKind,
};

function kindLabel(kind: SystemKind) {
  return KINDS.find((item) => item.value === kind)?.label || "Other";
}

function hostLabel(url: string) {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}

function seedFrom(id: string) {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  }
  return hash;
}

function buildingLook(id: string) {
  const seed = seedFrom(id);
  const floors = 4 + (seed % 4);
  const cols = 3;
  const windows = Array.from({ length: floors * cols }, (_, index) => {
    const lit = ((seed >> (index % 16)) + index * 17) % 5 !== 0;
    return lit;
  });
  return {
    height: 92 + (seed % 58),
    width: 70 + (seed % 16),
    floors,
    cols,
    windows,
  };
}

async function skylineFetch(input: string, init?: RequestInit) {
  const res = await fetch(input, init);
  if (res.status === 401) {
    window.location.assign("/login");
    throw new Error("Sign in required");
  }
  return res;
}

export default function SystemOrrery() {
  const [links, setLinks] = useState<SystemLink[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [openingId, setOpeningId] = useState<string | null>(null);

  const loadLinks = useCallback(async () => {
    const res = await skylineFetch("/api/system-links");
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      throw new Error(
        data && typeof data.error === "string"
          ? data.error
          : "Could not load system links"
      );
    }
    setLinks(Array.isArray(data) ? data : []);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    void loadLinks()
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Could not load systems");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [loadLinks]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return links;
    return links.filter((link) =>
      [link.name, link.url, link.notes || "", kindLabel(link.kind)]
        .join(" ")
        .toLowerCase()
        .includes(q)
    );
  }, [links, query]);

  const ordered = useMemo(() => {
    return [...visible].sort((a, b) => {
      const aTime = a.createdAt ? Date.parse(a.createdAt) : 0;
      const bTime = b.createdAt ? Date.parse(b.createdAt) : 0;
      if (aTime !== bTime) return aTime - bTime;
      return a.name.localeCompare(b.name);
    });
  }, [visible]);

  function startEdit(link: SystemLink) {
    setEditingId(link.id);
    setForm({
      name: link.name,
      url: link.url,
      notes: link.notes || "",
      kind: link.kind,
    });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(emptyForm);
  }

  async function onSave(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await skylineFetch(
        editingId ? `/api/system-links/${editingId}` : "/api/system-links",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Could not save the system");
      }
      setForm(emptyForm);
      setEditingId(null);
      await loadLinks();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the system");
    } finally {
      setSaving(false);
    }
  }

  async function removeLink(id: string) {
    if (!confirm("Remove this building from the skyline?")) return;
    setError("");
    const res = await skylineFetch(`/api/system-links/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Could not remove the system");
      return;
    }
    if (editingId === id) cancelEdit();
    await loadLinks();
  }

  async function copyLink(url: string) {
    await navigator.clipboard.writeText(url);
  }

  function openLink(url: string) {
    window.open(url, "_blank", "noopener,noreferrer");
  }

  function travelTo(link: SystemLink) {
    if (openingId) return;
    setOpeningId(link.id);
    window.setTimeout(() => {
      openLink(link.url);
      setOpeningId(null);
    }, 380);
  }

  return (
    <div className="orrery-layout skyline-layout">
      <section className="skyline-city" aria-label="System skyline">
        <div className="skyline-sky" aria-hidden>
          <span className="skyline-moon" />
          <span className="skyline-haze" />
        </div>
        <div className="skyline-far" aria-hidden>
          {DISTANT.map((tower) => (
            <span
              key={`${tower.left}-${tower.height}`}
              className="skyline-far-tower"
              style={{
                left: tower.left,
                height: tower.height,
                width: tower.width,
              }}
            />
          ))}
        </div>
        <div className="skyline-street">
          <div className="skyline-block">
            {loading ? (
              <div className="skyline-empty">
                <strong>Lighting the street…</strong>
              </div>
            ) : ordered.length === 0 ? (
              <div className="skyline-empty">
                <strong>
                  {links.length === 0 ? "No buildings lit yet" : "No matching buildings"}
                </strong>
                <p>
                  {links.length === 0
                    ? "Add a system on the console. Each record becomes a building you can walk into."
                    : "Try another name or link."}
                </p>
              </div>
            ) : (
              ordered.map((link) => {
                const look = buildingLook(link.id);
                return (
                  <button
                    key={link.id}
                    type="button"
                    className={`skyline-building skyline-building--${link.kind}${
                      openingId === link.id ? " is-opening" : ""
                    }`}
                    title={`${link.name} · ${link.url}`}
                    onClick={() => travelTo(link)}
                  >
                    <span className="skyline-sign">{link.name}</span>
                    <span className="skyline-kind">{kindLabel(link.kind)}</span>
                    <span
                      className="skyline-tower"
                      style={{ height: look.height, width: look.width }}
                      aria-hidden
                    >
                      <span className="skyline-roof" />
                      <span className="skyline-side" />
                      <span
                        className="skyline-windows"
                        style={{
                          gridTemplateColumns: `repeat(${look.cols}, 1fr)`,
                        }}
                      >
                        {look.windows.map((lit, index) => (
                          <span
                            key={index}
                            className={lit ? "is-lit" : undefined}
                          />
                        ))}
                      </span>
                      <span className="skyline-door" />
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
        <div className="skyline-road" aria-hidden>
          <span className="skyline-curb" />
          <span className="skyline-lane" />
        </div>
      </section>

      <aside className="orrery-console">
        <div className="orrery-console-head">
          <h2>{editingId ? "Edit building" : "Light a building"}</h2>
          <p>Store a system name and link. Click its building to open it.</p>
        </div>
        {error ? <p className="orrery-error">{error}</p> : null}
        <form className="orrery-form" onSubmit={onSave}>
          <div className="field">
            <label htmlFor="orrery-name">System name</label>
            <input
              id="orrery-name"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Payroll"
              required
            />
          </div>
          <div className="field">
            <label htmlFor="orrery-url">Link</label>
            <input
              id="orrery-url"
              value={form.url}
              onChange={(e) => setForm((f) => ({ ...f, url: e.target.value }))}
              placeholder="http://192.168.1.10:8080"
              required
            />
          </div>
          <div className="field">
            <label htmlFor="orrery-kind">Kind</label>
            <select
              id="orrery-kind"
              value={form.kind}
              onChange={(e) =>
                setForm((f) => ({ ...f, kind: e.target.value as SystemKind }))
              }
            >
              {KINDS.map((kind) => (
                <option key={kind.value} value={kind.value}>
                  {kind.label}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="orrery-notes">Notes</label>
            <textarea
              id="orrery-notes"
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              placeholder="VPN needed, admin path, who owns it…"
            />
          </div>
          <button className="btn orrery-save" type="submit" disabled={saving}>
            {saving ? "Saving…" : editingId ? "Update system" : "Add system"}
          </button>
          {editingId ? (
            <button
              className="btn btn--ghost orrery-save"
              type="button"
              onClick={cancelEdit}
              disabled={saving}
            >
              Cancel
            </button>
          ) : null}
        </form>

        <div className="field orrery-search">
          <label htmlFor="orrery-search">Find a system</label>
          <input
            id="orrery-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Name, host, notes"
          />
        </div>

        <div className="orrery-list">
          {visible.map((link) => (
            <article key={link.id} className="orrery-row">
              <div className="orrery-row-top">
                <strong>{link.name}</strong>
                <span className="muted">{kindLabel(link.kind)}</span>
              </div>
              <a href={link.url} target="_blank" rel="noreferrer">
                {hostLabel(link.url)}
              </a>
              {link.notes ? <p className="muted">{link.notes}</p> : null}
              <div className="orrery-row-actions">
                <button
                  className="btn"
                  type="button"
                  onClick={() => travelTo(link)}
                >
                  Open
                </button>
                <button
                  className="btn btn--ghost"
                  type="button"
                  onClick={() => void copyLink(link.url)}
                >
                  Copy
                </button>
                <button
                  className="btn btn--ghost"
                  type="button"
                  onClick={() => startEdit(link)}
                >
                  Edit
                </button>
                <button
                  className="btn btn--danger"
                  type="button"
                  onClick={() => void removeLink(link.id)}
                >
                  Remove
                </button>
              </div>
            </article>
          ))}
        </div>
      </aside>
    </div>
  );
}
