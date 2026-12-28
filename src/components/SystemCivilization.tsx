"use client";

import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CivilizationWorld, eraFor } from "@/lib/civilization-world";
import "./system-civilization.css";

type SystemLink = {
  id: string;
  name: string;
  url: string;
  notes: string | null;
  kind: string;
  createdAt?: string;
};

async function civFetch(input: string, init?: RequestInit) {
  const res = await fetch(input, init);
  if (res.status === 401) {
    window.location.assign("/login");
    throw new Error("Sign in required");
  }
  return res;
}

function sortLinks(links: SystemLink[]) {
  return [...links].sort((a, b) => {
    const aTime = a.createdAt ? Date.parse(a.createdAt) : 0;
    const bTime = b.createdAt ? Date.parse(b.createdAt) : 0;
    if (aTime !== bTime) return aTime - bTime;
    return a.name.localeCompare(b.name);
  });
}

function normalizeCivUrl(raw: string) {
  let url = raw.trim();
  if (!url) return null;
  if (!/^[a-z]+:\/\//i.test(url)) url = `https://${url}`;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    if (!parsed.hostname) return null;
    return parsed.href;
  } catch {
    return null;
  }
}

export default function SystemCivilization() {
  const townRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<CivilizationWorld | null>(null);
  const [links, setLinks] = useState<SystemLink[]>([]);
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");
  const [pics, setPics] = useState<string[]>([]);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const loadLinks = useCallback(async () => {
    const res = await civFetch("/api/system-links");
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

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const ordered = useMemo(() => sortLinks(links), [links]);
  const era = eraFor(ordered.length);
  const visible = useMemo(() => {
    const term = query.trim().toLowerCase();
    const list = term
      ? ordered.filter((item) => item.name.toLowerCase().includes(term))
      : ordered;
    return list.slice().reverse();
  }, [query, ordered]);

  useEffect(() => {
    const host = townRef.current;
    if (!host) return;
    const world = new CivilizationWorld(host);
    world.mount();
    worldRef.current = world;
    return () => {
      world.dispose();
      worldRef.current = null;
    };
  }, []);

  useEffect(() => {
    const world = worldRef.current;
    if (!world) return;
    world.setItems(
      ordered.map((item) => ({ id: item.id, name: item.name, url: item.url }))
    );
    world.setQuery(query);
    setPics(world.previewPics());
  }, [ordered, query, loading]);

  async function onSave(event: FormEvent) {
    event.preventDefault();
    const cleanName = name.trim().slice(0, 80);
    const cleanUrl = normalizeCivUrl(url);
    if (!cleanName || !url.trim()) {
      setError("Enter both a name and a link.");
      return;
    }
    if (!cleanUrl) {
      setError("That link doesn’t look right. Try something like mysystem.com.");
      return;
    }
    setSaving(true);
    setError("");
    setMsg("");
    try {
      const res = await civFetch("/api/system-links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: cleanName, url: cleanUrl, kind: "live" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Could not save the system");
      }
      setName("");
      setUrl("");
      setMsg(`${cleanName} has been built!`);
      await loadLinks();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the system");
    } finally {
      setSaving(false);
    }
  }

  async function removeLink(id: string) {
    if (confirmId !== id) {
      setConfirmId(id);
      return;
    }
    setError("");
    const res = await civFetch(`/api/system-links/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Could not remove the system");
      return;
    }
    setConfirmId(null);
    await loadLinks();
  }

  const nextCopy = era.nextName
    ? `${ordered.length} built. ${
        (era.nextAt ?? 0) - ordered.length
      } more to become ${era.nextName === "Outpost" ? "an Outpost" : `a ${era.nextName}`}.`
    : `${ordered.length} built. Your kingdom stands.`;

  return (
    <div className="civ-layout">
      <aside
        className={`civ-drawer${drawerOpen ? " is-open" : ""}`}
        aria-hidden={!drawerOpen}
      >
        <div className="civ-drawer-panel" inert={!drawerOpen ? true : undefined}>
          <input
            className="civ-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Find a system"
            aria-label="Find a system"
          />
          <h2>{query.trim() ? "Search results" : "Your systems"}</h2>
          <ul className="civ-list">
            {visible.map((item) => {
              const index = ordered.findIndex((entry) => entry.id === item.id);
              return (
                <li
                  key={item.id}
                  className={`civ-row${hoverId === item.id ? " lit" : ""}`}
                  onPointerEnter={() => {
                    setHoverId(item.id);
                    worldRef.current?.highlight(index);
                  }}
                  onPointerLeave={() => {
                    setHoverId(null);
                    worldRef.current?.highlight(null);
                  }}
                >
                  {pics[index % Math.max(pics.length, 1)] ? (
                    <img alt="" src={pics[index % pics.length]} />
                  ) : null}
                  <a href={item.url} target="_blank" rel="noreferrer">
                    {item.name}
                  </a>
                  <button type="button" onClick={() => void removeLink(item.id)}>
                    {confirmId === item.id ? "Click again to remove" : "Remove"}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
        <button
          className="civ-drawer-tab"
          type="button"
          aria-expanded={drawerOpen}
          onClick={() => setDrawerOpen((open) => !open)}
        >
          {drawerOpen ? "✕ Close" : "☰ Systems"}
        </button>
      </aside>

      <section className="civ-world" aria-label="System civilization">
        <div className="civ-town" ref={townRef} />
      </section>

      <aside className="civ-panel">
        <h1 className="civ-era">{loading ? "Empty land" : era.name}</h1>
        <p className="civ-next">{loading ? "Loading your systems…" : nextCopy}</p>
        <progress
          className="civ-bar"
          aria-label="Progress to next era"
          max={era.nextAt ? era.nextAt - era.from : 1}
          value={era.nextAt ? ordered.length - era.from : 1}
        />
        {error ? <p className="civ-error">{error}</p> : null}
        <form className="civ-form" onSubmit={onSave}>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="System name"
            aria-label="System name"
            maxLength={80}
            required
          />
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="System link"
            aria-label="System link"
            required
          />
          <button className="civ-build" type="submit" disabled={saving}>
            {saving ? "Building…" : "Build it"}
          </button>
        </form>
        <p className="civ-msg" role="status">
          {msg}
        </p>
      </aside>
    </div>
  );
}
