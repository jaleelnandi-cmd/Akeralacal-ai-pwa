import { and, asc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { foods } from "@/db/schema";
import { ADMIN_COOKIE_NAME, verifyAdminToken } from "@/lib/auth";
import { ensureSeeded } from "@/db/seed";
import { FOOD_CATEGORIES, type FoodCategory } from "@/lib/nutrition";

export const dynamic = "force-dynamic";

const VALID_CATEGORIES = new Set<string>(FOOD_CATEGORIES.map((item) => item.id));

const ENGLISH_ALIASES: Record<string, string[]> = {
  porotta: ["parotta"],
  parotta: ["porotta"],
  pootu: ["puttu"],
  aapam: ["appam"],
  choru: ["matta rice"],
  meen: ["fish"],
  karikku: ["tender coconut"],
  kattan: ["black coffee"],
  chemeen: ["prawn"],
  kozhi: ["chicken"],
  mutta: ["egg"],
  payar: ["cherupayar"],
};

export async function GET(request: NextRequest) {
  try {
    await ensureSeeded();
    const q = request.nextUrl.searchParams.get("q")?.trim() ?? "";
    const rawCategory = request.nextUrl.searchParams.get("category")?.trim().toLowerCase() ?? "all";
    const category = VALID_CATEGORIES.has(rawCategory) ? (rawCategory as FoodCategory) : "all";

    const conditions: SQL[] = [];
    if (category !== "all") {
      conditions.push(eq(foods.category, category));
    }
    if (q.length > 0) {
      const pattern = `%${q}%`;
      const stemmedQuery = q.replace(/[്ം]/g, "");
      const stemmedPattern = `%${stemmedQuery}%`;
      const loweredQuery = q.toLowerCase();
      const aliasTerms = Object.entries(ENGLISH_ALIASES)
        .filter(([needle]) => loweredQuery.includes(needle))
        .flatMap(([, replacements]) => replacements);
      const searchConditions: SQL[] = [
        ilike(foods.nameEn, pattern),
        ilike(foods.nameMl, pattern),
        ilike(foods.slug, pattern),
        ilike(foods.notesMl, pattern),
        sql`${foods.category}::text ILIKE ${pattern}`,
        sql`regexp_replace(${foods.nameMl}, '[്ം]', '', 'g') ILIKE ${stemmedPattern}`,
        sql`regexp_replace(${foods.notesMl}, '[്ം]', '', 'g') ILIKE ${stemmedPattern}`,
      ];
      for (const alias of aliasTerms) {
        searchConditions.push(ilike(foods.nameEn, `%${alias}%`));
      }
      const searchCondition = or(...searchConditions);
      if (searchCondition) conditions.push(searchCondition);
    }

    const matchedFoods = await db
      .select()
      .from(foods)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(asc(foods.nameEn));

    return NextResponse.json({ foods: matchedFoods, count: matchedFoods.length });
  } catch (error) {
    console.error("Food search failed:", error);
    return NextResponse.json({ error: "Unable to search Kerala foods right now." }, { status: 500 });
  }
}



export async function POST(request: NextRequest) {
  const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  const headerKey = request.headers.get("x-admin-key") || "";
  const expected = process.env.ADMIN_PORTAL_KEY || "";
  const authorized =
    verifyAdminToken(token) || Boolean(expected && headerKey && headerKey === expected);

  if (!authorized) {
    return NextResponse.json({ error: "Unauthorized admin" }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    nameEn?: string;
    nameMl?: string;
    category?: "breakfast" | "lunch" | "dinner" | "snacks" | "curry" | "drinks" | "sadhya";
    servingUnit?: string;
    servingUnitMl?: string;
    calories?: number;
    proteinG?: number;
    carbsG?: number;
    fatG?: number;
    oilLevel?: "low" | "medium" | "high";
    notesMl?: string;
  };

  const nameEn = (body.nameEn || "").trim();
  if (!nameEn) {
    return NextResponse.json({ error: "Food name (English) is required" }, { status: 400 });
  }

  const nameMl = (body.nameMl || nameEn).trim();
  const baseSlug = nameEn
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "food-item";
  const slug = `${baseSlug}-${Date.now().toString(36)}`;

  const [created] = await db
    .insert(foods)
    .values({
      slug,
      nameEn,
      nameMl,
      category: body.category || "lunch",
      servingUnit: (body.servingUnit || "1 serving").trim(),
      servingUnitMl: (body.servingUnitMl || "150g").trim(),
      calories: Math.max(0, Math.round(Number(body.calories) || 0)),
      proteinG: Math.max(0, Number(body.proteinG) || 0),
      carbsG: Math.max(0, Number(body.carbsG) || 0),
      fatG: Math.max(0, Number(body.fatG) || 0),
      oilLevel: body.oilLevel || "medium",
      notesMl: (body.notesMl || "Admin added item").trim(),
    })
    .returning();

  return NextResponse.json({ ok: true, food: created }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  const headerKey = request.headers.get("x-admin-key") || "";
  const expected = process.env.ADMIN_PORTAL_KEY || "";
  const authorized =
    verifyAdminToken(token) || Boolean(expected && headerKey && headerKey === expected);

  if (!authorized) {
    return NextResponse.json({ error: "Unauthorized admin" }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    id?: number;
    nameEn?: string;
    nameMl?: string;
    category?: "breakfast" | "lunch" | "dinner" | "snacks" | "curry" | "drinks" | "sadhya";
    servingUnit?: string;
    servingUnitMl?: string;
    calories?: number;
    proteinG?: number;
    carbsG?: number;
    fatG?: number;
    oilLevel?: "low" | "medium" | "high";
    notesMl?: string;
  };

  const id = Number(body.id);
  if (!id) {
    return NextResponse.json({ error: "Food id is required" }, { status: 400 });
  }

  const [existing] = await db.select().from(foods).where(eq(foods.id, id)).limit(1);
  if (!existing) {
    return NextResponse.json({ error: "Food item not found" }, { status: 404 });
  }

  const nextNameEn = (body.nameEn ?? existing.nameEn).trim() || existing.nameEn;
  const nextNameMl = (body.nameMl ?? existing.nameMl).trim() || existing.nameMl;
  const nextCategory = body.category ?? existing.category;
  const nextServing = (body.servingUnit ?? existing.servingUnit).trim() || existing.servingUnit;
  const nextServingMl = (body.servingUnitMl ?? existing.servingUnitMl).trim() || nextServing;
  const nextCalories =
    body.calories !== undefined ? Math.max(0, Math.round(Number(body.calories) || 0)) : existing.calories;
  const nextProtein =
    body.proteinG !== undefined ? Math.max(0, Number(body.proteinG) || 0) : existing.proteinG;
  const nextCarbs =
    body.carbsG !== undefined ? Math.max(0, Number(body.carbsG) || 0) : existing.carbsG;
  const nextFat =
    body.fatG !== undefined ? Math.max(0, Number(body.fatG) || 0) : existing.fatG;
  const nextOil = body.oilLevel ?? existing.oilLevel;
  const nextNotes = (body.notesMl ?? existing.notesMl).trim() || existing.notesMl;

  const [updated] = await db
    .update(foods)
    .set({
      nameEn: nextNameEn,
      nameMl: nextNameMl,
      category: nextCategory,
      servingUnit: nextServing,
      servingUnitMl: nextServingMl,
      calories: nextCalories,
      proteinG: nextProtein,
      carbsG: nextCarbs,
      fatG: nextFat,
      oilLevel: nextOil,
      notesMl: nextNotes,
    })
    .where(eq(foods.id, id))
    .returning();

  return NextResponse.json({ ok: true, food: updated });
}
