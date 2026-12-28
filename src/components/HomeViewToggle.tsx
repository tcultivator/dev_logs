"use client";

import "./system-civilization.css";

export default function HomeViewToggle({
  harbor,
  onToggle,
}: {
  harbor: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      className="home-view-toggle"
      aria-pressed={harbor}
      onClick={onToggle}
    >
      {harbor ? "Tank" : "Civilization"}
    </button>
  );
}
