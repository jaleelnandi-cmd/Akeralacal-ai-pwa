import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { dailyGoals, foods, mealLogs } from "@/db/schema";
import { ensureSeeded } from "@/db/seed";
import { getTodayDate, sumDailyMacros } from "@/lib/nutrition";
import { getServerUserKey } from "@/lib/user";
import type { DashboardPayload } from "@/lib/types";

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export async function getDashboardData(requestedDate?: string): Promise<DashboardPayload> {
  await ensureSeeded();
  const userKey = await getServerUserKey();
  const date = requestedDate && DATE_PATTERN.test(requestedDate) ? requestedDate : getTodayDate();

  const [allFoods, logs, existingGoals] = await Promise.all([
    db.select().from(foods).orderBy(asc(foods.nameEn)),
    db
      .select()
      .from(mealLogs)
      .where(and(eq(mealLogs.userKey, userKey), eq(mealLogs.loggedDate, date)))
      .orderBy(asc(mealLogs.createdAt), asc(mealLogs.id)),
    db.select().from(dailyGoals).where(eq(dailyGoals.userKey, userKey)),
  ]);

  let goal = existingGoals[0];
  if (!goal) {
    const [created] = await db
      .insert(dailyGoals)
      .values({
        userKey,
        calorieTarget: 2000,
        proteinTargetG: 90,
        carbsTargetG: 230,
        fatTargetG: 65,
      })
      .onConflictDoNothing()
      .returning();
    goal =
      created ??
      (await db.select().from(dailyGoals).where(eq(dailyGoals.userKey, userKey)))[0];
  }

  return {
    date,
    foods: allFoods,
    logs,
    goals: goal,
    totals: sumDailyMacros(
      logs.map((log) => ({
        calories: log.calculatedCalories,
        proteinG: log.calculatedProteinG,
        carbsG: log.calculatedCarbsG,
        fatG: log.calculatedFatG,
      })),
    ),
  };
}
