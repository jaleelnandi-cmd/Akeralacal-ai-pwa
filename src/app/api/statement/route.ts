import { and, desc, eq, gte } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { mealLogs, dailyGoals } from "@/db/schema";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const userKey = (searchParams.get("userKey") || "guest").trim();
  const daysParam = Number(searchParams.get("days") || "30");
  const days = daysParam >= 90 ? 90 : 30;

  const since = new Date();
  since.setDate(since.getDate() - days);
  const sinceStr = since.toISOString().slice(0, 10);

  const [goalRow] = await db
    .select()
    .from(dailyGoals)
    .where(eq(dailyGoals.userKey, userKey))
    .limit(1);
  const dailyTarget = goalRow?.calorieTarget ?? 2000;

  const rows = await db
    .select({
      loggedDate: mealLogs.loggedDate,
      calculatedCalories: mealLogs.calculatedCalories,
    })
    .from(mealLogs)
    .where(and(eq(mealLogs.userKey, userKey), gte(mealLogs.loggedDate, sinceStr)))
    .orderBy(desc(mealLogs.loggedDate));

  const map = new Map<string, { eaten: number; meals: number }>();
  for (const r of rows) {
    const prev = map.get(r.loggedDate) ?? { eaten: 0, meals: 0 };
    map.set(r.loggedDate, {
      eaten: prev.eaten + (r.calculatedCalories || 0),
      meals: prev.meals + 1,
    });
  }

  const summary = Array.from(map.entries()).map(([date, info]) => {
    const diff = info.eaten - dailyTarget;
    return {
      date,
      meals: info.meals,
      target: dailyTarget,
      eaten: info.eaten,
      diff,
      status: diff > 0 ? "Over" : diff < 0 ? "Under" : "Normal",
    };
  });

  return NextResponse.json({
    ok: true,
    userKey,
    days,
    dailyTarget,
    summary,
  });
}