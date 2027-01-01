"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

interface StatementRow {
  date: string;
  meals: number;
  target: number;
  eaten: number;
  diff: number;
  status: "Over" | "Under" | "Normal";
}

export default function StatementPage() {
  const [days, setDays] = useState<30 | 90>(30);
  const [userKey, setUserKey] = useState<string>("guest");
  const [rows, setRows] = useState<StatementRow[]>([]);
  const [target, setTarget] = useState<number>(2000);
  const [loading, setLoading] = useState<boolean>(true);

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
        setTarget(data.dailyTarget ?? 2000);
        setRows(data.summary ?? []);
      }
    } finally {
      setLoading(false);
    }
  }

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
          Note: Photos are not stored on the server. Only daily calorie summaries are kept and
          records older than 100 days are automatically removed.
        </p>
      </div>
    </div>
  );
}