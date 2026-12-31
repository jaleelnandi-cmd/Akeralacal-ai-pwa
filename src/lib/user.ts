import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { DEMO_USER_KEY } from "@/db/seed";

export const USER_COOKIE_NAME = "kerala_cal_user";

export function createUserKey(): string {
  return `user_${randomUUID().replace(/-/g, "").slice(0, 16)}`;
}

export async function getServerUserKey(): Promise<string> {
  const cookieStore = await cookies();
  const candidate = cookieStore.get(USER_COOKIE_NAME)?.value?.trim();
  if (candidate && candidate.length <= 80) return candidate;
  return DEMO_USER_KEY;
}

export function getRequestUserKey(request: NextRequest): string {
  const candidate = request.cookies.get(USER_COOKIE_NAME)?.value?.trim();
  if (candidate && candidate.length <= 80) return candidate;
  return createUserKey();
}

export function attachGuestCookie<T>(
  request: NextRequest,
  response: NextResponse<T>,
  userKey: string,
): NextResponse<T> {
  if (!request.cookies.has(USER_COOKIE_NAME)) {
    response.cookies.set(USER_COOKIE_NAME, userKey, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
  }
  return response;
}
