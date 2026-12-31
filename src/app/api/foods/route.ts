import { and, asc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { foods } from "@/db/schema";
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
