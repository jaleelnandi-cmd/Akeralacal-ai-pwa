import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { familyMembers } from "@/db/schema";
import { calculateAgeFromDob } from "@/lib/birthday";

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const id = Number(body.id);
    if (!id) {
      return NextResponse.json({ error: "Member id is required" }, { status: 400 });
    }

    const updates: Record<string, unknown> = {};
    if (typeof body.name === "string" && body.name.trim()) {
      updates.name = body.name.trim();
    }
    if (typeof body.relation === "string" && body.relation.trim()) {
      updates.relation = body.relation.trim();
    }
    if (body.gender === "male" || body.gender === "female" || body.gender === "other") {
      updates.gender = body.gender;
    }
    if (body.dob && typeof body.dob === "string") {
      updates.dob = body.dob;
      const autoAge = calculateAgeFromDob(body.dob);
      if (autoAge !== null) updates.age = autoAge;
    } else if (body.age !== undefined && body.age !== null && body.age !== "") {
      updates.age = Number(body.age);
    }
    if (body.heightCm !== undefined && body.heightCm !== null && body.heightCm !== "") {
      updates.heightCm = Number(body.heightCm);
    }
    if (body.weightKg !== undefined && body.weightKg !== null && body.weightKg !== "") {
      updates.weightKg = Number(body.weightKg);
    }

    const [updated] = await db
      .update(familyMembers)
      .set(updates)
      .where(eq(familyMembers.id, id))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Member not found" }, { status: 404 });
    }

    return NextResponse.json({ member: updated });
  } catch (err) {
    console.error("PATCH /api/admin/members error:", err);
    return NextResponse.json({ error: "Failed to update member" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const idParam = req.nextUrl.searchParams.get("id");
    const id = Number(idParam);
    if (!id) {
      return NextResponse.json({ error: "Member id is required" }, { status: 400 });
    }

    const [deleted] = await db
      .delete(familyMembers)
      .where(eq(familyMembers.id, id))
      .returning();

    if (!deleted) {
      return NextResponse.json({ error: "Member not found" }, { status: 404 });
    }

    return NextResponse.json({ ok: true, id });
  } catch (err) {
    console.error("DELETE /api/admin/members error:", err);
    return NextResponse.json({ error: "Failed to delete member" }, { status: 500 });
  }
}
