import { NextRequest, NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import crypto from "crypto";
import { db } from "@/db";
import { familyMembers } from "@/db/schema";
import {
  ACTIVE_MEMBER_COOKIE,
  getRequestSession,
  MAX_FAMILY_MEMBERS,
} from "@/lib/auth";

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
    action?: "setup-count" | "add-member" | "select-member";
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
      activityLevel: body.activityLevel ?? "moderate",
    })
    .returning();

  const updated = await db
    .select()
    .from(familyMembers)
    .where(eq(familyMembers.accountId, session.accountId))
    .orderBy(asc(familyMembers.id));

  return NextResponse.json({ ok: true, member: created, members: updated });
}
