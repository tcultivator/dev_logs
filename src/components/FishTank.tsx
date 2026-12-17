"use client";

import {
  ReactNode,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  FISH_LINE_IDS,
  fishForms,
  lineLabel,
  type FishLineId,
  appearanceLevel,
  fishMood,
  fishProgress,
  logfishBox,
  moodPace,
  tierInfo,
  type FishMood,
} from "@/lib/fish";
import type { TankNotice, TankNoticeKind } from "@/lib/tank-live";
import type { TankMate } from "@/lib/models";
import LogFishArt from "@/components/LogFishArt";
import {
  SceneryThumb,
  useSceneryPreference,
  useTankScenery,
} from "@/components/TankScenery";

export type TankPellet = {
  id: string;
  title: string;
  ownerId: string;
};

type FoodBody = {
  id: string;
  ownerId: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
};

type Pop = {
  id: string;
  x: number;
  y: number;
};

const BUBBLES = [
  { left: 6, delay: 0, duration: 7.5, size: 8 },
  { left: 12, delay: 2.2, duration: 9, size: 5 },
  { left: 19, delay: 1.1, duration: 8.2, size: 11 },
  { left: 27, delay: 4.4, duration: 10, size: 4 },
  { left: 36, delay: 3.4, duration: 11, size: 6 },
  { left: 44, delay: 0.6, duration: 8, size: 9 },
  { left: 53, delay: 5.1, duration: 9.6, size: 5 },
  { left: 61, delay: 2.8, duration: 10, size: 7 },
  { left: 70, delay: 0.3, duration: 7.2, size: 10 },
  { left: 78, delay: 3.8, duration: 8.8, size: 4 },
  { left: 86, delay: 1.8, duration: 9.4, size: 6 },
  { left: 93, delay: 4.1, duration: 8.6, size: 8 },
];

const PLANKTON = [
  { left: "18%", top: "34%", delay: "0s", duration: "16s" },
  { left: "33%", top: "22%", delay: "-4s", duration: "19s" },
  { left: "47%", top: "40%", delay: "-8s", duration: "14s" },
  { left: "63%", top: "28%", delay: "-2s", duration: "21s" },
  { left: "76%", top: "46%", delay: "-11s", duration: "17s" },
  { left: "88%", top: "24%", delay: "-6s", duration: "18s" },
];

const PEBBLES = [
  { left: "12%", bottom: "32%", width: 18, height: 11, color: "#b8894a" },
  { left: "22%", bottom: "48%", width: 12, height: 8, color: "#9d7340" },
  { left: "31%", bottom: "28%", width: 22, height: 12, color: "#c49a52" },
  { left: "47%", bottom: "40%", width: 14, height: 9, color: "#a88448" },
  { left: "58%", bottom: "26%", width: 26, height: 13, color: "#8f6a38" },
  { left: "70%", bottom: "44%", width: 11, height: 8, color: "#c8a25e" },
  { left: "82%", bottom: "30%", width: 20, height: 11, color: "#b07d3e" },
  { left: "90%", bottom: "48%", width: 13, height: 8, color: "#967044" },
];

const HUNGER_COPY: Record<Exclude<FishMood, "ok">, [string, string]> = {
  hungry: ["I'm hungry!", "Feed me!"],
  weak: ["I'm weak...", "Feed me!"],
  angry: ["I'm angry!", "Feed me now!"],
  sick: ["I'm sick...", "Feed me..."],
  dying: ["Dead… insert a log to revive", ""],
};

function HungerCallout({ mood }: { mood: FishMood }) {
  if (mood === "ok") return null;
  if (mood === "dying") {
    return (
      <span className="lf-note on" role="status">
        Dead… insert a log to revive
      </span>
    );
  }
  const [line, plea] = HUNGER_COPY[mood];
  return (
    <span className={`lf-hunger lf-hunger--${mood}`} role="status">
      {line}
      <br />
      {plea}
    </span>
  );
}

function angelMarkup() {
  const id = `an${Math.random().toString(36).slice(2, 8)}`;
  const feather = (x: number, y: number, a: number, len: number, wid: number) => {
    const r = (a * Math.PI) / 180;
    const ux = Math.sin(r);
    const uy = -Math.cos(r);
    const nx = -uy;
    const ny = ux;
    const P = (u: number, v: number) =>
      `${(x + ux * u + nx * v).toFixed(1)},${(y + uy * u + ny * v).toFixed(1)}`;
    return `<path d="M${P(0, 0)} C${P(len * 0.25, wid)} ${P(len * 0.8, wid * 0.9)} ${P(len, 0)} C${P(len * 0.8, -wid * 0.9)} ${P(len * 0.25, -wid)} ${P(0, 0)} Z"/>`;
  };
  const row = (
    s: number,
    n: number,
    a0: number,
    a1: number,
    l0: number,
    l1: number,
    wid: number
  ) => {
    let out = "";
    for (let i = 0; i < n; i += 1) {
      const t = n === 1 ? 0 : i / (n - 1);
      out += feather(
        100 + s * 12,
        112,
        s * (a0 + (a1 - a0) * t),
        l0 + (l1 - l0) * t,
        wid
      );
    }
    return out;
  };
  const wing = (s: number) => `
    <g fill="url(#${id}-wb)" stroke="rgba(140,180,225,.55)" stroke-width=".8">${row(s, 8, 15, 108, 122, 92, 17)}</g>
    <g fill="url(#${id}-wm)" stroke="rgba(140,180,225,.5)" stroke-width=".8">${row(s, 7, 24, 100, 94, 72, 15)}</g>
    <g fill="#fff" stroke="rgba(150,190,230,.55)" stroke-width=".8">${row(s, 6, 30, 95, 58, 44, 12)}</g>`;
  return `<svg viewBox="0 0 200 260" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="${id}-wb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9f5ff"/><stop offset="1" stop-color="#b9d8f5"/></linearGradient>
    <linearGradient id="${id}-wm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#dcecfb"/></linearGradient>
    <linearGradient id="${id}-gown" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#fff3cf"/><stop offset="1" stop-color="#f6d77c"/></linearGradient>
    <radialGradient id="${id}-aura"><stop offset="0" stop-color="#fff6c4" stop-opacity=".55"/><stop offset="1" stop-color="#fff6c4" stop-opacity="0"/></radialGradient>
    <radialGradient id="${id}-orb"><stop offset="0" stop-color="#fff"/><stop offset=".4" stop-color="#ffe98a"/><stop offset="1" stop-color="#ffd54a" stop-opacity="0"/></radialGradient>
    <radialGradient id="${id}-skin" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#fff0dc"/><stop offset="1" stop-color="#f1c9a0"/></radialGradient>
  </defs>
  <circle cx="100" cy="125" r="125" fill="url(#${id}-aura)"/>
  <g class="lf-angel-in">
    <g class="lf-wingR">${wing(1)}</g>
    <g class="lf-wingL">${wing(-1)}</g>
    <g class="lf-gown">
      <path d="M84,106 C70,140 62,190 48,238 Q74,250 100,241 Q126,250 152,238 C138,190 130,140 116,106 Z" fill="url(#${id}-gown)" stroke="rgba(200,160,70,.55)" stroke-width="1.2"/>
      <path d="M92,146 C88,184 80,212 70,238 M108,146 C112,184 120,212 130,238 M100,150 C100,190 100,214 100,240" stroke="rgba(200,160,70,.35)" stroke-width="1.4" fill="none"/>
      <path d="M85,134 Q100,143 115,134 L115,142 Q100,151 85,142 Z" fill="#f2c14e" stroke="rgba(170,120,20,.5)" stroke-width="1"/>
    </g>
    <path d="M86,110 C71,130 66,160 76,184 L91,181 C89,158 95,134 99,118 Z" fill="url(#${id}-gown)" stroke="rgba(200,160,70,.5)" stroke-width="1"/>
    <path d="M114,110 C129,130 134,160 124,184 L109,181 C111,158 105,134 101,118 Z" fill="url(#${id}-gown)" stroke="rgba(200,160,70,.5)" stroke-width="1"/>
    <circle cx="80" cy="186" r="6.5" fill="url(#${id}-skin)"/><circle cx="120" cy="186" r="6.5" fill="url(#${id}-skin)"/>
    <circle class="lf-orb" cx="100" cy="188" r="20" fill="url(#${id}-orb)"/>
    <path d="M100,176 l2.4,9 l9,2.4 l-9,2.4 l-2.4,9 l-2.4,-9 l-9,-2.4 l9,-2.4 z" fill="#fff" opacity=".95"/>
    <rect x="94" y="94" width="12" height="14" rx="5" fill="url(#${id}-skin)"/>
    <ellipse cx="100" cy="82" rx="26" ry="27" fill="#d9a441"/>
    <circle cx="100" cy="82" r="21" fill="url(#${id}-skin)"/>
    <path d="M79,78 C80,60 120,60 121,78 C112,68 92,66 79,78 Z" fill="#d9a441"/>
    <path d="M90,83 q4,4 8,0 M102,83 q4,4 8,0" stroke="#7a4b2a" stroke-width="1.8" fill="none" stroke-linecap="round"/>
    <path d="M95,93 q5,4 10,0" stroke="#b5524a" stroke-width="1.8" fill="none" stroke-linecap="round"/>
    <circle cx="87" cy="91" r="4" fill="#ff9aa2" opacity=".45"/><circle cx="113" cy="91" r="4" fill="#ff9aa2" opacity=".45"/>
    <g class="lf-halo">
      <ellipse cx="100" cy="52" rx="24" ry="7" fill="none" stroke="#ffe27a" stroke-width="9" opacity=".3"/>
      <ellipse cx="100" cy="52" rx="24" ry="7" fill="none" stroke="#f6c437" stroke-width="3.6"/>
    </g>
  </g>
</svg>`;
}

