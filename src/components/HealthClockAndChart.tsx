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

  const isUnder = weightKg < idealMin;
  const isOver = weightKg > idealMax;
  const zone = isUnder
    ? { label: "Under", dotColor: "#d97706", topPct: 76, badge: "bg-amber-100 border-amber-300 text-amber-900" }
    : isOver
      ? { label: "Over", dotColor: "#dc2626", topPct: 24, badge: "bg-rose-100 border-rose-300 text-rose-900" }
      : { label: "Normal", dotColor: "#059669", topPct: 50, badge: "bg-emerald-100 border-emerald-300 text-emerald-900" };

  // Place badge to the left if dot is too far right
  const badgeOnLeft = pct > 68;

  return (
    <div className="flex h-full flex-col justify-between rounded-xl border border-[#e2ceb5] bg-white p-2.5">
      <div className="mb-1.5 flex items-center justify-between text-xs">
        <span className="font-black text-[#1e3a8a]">Weight Zone Chart</span>
        <span className={`rounded-full border px-2 py-0.5 text-[10px] font-black ${zone.badge}`}>
          {zone.label}
        </span>
      </div>

      <div className="relative h-28 w-full overflow-hidden rounded-lg border border-[#e2ceb5] bg-[#faf7f2] shadow-inner">
        <svg viewBox="0 0 360 120" preserveAspectRatio="none" className="h-full w-full">
          <defs>
            {/* Soft Glossy Gradients: Dark to Light */}
            <linearGradient id="ntGradOver" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#ef4444" />
              <stop offset="60%" stopColor="#f87171" />
              <stop offset="100%" stopColor="#fecaca" />
            </linearGradient>
            <linearGradient id="ntGradNormal" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#059669" />
              <stop offset="60%" stopColor="#34d399" />
              <stop offset="100%" stopColor="#a7f3d0" />
            </linearGradient>
            <linearGradient id="ntGradUnder" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#d97706" />
              <stop offset="60%" stopColor="#fbbf24" />
              <stop offset="100%" stopColor="#fef08a" />
            </linearGradient>
          </defs>

          {/* Top Zone: Over (Red glossy wave) */}
          <path
            d="M0,0 L360,0 L360,40 C300,32 240,48 180,38 C120,28 60,46 0,36 Z"
            fill="url(#ntGradOver)"
          />
          {/* Middle Zone: Normal (Green glossy wave) */}
          <path
            d="M0,36 C60,46 120,28 180,38 C240,48 300,32 360,40 L360,82 C300,74 240,88 180,78 C120,68 60,86 0,76 Z"
            fill="url(#ntGradNormal)"
          />
          {/* Bottom Zone: Under (Yellow glossy wave) */}
          <path
            d="M0,76 C60,86 120,68 180,78 C240,88 300,74 360,82 L360,120 L0,120 Z"
            fill="url(#ntGradUnder)"
          />
        </svg>

        {/* Clean Glowing Dot + Bold Weight Badge right beside it (NO vertical stick) */}
        <div
          className="absolute flex items-center gap-1.5"
          style={{
            left: `${Math.min(92, Math.max(8, pct))}%`,
            top: `${zone.topPct}%`,
            transform: "translate(-50%, -50%)",
          }}
        >
          {badgeOnLeft && (
            <span className="whitespace-nowrap rounded-md bg-[#1e3a8a] px-2 py-0.5 text-[11px] font-black text-white shadow-md">
              {weightKg} kg
            </span>
          )}
          <div
            className="h-4 w-4 shrink-0 rounded-full border-2 border-white shadow-lg ring-2 ring-[#1e3a8a]/30"
            style={{ backgroundColor: "#1e3a8a" }}
          />
          {!badgeOnLeft && (
            <span className="whitespace-nowrap rounded-md bg-[#1e3a8a] px-2 py-0.5 text-[11px] font-black text-white shadow-md">
              {weightKg} kg
            </span>
          )}
        </div>
      </div>

      <div className="mt-1.5 flex justify-between text-[9.5px] font-bold">
        <span className="text-amber-700">● Under (&lt;{idealMin} kg)</span>
        <span className="text-emerald-700">● Normal ({idealMin}–{idealMax} kg)</span>
        <span className="text-rose-700">● Over (&gt;{idealMax} kg)</span>
      </div>
    </div>
  );
}
