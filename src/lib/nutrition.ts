export const FOOD_CATEGORIES = [
  { id: "all", labelEn: "All foods", labelMl: "എല്ലാം" },
  { id: "breakfast", labelEn: "Breakfast", labelMl: "പ്രഭാതഭക്ഷണം" },
  { id: "lunch", labelEn: "Lunch", labelMl: "ഉച്ചഭക്ഷണം" },
  { id: "dinner", labelEn: "Dinner", labelMl: "അത്താഴം" },
  { id: "snacks", labelEn: "Tea & Snacks", labelMl: "ലഘുഭക്ഷണം" },
  { id: "curry", labelEn: "Curries", labelMl: "കറികൾ" },
  { id: "drinks", labelEn: "Drinks", labelMl: "പാനീയങ്ങൾ" },
  { id: "sadhya", labelEn: "Sadhya", labelMl: "സദ്യ" },
] as const;

export const MEAL_SLOTS = [
  { id: "breakfast", labelEn: "Breakfast", labelMl: "പ്രഭാതഭക്ഷണം", icon: "sunrise" },
  { id: "lunch", labelEn: "Lunch", labelMl: "ഉച്ചഭക്ഷണം", icon: "sun" },
  { id: "snacks", labelEn: "Tea & Snacks", labelMl: "ലഘുഭക്ഷണം", icon: "coffee" },
  { id: "dinner", labelEn: "Dinner", labelMl: "അത്താഴം", icon: "moon" },
] as const;

export type MealSlot = (typeof MEAL_SLOTS)[number]["id"];
export type FoodCategory = (typeof FOOD_CATEGORIES)[number]["id"];
export const OIL_ADJUSTMENTS = [-0.15, 0, 0.2] as const;
export type OilAdjustment = (typeof OIL_ADJUSTMENTS)[number];

export interface MacroValues {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

export interface DailyTotals extends MacroValues {}

export function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function calculateAdjustedMacros(
  base: MacroValues,
  multiplier: number,
  oilAdjustment: OilAdjustment,
) {
  const oilFactor = 1 + oilAdjustment;
  return {
    calories: Math.round(base.calories * multiplier * oilFactor),
    proteinG: round1(base.proteinG * multiplier),
    carbsG: round1(base.carbsG * multiplier),
    fatG: round1(base.fatG * multiplier * oilFactor),
  };
}

export function sumDailyMacros(logs: Array<MacroValues>): DailyTotals {
  return logs.reduce<DailyTotals>(
    (totals, log) => ({
      calories: totals.calories + log.calories,
      proteinG: round1(totals.proteinG + log.proteinG),
      carbsG: round1(totals.carbsG + log.carbsG),
      fatG: round1(totals.fatG + log.fatG),
    }),
    { calories: 0, proteinG: 0, carbsG: 0, fatG: 0 },
  );
}

export function getTodayDate(): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "01";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export function formatDateLabel(dateStr: string): {
  english: string;
  malayalam: string;
} {
  const [year, month, day] = dateStr.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return {
    english: new Intl.DateTimeFormat("en-IN", {
      weekday: "short",
      day: "numeric",
      month: "long",
      timeZone: "UTC",
    }).format(date),
    malayalam: new Intl.DateTimeFormat("ml-IN", {
      weekday: "long",
      day: "numeric",
      month: "long",
      timeZone: "UTC",
    }).format(date),
  };
}

export function formatPortionLabel(unit: string, multiplier: number): string {
  if (multiplier === 1) return unit;
  const formatted = Number.isInteger(multiplier) ? String(multiplier) : String(round1(multiplier));
  return `${formatted} × ${unit}`;
}

export function categoryImage(category: string): string {
  switch (category) {
    case "breakfast":
      return "/images/category-breakfast.jpg";
    case "lunch":
    case "dinner":
    case "curry":
      return "/images/category-lunch.jpg";
    case "snacks":
    case "drinks":
      return "/images/category-snacks.jpg";
    case "sadhya":
      return "/images/category-sadhya.jpg";
    default:
      return "/images/hero-kerala-table.jpg";
  }
}