function AngelArt() {
  const html = useMemo(() => angelMarkup(), []);
  return (
    <span
      className="tank-angel-art lf-angel-art"
      aria-hidden
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

type Burp = { id: string; line: string; plea: string; kind?: "fed" | "revive" };

function fedCopy(title: string | undefined): [string, string] {
  const clean = title?.replace(/\s+/g, " ").trim() ?? "";
  if (!clean) return ["Yum!", "That was good!"];
  const short = clean.length > 28 ? `${clean.slice(0, 28)}…` : clean;
  return ["Yum!", short];
}

function reviveCopy(_title: string | undefined): [string, string] {
  return ["Revived!", "I can swim again"];
}

function spawnTankFx(
  tank: HTMLElement,
  className: string,
  css: string,
  html = ""
) {
  const el = document.createElement("div");
  el.className = className;
  el.style.cssText = css;
  if (html) el.innerHTML = html;
  tank.appendChild(el);
  return el;
}

function dropTankFx(el: HTMLElement, ms: number, timers: number[]) {
  timers.push(
    window.setTimeout(() => {
      el.remove();
    }, ms)
  );
}

function spawnAngel(
  pellet: TankPellet,
  index: number,
  width: number,
  userId: string,
  self: SwimBody,
  school: Map<string, SwimBody>
): FoodBody {
  const ownerId = pellet.ownerId || userId;
  const owner = ownerId === userId ? self : school.get(ownerId);
  const x =
    owner && owner.ready
      ? owner.x + ((index % 3) - 1) * 24
      : width * 0.5;
  return {
    id: pellet.id,
    ownerId,
    x: clamp(x, 36, Math.max(36, width - 36)),
    y: -28 - (index % 3) * 18,
    vx: 0,
    vy: 18,
  };
}

function FedCallout({ burp }: { burp?: Burp }) {
  if (!burp) return null;
  const revive = burp.kind === "revive";
  return (
    <span
      className={`lf-hunger ${revive ? "lf-hunger--revive" : "lf-hunger--fed"}`}
      role="status"
    >
      {burp.line}
      <br />
      {burp.plea}
    </span>
  );
}

const NOTICE_LABEL: Record<TankNoticeKind, string> = {
  log: "Log fed",
  export: "Exported",
  fish: "New fish",
};

function noticeKind(notice: TankNotice): TankNoticeKind {
  if (notice.kind === "log" || notice.kind === "export" || notice.kind === "fish") {
    return notice.kind;
  }
  if (notice.text.startsWith("exported")) return "export";
  if (notice.text.includes("swimming as")) return "fish";
  return "log";
}

function NoticeBadge({ kind }: { kind: TankNoticeKind }) {
  if (kind === "export") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden>
        <path d="M6 3.5h8.2L19.5 9v11.5h-13.5z" fill="currentColor" opacity="0.28" />
        <path d="M14 3.5V9h5.5" fill="none" stroke="currentColor" strokeWidth="1.7" />
        <path d="M8.5 13.2h7M8.5 16.4h7" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === "fish") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden>
        <path d="M2.5 12c4.2-5.2 9.2-6.2 14.4-4.1L21.5 5v10l-4.6-2.9C11.7 14.2 6.7 13.2 2.5 12z" fill="currentColor" />
        <circle cx="15.2" cy="10.6" r="1.05" fill="#1b1408" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden>
      <path d="M12 2.2l2.35 6.85H21.5l-5.55 4.15 2.1 6.6L12 16.15 5.95 19.8l2.1-6.6L2.5 9.05h7.15z" fill="currentColor" />
    </svg>
  );
}

function TankNoticeCard({ notice }: { notice: TankNotice }) {
  const kind = noticeKind(notice);
  return (
    <div className={`tank-notice tank-notice--${kind}`}>
      <span className="tank-notice-burst" aria-hidden />
      <span className="tank-notice-shine" aria-hidden />
      <span className="tank-notice-spark tank-notice-spark--a" aria-hidden />
      <span className="tank-notice-spark tank-notice-spark--b" aria-hidden />
      <span className="tank-notice-spark tank-notice-spark--c" aria-hidden />
      <span className="tank-notice-badge">
        <NoticeBadge kind={kind} />
      </span>
      <span className="tank-notice-copy">
        <em>{NOTICE_LABEL[kind]}</em>
        <b>{notice.name}</b>
        <span>{notice.text}</span>
      </span>
    </div>
  );
}

function FishNameTag({
  name,
  color,
  pop = false,
}: {
  name: string;
  level?: number;
  color: string;
  pop?: boolean;
}) {
  const label = name.trim() || "Fish";
  return (
    <span
      className={`lf-tag${pop ? " lf-evolve" : ""}`}
      style={{ ["--tc" as string]: color }}
      title={label}
    >
      <b>{label}</b>
    </span>
  );
}

function ScubaDiver() {
  return (
    <svg className="tank-diver" viewBox="0 0 210 120" aria-hidden>
      <g className="tank-diver-bubbles">
        <circle className="tank-diver-bubble" cx="176" cy="34" r="3.2" />
        <circle className="tank-diver-bubble tank-diver-bubble--b" cx="186" cy="18" r="4.6" />
        <circle className="tank-diver-bubble tank-diver-bubble--c" cx="168" cy="10" r="2.4" />
      </g>
      <g className="tank-diver-fins">
        <path d="M18 58 C2 46 4 74 26 70 Z" fill="#f2c14e" />
        <path d="M24 76 C4 88 8 110 32 94 Z" fill="#e0a82a" />
      </g>
      <path d="M34 68 C58 60 78 74 98 68" stroke="#1a4c86" strokeWidth="11" fill="none" strokeLinecap="round" />
      <ellipse cx="124" cy="66" rx="36" ry="16" fill="#143864" />
      <path d="M108 54 C96 46 92 58 100 64" stroke="#1a4c86" strokeWidth="7" fill="none" strokeLinecap="round" />
      <path d="M136 60 C154 48 168 56 178 62" stroke="#1a4c86" strokeWidth="7" fill="none" strokeLinecap="round" />
      <rect x="102" y="36" width="30" height="16" rx="7" fill="#d5dee8" />
      <rect x="112" y="31" width="8" height="8" rx="2" fill="#f0c14a" />
      <path d="M128 44 C140 50 150 58 158 64" stroke="#2a2a2a" strokeWidth="2.2" fill="none" />
      <circle cx="166" cy="56" r="15" fill="#f3c7a4" />
      <path d="M154 50 H178 C180 50 182 54 180 58 H154 C152 54 152 50 154 50 Z" fill="#102033" />
      <ellipse cx="170" cy="54" rx="8" ry="5" fill="#8fd8ff" />
      <path d="M176 60 q4 3 2 6" stroke="#102033" strokeWidth="1.6" fill="none" strokeLinecap="round" />
    </svg>
  );
}

function Minnow({ className }: { className: string }) {
  return (
    <svg className={className} viewBox="0 0 64 24" aria-hidden>
      <path d="M8 12 L0 6 L2 12 L0 18 Z" fill="#8fb7c9" />
      <ellipse cx="28" cy="12" rx="18" ry="7" fill="#c5dde8" />
      <circle cx="40" cy="11" r="1.4" fill="#1c3142" />
    </svg>
  );
}

function TankDecor() {
  return (
    <div className="tank-decor" aria-hidden>
      <svg className="tank-reef" viewBox="0 0 800 160" preserveAspectRatio="none">
        <path d="M0 160 V108 C50 78 90 120 140 96 C190 70 230 92 280 78 C340 52 380 96 450 84 C510 62 540 36 600 64 C650 92 700 58 750 78 C780 90 790 74 800 86 V160 Z" fill="#041526" />
        <path d="M0 160 V128 C70 108 120 136 190 118 C260 98 320 128 400 116 C490 100 540 128 620 112 C700 96 750 122 800 108 V160 Z" fill="#062033" />
      </svg>
      <svg className="tank-ribs" viewBox="0 0 120 90">
        <path d="M18 86 C8 50 22 18 48 10" stroke="#3c5164" strokeWidth="6" fill="none" strokeLinecap="round" />
        <path d="M40 86 C30 48 46 22 74 16" stroke="#4a6276" strokeWidth="5" fill="none" strokeLinecap="round" />
        <path d="M64 86 C58 52 72 30 98 28" stroke="#314556" strokeWidth="5" fill="none" strokeLinecap="round" />
      </svg>
      <svg className="tank-arch" viewBox="0 0 150 100">
        <path d="M6 96 C10 34 42 6 75 6 C112 6 140 36 144 96 Z" fill="#3a5166" />
        <path d="M28 96 C32 48 52 28 75 28 C100 28 118 50 122 96 Z" fill="#071824" />
        <ellipse cx="48" cy="42" rx="10" ry="6" fill="#6d8498" opacity="0.35" />
      </svg>
      <svg className="tank-kelp tank-kelp--back tank-kelp--left" viewBox="0 0 80 220">
        <path d="M40 220 C28 170 10 150 22 100 C30 70 18 48 28 18" stroke="#1f9a58" strokeWidth="10" fill="none" strokeLinecap="round" />
        <path d="M40 220 C52 160 70 140 58 90 C50 60 66 40 54 12" stroke="#3dcc78" strokeWidth="8" fill="none" strokeLinecap="round" />
        <path d="M28 18 C40 28 36 40 24 46" fill="#1f9a58" />
        <path d="M54 12 C42 26 50 38 62 40" fill="#167a44" />
      </svg>
      <svg className="tank-kelp tank-kelp--back tank-kelp--right" viewBox="0 0 70 200">
        <path d="M30 200 C18 150 8 120 20 70 C28 40 16 24 26 6" stroke="#0f6a40" strokeWidth="9" fill="none" strokeLinecap="round" />
        <path d="M36 190 C50 140 62 110 48 60" stroke="#18864c" strokeWidth="6" fill="none" strokeLinecap="round" />
      </svg>

      <svg className="tank-leaf" viewBox="0 0 90 180">
        <path d="M46 180 C40 120 20 90 28 40 C32 18 44 10 46 4 C50 22 64 36 56 78 C66 120 54 150 46 180" fill="#1f8f55" />
        <path d="M46 180 C58 130 74 100 62 48 C56 28 48 20 46 180" fill="#14683c" />
        <path d="M46 170 L46 20" stroke="#0e4e2c" strokeWidth="1.4" opacity="0.45" />
      </svg>

      <svg className="tank-castle" viewBox="0 0 130 110">
        <rect x="16" y="42" width="30" height="58" rx="2" fill="#8ea4bb" />
        <rect x="84" y="30" width="30" height="70" rx="2" fill="#7c93ad" />
        <rect x="38" y="56" width="54" height="44" fill="#a3b7cb" />
        <path d="M16 42 h8 v-10 h7 v10 h8 v-10 h7 v10" fill="#6d849c" />
        <path d="M84 30 h8 v-10 h7 v10 h8 v-10 h7 v10" fill="#627890" />
        <path d="M54 74 h22 v26 h-22 z" fill="#31465c" />
        <path d="M54 74 q11 -16 22 0" fill="#24384c" />
        <rect x="94" y="48" width="10" height="14" rx="5" fill="#d5e7f6" />
        <rect x="26" y="58" width="9" height="12" rx="4" fill="#d5e7f6" />
      </svg>

      <svg className="tank-rocks" viewBox="0 0 120 70">
        <ellipse cx="34" cy="46" rx="30" ry="18" fill="#6d6258" />
        <ellipse cx="70" cy="50" rx="36" ry="16" fill="#85786c" />
        <ellipse cx="96" cy="46" rx="20" ry="14" fill="#5c534c" />
        <ellipse cx="40" cy="40" rx="12" ry="7" fill="#a89888" opacity="0.45" />
      </svg>

      <svg className="tank-coral" viewBox="0 0 90 100">
        <path d="M46 96 C46 70 30 62 28 40" stroke="#e07a8a" strokeWidth="8" fill="none" strokeLinecap="round" />
        <path d="M46 96 C50 64 70 58 74 34" stroke="#f0936a" strokeWidth="7" fill="none" strokeLinecap="round" />
        <path d="M46 80 C62 70 58 48 64 32" stroke="#d45d78" strokeWidth="5" fill="none" strokeLinecap="round" />
        <circle cx="28" cy="36" r="6" fill="#f3a0ae" />
        <circle cx="74" cy="30" r="5" fill="#f6b08a" />
        <circle cx="64" cy="28" r="4" fill="#e57b90" />
      </svg>

      <svg className="tank-anemone" viewBox="0 0 70 80">
        <ellipse cx="35" cy="68" rx="18" ry="8" fill="#6b4a78" />
        <g className="tank-tentacles" stroke="#d07ec4" strokeWidth="3" fill="none" strokeLinecap="round">
          <path d="M22 66 C16 40 20 24 14 12" />
          <path d="M30 64 C28 36 34 20 30 8" />
          <path d="M40 64 C44 34 40 18 48 10" />
          <path d="M48 66 C56 42 52 26 60 16" />
        </g>
      </svg>

      <svg className="tank-shell" viewBox="0 0 48 36">
        <path d="M6 28 C8 10 28 4 40 16 C30 8 16 12 14 28 Z" fill="#f2d2b0" />
        <path d="M10 26 C16 16 28 14 36 18" stroke="#e0b48a" strokeWidth="1.4" fill="none" />
        <path d="M12 28 C18 20 26 20 32 24" stroke="#e7c4a2" strokeWidth="1.2" fill="none" />
      </svg>
      <svg className="tank-star" viewBox="0 0 40 40">
        <path d="M20 4 L24 15 H36 L26 22 L30 34 L20 26 L10 34 L14 22 L4 15 H16 Z" fill="#e07a4a" />
      </svg>
      <svg className="tank-chest" viewBox="0 0 96 64">
        <rect x="8" y="30" width="80" height="28" rx="3" fill="#6b3a1c" />
        <path d="M8 34 C8 14 88 14 88 34 Z" fill="#8d4e24" />
        <path d="M8 34 H88" stroke="#e2c36a" strokeWidth="3" />
        <rect x="42" y="28" width="12" height="12" rx="2" fill="#f0d478" />
        <circle className="tank-chest-glint" cx="48" cy="33" r="3" fill="#fff6c8" />
        <path d="M16 46 H80" stroke="#4a2812" strokeWidth="2" opacity="0.45" />
      </svg>
      <svg className="tank-anchor" viewBox="0 0 52 74">
        <circle cx="26" cy="10" r="6" fill="none" stroke="#b7c3d0" strokeWidth="3" />
        <path d="M26 16 V54" stroke="#c5d0db" strokeWidth="4" strokeLinecap="round" />
        <path d="M14 28 H38" stroke="#c5d0db" strokeWidth="4" strokeLinecap="round" />
        <path d="M8 42 C14 64 38 64 44 42" stroke="#aebaca" strokeWidth="4" fill="none" strokeLinecap="round" />
      </svg>
      <svg className="tank-pot" viewBox="0 0 52 62">
        <path d="M12 18 H40 L35 56 H17 Z" fill="#c56b48" />
        <ellipse cx="26" cy="18" rx="16" ry="6" fill="#e28a64" />
        <ellipse cx="26" cy="18" rx="10" ry="3.4" fill="#2c1c16" />
        <path d="M16 32 H36" stroke="#a45034" strokeWidth="2.4" />
        <path d="M18 44 H34" stroke="#a45034" strokeWidth="2" />
      </svg>
      <svg className="tank-clam" viewBox="0 0 48 28">
        <path d="M4 18 Q24 2 44 18 Q24 26 4 18 Z" fill="#f3ead8" />
        <path d="M8 18 Q24 8 40 18" stroke="#d9c7aa" strokeWidth="1.4" fill="none" />
        <path d="M12 19 Q24 12 36 19" stroke="#efe2cc" strokeWidth="1.2" fill="none" />
      </svg>

      <svg className="tank-grass tank-grass--left" viewBox="0 0 80 120">
        <path d="M16 120 C10 80 4 60 12 20" stroke="#1c8f4e" strokeWidth="4" fill="none" />
        <path d="M32 120 C28 70 40 50 30 12" stroke="#146b38" strokeWidth="3.5" fill="none" />
        <path d="M50 120 C58 78 46 48 62 18" stroke="#23a15a" strokeWidth="3" fill="none" />
      </svg>
      <svg className="tank-grass tank-grass--right" viewBox="0 0 70 110">
        <path d="M20 110 C14 70 22 40 12 8" stroke="#178248" strokeWidth="3.5" fill="none" />
        <path d="M36 110 C40 64 30 36 42 6" stroke="#0f6a38" strokeWidth="4" fill="none" />
        <path d="M52 110 C60 72 48 40 58 16" stroke="#2aaa62" strokeWidth="3" fill="none" />
      </svg>

      <ScubaDiver />
      <svg className="tank-dive-flag" viewBox="0 0 46 96" aria-hidden>
        <path d="M16 92 V14" stroke="#d5dee8" strokeWidth="3" strokeLinecap="round" />
        <path d="M18 14 H40 L30 26 L40 38 H18 Z" fill="#e23d3d" />
        <path d="M18 22 H34 L30 26 L34 30 H18 Z" fill="#fff" />
      </svg>
      <Minnow className="tank-minnow tank-minnow--a" />
      <Minnow className="tank-minnow tank-minnow--b" />
      <Minnow className="tank-minnow tank-minnow--c" />
    </div>
  );
}

