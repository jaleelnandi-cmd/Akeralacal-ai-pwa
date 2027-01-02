import { desc, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { mealLogs } from "@/db/schema";
import { getRequestUserKey } from "@/lib/user";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const queryKey = request.nextUrl.searchParams.get("userKey")?.trim();
    const userKey = queryKey || (await getRequestUserKey(request)).userKey;

    const rows = await db
      .select()
      .from(mealLogs)
      .where(eq(mealLogs.userKey, userKey))
      .orderBy(desc(mealLogs.loggedDate), desc(mealLogs.id))
      .limit(150);

    const map = new Map<
      string,
      {
        name: string;
        mealSlot: "breakfast" | "lunch" | "snacks" | "dinner";
        calories: number;
        proteinG: number;
        carbsG: number;
        fatG: number;
        source: "home" | "hotel";
        count: number;
      }
    >();

    for (const r of rows) {
      const name = (r.customName || "").trim();
      if (!name) continue;
      const key = `${r.mealSlot}::${name.toLowerCase()}`;
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(key, {
          name,
          mealSlot: r.mealSlot,
          calories: Math.round(Number(r.calculatedCalories) || Number(r.baseCalories) || 150),
          proteinG: Math.round(Number(r.calculatedProteinG) || Number(r.baseProteinG) || 0),
          carbsG: Math.round(Number(r.calculatedCarbsG) || Number(r.baseCarbsG) || 0),
          fatG: Math.round(Number(r.calculatedFatG) || Number(r.baseFatG) || 0),
          source: Number(r.oilAdjustment) > 0 ? "hotel" : "home",
          count: 1,
        });
      }
    }

    const items = Array.from(map.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 20);

    return NextResponse.json({ items });
  } catch {
    return NextResponse.json({ items: [] });
  }
}
