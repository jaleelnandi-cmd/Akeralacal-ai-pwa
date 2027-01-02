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
          stroke="#1e3a8a"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <circle cx={cx} cy={cy} r="6" fill="#1e3a8a" />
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
        <span className="text-amber-700">● Under (&lt;{idealMin})</span>
        <span className="text-emerald-700">● Normal ({idealMin}–{idealMax})</span>
        <span className="text-rose-700">● Over (&gt;{idealMax})</span>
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
  proteinG = 0, carbsG = 0, fatG = 0, targetWeightKg = 60
}: { proteinG?: number; carbsG?: number; fatG?: number; targetWeightKg?: number; }) {
  const pTarget = Math.max(40, Math.round((targetWeightKg || 60) * 0.9));
  const cTarget = Math.max(120, Math.round((targetWeightKg || 60) * 3.2));
  const fTarget = Math.max(45, Math.round((targetWeightKg || 60) * 0.85));
  const pPct = Math.max(0, Math.min(100, Math.round((proteinG / pTarget) * 100)));
  const cPct = Math.max(0, Math.min(100, Math.round((carbsG / cTarget) * 100)));
  const fPct = Math.max(0, Math.min(100, Math.round((fatG / fTarget) * 100)));
  const h = 140, w = 320;
  const fatH = 34 + Math.round((fPct / 100) * 14);
  const carbsH = 34 + Math.round((cPct / 100) * 14);
  const proteinH = 34 + Math.round((pPct / 100) * 14);
  const yFat = h - fatH, yCarbs = Math.max(24, yFat - carbsH), yProt = Math.max(6, yCarbs - proteinH);
  const fatPath = `M 0 ${h} L 0 ${yFat+12} Q 105 ${yFat+2}, 210 ${yFat-6} T ${w} ${yFat-10} L ${w} ${h} Z`;
  const carbsPath = `M 0 ${yFat+12} L 0 ${yCarbs+14} Q 110 ${yCarbs+4}, 215 ${yCarbs-6} T ${w} ${yCarbs-12} L ${w} ${yFat-10} Q 210 ${yFat-6}, 105 ${yFat+2} Z`;
  const protPath = `M 0 ${yCarbs+14} L 0 ${yProt+16} Q 115 ${yProt+4}, 220 ${yProt-4} T ${w} ${yProt-10} L ${w} ${yCarbs-12} Q 215 ${yCarbs-6}, 110 ${yCarbs+4} Z`;
  return (
    <div className="rounded-2xl border border-emerald-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-[15px] font-bold text-[#064e3b]">Daily Nutrition</h3>
        <span className="rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">Today</span>
      </div>
      <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-[#0f172a] p-1">
        <svg viewBox={`0 0 ${w} ${h}`} className="h-[140px] w-full">
          <defs>
            <pattern id="netFat" width="8" height="8" patternUnits="userSpaceOnUse">
              <rect width="8" height="8" fill="#78350f" fillOpacity={0.35 + (fPct/100)*0.65} />
              <path d="M 0 0 L 8 8 M 8 0 L 0 8" stroke="#f59e0b" strokeWidth="0.7" strokeOpacity="0.6" />
            </pattern>
            <pattern id="netCarbs" width="8" height="8" patternUnits="userSpaceOnUse">
              <rect width="8" height="8" fill="#0c4a6e" fillOpacity={0.35 + (cPct/100)*0.65} />
              <path d="M 0 0 L 8 8 M 8 0 L 0 8" stroke="#38bdf8" strokeWidth="0.7" strokeOpacity="0.6" />
            </pattern>
            <pattern id="netProtein" width="8" height="8" patternUnits="userSpaceOnUse">
              <rect width="8" height="8" fill="#064e3b" fillOpacity={0.35 + (pPct/100)*0.65} />
              <path d="M 0 0 L 8 8 M 8 0 L 0 8" stroke="#34d399" strokeWidth="0.7" strokeOpacity="0.65" />
            </pattern>
          </defs>
          <path d={fatPath} fill="url(#netFat)" stroke="#fbbf24" strokeWidth="1.5" />
          <path d={carbsPath} fill="url(#netCarbs)" stroke="#38bdf8" strokeWidth="1.5" />
          <path d={protPath} fill="url(#netProtein)" stroke="#34d399" strokeWidth="1.8" />
          <text x="10" y={Math.min(h-10, yFat+26)} fill="#fef3c7" fontSize="10" fontWeight="700">Fat {fPct}%</text>
          <text x="10" y={Math.min(yFat-4, yCarbs+24)} fill="#e0f2fe" fontSize="10" fontWeight="700">Carbs {cPct}%</text>
          <text x="10" y={Math.max(18, yProt+24)} fill="#d1fae5" fontSize="10" fontWeight="700">Protein {pPct}%</text>
        </svg>
      </div>
      <div className="mt-2.5 grid grid-cols-3 gap-1.5 text-center text-[10.5px]">
        <div className="rounded-lg bg-emerald-50 px-1.5 py-1"><div className="font-bold text-emerald-900">Protein</div><div className="text-emerald-700">{Math.round(proteinG)}g / {pTarget}g</div></div>
        <div className="rounded-lg bg-sky-50 px-1.5 py-1"><div className="font-bold text-sky-900">Carbs</div><div className="text-sky-700">{Math.round(carbsG)}g / {cTarget}g</div></div>
        <div className="rounded-lg bg-amber-50 px-1.5 py-1"><div className="font-bold text-amber-900">Fat</div><div className="text-amber-700">{Math.round(fatG)}g / {fTarget}g</div></div>
      </div>
    </div>
  );
}: {
  proteinG: number;
  carbsG: number;
  fatG: number;
  targetWeightKg: number;
}) {
  const pTarget = Math.max(40, Math.round((targetWeightKg || 56) * 0.9));
  const cTarget = 220;
  const fTarget = Math.max(45, Math.round((targetWeightKg || 56) * 1.0));

  const pct = (val: number, max: number) => Math.min(100, Math.round((val / Math.max(1, max)) * 100));

  return (
    <div className="flex h-full flex-col justify-between rounded-xl border border-emerald-200 bg-white p-2.5">
      <div className="mb-1 flex items-center justify-between text-xs">
        <span className="font-black text-[#065f46]">Daily Nutrition</span>
        <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-black text-emerald-800">
          Today
        </span>
      </div>

      <div className="space-y-2 py-1 text-[10.5px]">
        <div>
          <div className="mb-0.5 flex justify-between font-bold text-[#2a1b17]">
            <span>Protein</span>
            <span className="text-emerald-800">{Math.round(proteinG)}g / {pTarget}g</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-emerald-100">
            <div className="h-full rounded-full bg-emerald-500" style={{ width: `${pct(proteinG, pTarget)}%` }} />
          </div>
        </div>

        <div>
          <div className="mb-0.5 flex justify-between font-bold text-[#2a1b17]">
            <span>Carbs</span>
            <span className="text-sky-800">{Math.round(carbsG)}g / {cTarget}g</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-sky-100">
            <div className="h-full rounded-full bg-sky-500" style={{ width: `${pct(carbsG, cTarget)}%` }} />
          </div>
        </div>

        <div>
          <div className="mb-0.5 flex justify-between font-bold text-[#2a1b17]">
            <span>Fat</span>
            <span className={fatG > fTarget ? "text-rose-700" : "text-amber-800"}>
              {Math.round(fatG)}g / {fTarget}g
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-amber-100">
            <div
              className={`h-full rounded-full ${fatG > fTarget ? "bg-rose-500" : "bg-amber-500"}`}
              style={{ width: `${pct(fatG, fTarget)}%` }}
            />
          </div>
        </div>
      </div>

      <div className="mt-1 text-center text-[9.5px] font-bold text-[#6e5a52]">
        Balanced macros from today&apos;s meals
      </div>
    </div>
  );
}
