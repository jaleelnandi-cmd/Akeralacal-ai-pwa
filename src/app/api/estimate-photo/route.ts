import { asc } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { foods } from "@/db/schema";
import { ensureSeeded } from "@/db/seed";
import { buildPhotoEstimate } from "@/lib/photo-estimator";
import type { PhotoEstimateResult } from "@/lib/types";

export const dynamic = "force-dynamic";

const MAX_FILE_BYTES = 8 * 1024 * 1024;

export async function POST(request: NextRequest): Promise<NextResponse<PhotoEstimateResult | { error: string }>> {
  try {
    await ensureSeeded();
    const contentType = request.headers.get("content-type") ?? "";
    let fileName = "";
    let hint = "";
    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const file = formData.get("photo");
      const rawHint = formData.get("hint");
      hint = typeof rawHint === "string" ? rawHint.trim().slice(0, 120) : "";

      if (file instanceof File && file.size > 0) {
        if (!file.type.startsWith("image/")) {
          return NextResponse.json({ error: "Please upload an image file." }, { status: 400 });
        }
        if (file.size > MAX_FILE_BYTES) {
          return NextResponse.json({ error: "Photo must be smaller than 8 MB." }, { status: 400 });
        }
        fileName = file.name;
        // Keep the validated File object available here for a future Gemini Vision adapter,
        // while the local deterministic estimator returns only lightweight JSON.
        void file;
      }
    } else {
      const body = (await request.json()) as { fileName?: string; hint?: string };
      fileName = typeof body.fileName === "string" ? body.fileName.slice(0, 120) : "";
      hint = typeof body.hint === "string" ? body.hint.slice(0, 120) : "";
    }

    const allFoods = await db.select().from(foods).orderBy(asc(foods.nameEn));
    const result = buildPhotoEstimate(allFoods, { fileName, hint });
    return NextResponse.json(result);
  } catch (error) {
    console.error("Photo estimation failed:", error);
    return NextResponse.json({ error: "Could not analyze this photo. Please try again." }, { status: 500 });
  }
}
