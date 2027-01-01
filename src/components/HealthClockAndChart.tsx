"use client";

import React from "react";

export type DayStatus = "good" | "warn" | "high" | "empty";

export interface DayEntry {
  date: string; // YYYY-MM-DD
  calories: number;
  status: DayStatus;
}

function getStatusColor(status: DayStatus): string {
  switch (status) {
    case "good":
      return "#10b981"; // Green (Balanced)
    case "warn":
      return "#f59e0b"; // Yellow / Orange (Under / Variation)
    case "high":
      return "#ef4444"; // Red (Over)
    default:
      return "#0ea5e9"; // Blue (Missing / No log)
  }
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180.0;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

/**
 * 1. 30-Day Vertical Bar Chart (for Family Page member cards)
 * 30 bold vertical lines: Blue = missing, Green = balanced, Yellow = low/variation, Red = over.
 */
export function ThirtyDayBarChart({
  days,
  maxCalories = 2500,
  height = 36,
}: {
  days: DayEntry[];
  maxCalories?: number;
  height?: number;
}) {
  const total = 30;
  const padded: DayEntry[] = [...days];
  while (padded.length < total) {
    padded.unshift({ date: "", calories: 0, status: "empty" });
  }
  const last30 = padded.slice(-total);

  return (
    <div
      className="flex items-end gap-[2px] sm:gap-[3px]"
      style={{ height: `${height}px` }}
      title="Last 30 days (Blue: No log, Green: Balanced, Yellow: Low, Red: Over)"
    >
      {last30.map((d, i) => {
        const pct =
          d.status === "empty"
            ? 22
            : Math.min(100, Math.max(28, Math.round((d.calories / Math.max(maxCalories, 1)) * 100)));
        return (
          <div
            key={i}
            className="w-[3px] rounded-t-sm transition-all sm:w-[4px]"
            style={{
              height: `${pct}%`,
              backgroundColor: getStatusColor(d.status),
              opacity: d.status === "empty" ? 0.55 : 0.95,
            }}
            title={d.date ? `${d.date}: ${d.calories} kcal` : "No log"}
          />
        );
      })}
    </div>
  );
}

/**
 * 2. 30-Day Radial Tick Clock with NutriTrack Logo in center (for Individual Member Page)
 */
export function ThirtyDayClock({
  days,
  size = 148,
}: {
  days: DayEntry[];
  size?: number;
}) {
  const total = 30;
  const padded: DayEntry[] = [...days];
  while (padded.length < total) {
    padded.unshift({ date: "", calories: 0, status: "empty" });
  }
  const last30 = padded.slice(-total);

  const cx = size / 2;
  const cy = size / 2;
  const innerR = size * 0.31;
  const outerR = size * 0.43;
  const step = 360 / total;

  const goodCount = last30.filter((d) => d.status === "good").length;
  const warnCount = last30.filter((d) => d.status === "warn").length;
  const highCount = last30.filter((d) => d.status === "high").length;
  const emptyCount = last30.filter((d) => d.status === "empty").length;

  return (
    <div className="inline-flex flex-col items-center">
      <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          {/* Subtle outer ring */}
          <circle
            cx={cx}
            cy={cy}
            r={size * 0.47}
            fill="none"
            stroke="#e2ceb5"
            strokeWidth="2.5"
          />
          {last30.map((d, i) => {
            const angle = i * step;
            const p1 = polarToCartesian(cx, cy, innerR, angle);
            const p2 = polarToCartesian(cx, cy, outerR, angle);
            const isToday = i === total - 1;
            return (
              <line
                key={i}
                x1={p1.x}
                y1={p1.y}
                x2={p2.x}
                y2={p2.y}
                stroke={getStatusColor(d.status)}
                strokeWidth={isToday ? 4.2 : 3}
                strokeLinecap="round"
              >
                <title>{d.date ? `${d.date}: ${d.calories} kcal` : "No log"}</title>
              </line>
            );
          })}
        </svg>

        {/* NutriTrack Logo in the center */}
        <div
          className="absolute flex flex-col items-center justify-center rounded-full border-2 border-emerald-100 bg-white shadow-sm"
          style={{ width: size * 0.52, height: size * 0.52 }}
        >
          <img
            src="/nutritrack-logo.svg"
            alt="NutriTrack"
            className="h-7 w-7 rounded-md"
          />
          <span className="mt-0.5 text-[9px] font-black text-[#1e3a8a]">30 Days</span>
        </div>
      </div>

      <div className="mt-1.5 flex flex-wrap justify-center gap-2 text-[10px] font-bold">
        <span className="text-emerald-700">● Normal {goodCount}</span>
        <span className="text-amber-600">● Low {warnCount}</span>
        <span className="text-red-600">● Over {highCount}</span>
        <span className="text-sky-600">● No log {emptyCount}</span>
      </div>
    </div>
  );
}

/**
 * 3. Home Page 3-Color Weight Zone Wave Chart (Under / Normal / Over)
 * Marks the user's current weight right on the chart.
 */
export function ThreeColorWeightChart({
  weightKg,
  idealMin,
  idealMax,
}: {
  weightKg: number;
  idealMin: number;
  idealMax: number;
}) {
  const minScale = Math.max(25, idealMin - 18);
  const maxScale = idealMax + 22;
  const clamped = Math.min(maxScale, Math.max(minScale, weightKg));
  const pct = ((clamped - minScale) / Math.max(1, maxScale - minScale)) * 100;

  const zone =
    weightKg < idealMin
      ? { label: "Under", color: "#0ea5e9", bg: "bg-sky-50 border-sky-200 text-sky-900" }
      : weightKg > idealMax
        ? { label: "Over", color: "#ef4444", bg: "bg-rose-50 border-rose-200 text-rose-900" }
        : { label: "Normal", color: "#10b981", bg: "bg-emerald-50 border-emerald-200 text-emerald-900" };

  return (
    <div className="mt-2 rounded-xl border border-[#e2ceb5] bg-white p-3">
      <div className="mb-1.5 flex items-center justify-between text-xs">
        <span className="font-black text-[#1e3a8a]">Weight Zone Chart</span>
        <span className={`rounded-full border px-2 py-0.5 text-[10.5px] font-black ${zone.bg}`}>
          {weightKg} kg · {zone.label}
        </span>
      </div>

      <div className="relative h-24 w-full overflow-hidden rounded-lg border border-[#f0e3d1] bg-[#fbf5ec]">
        <svg viewBox="0 0 360 100" preserveAspectRatio="none" className="h-full w-full">
          {/* Over (Top - Red/Pink wave) */}
          <path
            d="M0,25 C60,10 120,38 180,22 C240,8 300,32 360,18 L360,100 L0,100 Z"
            fill="#f43f5e"
            fillOpacity="0.82"
          />
          {/* Normal (Middle - Amber/Green wave) */}
          <path
            d="M0,52 C60,36 120,62 180,46 C240,34 300,56 360,44 L360,100 L0,100 Z"
            fill="#f59e0b"
            fillOpacity="0.88"
          />
          {/* Under (Bottom - Sky Blue wave) */}
          <path
            d="M0,76 C60,64 120,86 180,72 C240,60 300,82 360,68 L360,100 L0,100 Z"
            fill="#0ea5e9"
            fillOpacity="0.9"
          />
        </svg>

        {/* User's Current Weight Marker Line */}
        <div
          className="absolute top-0 bottom-0 flex flex-col items-center"
          style={{ left: `${pct}%`, transform: "translateX(-50%)" }}
        >
          <div className="mt-1 rounded bg-[#1e3a8a] px-1.5 py-0.5 text-[9.5px] font-black text-white shadow">
            {weightKg} kg
          </div>
          <div className="w-[2.5px] flex-1 bg-[#1e3a8a]" />
          <div className="mb-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#1e3a8a]" />
        </div>
      </div>

      <div className="mt-1.5 flex justify-between text-[10px] font-bold text-[#6e5a52]">
        <span className="text-sky-700">● Under (&lt; {idealMin} kg)</span>
        <span className="text-amber-700">● Normal ({idealMin}–{idealMax} kg)</span>
        <span className="text-rose-700">● Over (&gt; {idealMax} kg)</span>
      </div>
    </div>
  );
}