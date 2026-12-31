import { NextRequest, NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import crypto from "crypto";
import { db } from "@/db";
import { accounts, familyMembers } from "@/db/schema";
import {
  ADMIN_COOKIE_NAME,
  createAdminToken,
  hashPassword,
  normalizeMobile,
  verifyAdminToken,
} from "@/lib/auth";

function isAuthorizedAdmin(request: NextRequest): boolean {
  const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  if (verifyAdminToken(token)) return true;
  const headerKey = request.headers.get("x-admin-key") || "";
  const expected = process.env.ADMIN_PORTAL_KEY || "";
  return Boolean(expected && headerKey && headerKey === expected);
}

export async function GET(request: NextRequest) {
  if (!isAuthorizedAdmin(request)) {
    return NextResponse.json({ error: "Unauthorized admin" }, { status: 401 });
  }

  const rows = await db
    .select({
      id: accounts.id,
      mobile: accounts.mobile,
      householdName: accounts.householdName,
      isActive: accounts.isActive,
      createdAt: accounts.createdAt,
    })
    .from(accounts)
    .orderBy(desc(accounts.createdAt));

  const allMembers = await db.select().from(familyMembers);
  const memberCountByAccount = new Map<number, number>();
  for (const m of allMembers) {
    memberCountByAccount.set(
      m.accountId,
      (memberCountByAccount.get(m.accountId) ?? 0) + 1,
    );
  }

  return NextResponse.json({
    accounts: rows.map((r) => ({
      ...r,
      memberCount: memberCountByAccount.get(r.id) ?? 0,
    })),
  });
}

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => ({}))) as {
    action?: string;
    adminKey?: string;
    mobile?: string;
    password?: string;
    householdName?: string;
  };

  if (body.action === "admin-login") {
    const expected = process.env.ADMIN_PORTAL_KEY || "startech-admin-2026";
    if (!body.adminKey || body.adminKey !== expected) {
      return NextResponse.json({ error: "Invalid admin key" }, { status: 401 });
    }
    const response = NextResponse.json({ ok: true });
    response.cookies.set(ADMIN_COOKIE_NAME, createAdminToken(), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return response;
  }

  if (body.action === "admin-logout") {
    const response = NextResponse.json({ ok: true });
    response.cookies.delete(ADMIN_COOKIE_NAME);
    return response;
  }

  if (!isAuthorizedAdmin(request)) {
    return NextResponse.json({ error: "Unauthorized admin" }, { status: 401 });
  }

  const mobile = normalizeMobile(body.mobile || "");
  if (mobile.length < 10) {
    return NextResponse.json(
      { error: "Valid 10-digit mobile number is required" },
      { status: 400 },
    );
  }

  const otpOrPassword =
    (body.password || "").trim() || String(crypto.randomInt(100000, 999999));
  const householdName = (body.householdName || "").trim() || `Family ${mobile.slice(-4)}`;
  const passwordHash = hashPassword(otpOrPassword);

  const existing = await db
    .select()
    .from(accounts)
    .where(eq(accounts.mobile, mobile))
    .limit(1);

  let accountId: number;
  if (existing.length > 0) {
    accountId = existing[0].id;
    await db
      .update(accounts)
      .set({ passwordHash, householdName, isActive: true })
      .where(eq(accounts.id, accountId));
  } else {
    const [created] = await db
      .insert(accounts)
      .values({ mobile, passwordHash, householdName, isActive: true })
      .returning({ id: accounts.id });
    accountId = created.id;
  }

  return NextResponse.json({
    ok: true,
    account: { id: accountId, mobile, householdName, otpOrPassword },
  });
}

export async function PATCH(request: NextRequest) {
  if (!isAuthorizedAdmin(request)) {
    return NextResponse.json({ error: "Unauthorized admin" }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    id?: number;
    householdName?: string;
    isActive?: boolean;
    password?: string;
  };

  const id = Number(body.id);
  if (!id) {
    return NextResponse.json({ error: "Account id is required" }, { status: 400 });
  }

  const [existing] = await db
    .select()
    .from(accounts)
    .where(eq(accounts.id, id))
    .limit(1);

  if (!existing) {
    return NextResponse.json({ error: "Account not found" }, { status: 404 });
  }

  const nextName = (body.householdName ?? existing.householdName).trim() || existing.householdName;
  const nextActive = typeof body.isActive === "boolean" ? body.isActive : existing.isActive;
  const newPassword = (body.password || "").trim();

  const updateValues: {
    householdName: string;
    isActive: boolean;
    passwordHash?: string;
  } = {
    householdName: nextName,
    isActive: nextActive,
  };

  if (newPassword) {
    updateValues.passwordHash = hashPassword(newPassword);
  }

  await db.update(accounts).set(updateValues).where(eq(accounts.id, id));

  return NextResponse.json({
    ok: true,
    account: {
      id,
      mobile: existing.mobile,
      householdName: nextName,
      isActive: nextActive,
      otpOrPassword: newPassword || undefined,
    },
  });
}