const SWIM_ZONES = [
  { x: 0.78, y: 0.68 },
  { x: 0.22, y: 0.68 },
  { x: 0.2, y: 0.22 },
  { x: 0.8, y: 0.22 },
];

type SwimBody = {
  x: number;
  y: number;
  facing: number;
  wobble: number;
  ready: boolean;
  tx: number;
  ty: number;
  zone: number;
  hasTarget: boolean;
};

function zoneFor(id: string) {
  let n = 0;
  for (let i = 0; i < id.length; i += 1) n += id.charCodeAt(i) * (i + 3);
  return Math.abs(n) % 4;
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function spawnFood(
  pellet: TankPellet,
  index: number,
  width: number,
  userId: string,
  self: SwimBody,
  school: Map<string, SwimBody>
): FoodBody {
  const ownerId = pellet.ownerId || userId;
  const owner = ownerId === userId ? self : school.get(ownerId);
  const spread = width * (0.56 + (index % 4) * 0.08);
  const ahead =
    owner && owner.ready
      ? owner.x + (owner.facing >= 0 ? 110 : -110) + ((index % 5) - 2) * 28
      : spread;
  return {
    id: pellet.id,
    ownerId,
    x: clamp(ahead, 36, Math.max(36, width - 36)),
    y: 18 + (index % 3) * 12,
    vx: (index % 2 === 0 ? -1 : 1) * 16,
    vy: 22,
  };
}

function pickTarget(swimmer: SwimBody, w: number, h: number, halfW: number) {
  const next = (swimmer.zone + 1 + Math.floor(Math.random() * 3)) % 4;
  const spot = SWIM_ZONES[next];
  const minY = h * 0.16;
  const maxY = h * 0.74;
  swimmer.zone = next;
  swimmer.tx = clamp(
    w * spot.x + (Math.random() - 0.5) * w * 0.14,
    halfW,
    w - halfW
  );
  swimmer.ty = clamp(
    h * spot.y + (Math.random() - 0.5) * h * 0.08,
    minY,
    maxY
  );
  swimmer.hasTarget = true;
}

function steer(swimmer: SwimBody, w: number, h: number, dt: number, speed: number, halfW: number) {
  const minY = h * 0.16;
  const maxY = h * 0.74;
  const dist = Math.hypot(swimmer.tx - swimmer.x, swimmer.ty - swimmer.y);
  if (!swimmer.hasTarget || dist < 40) {
    pickTarget(swimmer, w, h, halfW);
  }
  const dx = swimmer.tx - swimmer.x;
  const dy = swimmer.ty - swimmer.y;
  const step = Math.hypot(dx, dy) || 1;
  if (dx > 10) swimmer.facing = 1;
  else if (dx < -10) swimmer.facing = -1;
  swimmer.x += (dx / step) * speed * dt;
  swimmer.y += (dy / step) * speed * dt + Math.sin(swimmer.wobble) * 14 * dt;
  swimmer.wobble += dt * 1.3;
  swimmer.x = clamp(swimmer.x, halfW, w - halfW);
  swimmer.y = clamp(swimmer.y, minY, maxY);
}

function placeFish(swimmer: SwimBody, el: HTMLElement) {
  el.dataset.face = swimmer.facing < 0 ? "left" : "right";
  el.style.setProperty("--dir", String(swimmer.facing));
  el.style.transform = `translate(${swimmer.x}px, ${swimmer.y}px)`;
}

/** Size the swim node without React `style` (avoids wiping RAF transform on re-render). */
function sizeFishBox(
  el: HTMLElement,
  box: { width: number; height: number }
) {
  el.style.width = `${box.width}px`;
  el.style.height = `${box.height}px`;
  el.style.marginLeft = `${-box.width / 2}px`;
  el.style.marginTop = `${-box.height / 2}px`;
}

function hookLane(id: string) {
  let n = 0;
  for (let i = 0; i < id.length; i += 1) {
    n = (n + id.charCodeAt(i) * (i + 1)) % 4;
  }
  return [0.24, 0.4, 0.76, 0.88][n];
}

export default function FishTank({
  userKey,
  displayName,
  eatenLogs,
  lastFedAt,
  selectedTier,
  selectedLine,
  onSelectFish,
  onSelectLine,
  mates,
  pellets,
  onEat,
  notices,
  catching = false,
  catchingMates = [],
  children,
}: {
  userKey: string;
  displayName: string;
  eatenLogs: number;
  lastFedAt?: string | null;
  selectedTier: number | null;
  selectedLine: FishLineId;
  onSelectFish: (tier: number, line: FishLineId) => void;
  onSelectLine: (line: FishLineId) => void;
  mates: TankMate[];
  pellets: TankPellet[];
  onEat: (id: string) => void;
  notices: TankNotice[];
  catching?: boolean;
  catchingMates?: string[];
  children: ReactNode;
}) {
  const [wornTier, setWornTier] = useState<number | null>(selectedTier);
  const [wornLine, setWornLine] = useState<FishLineId>(selectedLine);
  const { sceneId, scenes, pick: pickScene } = useSceneryPreference("reef");
  const progress = fishProgress(eatenLogs, wornLine);
  const lookLevel = appearanceLevel(eatenLogs, wornTier, wornLine);
  const look = tierInfo(lookLevel, wornLine);
  const box = logfishBox(lookLevel);
  const tankRef = useRef<HTMLDivElement>(null);
  useTankScenery(tankRef, sceneId);
  const fishRef = useRef<HTMLDivElement>(null);
  const fish = useRef<SwimBody>({
    x: 0,
    y: 0,
    facing: 1,
    wobble: 0,
    ready: false,
    tx: 0,
    ty: 0,
    zone: -1,
    hasTarget: false,
  });
  const school = useRef(new Map<string, SwimBody>());
  const matesRef = useRef(mates);
  const foods = useRef(new Map<string, FoodBody>());
  const eatenIds = useRef(new Set<string>());
  const angelIdsRef = useRef(new Set<string>());
  const dyingLatchRef = useRef({
    self: false,
    mates: new Map<string, boolean>(),
  });
  const pelletsRef = useRef(pellets);
  const onEatRef = useRef(onEat);
  const userKeyRef = useRef(userKey);
  userKeyRef.current = userKey;
  const lastFedRef = useRef(lastFedAt);
  lastFedRef.current = lastFedAt;
  pelletsRef.current = pellets;
  onEatRef.current = onEat;
  matesRef.current = mates;

  const [angelIds, setAngelIds] = useState<string[]>([]);
  const revivePlayingRef = useRef(new Set<string>());
  const dyingFxRef = useRef(new Set<string>());
  const settledRef = useRef(new Set<string>());
  const [pops, setPops] = useState<Pop[]>([]);
  const [burps, setBurps] = useState<Record<string, Burp>>({});
  const [banner, setBanner] = useState("");
  const [rosterOpen, setRosterOpen] = useState(false);
  const [sceneryOpen, setSceneryOpen] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const seenTier = useRef<number | null>(null);
  const [tagPop, setTagPop] = useState(false);
  const [catchPhase, setCatchPhase] = useState<
    "idle" | "arm" | "cast" | "seek" | "bite" | "reel" | "gone" | "splash"
  >("idle");
  const catchRef = useRef({
    phase: "idle" as
      | "idle"
      | "arm"
      | "cast"
      | "seek"
      | "bite"
      | "reel"
      | "gone"
      | "splash",
    until: 0,
    release: false,
    facing: 1,
    tipY: 0,
    lane: 0.62,
  });
  const lineRef = useRef<HTMLSpanElement>(null);
  const hookRef = useRef<SVGSVGElement>(null);
  const remoteCatchRef = useRef(
    new Map<
      string,
      {
        phase: "idle" | "arm" | "cast" | "seek" | "bite" | "reel" | "gone" | "splash";
        until: number;
        release: boolean;
        facing: number;
        tipY: number;
        lane: number;
      }
    >()
  );
  const [remotePhase, setRemotePhase] = useState<
    Record<string, "arm" | "cast" | "seek" | "bite" | "reel" | "gone" | "splash">
  >({});

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (catching) {
      catchRef.current = {
        phase: "arm",
        until: 0,
        release: false,
        facing: 1,
        tipY: 0,
        lane: 0.62,
      };
      setCatchPhase("arm");
      const frame = window.requestAnimationFrame(() => {
        catchRef.current.phase = "cast";
        catchRef.current.until = performance.now() + 900;
        setCatchPhase("cast");
      });
      return () => window.cancelAnimationFrame(frame);
    }
    if (catchRef.current.phase === "idle") return;
    catchRef.current.release = true;
  }, [catching]);

  useEffect(() => {
    const active = new Set(catchingMates);
    for (const id of active) {
      if (remoteCatchRef.current.has(id)) continue;
      remoteCatchRef.current.set(id, {
        phase: "arm",
        until: 0,
        release: false,
        facing: 1,
        tipY: 0,
        lane: hookLane(id),
      });
      setRemotePhase((current) => ({ ...current, [id]: "arm" }));
      const frame = window.requestAnimationFrame(() => {
        const state = remoteCatchRef.current.get(id);
        if (!state || state.release) return;
        state.phase = "cast";
        state.until = performance.now() + 900;
        setRemotePhase((current) =>
          current[id] ? { ...current, [id]: "cast" } : current
        );
      });
      window.setTimeout(() => window.cancelAnimationFrame(frame), 1000);
    }
    for (const [id, state] of remoteCatchRef.current) {
      if (!active.has(id)) state.release = true;
    }
  }, [catchingMates]);

  useEffect(() => {
    setWornTier(selectedTier);
  }, [selectedTier]);

  useEffect(() => {
    setWornLine(selectedLine);
  }, [selectedLine]);

  const ownPellets = pellets.filter((pellet) => pellet.ownerId === userKey);
  const ownFoodPellets = ownPellets.filter(
    (pellet) => !angelIdsRef.current.has(pellet.id)
  );
  const mood = fishMood(lastFedAt, now, ownFoodPellets.length > 0);
  const selfReviving = ownPellets.some((pellet) =>
    angelIdsRef.current.has(pellet.id)
  );
  if (mood === "dying") dyingLatchRef.current.self = true;
  const displayMood: FishMood = selfReviving ? "dying" : mood;
  for (const mate of mates) {
    const pendingFood = pellets.some(
      (pellet) =>
        pellet.ownerId === mate.id && !angelIdsRef.current.has(pellet.id)
    );
    const mateMoodNow = fishMood(mate.latestAt, now, pendingFood);
    if (mateMoodNow === "dying") dyingLatchRef.current.mates.set(mate.id, true);
  }

  const spawnHelpersRef = useRef({
    ownerIsDying(ownerId: string) {
      if (ownerId === userKeyRef.current) return dyingLatchRef.current.self;
      return Boolean(dyingLatchRef.current.mates.get(ownerId));
    },
    rememberAngel(id: string) {
      if (angelIdsRef.current.has(id)) return;
      angelIdsRef.current.add(id);
      setAngelIds((list) => (list.includes(id) ? list : [...list, id]));
    },
    forgetAngel(id: string) {
      if (!angelIdsRef.current.has(id)) return;
      angelIdsRef.current.delete(id);
      setAngelIds((list) => list.filter((item) => item !== id));
    },
    spawnPelletBody(pellet: TankPellet, index: number, width: number) {
      const ownerId = pellet.ownerId || userKeyRef.current;
      if (this.ownerIsDying(ownerId)) {
        this.rememberAngel(pellet.id);
        return spawnAngel(
          pellet,
          index,
          width,
          userKeyRef.current,
          fish.current,
          school.current
        );
      }
      return spawnFood(
        pellet,
        index,
        width,
        userKeyRef.current,
        fish.current,
        school.current
      );
    },
  });

  useEffect(() => {
    if (seenTier.current === null) {
      seenTier.current = progress.tier;
      return;
    }
    if (seenTier.current !== progress.tier) {
      seenTier.current = progress.tier;
      setBanner(`Evolved into a ${progress.species.toLowerCase()}`);
      setTagPop(true);
      const timer = window.setTimeout(() => {
        setBanner("");
        setTagPop(false);
      }, 1600);
      return () => window.clearTimeout(timer);
    }
  }, [progress.tier, progress.species]);

  useEffect(() => {
    if (!rosterOpen && !sceneryOpen) return;
    function onKey(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setRosterOpen(false);
      setSceneryOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [rosterOpen, sceneryOpen]);

  useLayoutEffect(() => {
    const el = fishRef.current;
    if (el) sizeFishBox(el, box);
  }, [box.width, box.height]);

  useLayoutEffect(() => {
    const tank = tankRef.current;
    const el = fishRef.current;
    if (tank && el && !fish.current.ready) {
      fish.current.x = tank.clientWidth * 0.38;
      fish.current.y = tank.clientHeight * 0.46;
      fish.current.ready = true;
      el.style.setProperty("--dir", "1");
      el.dataset.face = "right";
      el.style.transform = `translate(${fish.current.x}px, ${fish.current.y}px)`;
    }
    if (!tank) return;
    const w = tank.clientWidth || 640;
    const live = new Set(pellets.map((pellet) => pellet.id));
    for (const id of foods.current.keys()) {
      if (!live.has(id)) {
        foods.current.delete(id);
        spawnHelpersRef.current.forgetAngel(id);
      }
    }
    pellets.forEach((pellet, index) => {
      if (eatenIds.current.has(pellet.id)) return;
      if (!foods.current.has(pellet.id)) {
        foods.current.set(
          pellet.id,
          spawnHelpersRef.current.spawnPelletBody(pellet, index, w)
        );
      }
      const body = foods.current.get(pellet.id);
      const node = tank.querySelector(
        `[data-food-id="${CSS.escape(pellet.id)}"]`
      );
      if (body && node instanceof HTMLElement) {
        node.style.transform = `translate(${body.x}px, ${body.y}px)`;
      }
    });
  }, [pellets]);

  useLayoutEffect(() => {
    const tank = tankRef.current;
    if (!tank) return;
    const w = tank.clientWidth || 640;
    const h = tank.clientHeight || 480;
    for (const mate of mates) {
      const node = tank.querySelector(
        `[data-swimmer="${CSS.escape(mate.id)}"]`
      );
      if (!(node instanceof HTMLElement)) continue;
      const pending = pellets.filter((pellet) => pellet.ownerId === mate.id)
        .length;
      const shownLogs = Math.max(0, mate.logs - pending);
      const mateLine: FishLineId =
        mate.fishLine === "legend" || mate.fishLine === "reef"
          ? mate.fishLine
          : "classic";
      const mateLookLevel = appearanceLevel(shownLogs, mate.fishTier, mateLine);
      sizeFishBox(node, logfishBox(mateLookLevel));
      if (school.current.has(mate.id)) continue;
      const zone = zoneFor(mate.id);
      const spot = SWIM_ZONES[zone];
      const body: SwimBody = {
        x: w * spot.x,
        y: h * spot.y,
        facing: zone % 2 === 0 ? 1 : -1,
        wobble: zone,
        ready: true,
        tx: 0,
        ty: 0,
        zone,
        hasTarget: false,
      };
      school.current.set(mate.id, body);
      placeFish(body, node);
    }
  }, [mates, pellets]);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let last = performance.now();
    const chomps = new Map<string, string>();
    const chompTimers: number[] = [];

    const popAt = (x: number, y: number) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setPops((current) => [...current, { id, x, y: y - 28 }]);
      chompTimers.push(
        window.setTimeout(() => {
          setPops((current) => current.filter((pop) => pop.id !== id));
        }, 900)
      );
    };

    const hunt = (
      fishKey: string,
      body: SwimBody,
      node: HTMLElement,
      ownerId: string,
      tank: HTMLElement,
      speedX: number,
      speedY: number,
      dt: number
    ) => {
      let chase: FoodBody | null = null;
      let chaseDist = Infinity;
      for (const food of foods.current.values()) {
        if (food.ownerId !== ownerId || eatenIds.current.has(food.id)) continue;
        if (angelIdsRef.current.has(food.id)) continue;
        const dist = Math.hypot(food.x - body.x, food.y - body.y);
        if (dist < chaseDist) {
          chase = food;
          chaseDist = dist;
        }
      }

      const biting = chomps.get(fishKey);
      if (biting && !foods.current.has(biting)) chomps.delete(fishKey);

      const reach = Math.max(52, node.offsetWidth * 0.22);
      if (chase && !chomps.has(fishKey) && (reduce || chaseDist < reach)) {
        const biteId = chase.id;
        const gulp = () => {
          if (eatenIds.current.has(biteId)) return;
          eatenIds.current.add(biteId);
          foods.current.delete(biteId);
          onEatRef.current(biteId);
          if (chomps.get(fishKey) === biteId) chomps.delete(fishKey);
          node.dataset.chomp = "0";
          popAt(body.x, body.y);
          const pellet = pelletsRef.current.find((item) => item.id === biteId);
          const [line, plea] = fedCopy(pellet?.title);
          const burpId = `${biteId}-yum`;
          setBurps((current) => ({
            ...current,
            [fishKey]: { id: burpId, line, plea },
          }));
          chompTimers.push(
            window.setTimeout(() => {
              setBurps((current) => {
                if (current[fishKey]?.id !== burpId) return current;
                const next = { ...current };
                delete next[fishKey];
                return next;
              });
            }, 2400)
          );
        };
        if (reduce) {
          gulp();
        } else {
          chomps.set(fishKey, biteId);
          node.dataset.chomp = "1";
          node.dataset.bite = "1";
          const flake = tank.querySelector(
            `[data-food-id="${CSS.escape(biteId)}"]`
          );
          if (flake instanceof HTMLElement) flake.classList.add("is-chomped");
          chompTimers.push(window.setTimeout(gulp, 340));
        }
      }

      if (!chase) {
        node.dataset.chase = "0";
        if (!chomps.has(fishKey)) node.dataset.bite = "0";
        return false;
      }

      body.hasTarget = false;
      const dx = chase.x - body.x;
      const dy = chase.y - body.y;
      const dist = Math.hypot(dx, dy) || 1;
      body.facing = dx >= 0 ? 1 : -1;
      body.x += (dx / dist) * speedX * dt;
      body.y += (dy / dist) * speedY * dt;
      node.dataset.chase = "1";
      if (!chomps.has(fishKey)) {
        node.dataset.bite = dist < Math.max(40, node.offsetWidth / 2) ? "1" : "0";
      }
      return true;
    };

    const playCatch = (
      haul: {
        phase: "idle" | "arm" | "cast" | "seek" | "bite" | "reel" | "gone" | "splash";
        until: number;
        release: boolean;
        facing: number;
        tipY: number;
        lane: number;
      },
      swimmer: SwimBody,
      node: HTMLElement,
      hookXRatio: number,
      line: HTMLElement | null,
      hook: SVGElement | null,
      dt: number,
      nowMs: number,
      w: number,
      h: number,
      onPhase: (phase: "idle" | "arm" | "cast" | "seek" | "bite" | "reel" | "gone" | "splash") => void
    ) => {
      const hookX = w * hookXRatio;
      const hookRest = h * 0.54;
      const mouth = node.offsetWidth * 0.26;
      haul.lane = hookXRatio;
      const placeTackle = (tipY: number) => {
        haul.tipY = tipY;
        if (line) line.style.height = `${Math.max(0, tipY)}px`;
        if (hook) hook.style.top = `${tipY}px`;
      };
      const glueMouth = (tipY: number) => {
        swimmer.facing = haul.facing || swimmer.facing;
        swimmer.x = hookX - swimmer.facing * mouth;
        swimmer.y = tipY;
      };
      if (reduce && haul.phase !== "gone" && haul.phase !== "splash") {
        haul.phase = "gone";
        swimmer.y = -170;
        node.dataset.bite = "0";
        node.dataset.chomp = "0";
        node.dataset.chase = "0";
        onPhase("gone");
      }
      node.dataset.chase = "1";
      if (haul.phase === "arm" || haul.phase === "cast") {
        const drop =
          haul.phase === "cast"
            ? Math.min(1, 1 - Math.max(0, haul.until - nowMs) / 900)
            : 0;
        placeTackle(hookRest * drop);
        swimmer.facing = hookX >= swimmer.x ? 1 : -1;
        const aimX = hookX - swimmer.facing * mouth;
        const dx = aimX - swimmer.x;
        const dy = hookRest - swimmer.y;
        const dist = Math.hypot(dx, dy) || 1;
        const step = Math.min(dist, 90 * dt);
        swimmer.x += (dx / dist) * step;
        swimmer.y += (dy / dist) * step;
        if (haul.phase === "cast" && nowMs >= haul.until) {
          haul.phase = "seek";
          onPhase("seek");
        }
      } else if (haul.phase === "seek") {
        placeTackle(hookRest);
        swimmer.facing = hookX >= swimmer.x ? 1 : -1;
        const aimX = hookX - swimmer.facing * mouth;
        const dx = aimX - swimmer.x;
        const dy = hookRest - swimmer.y;
        const dist = Math.hypot(dx, dy) || 1;
        const step = Math.min(dist, 250 * dt);
        swimmer.x += (dx / dist) * step;
        swimmer.y += (dy / dist) * step;
        const mouthX = swimmer.x + swimmer.facing * mouth;
        const mouthDist = Math.hypot(hookX - mouthX, hookRest - swimmer.y);
        node.dataset.bite = mouthDist < 70 ? "1" : "0";
        if (mouthDist < 22) {
          haul.facing = swimmer.facing;
          haul.phase = "bite";
          haul.until = nowMs + 560;
          node.dataset.bite = "1";
          node.dataset.chomp = "1";
          glueMouth(hookRest);
          onPhase("bite");
        }
      } else if (haul.phase === "bite") {
        const bob = Math.sin(nowMs / 90) * 2.5;
        const tipY = hookRest + bob;
        placeTackle(tipY);
        glueMouth(tipY);
        if (nowMs >= haul.until) {
          haul.phase = "reel";
          haul.until = nowMs + 1100;
          onPhase("reel");
        }
      } else if (haul.phase === "reel") {
        const t = 1 - Math.max(0, haul.until - nowMs) / 1100;
        const tipY = hookRest + (-90 - hookRest) * t;
        placeTackle(tipY);
        glueMouth(tipY);
        if (nowMs >= haul.until) {
          node.dataset.bite = "0";
          node.dataset.chomp = "0";
          node.dataset.chase = "0";
          if (haul.release) {
            haul.release = false;
            haul.phase = "splash";
            haul.until = nowMs + 780;
            swimmer.y = h * 0.04;
            onPhase("splash");
          } else {
            haul.phase = "gone";
            onPhase("gone");
          }
        }
      } else if (haul.phase === "gone") {
        placeTackle(-90);
        swimmer.y = -170;
        node.dataset.chase = "0";
        if (haul.release) {
          haul.release = false;
          haul.phase = "splash";
          haul.until = nowMs + 780;
          swimmer.x = hookX;
          swimmer.y = h * 0.04;
          onPhase("splash");
        }
      } else if (haul.phase === "splash") {
        placeTackle(-90);
        swimmer.y += (h * 0.48 - swimmer.y) * Math.min(1, dt * 2.6);
        swimmer.x += (w * 0.42 - swimmer.x) * Math.min(1, dt * 1.1);
        if (nowMs >= haul.until) {
          haul.phase = "idle";
          node.dataset.chase = "0";
          onPhase("idle");
        }
      }
      if (haul.phase === "bite" || haul.phase === "reel") {
        swimmer.facing = haul.facing || swimmer.facing;
        swimmer.x = hookX - swimmer.facing * mouth;
        swimmer.y = haul.tipY;
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.034, (now - last) / 1000);
      last = now;
      const tank = tankRef.current;
      const el = fishRef.current;
      if (tank && el) {
        const w = tank.clientWidth;
        const h = tank.clientHeight;
        const f = fish.current;
        if (!f.ready) {
          f.x = w * 0.38;
          f.y = h * 0.46;
          f.ready = true;
        }

        const live = new Set(pelletsRef.current.map((pellet) => pellet.id));
        for (const id of foods.current.keys()) {
          if (!live.has(id)) {
            foods.current.delete(id);
            spawnHelpersRef.current.forgetAngel(id);
          }
        }
        pelletsRef.current.forEach((pellet, index) => {
          if (foods.current.has(pellet.id) || eatenIds.current.has(pellet.id)) {
            return;
          }
          foods.current.set(
            pellet.id,
            spawnHelpersRef.current.spawnPelletBody(pellet, index, w)
          );
        });

        const halfW = Math.max(48, el.offsetWidth / 2);
        const selfFed = pelletsRef.current.some(
          (pellet) =>
            pellet.ownerId === userKeyRef.current &&
            !angelIdsRef.current.has(pellet.id)
        );
        const selfRevivingNow = pelletsRef.current.some(
          (pellet) =>
            pellet.ownerId === userKeyRef.current &&
            angelIdsRef.current.has(pellet.id)
        );
        const selfMoodNow = selfRevivingNow
          ? "dying"
          : fishMood(lastFedRef.current, Date.now(), selfFed);
        if (selfMoodNow === "dying") dyingLatchRef.current.self = true;
        const selfPace = moodPace(selfMoodNow);
        const selfChase = Math.max(selfPace, 0.62);
        const selfDying = selfMoodNow === "dying";
        const haul = catchRef.current;
        const chasing =
          haul.phase !== "idle" || selfDying
            ? false
            : hunt(
                userKeyRef.current,
                f,
                el,
                userKeyRef.current,
                tank,
                168 * selfChase,
                140 * selfChase,
                dt
              );
        if (haul.phase !== "idle") {
          const nowMs = performance.now();
          const hookX = w * 0.62;
          const hookRest = h * 0.54;
          const mouth = el.offsetWidth * 0.26;
          const placeTackle = (tipY: number) => {
            haul.tipY = tipY;
            if (lineRef.current) {
              lineRef.current.style.height = `${Math.max(0, tipY)}px`;
            }
            if (hookRef.current) hookRef.current.style.top = `${tipY}px`;
          };
          const glueMouth = (tipY: number) => {
            f.facing = haul.facing || f.facing;
            f.x = hookX - f.facing * mouth;
            f.y = tipY;
          };
          if (
            reduce &&
            haul.phase !== "gone" &&
            haul.phase !== "splash"
          ) {
            haul.phase = "gone";
            f.y = -170;
            el.dataset.bite = "0";
            el.dataset.chomp = "0";
            el.dataset.chase = "0";
            setCatchPhase("gone");
          }
          el.dataset.chase = "1";
          if (haul.phase === "arm" || haul.phase === "cast") {
            const drop =
              haul.phase === "cast"
                ? Math.min(1, 1 - Math.max(0, haul.until - nowMs) / 900)
                : 0;
            placeTackle(hookRest * drop);
            f.facing = hookX >= f.x ? 1 : -1;
            const aimX = hookX - f.facing * mouth;
            const dx = aimX - f.x;
            const dy = hookRest - f.y;
            const dist = Math.hypot(dx, dy) || 1;
            const step = Math.min(dist, 90 * dt);
            f.x += (dx / dist) * step;
            f.y += (dy / dist) * step;
            if (haul.phase === "cast" && nowMs >= haul.until) {
              haul.phase = "seek";
              setCatchPhase("seek");
            }
          } else if (haul.phase === "seek") {
            placeTackle(hookRest);
            f.facing = hookX >= f.x ? 1 : -1;
            const aimX = hookX - f.facing * mouth;
            const dx = aimX - f.x;
            const dy = hookRest - f.y;
            const dist = Math.hypot(dx, dy) || 1;
            const step = Math.min(dist, 250 * dt);
            f.x += (dx / dist) * step;
            f.y += (dy / dist) * step;
            const mouthX = f.x + f.facing * mouth;
            const mouthDist = Math.hypot(hookX - mouthX, hookRest - f.y);
            el.dataset.bite = mouthDist < 70 ? "1" : "0";
            if (mouthDist < 22) {
              haul.facing = f.facing;
              haul.phase = "bite";
              haul.until = nowMs + 560;
              el.dataset.bite = "1";
              el.dataset.chomp = "1";
              glueMouth(hookRest);
              setCatchPhase("bite");
            }
          } else if (haul.phase === "bite") {
            const bob = Math.sin(nowMs / 90) * 2.5;
            const tipY = hookRest + bob;
            placeTackle(tipY);
            glueMouth(tipY);
            if (nowMs >= haul.until) {
              haul.phase = "reel";
              haul.until = nowMs + 1100;
              setCatchPhase("reel");
            }
          } else if (haul.phase === "reel") {
            const t = 1 - Math.max(0, haul.until - nowMs) / 1100;
            const tipY = hookRest + (-90 - hookRest) * t;
            placeTackle(tipY);
            glueMouth(tipY);
            if (nowMs >= haul.until) {
              el.dataset.bite = "0";
              el.dataset.chomp = "0";
              el.dataset.chase = "0";
              if (haul.release) {
                haul.release = false;
                haul.phase = "splash";
                haul.until = nowMs + 780;
                f.y = h * 0.04;
                setCatchPhase("splash");
              } else {
                haul.phase = "gone";
                setCatchPhase("gone");
              }
            }
          } else if (haul.phase === "gone") {
            placeTackle(-90);
            f.y = -170;
            el.dataset.chase = "0";
            if (haul.release) {
              haul.release = false;
              haul.phase = "splash";
              haul.until = nowMs + 780;
              f.x = hookX;
              f.y = h * 0.04;
              setCatchPhase("splash");
            }
          } else if (haul.phase === "splash") {
            placeTackle(-90);
            f.y += (h * 0.48 - f.y) * Math.min(1, dt * 2.6);
            f.x += (w * 0.42 - f.x) * Math.min(1, dt * 1.1);
            if (nowMs >= haul.until) {
              haul.phase = "idle";
              el.dataset.chase = "0";
              setCatchPhase("idle");
            }
          }
        } else if (selfDying) {
          const floorY = Math.min(
            h - Math.max(28, el.offsetHeight * 0.28),
            h * 0.9
          );
          f.hasTarget = false;
          if (!dyingFxRef.current.has(userKeyRef.current)) {
            dyingFxRef.current.add(userKeyRef.current);
            for (let i = 0; i < 5; i += 1) {
              const sz = 4 + Math.random() * 6;
              const bub = spawnTankFx(
                tank,
                "lf-bub",
                `left:${f.x + (f.facing > 0 ? 24 : -24)}px;top:${f.y}px;width:${sz}px;height:${sz}px`
              );
              bub.animate(
                [
                  { transform: "translate(0,0)", opacity: 0.9 },
                  {
                    transform: `translate(${(Math.random() - 0.5) * 30}px,${-(80 + Math.random() * 90)}px)`,
                    opacity: 0,
                  },
                ],
                {
                  duration: 1400 + Math.random() * 900,
                  delay: i * 120,
                  easing: "ease-out",
                  fill: "both",
                }
              );
              dropTankFx(bub, 2800, chompTimers);
            }
            const svg = el.querySelector("svg");
            try {
              svg?.pauseAnimations?.();
            } catch {
              /* ignore */
            }
          }
          f.y += (floorY - f.y) * Math.min(1, dt * 4.5);
          if (Math.abs(floorY - f.y) < 2) f.y = floorY;
          if (
            Math.abs(floorY - f.y) < 3 &&
            !settledRef.current.has(userKeyRef.current)
          ) {
            settledRef.current.add(userKeyRef.current);
            for (let i = 0; i < 9; i += 1) {
              const sz = 8 + Math.random() * 14;
              const dust = spawnTankFx(
                tank,
                "lf-dust",
                `left:${f.x + (Math.random() - 0.5) * 60}px;top:${f.y + 18}px;width:${sz}px;height:${sz}px`
              );
              dust.animate(
                [
                  { transform: "translate(0,0) scale(.4)", opacity: 0.7 },
                  {
                    transform: `translate(${(Math.random() - 0.5) * 70}px,${-(14 + Math.random() * 26)}px) scale(1.6)`,
                    opacity: 0,
                  },
                ],
                { duration: 1300, easing: "ease-out", fill: "both" }
              );
              dropTankFx(dust, 1400, chompTimers);
            }
          }
          el.dataset.chase = "0";
          el.dataset.bite = "0";
          el.dataset.lying = "1";
          el.classList.add("lf-dead", "lf-belly");
        } else {
          el.dataset.lying = "0";
          if (el.classList.contains("lf-dead") && !selfRevivingNow) {
            el.classList.remove("lf-dead", "lf-belly", "lf-heal");
            dyingFxRef.current.delete(userKeyRef.current);
            settledRef.current.delete(userKeyRef.current);
            const svg = el.querySelector("svg");
            try {
              svg?.unpauseAnimations?.();
            } catch {
              /* ignore */
            }
          }
          if (!chasing) steer(f, w, h, dt, 76 * selfPace, halfW);
          if (el.dataset.chase === "1") f.wobble += dt * 2.4;
        }
        f.x = Math.max(halfW, Math.min(w - halfW, f.x));
        if (
          haul.phase !== "bite" &&
          haul.phase !== "reel" &&
          haul.phase !== "gone" &&
          haul.phase !== "splash"
        ) {
          if (selfDying) {
            const floorY = Math.min(
              h - Math.max(28, el.offsetHeight * 0.22),
              h * 0.92
            );
            f.y = Math.max(h * 0.55, Math.min(floorY, f.y));
          } else {
            f.y = Math.max(h * 0.16, Math.min(h * 0.74, f.y));
          }
        }
        if (haul.phase === "bite" || haul.phase === "reel") {
          f.facing = haul.facing || f.facing;
          f.x = w * 0.62 - f.facing * el.offsetWidth * 0.26;
          f.y = haul.tipY;
        }
        placeFish(f, el);

        const seenMates = new Set<string>();
        for (const mate of matesRef.current) {
          seenMates.add(mate.id);
          const node = tank.querySelector(
            `[data-swimmer="${CSS.escape(mate.id)}"]`
          );
          if (!(node instanceof HTMLElement)) continue;
          let body = school.current.get(mate.id);
          if (!body) {
            const zone = zoneFor(mate.id);
            const spot = SWIM_ZONES[zone];
            body = {
              x: w * spot.x,
              y: h * spot.y,
              facing: zone % 2 === 0 ? 1 : -1,
              wobble: zone,
              ready: true,
              tx: 0,
              ty: 0,
              zone,
              hasTarget: false,
            };
            school.current.set(mate.id, body);
          }
          const mateHalf = Math.max(40, node.offsetWidth / 2);
          const mateFed = pelletsRef.current.some(
            (pellet) =>
              pellet.ownerId === mate.id && !angelIdsRef.current.has(pellet.id)
          );
          const mateReviving = pelletsRef.current.some(
            (pellet) =>
              pellet.ownerId === mate.id && angelIdsRef.current.has(pellet.id)
          );
          const mateMoodNow = mateReviving
            ? "dying"
            : fishMood(mate.latestAt, Date.now(), mateFed);
          if (mateMoodNow === "dying") {
            dyingLatchRef.current.mates.set(mate.id, true);
          }
          const matePace = moodPace(mateMoodNow);
          const mateChase = Math.max(matePace, 0.62);
          const mateDying = mateMoodNow === "dying";
          const mateHaul = remoteCatchRef.current.get(mate.id);
          if (mateHaul && mateHaul.phase !== "idle") {
            const line = tank.querySelector(
              `[data-catch-line="${CSS.escape(mate.id)}"]`
            );
            const hook = tank.querySelector(
              `[data-catch-hook="${CSS.escape(mate.id)}"]`
            );
            playCatch(
              mateHaul,
              body,
              node,
              hookLane(mate.id),
              line instanceof HTMLElement ? line : null,
              hook instanceof SVGElement ? hook : null,
              dt,
              now,
              w,
              h,
              (phase) => {
                setRemotePhase((current) => {
                  if (phase === "idle") {
                    if (!(mate.id in current)) return current;
                    const next = { ...current };
                    delete next[mate.id];
                    return next;
                  }
                  if (current[mate.id] === phase) return current;
                  return { ...current, [mate.id]: phase };
                });
              }
            );
            if ((mateHaul.phase as string) === "idle") remoteCatchRef.current.delete(mate.id);
            if (
              mateHaul.phase !== "bite" &&
              mateHaul.phase !== "reel" &&
              mateHaul.phase !== "gone" &&
              mateHaul.phase !== "splash"
            ) {
              body.x = clamp(body.x, mateHalf, w - mateHalf);
              body.y = clamp(body.y, h * 0.16, h * 0.74);
            }
          } else if (mateDying) {
            const floorY = Math.min(
              h - Math.max(28, node.offsetHeight * 0.28),
              h * 0.9
            );
            body.hasTarget = false;
            if (!dyingFxRef.current.has(mate.id)) {
              dyingFxRef.current.add(mate.id);
              for (let i = 0; i < 5; i += 1) {
                const sz = 4 + Math.random() * 6;
                const bub = spawnTankFx(
                  tank,
                  "lf-bub",
                  `left:${body.x}px;top:${body.y}px;width:${sz}px;height:${sz}px`
                );
                bub.animate(
                  [
                    { transform: "translate(0,0)", opacity: 0.9 },
                    {
                      transform: `translate(${(Math.random() - 0.5) * 30}px,${-(80 + Math.random() * 90)}px)`,
                      opacity: 0,
                    },
                  ],
                  {
                    duration: 1400 + Math.random() * 900,
                    delay: i * 120,
                    easing: "ease-out",
                    fill: "both",
                  }
                );
                dropTankFx(bub, 2800, chompTimers);
              }
              const svg = node.querySelector("svg");
              try {
                svg?.pauseAnimations?.();
              } catch {
                /* ignore */
              }
            }
            body.y += (floorY - body.y) * Math.min(1, dt * 4.5);
            if (Math.abs(floorY - body.y) < 2) body.y = floorY;
            if (
              Math.abs(floorY - body.y) < 3 &&
              !settledRef.current.has(mate.id)
            ) {
              settledRef.current.add(mate.id);
              for (let i = 0; i < 9; i += 1) {
                const sz = 8 + Math.random() * 14;
                const dust = spawnTankFx(
                  tank,
                  "lf-dust",
                  `left:${body.x + (Math.random() - 0.5) * 60}px;top:${body.y + 18}px;width:${sz}px;height:${sz}px`
                );
                dust.animate(
                  [
                    { transform: "translate(0,0) scale(.4)", opacity: 0.7 },
                    {
                      transform: `translate(${(Math.random() - 0.5) * 70}px,${-(14 + Math.random() * 26)}px) scale(1.6)`,
                      opacity: 0,
                    },
                  ],
                  { duration: 1300, easing: "ease-out", fill: "both" }
                );
                dropTankFx(dust, 1400, chompTimers);
              }
            }
            body.x = clamp(body.x, mateHalf, w - mateHalf);
            body.y = clamp(body.y, h * 0.55, floorY);
            node.dataset.chase = "0";
            node.dataset.bite = "0";
            node.dataset.lying = "1";
            node.classList.add("lf-dead", "lf-belly");
          } else {
            node.dataset.lying = "0";
            if (node.classList.contains("lf-dead") && !mateReviving) {
              node.classList.remove("lf-dead", "lf-belly", "lf-heal");
              dyingFxRef.current.delete(mate.id);
              settledRef.current.delete(mate.id);
              const svg = node.querySelector("svg");
              try {
                svg?.unpauseAnimations?.();
              } catch {
                /* ignore */
              }
            }
            const chasingMate = hunt(
              mate.id,
              body,
              node,
              mate.id,
              tank,
              156 * mateChase,
              132 * mateChase,
              dt
            );
            if (!chasingMate) {
              const pace = (58 + zoneFor(mate.id) * 7) * matePace;
              steer(body, w, h, dt, pace, mateHalf);
            }
            body.x = clamp(body.x, mateHalf, w - mateHalf);
            body.y = clamp(body.y, h * 0.16, h * 0.74);
          }
          placeFish(body, node);
        }
        for (const id of school.current.keys()) {
          if (!seenMates.has(id)) school.current.delete(id);
        }

        const floor = h * 0.68;
        for (const food of [...foods.current.values()]) {
          const node = tank.querySelector(
            `[data-food-id="${CSS.escape(food.id)}"]`
          );
          if (angelIdsRef.current.has(food.id)) {
            const biteId = food.id;
            if (revivePlayingRef.current.has(biteId) || eatenIds.current.has(biteId)) {
              if (node instanceof HTMLElement) node.style.opacity = "0";
              continue;
            }
            const fishKey = food.ownerId;
            const ownerBody =
              fishKey === userKeyRef.current
                ? f
                : school.current.get(fishKey);
            const fishNode =
              fishKey === userKeyRef.current
                ? el
                : tank.querySelector(
                    `[data-swimmer="${CSS.escape(fishKey)}"]`
                  );
            if (!(fishNode instanceof HTMLElement) || !ownerBody) continue;

            revivePlayingRef.current.add(biteId);
            eatenIds.current.add(biteId);
            const fw = Math.max(80, fishNode.offsetWidth);
            const fh = Math.max(60, fishNode.offsetHeight);
            const ah = Math.max(150, fh * 1.15);
            const aw = (ah * 200) / 260;
            const floor = Math.min(h - Math.max(28, fh * 0.28), h * 0.9);
            const cx = ownerBody.x;
            const hoverTop = Math.max(0, floor - ah * 0.715 - fh * 0.12);
            const handsY = hoverTop + ah * 0.715;
            const fromY = -(hoverTop + ah + 30);
            ownerBody.y = floor;
            placeFish(ownerBody, fishNode);

            if (node instanceof HTMLElement) {
              node.classList.add("is-scene");
              node.style.width = `${aw}px`;
              node.style.height = `${ah}px`;
              node.style.marginLeft = `${-aw / 2}px`;
              node.style.marginTop = "0";
              node.style.left = "0";
              node.style.top = "0";
              node.style.transform = `translate(${cx}px, ${hoverTop}px)`;
              node.animate(
                [
                  { transform: `translate(${cx}px, ${hoverTop + fromY}px)`, opacity: 0 },
                  { opacity: 1, offset: 0.3 },
                  { transform: `translate(${cx}px, ${hoverTop}px)`, opacity: 1 },
                ],
                {
                  duration: 1700,
                  easing: "cubic-bezier(.2,.7,.2,1)",
                  fill: "forwards",
                }
              );
            }

            const bw = Math.max(fw * 1.5, 170);
            const beam = spawnTankFx(
              tank,
              "lf-beam",
              `left:${cx - bw / 2}px;top:0;width:${bw}px;height:${floor + fh * 0.6}px`
            );
            const pool = spawnTankFx(
              tank,
              "lf-pool",
              `left:${cx - bw * 0.45}px;top:${floor + fh * 0.2}px;width:${bw * 0.9}px;height:${bw * 0.26}px`
            );
            beam.animate([{ opacity: 0 }, { opacity: 0.62 }], {
              duration: 900,
              fill: "forwards",
            });
            pool.animate([{ opacity: 0 }, { opacity: 0.58 }], {
              duration: 1200,
              fill: "forwards",
            });

            let stream = 0;
            const glint = () => {
              const x0 = cx + (Math.random() - 0.5) * aw * 0.2;
              const tx = cx + (Math.random() - 0.5) * fw * 0.6;
              const ty = ownerBody.y + fh * (0.05 + Math.random() * 0.25);
              const g = spawnTankFx(
                tank,
                "lf-glint",
                `left:${x0}px;top:${handsY}px`
              );
              const mx = (x0 + tx) / 2 + (Math.random() - 0.5) * 60;
              g.animate(
                [
                  { transform: "translate(0,0) scale(1)", opacity: 1 },
                  {
                    transform: `translate(${mx - x0}px,${(ty - handsY) * 0.5}px) scale(1.3)`,
                    opacity: 1,
                    offset: 0.5,
                  },
                  {
                    transform: `translate(${tx - x0}px,${ty - handsY}px) scale(.3)`,
                    opacity: 0,
                  },
                ],
                {
                  duration: 650 + Math.random() * 350,
                  easing: "ease-in",
                  fill: "both",
                }
              );
              dropTankFx(g, 1100, chompTimers);
            };

            chompTimers.push(
              window.setTimeout(() => {
                fishNode.classList.add("lf-heal");
                stream = window.setInterval(glint, 55);
                chompTimers.push(stream);
              }, 1500)
            );
            chompTimers.push(
              window.setTimeout(() => {
                fishNode.classList.remove("lf-belly");
              }, 2100)
            );
            chompTimers.push(
              window.setTimeout(() => {
                fishNode.classList.remove("lf-dead");
                fishNode.dataset.lying = "0";
                const svg = fishNode.querySelector("svg");
                try {
                  svg?.unpauseAnimations?.();
                } catch {
                  /* ignore */
                }
                [0, 1, 2].forEach((i) => {
                  chompTimers.push(
                    window.setTimeout(() => {
                      const heart = spawnTankFx(
                        tank,
                        "lf-heart",
                        `left:${cx + (i - 1) * fw * 0.18}px;top:${ownerBody.y - 10}px;--hx:${(i - 1) * 18}px`
                      );
                      dropTankFx(heart, 1900, chompTimers);
                    }, i * 260)
                  );
                });
              }, 2900)
            );
            chompTimers.push(
              window.setTimeout(() => {
                window.clearInterval(stream);
                fishNode.classList.remove("lf-heal", "lf-dead", "lf-belly");
                fishNode.dataset.lying = "0";
                fishNode.dataset.revive = "1";
                dyingLatchRef.current.self =
                  fishKey === userKeyRef.current
                    ? false
                    : dyingLatchRef.current.self;
                dyingLatchRef.current.mates.delete(fishKey);
                dyingFxRef.current.delete(fishKey);
                settledRef.current.delete(fishKey);
                for (let k = 0; k < 2; k += 1) {
                  const sz = fh * 0.8;
                  const ring = spawnTankFx(
                    tank,
                    "lf-ring",
                    `left:${cx - sz / 2}px;top:${ownerBody.y - sz / 2}px;width:${sz}px;height:${sz}px;border-color:#ffe27a;animation-delay:${k * 0.25}s`
                  );
                  dropTankFx(ring, 1700, chompTimers);
                }
                const pop = spawnTankFx(
                  tank,
                  "lf-pop",
                  `left:${cx}px;top:${ownerBody.y - fh * 0.35}px`,
                  "Revived!"
                );
                dropTankFx(pop, 2200, chompTimers);
                const [line, plea] = reviveCopy(undefined);
                const burpId = `${biteId}-revive`;
                setBurps((current) => ({
                  ...current,
                  [fishKey]: { id: burpId, line, plea, kind: "revive" },
                }));
                chompTimers.push(
                  window.setTimeout(() => {
                    setBurps((current) => {
                      if (current[fishKey]?.id !== burpId) return current;
                      const next = { ...current };
                      delete next[fishKey];
                      return next;
                    });
                  }, 2400)
                );
                chompTimers.push(
                  window.setTimeout(() => {
                    fishNode.dataset.revive = "0";
                  }, 1600)
                );
                onEatRef.current(biteId);
                foods.current.delete(biteId);
                spawnHelpersRef.current.forgetAngel(biteId);
              }, 3800)
            );
            chompTimers.push(
              window.setTimeout(() => {
                beam.animate([{ opacity: 0.9 }, { opacity: 0 }], {
                  duration: 1400,
                  fill: "forwards",
                });
                pool.animate([{ opacity: 0.9 }, { opacity: 0 }], {
                  duration: 1400,
                  fill: "forwards",
                });
                if (node instanceof HTMLElement) {
                  node.animate(
                    [
                      { transform: `translate(${cx}px, ${hoverTop}px)`, opacity: 1 },
                      { opacity: 1, offset: 0.55 },
                      {
                        transform: `translate(${cx}px, ${hoverTop + fromY}px)`,
                        opacity: 0,
                      },
                    ],
                    {
                      duration: 1600,
                      easing: "cubic-bezier(.6,0,.9,.5)",
                      fill: "forwards",
                    }
                  );
                }
                for (let i = 0; i < 10; i += 1) {
                  const fx = cx + (Math.random() - 0.5) * aw * 1.1;
                  const fy = hoverTop + ah * (0.15 + Math.random() * 0.4);
                  const feather = spawnTankFx(
                    tank,
                    "lf-feather",
                    `left:${fx}px;top:${fy}px`,
                    `<svg viewBox="0 0 16 34" width="100%" height="100%"><path d="M8,33 C0,24 0,8 8,0 C16,8 16,24 8,33 Z M8,33 L8,6" fill="#fff" stroke="#bcd6ee" stroke-width="1"/></svg>`
                  );
                  feather.animate(
                    [
                      { transform: "translate(0,0) rotate(0)", opacity: 0 },
                      { opacity: 1, offset: 0.15 },
                      {
                        transform: `translate(${(Math.random() - 0.5) * 90}px,${90 + Math.random() * 110}px) rotate(${(Math.random() - 0.5) * 240}deg)`,
                        opacity: 0,
                      },
                    ],
                    {
                      duration: 2200 + Math.random() * 900,
                      delay: i * 90,
                      easing: "ease-in-out",
                      fill: "both",
                    }
                  );
                  dropTankFx(feather, 3400, chompTimers);
                }
              }, 4600)
            );
            chompTimers.push(
              window.setTimeout(() => {
                beam.remove();
                pool.remove();
                revivePlayingRef.current.delete(biteId);
              }, 6300)
            );
            continue;
          }

          food.vy = Math.min(food.vy + 48 * dt, 86);
          food.vx += Math.sin(now / 280 + food.x) * 8 * dt;
          food.x += food.vx * dt;
          food.y += food.vy * dt;
          food.x = Math.max(36, Math.min(w - 36, food.x));
          if (food.y > floor) {
            food.y = floor;
            food.vy = 0;
            food.vx *= 0.92;
          }
          if (node instanceof HTMLElement) {
            node.style.transform = `translate(${food.x}px, ${food.y}px)`;
          }
        }
      }
      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      chompTimers.forEach((timer) => window.clearTimeout(timer));
    };
  }, []);

  return (
    <div className="tank-layout">
      <section
        className="tank-glass"
        aria-label={`${displayName}, level ${progress.level} ${progress.stageLabel}`}
      >
        <div
          className={`tank-water tank-water--scenery${angelIds.length ? " is-blessing" : ""}`}
          ref={tankRef}
        >
          <div className="tank-glass-shine" aria-hidden />
          {mates.map((mate) => {
            const matePellets = pellets.filter(
              (pellet) => pellet.ownerId === mate.id
            );
            const pending = matePellets.length;
            const pendingFood = matePellets.filter(
              (pellet) => !angelIds.includes(pellet.id)
            ).length;
            const mateReviving = matePellets.some((pellet) =>
              angelIds.includes(pellet.id)
            );
            const shownLogs = Math.max(0, mate.logs - pending);
            const mateLine: FishLineId =
              mate.fishLine === "legend" || mate.fishLine === "reef"
                ? mate.fishLine
                : "classic";
            const mateProgress = fishProgress(shownLogs, mateLine);
            const mateLookLevel = appearanceLevel(shownLogs, mate.fishTier, mateLine);
            const mateLook = tierInfo(mateLookLevel, mateLine);
            const mateMoodRaw = fishMood(
              mate.latestAt,
              now,
              pendingFood > 0
            );
            const mateMood: FishMood = mateReviving ? "dying" : mateMoodRaw;
            return (
              <div
                key={mate.id}
                className={`tank-fish logfish tank-fish--mate${remotePhase[mate.id] ? " is-catching" : ""}${remotePhase[mate.id] === "gone" ? " is-hauled" : ""}${mateMood === "dying" && !mateReviving ? " lf-dead lf-belly" : ""}`}
                data-swimmer={mate.id}
                data-mood={mateMood}
              >
                <FishNameTag
                  name={mate.name}
                  level={mateProgress.level}
                  color={mateLook.color}
                />
                <HungerCallout mood={burps[mate.id] ? "ok" : mateMood} />
                <FedCallout burp={burps[mate.id]} />
                <LogFishArt
                  level={mateLookLevel}
                  line={mateLine}
                  id={`mate-${mate.id.replace(/[^a-z0-9]/gi, "")}`}
                />
              </div>
            );
          })}
          {pellets.map((pellet) => {
            const isAngel = angelIds.includes(pellet.id);
            return (
              <div
                key={pellet.id}
                className={isAngel ? "tank-angel lf-angel" : "tank-food"}
                data-food-id={pellet.id}
              >
                {isAngel ? (
                  <AngelArt />
                ) : (
                  <>
                    <span className="tank-food-label">{pellet.title}</span>
                    <span className="tank-food-flake" />
                    <span className="tank-food-flake tank-food-flake--small" />
                  </>
                )}
              </div>
            );
          })}
          <div
            className={`tank-fish logfish${catchPhase === "gone" ? " is-hauled" : ""}${displayMood === "dying" && !selfReviving ? " lf-dead lf-belly" : ""}`}
            data-mood={displayMood}
            ref={fishRef}
          >
            <HungerCallout mood={burps[userKey] ? "ok" : displayMood} />
            <FedCallout burp={burps[userKey]} />
            <FishNameTag
              name={displayName}
              level={progress.level}
              color={look.color}
              pop={tagPop}
            />
            <LogFishArt
              level={lookLevel}
              line={wornLine}
              id={`swim-${userKey.replace(/[^a-z0-9]/gi, "") || "fish"}`}
            />
          </div>
          {catchPhase !== "idle" ? (
            <div className={`tank-cast tank-cast--${catchPhase}`} aria-hidden>
              <svg className="tank-rod-pole" viewBox="0 0 160 90">
                <path
                  d="M148 8 C120 18 92 36 74 58"
                  stroke="#8a5a32"
                  strokeWidth="5"
                  fill="none"
                  strokeLinecap="round"
                />
                <path
                  d="M148 8 C122 16 96 32 78 52"
                  stroke="#e7c59a"
                  strokeWidth="2"
                  fill="none"
                  strokeLinecap="round"
                />
                <circle cx="150" cy="8" r="4" fill="#f2d7a2" />
              </svg>
              <span className="tank-cast-line" ref={lineRef} />
              <svg className="tank-hook" ref={hookRef} viewBox="0 0 24 28">
                <path
                  d="M12 1 V14 C12 20 6 22 6 16"
                  stroke="#e8eef4"
                  strokeWidth="2.2"
                  fill="none"
                  strokeLinecap="round"
                />
                <path d="M6 16 L2 21" stroke="#e8eef4" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </div>
          ) : null}
          {catchPhase === "reel" || catchPhase === "gone" ? (
            <div className="tank-haul" role="status">
              <span className="tank-haul-ring" aria-hidden />
              <p>{catchPhase === "reel" ? "Got a bite!" : "Hauling today’s logs"}</p>
            </div>
          ) : null}
          {catchPhase === "splash" ? <span className="tank-return-splash" aria-hidden /> : null}
          {Object.entries(remotePhase).map(([id, phase]) => (
            <div key={id} className={`tank-cast tank-cast--${phase}`} aria-hidden>
              <span
                className="tank-cast-line"
                data-catch-line={id}
                style={{ left: `${hookLane(id) * 100}%` }}
              />
              <svg
                className="tank-hook"
                data-catch-hook={id}
                viewBox="0 0 24 28"
                style={{ left: `${hookLane(id) * 100}%` }}
              >
                <path
                  d="M12 1 V14 C12 20 6 22 6 16"
                  stroke="#e8eef4"
                  strokeWidth="2.2"
                  fill="none"
                  strokeLinecap="round"
                />
                <path d="M6 16 L2 21" stroke="#e8eef4" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </div>
          ))}
          {pops.map((pop) => (
            <span
              key={pop.id}
              className="tank-pop"
              style={{ left: pop.x, top: pop.y }}
            >
              +1
            </span>
          ))}
          {banner ? <div className="tank-evolve">{banner}</div> : null}
          <div className="tank-notices" aria-live="polite">
            {notices.map((notice) => (
              <TankNoticeCard key={notice.id} notice={notice} />
            ))}
          </div>
        </div>
        <div className="tank-overlay-actions" role="group" aria-label="Tank options">
          <button
            type="button"
            className="tank-roster-btn"
            onClick={() => {
              setSceneryOpen(false);
              setRosterOpen(true);
            }}
          >
            Fish
          </button>
          <button
            type="button"
            className="tank-roster-btn"
            onClick={() => {
              setRosterOpen(false);
              setSceneryOpen(true);
            }}
          >
            Scenery
          </button>
        </div>
      </section>
      {rosterOpen ? (
        <div
          className="modal-backdrop tank-roster-backdrop"
          onClick={() => setRosterOpen(false)}
          role="presentation"
        >
          <div
            className="modal tank-roster"
            role="dialog"
            aria-modal="true"
            aria-labelledby="fish-roster-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="section-head">
              <h3 id="fish-roster-title">Fish</h3>
              <button
                type="button"
                className="btn btn--ghost"
                onClick={() => setRosterOpen(false)}
              >
                Close
              </button>
            </div>
            <p className="muted">
              Classic, Reef, and Legend unlock from today’s logs — one log, one
              level. Pick an unlocked fish from that line. Locked fish stay dark
              until today’s level reaches them.
            </p>
            <div className="tank-line-pick" role="group" aria-label="Fish line">
              {FISH_LINE_IDS.map((line) => (
                <button
                  key={line}
                  type="button"
                  className={wornLine === line ? "is-active" : undefined}
                  onClick={() => {
                    if (wornLine === line) return;
                    setWornLine(line);
                    setWornTier(null);
                    onSelectLine(line);
                  }}
                >
                  {lineLabel(line)}
                </button>
              ))}
            </div>
            <div className="tank-roster-grid">
              {fishForms(wornLine).map((form) => {
                const unlocked = progress.level >= form.level;
                const current = look.tier === form.tier;
                return (
                  <button
                    type="button"
                    key={`${wornLine}-${form.tier}`}
                    className={`tank-roster-card${unlocked ? "" : " is-locked"}${current ? " is-current" : ""}`}
                    disabled={!unlocked}
                    onClick={() => {
                      if (!unlocked || current) return;
                      setWornTier(form.tier);
                      onSelectFish(form.tier, wornLine);
                      setRosterOpen(false);
                    }}
                  >
                    <div className="tank-roster-fish">
                      <LogFishArt
                        level={form.litLevel}
                        line={wornLine}
                        id={`roster-${wornLine}-${form.tier}`}
                      />
                      {unlocked ? null : (
                        <span className="tank-roster-lock">Locked</span>
                      )}
                    </div>
                    <strong>{form.label}</strong>
                    <span>
                      {current
                        ? "Swimming now"
                        : unlocked
                          ? "Select"
                          : `Level ${form.level}`}
                    </span>
                    <span>
                      Tier {form.tier}
                      {form.logs === 0
                        ? " · Starting fish"
                        : ` · ${form.logs} logs today`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}
      {sceneryOpen ? (
        <div
          className="modal-backdrop tank-roster-backdrop"
          onClick={() => setSceneryOpen(false)}
          role="presentation"
        >
          <div
            className="modal tank-roster tank-scenery-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="scenery-roster-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="section-head">
              <h3 id="scenery-roster-title">Scenery</h3>
              <button
                type="button"
                className="btn btn--ghost"
                onClick={() => setSceneryOpen(false)}
              >
                Close
              </button>
            </div>
            <p className="muted">
              Pick a backdrop for your aquarium. Hover a card to preview the
              motion.
            </p>
            <div className="tank-scenery-grid">
              {scenes.map((scene) => {
                const current = scene.id === sceneId;
                return (
                  <button
                    type="button"
                    key={scene.id}
                    className={`tank-roster-card tank-scenery-card${current ? " is-current" : ""}`}
                    onClick={() => {
                      if (current) {
                        setSceneryOpen(false);
                        return;
                      }
                      pickScene(scene.id);
                      setSceneryOpen(false);
                    }}
                  >
                    <SceneryThumb
                      id={scene.id}
                      className="tank-scenery-thumb"
                    />
                    <strong>{scene.name}</strong>
                    <span>{current ? "Showing now" : "Select"}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}
      <aside className="tank-feed">
        <div className="tank-hud tank-side-card">
          <div className="tank-side-id">
            <strong>{displayName}</strong>
          </div>
          <span>
            Level {progress.level} · {progress.stageLabel}
          </span>
          <span className="tank-log-total">
            {eatenLogs.toLocaleString()}{" "}
            {eatenLogs === 1 ? "log" : "logs"} today
          </span>
          <div
            className="tank-level-track"
            role="meter"
            aria-valuemin={0}
            aria-valuemax={progress.need}
            aria-valuenow={progress.xp}
            aria-label={`Level ${progress.level}, ${progress.xp} of ${progress.need} logs toward the next level`}
          >
            <div
              key={progress.level}
              className="tank-level-fill"
              style={{ width: `${Math.round(progress.ratio * 100)}%` }}
            />
          </div>
          <span>
            {progress.xp}/{progress.need} logs to the next level
          </span>
        </div>
        {children}
      </aside>
    </div>
  );
}
