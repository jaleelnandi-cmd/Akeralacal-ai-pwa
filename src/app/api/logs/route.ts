import { and, asc, eq, lt } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { foods, mealLogs } from "@/db/schema";
import { ensureSeeded } from "@/db/seed";
import { calculateAdjustedMacros, getTodayDate } from "@/lib/nutrition";
import { attachGuestCookie, getRequestUserKey } from "@/lib/user";

export const dynamic = "force-dynamic";

const photoUrlSchema = z
  .string()
  .max(450000)
  .refine(
    (value) =>
      value.startsWith("/images/") ||
      /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(value),
    "Invalid photo format",
  )
  .nullable()
  .optional();

const createLogSchema = z
  .object({
    foodId: z.number().int().positive().nullable().optional(),
    customName: z.string().trim().min(2).max(100).nullable().optional(),
    servingUnit: z.string().trim().min(1).max(60).optional(),
    servingUnitMl: z.string().trim().min(1).max(60).optional(),
    baseCalories: z.number().min(0).max(2500).optional(),
    baseProteinG: z.number().min(0).max(250).optional(),
    baseCarbsG: z.number().min(0).max(400).optional(),
    baseFatG: z.number().min(0).max(250).optional(),
    multiplier: z.number().min(0.25).max(5),
    oilAdjustment: z.union([z.literal(-0.15), z.literal(0), z.literal(0.2)]),
    loggedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    mealSlot: z.enum(["breakfast", "lunch", "snacks", "dinner"]),
    photoUrl: z.string().nullable().optional(),
  })
  .superRefine((data, ctx) => {
    if (!data.foodId) {
      if (!data.customName) {
        ctx.addIssue({ code: "custom", path: ["customName"], message: "Choose a food or enter a custom dish name" });
      }
      if (data.baseCalories === undefined) {
        ctx.addIssue({ code: "custom", path: ["baseCalories"], message: "Custom dishes require base calories" });
      }
    }
  });

export async function GET(request: NextRequest) {
  try {
    await ensureSeeded();
    const userKey = getRequestUserKey(request);
    const date = request.nextUrl.searchParams.get("date") ?? getTodayDate();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return NextResponse.json({ error: "Date must be in YYYY-MM-DD format" }, { status: 400 });
    }

    const logs = await db
      .select()
      .from(mealLogs)
      .where(and(eq(mealLogs.userKey, userKey), eq(mealLogs.loggedDate, date)))
      .orderBy(asc(mealLogs.createdAt), asc(mealLogs.id));

    return attachGuestCookie(request, NextResponse.json({ logs }), userKey);
  } catch (error) {
    console.error("Fetching meal logs failed:", error);
    return NextResponse.json({ error: "Unable to load meal logs." }, { status: 500 });
  }
}


async function cleanupOldLogs() {
  try {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 100);
    const cutoffStr = cutoff.toISOString().slice(0, 10);
    await db.delete(mealLogs).where(lt(mealLogs.loggedDate, cutoffStr));
  } catch {
    // non-fatal cleanup
  }
}

export async function POST(request: NextRequest) {
  void cleanupOldLogs();
  try {
    await ensureSeeded();
    const userKey = getRequestUserKey(request);
    const body: unknown = await request.json();
    const parsed = createLogSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid food log details", issues: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const input = parsed.data;
    let base = {
      calories: input.baseCalories ?? 0,
      proteinG: input.baseProteinG ?? 0,
      carbsG: input.baseCarbsG ?? 0,
      fatG: input.baseFatG ?? 0,
      servingUnit: input.servingUnit ?? "1 serving",
      servingUnitMl: input.servingUnitMl ?? input.servingUnit ?? "1 സെർവിംഗ്",
      foodId: null as number | null,
      customName: input.customName ?? null,
    };

    if (input.foodId) {
      const [food] = await db.select().from(foods).where(eq(foods.id, input.foodId));
      if (!food) {
        return NextResponse.json({ error: "Selected Kerala food was not found." }, { status: 404 });
      }
      base = {
        calories: food.calories,
        proteinG: food.proteinG,
        carbsG: food.carbsG,
        fatG: food.fatG,
        servingUnit: food.servingUnit,
        servingUnitMl: food.servingUnitMl,
        foodId: food.id,
        customName: null,
      };
    }

    const adjusted = calculateAdjustedMacros(base, input.multiplier, input.oilAdjustment);
    const [created] = await db
      .insert(mealLogs)
      .values({
        userKey,
        foodId: base.foodId,
        customName: base.customName,
        servingUnit: base.servingUnit,
        servingUnitMl: base.servingUnitMl,
        baseCalories: base.calories,
        baseProteinG: base.proteinG,
        baseCarbsG: base.carbsG,
        baseFatG: base.fatG,
        multiplier: input.multiplier,
        oilAdjustment: input.oilAdjustment,
        calculatedCalories: adjusted.calories,
        calculatedProteinG: adjusted.proteinG,
        calculatedCarbsG: adjusted.carbsG,
        calculatedFatG: adjusted.fatG,
        loggedDate: input.loggedDate,
        mealSlot: input.mealSlot,
        photoUrl: null,
      })
      .returning();

    return attachGuestCookie(request, NextResponse.json({ log: created }, { status: 201 }), userKey);
  } catch (error) {
    console.error("Creating meal log failed:", error);
    return NextResponse.json({ error: "Unable to save food log." }, { status: 500 });
  }
}
