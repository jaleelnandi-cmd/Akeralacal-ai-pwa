import { NextRequest, NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { accounts, familyMembers } from "@/db/schema";
import {
  getRequestSession,
  normalizeMobile,
  setSessionCookies,
  verifyPassword,
} from "@/lib/auth";

export async function GET(request: NextRequest) {
  const session = getRequestSession(request);
  if (!session) {
    return NextResponse.json({ authenticated: false, members: [] });
  }

  const [account] = await db
    .select({
      id: accounts.id,
      mobile: accounts.mobile,
      householdName: accounts.householdName,
      isActive: accounts.isActive,
    })
    .from(accounts)
    .where(eq(accounts.id, session.accountId))
    .limit(1);

  if (!account || !account.isActive) {
    return NextResponse.json({ authenticated: false, members: [] });
  }

  const members = await db
    .select()
    .from(familyMembers)
    .where(eq(familyMembers.accountId, account.id))
    .orderBy(asc(familyMembers.id));

  return NextResponse.json({
    authenticated: true,
    account,
    members,
  });
}

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => ({}))) as {
    mobile?: string;
    password?: string;
  };

  const mobile = normalizeMobile(body.mobile || "");
  const password = (body.password || "").trim();

  if (mobile.length < 10 || !password) {
    return NextResponse.json(
      { error: "Mobile number and OTP/password are required" },
      { status: 400 },
    );
  }

  const [account] = await db
    .select()
    .from(accounts)
    .where(eq(accounts.mobile, mobile))
    .limit(1);

  if (!account || !account.isActive) {
    return NextResponse.json(
      { error: "Account not found. Please contact admin." },
      { status: 404 },
    );
  }

  if (!verifyPassword(password, account.passwordHash)) {
    return NextResponse.json(
      { error: "Invalid OTP or password" },
      { status: 401 },
    );
  }

  const members = await db
    .select()
    .from(familyMembers)
    .where(eq(familyMembers.accountId, account.id))
    .orderBy(asc(familyMembers.id));

  const response = NextResponse.json({
    ok: true,
    account: {
      id: account.id,
      mobile: account.mobile,
      householdName: account.householdName,
    },
    members,
    needsMemberSetup: members.length === 0,
  });

  setSessionCookies(response, account.id, account.mobile, members[0]?.memberKey);
  return response;
}
