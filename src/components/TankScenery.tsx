"use client";

import {
  type RefObject,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import LogScenery, {
  LOG_SCENERY_EXTRA_CSS,
  LOG_SCENERY_FILTER_SVG,
} from "@/lib/log-scenery";

const STORAGE_KEY = "logfish.scenery";

export type SceneryId = string;

export function sceneryList() {
  return LogScenery.list() as { id: string; name: string }[];
}

export function readStoredScenery(fallback = "reef") {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    if (value && sceneryList().some((scene) => scene.id === value)) return value;
  } catch {
    /* ignore */
  }
  return fallback;
}

export function ensureSceneryAssets() {
  if (typeof document === "undefined") return;
  if (!document.getElementById("log-scenery-extra")) {
    const style = document.createElement("style");
    style.id = "log-scenery-extra";
    style.textContent = LOG_SCENERY_EXTRA_CSS;
    document.head.appendChild(style);
  }
  if (!document.getElementById("log-scenery-filter")) {
    const wrap = document.createElement("div");
    wrap.id = "log-scenery-filter";
    wrap.style.cssText =
      "position:absolute;width:0;height:0;overflow:hidden;pointer-events:none";
    wrap.innerHTML = LOG_SCENERY_FILTER_SVG;
    document.body.appendChild(wrap);
  }
}

/** Small paused preview for the scenery picker modal. */
export function SceneryThumb({
  id,
  className,
}: {
  id: string;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    ensureSceneryAssets();
    LogScenery.mount(el, id, { paused: true });
  }, [id]);

  return <div ref={ref} className={className} aria-hidden />;
}

/**
 * Mounts realistic LogScenery into a tank element.
 * Pass a stable RefObject — do not pass tankRef.current from render,
 * or parent keystrokes will remount the whole scene (flicker).
 */
export function useTankScenery(
  tankRef: RefObject<HTMLElement | null>,
  sceneId: SceneryId
) {
  const mountedFor = useRef("");

  useEffect(() => {
    const tankEl = tankRef.current;
    if (!tankEl) return;
    if (
      mountedFor.current === sceneId &&
      tankEl.querySelector(":scope > .sc-layer")
    ) {
      return;
    }
    ensureSceneryAssets();
    LogScenery.mount(tankEl, sceneId);
    mountedFor.current = sceneId;
  }, [tankRef, sceneId]);
}

export function useSceneryPreference(defaultId = "reef") {
  const [sceneId, setSceneId] = useState(defaultId);
  const scenes = useMemo(() => sceneryList(), []);

  useEffect(() => {
    setSceneId(readStoredScenery(defaultId));
  }, [defaultId]);

  function pick(id: string) {
    if (!scenes.some((scene) => scene.id === id)) return;
    setSceneId(id);
    try {
      localStorage.setItem(STORAGE_KEY, id);
    } catch {
      /* ignore */
    }
  }

  return { sceneId, scenes, pick };
}
