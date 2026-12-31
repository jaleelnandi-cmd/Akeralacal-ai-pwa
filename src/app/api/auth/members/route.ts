import { NextRequest, NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import crypto from "crypto";
import { db } from "@/db";
import { dailyGoals, familyMembers } from "@/db/schema";
import {
  ACTIVE_MEMBER_COOKIE,
  getRequestSession,
  MAX_FAMILY_MEMBERS,
} from "@/lib/auth";

const ACTIVITY_FACTORS: Record<string, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

function computeTdeeTarget(input: {
  age?: number | null;
  gender?: string | null;
  heightCm?: number | null;
  weightKg?: number | null;
  activityLevel?: string | null;
}): number | null {
  const age = Number(input.age);
  const heightCm = Number(input.heightCm);
  const weightKg = Number(input.weightKg);
  if (!age || !heightCm || !weightKg) return null;

  const genderOffset = input.gender === "female" ? -161 : 5;
  const bmr = 10 * weightKg + 6.25 * heightCm - 5 * age + genderOffset;
  const factor = ACTIVITY_FACTORS[input.activityLevel || "moderate"] ?? 1.55;
  return Math.max(1200, Math.round(bmr * factor));
}

async function upsertMemberGoalFromStats(
  memberKey: string,
  stats: {
    age?: number | null;
    gender?: string | null;
    heightCm?: number | null;
    weightKg?: number | null;
    activityLevel?: string | null;
  },
) {
  const target = computeTdeeTarget(stats);
  if (!target) return;

  const values = {
    userKey: memberKey,
    calorieTarget: target,
    proteinTargetG: Math.round((target * 0.2) / 4),
    carbsTargetG: Math.round((target * 0.5) / 4),
    fatTargetG: Math.round((target * 0.3) / 9),
  };

  await db
    .insert(dailyGoals)
    .values(values)
    .onConflictDoUpdate({
      target: dailyGoals.userKey,
      set: {
        calorieTarget: values.calorieTarget,
        proteinTargetG: values.proteinTargetG,
        carbsTargetG: values.carbsTargetG,
        fatTargetG: values.fatTargetG,
      },
    });
}

export async function GET(request: NextRequest) {
  const session = getRequestSession(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const members = await db
    .select()
    .from(familyMembers)
    .where(eq(familyMembers.accountId, session.accountId))
    .orderBy(asc(familyMembers.id));

  return NextResponse.json({ members, maxMembers: MAX_FAMILY_MEMBERS });
}

export async function POST(request: NextRequest) {
  const session = getRequestSession(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    action?: "setup-count" | "add-member" | "update-member" | "select-member";
    count?: number;
    memberId?: number;
    name?: string;
    relation?: string;
    age?: number | null;
    gender?: "male" | "female" | "other" | null;
    heightCm?: number | null;
    weightKg?: number | null;
    activityLevel?: "sedentary" | "light" | "moderate" | "active" | "very_active" | null;
  };

  if (body.action === "select-member" && body.memberId) {
    const [member] = await db
      .select()
      .from(familyMembers)
      .where(eq(familyMembers.id, body.memberId))
      .limit(1);

    if (!member || member.accountId !== session.accountId) {
      return NextResponse.json({ error: "Member not found" }, { status: 404 });
    }

    const response = NextResponse.json({ ok: true, member });
    response.cookies.set(ACTIVE_MEMBER_COOKIE, member.memberKey, {
      httpOnly: false,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
    return response;
  }

  if (body.action === "update-member" && body.memberId) {
    const [member] = await db
      .select()
      .from(familyMembers)
      .where(eq(familyMembers.id, body.memberId))
      .limit(1);

    if (!member || member.accountId !== session.accountId) {
      return NextResponse.json({ error: "Member not found" }, { status: 404 });
    }

    const nextName = (body.name ?? member.name).trim() || member.name;
    const nextRelation = (body.relation ?? member.relation).trim() || member.relation;
    const nextAge = body.age !== undefined ? body.age : member.age;
    const nextGender = body.gender !== undefined ? body.gender : member.gender;
    const nextHeight = body.heightCm !== undefined ? body.heightCm : member.heightCm;
    const nextWeight = body.weightKg !== undefined ? body.weightKg : member.weightKg;
    const nextActivity = body.activityLevel ?? member.activityLevel ?? "moderate";

    const [updatedMember] = await db
      .update(familyMembers)
      .set({
        name: nextName,
        relation: nextRelation,
        age: nextAge,
        gender: nextGender,
        heightCm: nextHeight,
        weightKg: nextWeight,
        activityLevel: nextActivity,
      })
      .where(eq(familyMembers.id, member.id))
      .returning();

    await upsertMemberGoalFromStats(member.memberKey, {
      age: nextAge,
      gender: nextGender,
      heightCm: nextHeight,
      weightKg: nextWeight,
      activityLevel: nextActivity,
    });

    const members = await db
      .select()
      .from(familyMembers)
      .where(eq(familyMembers.accountId, session.accountId))
      .orderBy(asc(familyMembers.id));

    return NextResponse.json({ ok: true, member: updatedMember, members });
  }

  const existing = await db
    .select()
    .from(familyMembers)
    .where(eq(familyMembers.accountId, session.accountId))
    .orderBy(asc(familyMembers.id));

  if (body.action === "setup-count") {
    const targetCount = Math.max(1, Math.min(MAX_FAMILY_MEMBERS, Number(body.count) || 1));
    if (existing.length === 0) {
      const createdRows = [];
      for (let i = 0; i < targetCount; i++) {
        const memberKey = `acc_${session.accountId}_m_${crypto.randomBytes(4).toString("hex")}`;
        const [row] = await db
          .insert(familyMembers)
          .values({
            accountId: session.accountId,
            memberKey,
            name: i === 0 ? "Member 1" : `Member ${i + 1}`,
            relation: i === 0 ? "Self" : "Family",
            isPrimary: i === 0,
            activityLevel: "moderate",
          })
          .returning();
        createdRows.push(row);
      }
      const response = NextResponse.json({ ok: true, members: createdRows });
      if (createdRows[0]) {
        response.cookies.set(ACTIVE_MEMBER_COOKIE, createdRows[0].memberKey, {
          httpOnly: false,
          sameSite: "lax",
          secure: process.env.NODE_ENV === "production",
          path: "/",
          maxAge: 60 * 60 * 24 * 365,
        });
      }
      return response;
    }
    return NextResponse.json({ ok: true, members: existing });
  }

  if (existing.length >= MAX_FAMILY_MEMBERS) {
    return NextResponse.json(
      { error: `Maximum ${MAX_FAMILY_MEMBERS} family members allowed per mobile number` },
      { status: 400 },
    );
  }

  const name = (body.name || "").trim();
  if (!name) {
    return NextResponse.json({ error: "Member name is required" }, { status: 400 });
  }

  const memberKey = `acc_${session.accountId}_m_${crypto.randomBytes(4).toString("hex")}`;
  const nextActivity = body.activityLevel ?? "moderate";

  const [created] = await db
    .insert(familyMembers)
    .values({
      accountId: session.accountId,
      memberKey,
      name,
      relation: (body.relation || "Family").trim() || "Family",
      isPrimary: existing.length === 0,
      age: body.age ?? null,
      gender: body.gender ?? null,
      heightCm: body.heightCm ?? null,
      weightKg: body.weightKg ?? null,
      activityLevel: nextActivity,
    })
    .returning();

  await upsertMemberGoalFromStats(memberKey, {
    age: body.age,
    gender: body.gender,
    heightCm: body.heightCm,
    weightKg: body.weightKg,
    activityLevel: nextActivity,
  });

  const updated = await db
    .select()
    .from(familyMembers)
    .where(eq(familyMembers.accountId, session.accountId))
    .orderBy(asc(familyMembers.id));

  return NextResponse.json({ ok: true, member: created, members: updated });
}