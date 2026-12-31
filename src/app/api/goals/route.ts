import { eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { dailyGoals } from "@/db/schema";
import { ensureSeeded } from "@/db/seed";
import { attachGuestCookie, getRequestUserKey } from "@/lib/user";

export const dynamic = "force-dynamic";

const goalsSchema = z.object({
  calorieTarget: z.number().int().min(800).max(6000),
  proteinTargetG: z.number().int().min(20).max(300),
  carbsTargetG: z.number().int().min(50).max(600),
  fatTargetG: z.number().int().min(20).max(250),
});

export async function GET(request: NextRequest) {
  try {
    await ensureSeeded();
    const userKey = getRequestUserKey(request);
    const [existing] = await db.select().from(dailyGoals).where(eq(dailyGoals.userKey, userKey));
    const goals = existing ?? {
      userKey,
      calorieTarget: 2000,
      proteinTargetG: 90,
      carbsTargetG: 230,
      fatTargetG: 65,
    };
    return attachGuestCookie(request, NextResponse.json({ goals }), userKey);
  } catch (error) {
    console.error("Fetching goals failed:", error);
    return NextResponse.json({ error: "Unable to load goals." }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const userKey = getRequestUserKey(request);
    const body: unknown = await request.json();
    const parsed = goalsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Please enter realistic macro goals." }, { status: 400 });
    }

    const [updated] = await db
      .insert(dailyGoals)
      .values({ userKey, ...parsed.data })
      .onConflictDoUpdate({
        target: dailyGoals.userKey,
        set: parsed.data,
      })
      .returning();

    return attachGuestCookie(request, NextResponse.json({ goals: updated }), userKey);
  } catch (error) {
    console.error("Updating goals failed:", error);
    return NextResponse.json({ error: "Unable to save goals." }, { status: 500 });
  }
}
