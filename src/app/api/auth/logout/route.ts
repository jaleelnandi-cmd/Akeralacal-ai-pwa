import { NextResponse } from "next/server";
import { ACTIVE_MEMBER_COOKIE, SESSION_COOKIE_NAME } from "@/lib/auth";

export async function POST() {
  const response = NextResponse.json({ ok: true });
  response.cookies.delete(SESSION_COOKIE_NAME);
  response.cookies.delete(ACTIVE_MEMBER_COOKIE);
  return response;
}
