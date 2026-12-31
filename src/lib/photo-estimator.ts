import type { Food } from "@/db/schema";
import type { MealSlot } from "@/lib/nutrition";
import type { PhotoEstimateResult } from "@/lib/types";

const KEYWORDS: Record<string, string[]> = {
  "kanji-cherupayar": ["kanji", "kanjee", "congee", "payar", "കഞ്ഞി", "ചെറുപയർ"],
  "puttu-kadala": ["puttu", "pootu", "kadala", "പുട്ട്", "കടല"],
  "appam-stew": ["appam", "aapam", "stew", "അപ്പം", "സ്റ്റൂ"],
  idiyappam: ["idiyappam", "string", "hopper", "ഇടിയപ്പം"],
  pathiri: ["pathiri", "pathri", "പത്തിരി"],
  "malabar-parotta": ["parotta", "porotta", "barotta", "pratha", "പൊറോട്ട", "പരോട്ട"],
  "dosa-sambar": ["dosa", "dosai", "sambar", "ദോശ", "സാമ്പാർ"],
  "masala-dosa": ["masala", "dosa", "മസാല"],
  "idli-chutney": ["idli", "chutney", "ഇഡലി", "ചട്ണി"],
  "boiled-matta-rice": ["rice", "matta", "choru", "choru", "അരി", "ചോറ്"],
  "fish-curry": ["fish", "meen", "curry", "kulambu", "മീൻ", "കറി"],
  "fish-fry": ["fish fry", "meen porichathu", "fried fish", "വറുത്തത്"],
  "beef-roast": ["beef", "രാമ", "ബീഫ്"],
  "chicken-roast": ["chicken", "kozhi", "ചിക്കൻ", "കോഴി"],
  "pazham-pori": ["pazham", "banana fritter", "pori", "പഴം", "പൊരി"],
  parippuvada: ["vada", "parippu", "ധനിയ", "വട", "പരിപ്പ്"],
  unniyappam: ["unniyappam", "uniappam", "ഉണ്ണിയപ്പം"],
  "tea-with-sugar": ["tea", "chai", "ചായ"],
  "black-coffee": ["black coffee", "kattan", "കട്ടൻ"],
  "tender-coconut": ["coconut", "karikku", "കരിക്ക്"],
  avial: ["avial", "അവിയൽ"],
  "kootu-curry": ["kootu", "കൂട്ടു"],
  "palada-payasam": ["payasam", "palada", "പായസം"],
  "egg-roast": ["egg", "mutta", "മുട്ട"],
  "prawn-roast": ["prawn", "shrimp", "chemeen", "ചെമ്മീൻ"],
};

function getCurrentMealSlot(): MealSlot {
  const hour = Number(
    new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Kolkata",
      hour: "numeric",
      hour12: false,
    }).format(new Date()),
  );
  if (hour < 11) return "breakfast";
  if (hour < 16) return "lunch";
  if (hour < 19) return "snacks";
  return "dinner";
}

function mealSlotForCategory(category: Food["category"]): MealSlot {
  if (category === "breakfast") return "breakfast";
  if (category === "snacks" || category === "drinks") return "snacks";
  if (category === "dinner") return "dinner";
  return "lunch";
}

export function buildPhotoEstimate(
  allFoods: Food[],
  options: { fileName?: string; hint?: string; imageDataUrl?: string },
): PhotoEstimateResult {
  const text = `${options.fileName ?? ""} ${options.hint ?? ""}`.toLowerCase();
  const scores = new Map<string, number>();

  for (const [slug, keywords] of Object.entries(KEYWORDS)) {
    for (const keyword of keywords) {
      const normalized = keyword.toLowerCase();
      if (text.includes(normalized)) {
        scores.set(slug, (scores.get(slug) ?? 0) + (normalized.length >= 5 ? 3 : 2));
      }
    }
  }

  const bySlug = new Map(allFoods.map((food) => [food.slug, food]));
  const ranked = [...scores.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([slug, score]) => ({ food: bySlug.get(slug), score }))
    .filter((entry): entry is { food: Food; score: number } => Boolean(entry.food));

  const defaultSlugs = ["malabar-parotta", "puttu-kadala", "appam-stew", "fish-curry"];
  const fallbackCandidates = defaultSlugs
    .map((slug) => bySlug.get(slug))
    .filter((food): food is Food => Boolean(food));

  const matched =
    ranked[0]?.food ??
    fallbackCandidates[0] ??
    allFoods[0];

  const alternativesFoods = [
    ...ranked.slice(1).map((item) => item.food),
    ...fallbackCandidates.filter((food) => food.id !== matched?.id && !ranked.some((r) => r.food.id === food.id)),
  ].slice(0, 3);

  if (!matched) {
    throw new Error("Food catalog is empty. Run the seed script before scanning photos.");
  }

  const confidence = ranked.length > 0 ? Math.min(0.92, 0.68 + ranked[0].score * 0.05) : 0.64;

  return {
    provider: "kerala-local-stub",
    confidence,
    suggestedFoodId: matched.id,
    suggestedName: matched.nameEn,
    suggestedNameMl: matched.nameMl,
    suggestedMultiplier: matched.category === "curry" ? 1 : 1,
    suggestedMealSlot: ranked.length > 0 ? mealSlotForCategory(matched.category) : getCurrentMealSlot(),
    servingGuess: matched.servingUnit,
    alternatives: alternativesFoods.map((food, index) => ({
      foodId: food.id,
      slug: food.slug,
      nameEn: food.nameEn,
      nameMl: food.nameMl,
      servingUnit: food.servingUnit,
      calories: food.calories,
      confidence: Math.max(0.35, Number((0.52 - index * 0.1).toFixed(2))),
    })),
    explanationEn:
      ranked.length > 0
        ? `Matched "${matched.nameEn}" from your photo hint. Review the dish and portion before logging.`
        : "Photo scan is running in Gemini-ready demo mode. Review or switch the suggested Kerala dish before logging.",
    explanationMl:
      ranked.length > 0
        ? `ചിത്രത്തിലെ സൂചനയിൽ നിന്ന് "${matched.nameMl}" തിരിച്ചറിഞ്ഞു. ലോഗ് ചെയ്യുന്നതിന് മുമ്പ് അളവ് പരിശോധിക്കുക.`
        : "ഫോട്ടോ സ്കാൻ ഇപ്പോൾ ഡെമോ മോഡിലാണ്. ലോഗ് ചെയ്യുന്നതിന് മുമ്പ് വിഭവവും അളവും തിരുത്താം.",
    imageDataUrl: options.imageDataUrl,
  };
}
