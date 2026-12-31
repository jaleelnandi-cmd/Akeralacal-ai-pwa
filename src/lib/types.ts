import type { DailyGoal, Food, MealLog } from "@/db/schema";
import type { MealSlot, OilAdjustment } from "./nutrition";

export type { DailyGoal, Food, MealLog, MealSlot, OilAdjustment };

export interface FoodEstimateCandidate {
  foodId: number;
  slug: string;
  nameEn: string;
  nameMl: string;
  servingUnit: string;
  calories: number;
  confidence: number;
}

export interface PhotoEstimateResult {
  provider: "gemini-vision" | "kerala-local-stub";
  confidence: number;
  suggestedFoodId: number | null;
  suggestedName: string;
  suggestedNameMl: string;
  suggestedMultiplier: number;
  suggestedMealSlot: MealSlot;
  servingGuess: string;
  alternatives: FoodEstimateCandidate[];
  explanationEn: string;
  explanationMl: string;
  imageDataUrl?: string;
}

export interface DashboardPayload {
  date: string;
  foods: Food[];
  logs: MealLog[];
  goals: DailyGoal;
  totals: {
    calories: number;
    proteinG: number;
    carbsG: number;
    fatG: number;
  };
}

export interface CreateLogInput {
  foodId?: number | null;
  customName?: string;
  servingUnit?: string;
  servingUnitMl?: string;
  baseCalories?: number;
  baseProteinG?: number;
  baseCarbsG?: number;
  baseFatG?: number;
  multiplier: number;
  oilAdjustment: OilAdjustment;
  loggedDate: string;
  mealSlot: MealSlot;
  photoUrl?: string | null;
}
