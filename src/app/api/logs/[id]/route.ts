import { and, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { mealLogs } from "@/db/schema";
import { calculateAdjustedMacros } from "@/lib/nutrition";
import { getRequestUserKey } from "@/lib/user";

export const dynamic = "force-dynamic";

const updateLogSchema = z.object({
  multiplier: z.number().min(0.25).max(5).optional(),
  oilAdjustment: z.union([z.literal(-0.15), z.literal(0), z.literal(0.2)]).optional(),
  mealSlot: z.enum(["breakfast", "lunch", "snacks", "dinner"]).optional(),
  loggedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

function parseId(raw: string): number | null {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const id = parseId((await context.params).id);
    if (!id) return NextResponse.json({ error: "Invalid log id." }, { status: 400 });

    const body: unknown = await request.json();
    const parsed = updateLogSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid adjustment values." }, { status: 400 });
    }

    const userKey = getRequestUserKey(request);
    const [existing] = await db
      .select()
      .from(mealLogs)
      .where(and(eq(mealLogs.id, id), eq(mealLogs.userKey, userKey)));

    if (!existing) {
      return NextResponse.json({ error: "Meal log not found." }, { status: 404 });
    }

    const multiplier = parsed.data.multiplier ?? existing.multiplier;
    const oilAdjustment = parsed.data.oilAdjustment ?? (existing.oilAdjustment as -0.15 | 0 | 0.2);
    const adjusted = calculateAdjustedMacros(
      {
        calories: existing.baseCalories,
        proteinG: existing.baseProteinG,
        carbsG: existing.baseCarbsG,
        fatG: existing.baseFatG,
      },
      multiplier,
      oilAdjustment,
    );

    const [updated] = await db
      .update(mealLogs)
      .set({
        multiplier,
        oilAdjustment,
        mealSlot: parsed.data.mealSlot ?? existing.mealSlot,
        loggedDate: parsed.data.loggedDate ?? existing.loggedDate,
        calculatedCalories: adjusted.calories,
        calculatedProteinG: adjusted.proteinG,
        calculatedCarbsG: adjusted.carbsG,
        calculatedFatG: adjusted.fatG,
      })
      .where(and(eq(mealLogs.id, id), eq(mealLogs.userKey, userKey)))
      .returning();

    return NextResponse.json({ log: updated });
  } catch (error) {
    console.error("Adjusting meal log failed:", error);
    return NextResponse.json({ error: "Unable to update meal log." }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const id = parseId((await context.params).id);
    if (!id) return NextResponse.json({ error: "Invalid log id." }, { status: 400 });

    const userKey = getRequestUserKey(request);
    const [deleted] = await db
      .delete(mealLogs)
      .where(and(eq(mealLogs.id, id), eq(mealLogs.userKey, userKey)))
      .returning({ id: mealLogs.id });

    if (!deleted) {
      return NextResponse.json({ error: "Meal log not found." }, { status: 404 });
    }

    return NextResponse.json({ deleted: true, id: deleted.id });
  } catch (error) {
    console.error("Deleting meal log failed:", error);
    return NextResponse.json({ error: "Unable to delete meal log." }, { status: 500 });
  }
}
