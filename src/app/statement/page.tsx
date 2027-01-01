"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

interface StatementRow {
  date: string;
  meals: number;
  target: number;
  eaten: number;
  diff: number;
  status: "Over" | "Under" | "Normal";
}

interface WeightEntry {
  date: string;
  kg: number;
}

export default function StatementPage() {
  const [days, setDays] = useState<30 | 90>(30);
  const [userKey, setUserKey] = useState<string>("guest");
  const [rows, setRows] = useState<StatementRow[]>([]);
  const [target, setTarget] = useState<number>(2000);
  const [loading, setLoading] = useState<boolean>(true);
  const [waterMap, setWaterMap] = useState<Record<string, number>>({});
  const [weightHistory, setWeightHistory] = useState<WeightEntry[]>([]);

  useEffect(() => {
    const match = document.cookie
      .split("; ")
      .find((r) => r.startsWith("kerala_cal_member="))
      ?.split("=")[1];
    const key = match || "guest";
    setUserKey(key);
    void loadStatement(key, days);
  }, [days]);

  async function loadStatement(key: string, numDays: number) {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/statement?userKey=${encodeURIComponent(key)}&days=${numDays}`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const data = (await res.json()) as {
          dailyTarget?: number;
          summary?: StatementRow[];
        };
        const summaryRows = data.summary ?? [];
        setTarget(data.dailyTarget ?? 2000);
        setRows(summaryRows);

        // Read Water logs for each row from localStorage
        const wMap: Record<string, number> = {};
        try {
          for (const r of summaryRows) {
            const val = Number(localStorage.getItem(`kerala_cal_water_${key}_${r.date}`) || "0");
            wMap[r.date] = Number.isFinite(val) ? val : 0;
          }
          const rawWeights = localStorage.getItem(`kerala_cal_weights_${key}`);
          setWeightHistory(rawWeights ? (JSON.parse(rawWeights) as WeightEntry[]) : []);
        } catch {
          setWeightHistory([]);
        }
        setWaterMap(wMap);
      }
    } finally {
      setLoading(false);
    }
  }

  const weightByDate = useMemo(() => {
    const m: Record<string, number> = {};
    for (const w of weightHistory) {
      m[w.date] = w.kg;
    }
    return m;
  }, [weightHistory]);

  const weightSummary = useMemo(() => {
    if (weightHistory.length === 0) return null;
    const sorted = [...weightHistory].sort((a, b) => a.date.localeCompare(b.date));
    const start = sorted[0];
    const latest = sorted[sorted.length - 1];
    const diff = Number((latest.kg - start.kg).toFixed(1));
    return { start, latest, diff };
  }, [weightHistory]);

  return (
    <div className="min-h-screen bg-[#f7efe4] p-3 text-[#2a1b17] print:bg-white print:p-0">
      <div className="mx-auto max-w-2xl space-y-3 rounded-2xl border border-[#e2ceb5] bg-white p-4 shadow-sm print:border-0 print:shadow-none">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e2ceb5] pb-3">
          <div>
            <h1 className="text-lg font-black text-[#1e3a8a]">Kerala Cal Statement</h1>
            <p className="text-xs text-[#6e5a52]">
              Last {days} days · Daily Target: {target} kcal · Profile: {userKey}
            </p>
          </div>

          <div className="flex items-center gap-1.5 print:hidden">
            <button
              type="button"
              onClick={() => setDays(30)}
              className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                days === 30
                  ? "bg-[#1e3a8a] text-white"
                  : "border border-[#e2ceb5] bg-[#fbf5ec]"
              }`}
            >
              30 Days
            </button>
            <button
              type="button"
              onClick={() => setDays(90)}
              className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                days === 90
                  ? "bg-[#1e3a8a] text-white"
                  : "border border-[#e2ceb5] bg-[#fbf5ec]"
              }`}
            >
              90 Days
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="rounded-lg bg-[#661c27] px-3 py-1 text-xs font-bold text-white"
            >
              PDF / Print
            </button>
            <Link
              href="/"
              className="rounded-lg border border-[#e2ceb5] px-2.5 py-1 text-xs font-bold"
            >
              Back
            </Link>
          </div>
        </div>

        {/* Weight Start vs Closing Summary */}
        {weightSummary && (
          <div className="grid grid-cols-3 gap-2 rounded-xl border border-[#e2ceb5] bg-[#fbf5ec] p-2.5 text-center text-xs">
            <div>
              <div className="text-[10px] font-semibold text-[#6e5a52]">Start Weight</div>
              <div className="text-sm font-black">{weightSummary.start.kg} kg</div>
            </div>
            <div>
              <div className="text-[10px] font-semibold text-[#6e5a52]">Latest Weight</div>
              <div className="text-sm font-black">{weightSummary.latest.kg} kg</div>
            </div>
            <div>
              <div className="text-[10px] font-semibold text-[#6e5a52]">Change</div>
              <div
                className={`text-sm font-black ${
                  weightSummary.diff > 0
                    ? "text-rose-700"
                    : weightSummary.diff < 0
                    ? "text-emerald-700"
                    : "text-[#2a1b17]"
                }`}
              >
                {weightSummary.diff > 0 ? `+${weightSummary.diff}` : weightSummary.diff} kg
              </div>
            </div>
          </div>
        )}

        {loading ? (
          <div className="py-6 text-center text-xs text-[#6e5a52]">Loading statement...</div>
        ) : rows.length === 0 ? (
          <div className="py-6 text-center text-xs text-[#6e5a52]">
            No meal records found in the last {days} days.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#e2ceb5] bg-[#fbf5ec] text-[#6e5a52]">
                  <th className="px-2 py-2">Date</th>
                  <th className="px-2 py-2 text-right">Target</th>
                  <th className="px-2 py-2 text-right">Eaten</th>
                  <th className="px-2 py-2 text-right">Diff</th>
                  <th className="px-2 py-2 text-center">Water</th>
                  <th className="px-2 py-2 text-right">Weight</th>
                  <th className="px-2 py-2 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f2e6d6]">
                {rows.map((r) => (
                  <tr key={r.date}>
                    <td className="px-2 py-2 font-bold">{r.date}</td>
                    <td className="px-2 py-2 text-right">{r.target}</td>
                    <td className="px-2 py-2 text-right font-bold">{r.eaten}</td>
                    <td
                      className={`px-2 py-2 text-right font-bold ${
                        r.diff > 0 ? "text-rose-700" : "text-emerald-700"
                      }`}
                    >
                      {r.diff > 0 ? `+${r.diff}` : r.diff}
                    </td>
                    <td className="px-2 py-2 text-center text-[#1e3a8a] font-semibold">
                      {waterMap[r.date] ? `${waterMap[r.date]} gl` : "-"}
                    </td>
                    <td className="px-2 py-2 text-right font-semibold">
                      {weightByDate[r.date] ? `${weightByDate[r.date]} kg` : "-"}
                    </td>
                    <td className="px-2 py-2 text-center">
                      <span
                        className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                          r.status === "Over"
                            ? "bg-rose-50 text-rose-800"
                            : "bg-emerald-50 text-emerald-800"
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <p className="text-[10px] text-[#6e5a52]">
          Note: Photos are not stored on the server. Calorie summaries older than 100 days are
          automatically removed. Water and weight logs are stored privately on this device.
        </p>
      </div>
    </div>
  );
}