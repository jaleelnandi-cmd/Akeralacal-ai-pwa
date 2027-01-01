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
      return "#10b981"; // emerald-500 (Green)
    case "warn":
      return "#f59e0b"; // amber-500 (Yellow)
    case "high":
      return "#ef4444"; // red-500 (Red)
    default:
      return "#e5e7eb"; // gray-200 (Empty/No log)
  }
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180.0;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArcSegment(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number
) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? "0" : "1";
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y}`;
}

/**
 * 30-Day Circular Status Clock
 * 30 segments around a clock ring. Latest day (today) sits at 12 o'clock (top) with a needle.
 */
export function ThirtyDayClock({
  days,
  size = 110,
  strokeWidth = 10,
  showCenterText = true,
  label,
}: {
  days: DayEntry[];
  size?: number;
  strokeWidth?: number;
  showCenterText?: boolean;
  label?: string;
}) {
  const total = 30;
  // Pad to 30 days (oldest -> newest)
  const padded: DayEntry[] = [...days];
  while (padded.length < total) {
    padded.unshift({ date: "", calories: 0, status: "empty" });
  }
  const last30 = padded.slice(-total);

  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2 - strokeWidth - 2;
  const step = 360 / total;
  const gap = 2.2; // small gap between day cuts

  const goodCount = last30.filter((d) => d.status === "good").length;
  const warnCount = last30.filter((d) => d.status === "warn").length;
  const highCount = last30.filter((d) => d.status === "high").length;

  // Needle points to today (index 29, just before 12 o'clock)
  const todayCenterAngle = 360 - step / 2;
  const needleTip = polarToCartesian(cx, cy, r - strokeWidth * 0.45, todayCenterAngle);

  return (
    <div className="inline-flex flex-col items-center">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="overflow-visible">
        {last30.map((d, i) => {
          const startA = i * step + gap / 2;
          const endA = (i + 1) * step - gap / 2;
          const isToday = i === total - 1;
          return (
            <path
              key={i}
              d={describeArcSegment(cx, cy, r, startA, endA)}
              fill="none"
              stroke={getStatusColor(d.status)}
              strokeWidth={isToday ? strokeWidth + 2 : strokeWidth}
              strokeLinecap="butt"
            >
              <title>
                {d.date ? `${d.date}: ${d.calories} kcal` : "No data"}
              </title>
            </path>
          );
        })}

        {/* Clock needle pointing to Today */}
        <line
          x1={cx}
          y1={cy}
          x2={needleTip.x}
          y2={needleTip.y}
          stroke="#1e3a8a"
          strokeWidth={size < 65 ? 1.5 : 2.2}
          strokeLinecap="round"
        />
        <circle cx={cx} cy={cy} r={size < 65 ? 2.5 : 3.5} fill="#1e3a8a" />

        {showCenterText && size >= 80 && (
          <text
            x={cx}
            y={cy + r * 0.42}
            textAnchor="middle"
            className="fill-[#2a1b17] font-black"
            style={{ fontSize: Math.max(9, size * 0.1) }}
          >
            30d
          </text>
        )}
      </svg>

      {showCenterText && (
        <div className="mt-1 flex items-center gap-2 text-[9.5px] font-bold">
          {label && <span className="text-[#6e5a52]">{label}</span>}
          <span className="text-emerald-700">● {goodCount}</span>
          <span className="text-amber-600">● {warnCount}</span>
          <span className="text-red-600">● {highCount}</span>
        </div>
      )}
    </div>
  );
}

/**
 * 7-Day Smooth Calorie Area Chart
 */
export function SevenDayChart({
  days,
  targetCalories = 2000,
}: {
  days: DayEntry[];
  targetCalories?: number;
}) {
  const last7 = days.slice(-7);
  const w = 260;
  const h = 90;
  const padX = 16;
  const padY = 14;

  const maxVal = Math.max(
    targetCalories * 1.25,
    ...last7.map((d) => d.calories || 0),
    1000
  );

  const pts = last7.map((d, i) => {
    const x =
      last7.length === 1
        ? w / 2
        : padX + (i / (last7.length - 1)) * (w - padX * 2);
    const y = h - padY - ((d.calories || 0) / maxVal) * (h - padY * 2);
    return { x, y, ...d };
  });

  const linePath = pts
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(" ");

  const areaPath =
    pts.length > 0
      ? `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${h - padY} L ${pts[0].x.toFixed(1)} ${h - padY} Z`
      : "";

  const targetY = h - padY - (targetCalories / maxVal) * (h - padY * 2);

  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${w} ${h}`} className="h-24 w-full">
        <defs>
          <linearGradient id="ntAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#10b981" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {/* Target line */}
        <line
          x1={padX}
          y1={targetY}
          x2={w - padX}
          y2={targetY}
          stroke="#1e3a8a"
          strokeDasharray="3 3"
          strokeOpacity="0.4"
        />

        {areaPath && <path d={areaPath} fill="url(#ntAreaGrad)" />}
        {linePath && (
          <path d={linePath} fill="none" stroke="#10b981" strokeWidth="2.2" strokeLinecap="round" />
        )}

        {pts.map((p, i) => (
          <g key={i}>
            <circle
              cx={p.x}
              cy={p.y}
              r={3.5}
              fill={getStatusColor(p.status)}
              stroke="#ffffff"
              strokeWidth="1.2"
            >
              <title>{`${p.date}: ${p.calories} kcal`}</title>
            </circle>
            <text
              x={p.x}
              y={h - 2}
              textAnchor="middle"
              className="fill-[#6e5a52] text-[8px] font-bold"
            >
              {p.date ? p.date.slice(8, 10) : ""}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}