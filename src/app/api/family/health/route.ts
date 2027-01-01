import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { familyMembers } from "@/db/schema";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const memberKey = searchParams.get("memberKey");
    if (!memberKey) {
      return NextResponse.json({ error: "memberKey required" }, { status: 400 });
    }
    const [row] = await db
      .select({
        weightKg: familyMembers.weightKg,
        heightCm: familyMembers.heightCm,
        healthCondition: familyMembers.healthCondition,
        sugarControl: familyMembers.sugarControl,
        lastWeightCheckAt: familyMembers.lastWeightCheckAt,
        lastHeightCheckAt: familyMembers.lastHeightCheckAt,
      })
      .from(familyMembers)
      .where(eq(familyMembers.memberKey, memberKey))
      .limit(1);

    if (!row) {
      return NextResponse.json({ error: "Member not found" }, { status: 404 });
    }
    return NextResponse.json(row);
  } catch (err) {
    console.error("GET /api/family/health error:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { memberKey, weightKg, heightCm, healthCondition, sugarControl, updateHeightTs } = body;
    if (!memberKey) {
      return NextResponse.json({ error: "memberKey required" }, { status: 400 });
    }

    const patch: Record<string, unknown> = {
      lastWeightCheckAt: new Date(),
    };
    if (typeof weightKg === "number" && weightKg >= 20 && weightKg <= 200) {
      patch.weightKg = weightKg;
    }
    if (typeof heightCm === "number" && heightCm >= 60 && heightCm <= 230) {
      patch.heightCm = heightCm;
    }
    if (typeof healthCondition === "string") {
      patch.healthCondition = healthCondition;
    }
    if (typeof sugarControl === "string") {
      patch.sugarControl = sugarControl;
    }
    if (updateHeightTs) {
      patch.lastHeightCheckAt = new Date();
    }

    await db
      .update(familyMembers)
      .set(patch)
      .where(eq(familyMembers.memberKey, memberKey));

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("POST /api/family/health error:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}