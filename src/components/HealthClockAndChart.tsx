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
        <span className="text-emerald-300 font-semibold">● Normal {goodCount}</span>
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
  const minScale = Math.max(20, idealMin - 18);
  const maxScale = idealMax + 22;
  const clamped = Math.min(maxScale, Math.max(minScale, weightKg));

  // Angle from -90 deg (left, minScale) to +90 deg (right, maxScale)
  const valToAngle = (val: number) => {
    const ratio = (val - minScale) / Math.max(1, maxScale - minScale);
    return -90 + ratio * 180;
  };

  const cx = 130;
  const cy = 112;
  const r = 82;

  const toXY = (radius: number, degFromTop: number) => {
    const rad = ((degFromTop - 90) * Math.PI) / 180;
    return {
      x: cx + radius * Math.cos(rad),
      y: cy + radius * Math.sin(rad),
    };
  };

  const arcPath = (startVal: number, endVal: number) => {
    const a1 = valToAngle(startVal);
    const a2 = valToAngle(endVal);
    const p1 = toXY(r, a1);
    const p2 = toXY(r, a2);
    const largeArc = a2 - a1 > 180 ? 1 : 0;
    return `M ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} A ${r} ${r} 0 ${largeArc} 1 ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  };

  const needleAngle = valToAngle(clamped);
  const needleTip = toXY(r - 6, needleAngle);
  const labelPosMin = toXY(r + 18, valToAngle(idealMin));
  const labelPosMax = toXY(r + 18, valToAngle(idealMax));
  const labelStart = toXY(r + 16, -86);
  const labelEnd = toXY(r + 16, 86);

  const isUnder = weightKg < idealMin;
  const isOver = weightKg > idealMax;
  const zone = isUnder
    ? { label: "Under", badge: "bg-amber-100 border-amber-300 text-amber-900" }
    : isOver
      ? { label: "Over", badge: "bg-rose-100 border-rose-300 text-rose-900" }
      : { label: "Normal", badge: "bg-emerald-100 border-emerald-300 text-emerald-900" };

  return (
    <div className="flex h-full flex-col items-center justify-between rounded-xl border border-[#e2ceb5] bg-white p-2.5">
      <div className="mb-1 flex w-full items-center justify-between text-xs">
        <span className="font-black text-[#1e3a8a]">Weight Meter</span>
        <span className={`rounded-full border px-2 py-0.5 text-[10px] font-black ${zone.badge}`}>
          {zone.label}
        </span>
      </div>

      <svg viewBox="0 0 260 132" className="w-full max-w-[260px]">
        {/* Yellow: Under (Left) */}
        <path
          d={arcPath(minScale, idealMin)}
          fill="none"
          stroke="#f59e0b"
          strokeWidth="22"
          strokeLinecap="butt"
        />
        {/* Green: Normal (Center) */}
        <path
          d={arcPath(idealMin, idealMax)}
          fill="none"
          stroke="#10b981"
          strokeWidth="22"
          strokeLinecap="butt"
        />
        {/* Red: Over (Right) */}
        <path
          d={arcPath(idealMax, maxScale)}
          fill="none"
          stroke="#ef4444"
          strokeWidth="22"
          strokeLinecap="butt"
        />

        {/* Tick labels in kg */}
        <text x={labelStart.x} y={labelStart.y + 4} textAnchor="middle" className="fill-[#6e5a52] text-[9px] font-bold">
          {minScale}
        </text>
        <text x={labelPosMin.x} y={labelPosMin.y + 2} textAnchor="middle" className="fill-[#2a1b17] text-[10px] font-black">
          {idealMin} kg
        </text>
        <text x={labelPosMax.x} y={labelPosMax.y + 2} textAnchor="middle" className="fill-[#2a1b17] text-[10px] font-black">
          {idealMax} kg
        </text>
        <text x={labelEnd.x} y={labelEnd.y + 4} textAnchor="middle" className="fill-[#6e5a52] text-[9px] font-bold">
          {maxScale}
        </text>

        {/* Needle */}
        <line
          x1={cx}
          y1={cy}
          x2={needleTip.x}
          y2={needleTip.y}
          stroke="#e879f9"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <circle cx={cx} cy={cy} r="6" fill="#f5d0fe" />
        <circle cx={cx} cy={cy} r="2.5" fill="#ffffff" />

        {/* Current Weight Display below pivot */}
        <text
          x={cx}
          y={cy + 16}
          textAnchor="middle"
          className="fill-[#1e3a8a] text-[13px] font-black"
        >
          {weightKg} kg
        </text>
      </svg>

      <div className="mt-0.5 flex w-full justify-between text-[9.5px] font-bold">
        <span className="text-amber-300 font-semibold">● Under (&lt;{idealMin})</span>
        <span className="text-emerald-300 font-semibold">● Normal ({idealMin}–{idealMax})</span>
        <span className="text-rose-300 font-semibold">● Over (&gt;{idealMax})</span>
      </div>
    </div>
  );
}

/**
 * 4. Home Page Card 2: Daily Calorie Target (Under / Normal / Over) Bar + Curve Chart
 */
export function CalorieBarCurveChart({
  underCal,
  normalCal,
  overCal,
}: {
  underCal: number;
  normalCal: number;
  overCal: number;
}) {
  const maxVal = Math.max(overCal, 2500);
  const hUnder = Math.round((underCal / maxVal) * 76);
  const hNormal = Math.round((normalCal / maxVal) * 76);
  const hOver = Math.round((overCal / maxVal) * 76);

  return (
    <div className="flex h-full flex-col justify-between rounded-xl border border-[#bfdbfe] bg-white p-2.5">
      <div className="mb-1 flex items-center justify-between text-xs">
        <span className="font-black text-[#1e3a8a]">2. Daily Calorie Target</span>
        <span className="rounded-full border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-[10px] font-black text-emerald-800">
          {normalCal} kcal
        </span>
      </div>

      <svg viewBox="0 0 240 108" className="w-full max-w-[260px] self-center">
        <defs>
          <linearGradient id="ntCalArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#10b981" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {/* Soft connecting area curve */}
        <path
          d={`M 45 ${90 - hUnder} Q 120 ${78 - hNormal} 195 ${90 - hOver} L 195 90 L 45 90 Z`}
          fill="url(#ntCalArea)"
        />
        <path
          d={`M 45 ${90 - hUnder} Q 120 ${78 - hNormal} 195 ${90 - hOver}`}
          fill="none"
          stroke="#10b981"
          strokeWidth="2.2"
        />

        {/* Bar 1: Under (Yellow) */}
        <rect x="29" y={90 - hUnder} width="32" height={hUnder} rx="5" fill="#f59e0b" />
        <circle cx="45" cy={90 - hUnder} r="3.5" fill="#ffffff" stroke="#d97706" strokeWidth="2" />
        <text x="45" y={84 - hUnder} textAnchor="middle" className="fill-amber-800 text-[9.5px] font-black">
          &lt;{underCal}
        </text>
        <text x="45" y="103" textAnchor="middle" className="fill-[#6e5a52] text-[9px] font-bold">
          Under
        </text>

        {/* Bar 2: Normal (Green) */}
        <rect x="104" y={90 - hNormal} width="32" height={hNormal} rx="5" fill="#10b981" />
        <circle cx="120" cy={90 - hNormal} r="4" fill="#ffffff" stroke="#059669" strokeWidth="2.2" />
        <text x="120" y={83 - hNormal} textAnchor="middle" className="fill-emerald-800 text-[10.5px] font-black">
          {normalCal}
        </text>
        <text x="120" y="103" textAnchor="middle" className="fill-emerald-800 text-[9px] font-black">
          Normal
        </text>

        {/* Bar 3: Over (Red) */}
        <rect x="179" y={90 - hOver} width="32" height={hOver} rx="5" fill="#ef4444" />
        <circle cx="195" cy={90 - hOver} r="3.5" fill="#ffffff" stroke="#dc2626" strokeWidth="2" />
        <text x="195" y={84 - hOver} textAnchor="middle" className="fill-rose-800 text-[9.5px] font-black">
          &gt;{overCal}
        </text>
        <text x="195" y="103" textAnchor="middle" className="fill-[#6e5a52] text-[9px] font-bold">
          Over
        </text>
      </svg>

      <div className="mt-0.5 text-center text-[9.5px] font-bold text-[#6e5a52]">
        Daily kcal range for your activity level
      </div>
    </div>
  );
}

/**
 * 5. Home Page Card 3: Daily Nutrition & Water Guide (Smooth Area Chart + 4 compact badges)
 */
export function NutritionAreaCard({
  proteinG,
  fatG,
  waterL,
  waterGlasses,
}: {
  proteinG: number;
  fatG: number;
  waterL: number;
  waterGlasses: number;
}) {
  return (
    <div className="flex h-full flex-col justify-between rounded-xl border border-emerald-200 bg-white p-2.5">
      <div className="mb-1 flex items-center justify-between text-xs">
        <span className="font-black text-[#065f46]">3. Nutrition & Water</span>
        <span className="rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-[10px] font-black text-sky-800">
          {waterL} L ({waterGlasses} gl)
        </span>
      </div>

      {/* Smooth green area curve */}
      <svg viewBox="0 0 240 52" className="h-12 w-full">
        <defs>
          <linearGradient id="ntNutGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#10b981" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        <path
          d="M 10 42 C 45 14, 80 34, 120 20 C 160 8, 195 28, 230 16 L 230 48 L 10 48 Z"
          fill="url(#ntNutGrad)"
        />
        <path
          d="M 10 42 C 45 14, 80 34, 120 20 C 160 8, 195 28, 230 16"
          fill="none"
          stroke="#10b981"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <circle cx="10" cy="42" r="3" fill="#ffffff" stroke="#10b981" strokeWidth="1.8" />
        <circle cx="120" cy="20" r="3" fill="#ffffff" stroke="#10b981" strokeWidth="1.8" />
        <circle cx="230" cy="16" r="3" fill="#ffffff" stroke="#10b981" strokeWidth="1.8" />
      </svg>

      {/* 4 compact mini nutrition pills */}
      <div className="mt-1 grid grid-cols-2 gap-1.5 text-center">
        <div className="rounded-lg border border-rose-100 bg-rose-50/70 px-1.5 py-1">
          <div className="text-[9px] font-bold text-rose-800">Protein</div>
          <div className="text-[11px] font-black text-rose-950">~{proteinG} g</div>
        </div>
        <div className="rounded-lg border border-amber-100 bg-amber-50/70 px-1.5 py-1">
          <div className="text-[9px] font-bold text-amber-800">Fat</div>
          <div className="text-[11px] font-black text-amber-950">~{fatG} g</div>
        </div>
        <div className="rounded-lg border border-sky-100 bg-sky-50/70 px-1.5 py-1">
          <div className="text-[9px] font-bold text-sky-800">Water</div>
          <div className="text-[11px] font-black text-sky-950">{waterL} L ({waterGlasses} gl)</div>
        </div>
        <div className="rounded-lg border border-emerald-100 bg-emerald-50/70 px-1.5 py-1">
          <div className="text-[9px] font-bold text-emerald-800">Vitamins & Fiber</div>
          <div className="text-[10px] font-black text-emerald-950">25–30g · C,D,Fe</div>
        </div>
      </div>
    </div>
  );
}

/**
 * 6. Member Page 3rd Card: Daily Protein / Carbs / Fat Bars
 */
export function DailyNutritionBarsCard({
  proteinG = 0,
  carbsG = 0,
  fatG = 0,
  targetWeightKg = 60,
}: {
  proteinG?: number;
  carbsG?: number;
  fatG?: number;
  targetWeightKg?: number;
}) {
  const pTarget = Math.max(40, Math.round((targetWeightKg || 60) * 0.9));
  const cTarget = Math.max(120, Math.round((targetWeightKg || 60) * 3.2));
  const fTarget = Math.max(45, Math.round((targetWeightKg || 60) * 0.85));

  const pPct = Math.max(0, Math.min(100, Math.round((proteinG / pTarget) * 100)));
  const cPct = Math.max(0, Math.min(100, Math.round((carbsG / cTarget) * 100)));
  const fPct = Math.max(0, Math.min(100, Math.round((fatG / fTarget) * 100)));

  const w = 340;
  const h = 172;
  const baseY = h - 14;

  // Dynamic upward endpoints based on macro % (with a sleek baseline curve even at 0%)
  const pEnd = Math.max(22, baseY - 108 - Math.round((pPct / 100) * 28));
  const cEnd = Math.max(54, baseY - 68 - Math.round((cPct / 100) * 24));
  const fEnd = Math.max(88, baseY - 28 - Math.round((fPct / 100) * 20));

  // Smooth glowing wave-to-peak paths (starts near bottom-left, rises diagonally to right)
  const pPath = `M 0 ${baseY - 4} C 45 ${baseY - 18}, 75 ${baseY - 8}, 115 ${baseY - 44} C 155 ${baseY - 78}, 185 ${baseY - 48}, 235 ${pEnd + 28} C 270 ${pEnd + 10}, 300 ${pEnd + 4}, ${w - 10} ${pEnd}`;
  const cPath = `M 0 ${baseY - 2} C 50 ${baseY - 10}, 85 ${baseY - 24}, 130 ${baseY - 32} C 175 ${baseY - 44}, 210 ${cEnd + 36}, 255 ${cEnd + 18} C 285 ${cEnd + 6}, 310 ${cEnd + 2}, ${w - 10} ${cEnd}`;
  const fPath = `M 0 ${baseY} C 55 ${baseY - 4}, 95 ${baseY - 16}, 145 ${baseY - 12} C 190 ${baseY - 22}, 230 ${fEnd + 18}, 275 ${fEnd + 8} C 300 ${fEnd + 3}, 315 ${fEnd + 1}, ${w - 10} ${fEnd}`;

  const pArea = `${pPath} L ${w - 10} ${baseY} L 0 ${baseY} Z`;
  const cArea = `${cPath} L ${w - 10} ${baseY} L 0 ${baseY} Z`;
  const fArea = `${fPath} L ${w - 10} ${baseY} L 0 ${baseY} Z`;

  const vLines = [40, 80, 120, 160, 200, 240, 280, 315];

  return (
    <div className="rounded-2xl border border-slate-800 bg-[#040914] p-4 text-white shadow-lg">
      <div className="mb-2.5 flex items-center justify-between">
        <h3 className="text-[15px] font-bold tracking-wide text-sky-100">Daily Nutrition</h3>
        <span className="rounded-full border border-sky-500/40 bg-sky-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-sky-300">
          Today
        </span>
      </div>

      <div className="relative overflow-hidden rounded-xl border border-slate-800/90 bg-[#020611]">
        <svg viewBox={`0 0 ${w} ${h}`} className="h-[172px] w-full">
          <defs>
            {/* Dark-left to glowing-blue-right background */}
            <linearGradient id="bgGlow" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#020611" />
              <stop offset="55%" stopColor="#06152d" />
              <stop offset="100%" stopColor="#123a73" />
            </linearGradient>

            {/* Layer translucent fills */}
            <linearGradient id="fillProt" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0.02" />
            </linearGradient>
            <linearGradient id="fillCarbs" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#34d399" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0.02" />
            </linearGradient>
            <linearGradient id="fillFat" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#f43f5e" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#f97316" stopOpacity="0.02" />
            </linearGradient>

            {/* Bottom accent neon bar */}
            <linearGradient id="bottomNeon" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#6366f1" />
              <stop offset="50%" stopColor="#ec4899" />
              <stop offset="100%" stopColor="#f97316" />
            </linearGradient>

            {/* Glow filter for lines & star nodes */}
            <filter id="neonGlow" x="-25%" y="-25%" width="150%" height="150%">
              <feGaussianBlur stdDeviation="2.6" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Background fill */}
          <rect width={w} height={h} fill="url(#bgGlow)" />

          {/* Subtle vertical partition guide lines */}
          {vLines.map((x) => (
            <line
              key={x}
              x1={x}
              y1="10"
              x2={x}
              y2={baseY}
              stroke="#38bdf8"
              strokeWidth="0.6"
              strokeOpacity="0.16"
            />
          ))}

          {/* Stacked translucent area fills */}
          <path d={pArea} fill="url(#fillProt)" />
          <path d={cArea} fill="url(#fillCarbs)" />
          <path d={fArea} fill="url(#fillFat)" />

          {/* Glowing trend lines */}
          <path d={pPath} fill="none" stroke="#38bdf8" strokeWidth="2.2" filter="url(#neonGlow)" />
          <path d={cPath} fill="none" stroke="#34d399" strokeWidth="2" filter="url(#neonGlow)" />
          <path d={fPath} fill="none" stroke="#fb7185" strokeWidth="2" filter="url(#neonGlow)" />

          {/* Glowing end-point stars / nodes */}
          <circle cx={w - 10} cy={pEnd} r="4" fill="#fde047" filter="url(#neonGlow)" />
          <circle cx={w - 10} cy={cEnd} r="3.6" fill="#fde047" filter="url(#neonGlow)" />
          <circle cx={w - 10} cy={fEnd} r="3.4" fill="#fde047" filter="url(#neonGlow)" />

          {/* Golden-yellow clean endpoint labels */}
          <text x={w - 18} y={Math.max(14, pEnd - 6)} textAnchor="end" fill="#facc15" fontSize="10.5" fontWeight="700">
            ★ Protein {pPct}%
          </text>
          <text x={w - 18} y={Math.max(46, cEnd - 6)} textAnchor="end" fill="#facc15" fontSize="10.5" fontWeight="700">
            ★ Carbs {cPct}%
          </text>
          <text x={w - 18} y={Math.max(82, fEnd - 6)} textAnchor="end" fill="#facc15" fontSize="10.5" fontWeight="700">
            ★ Fat {fPct}%
          </text>

          {/* Neon bottom baseline bar */}
          <rect x="0" y={h - 6} width={w} height="4" fill="url(#bottomNeon)" />
        </svg>
      </div>

      {/* Compact dark legend */}
      <div className="mt-2.5 grid grid-cols-3 gap-1.5 text-center text-[10.5px]">
        <div className="rounded-lg border border-sky-500/25 bg-sky-500/10 px-1.5 py-1">
          <div className="font-bold text-sky-300">Protein</div>
          <div className="text-sky-100/90">{Math.round(proteinG)}g / {pTarget}g</div>
        </div>
        <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-1.5 py-1">
          <div className="font-bold text-emerald-300">Carbs</div>
          <div className="text-emerald-100/90">{Math.round(carbsG)}g / {cTarget}g</div>
        </div>
        <div className="rounded-lg border border-rose-500/25 bg-rose-500/10 px-1.5 py-1">
          <div className="font-bold text-rose-300">Fat</div>
          <div className="text-rose-100/90">{Math.round(fatG)}g / {fTarget}g</div>
        </div>
      </div>

      <p className="mt-2 text-center text-[10.5px] font-medium text-slate-400">
        Balanced macros from today&apos;s meals
      </p>
    </div>
  );
}
