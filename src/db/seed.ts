import "dotenv/config";
import { count, eq } from "drizzle-orm";
import { db, pool } from "./index";
import { dailyGoals, foods, mealLogs, type NewFood } from "./schema";
import { calculateAdjustedMacros, getTodayDate } from "../lib/nutrition";

export const DEMO_USER_KEY = "demo-kerala-guest";

export const KERALA_FOODS: NewFood[] = [
  {
    slug: "kanji-cherupayar",
    nameMl: "കഞ്ഞിയും ചെറുപയറും",
    nameEn: "Kanji & Cherupayar",
    category: "breakfast",
    servingUnit: "1 bowl (300 ml)",
    servingUnitMl: "1 കിണ്ണം (300 ml)",
    calories: 265,
    proteinG: 8.5,
    carbsG: 52,
    fatG: 3,
    oilLevel: "low",
    notesMl: "വെള്ളം പോലെയുള്ള കഞ്ഞിക്ക് കലോറി കുറവായിരിക്കും; ചെറുപയർ പ്രോട്ടീൻ കൂട്ടുന്നു.",
  },
  {
    slug: "puttu-kadala",
    nameMl: "പുട്ടും കടലയും",
    nameEn: "Puttu & Kadala Curry",
    category: "breakfast",
    servingUnit: "1 puttu + ½ bowl kadala",
    servingUnitMl: "1 പുട്ട് + ½ കിണ്ണം കടല",
    calories: 395,
    proteinG: 13,
    carbsG: 64,
    fatG: 9,
    oilLevel: "low",
    notesMl: "തേങ്ങയുടെ അളവ് കൂട്ടിയാൽ കൊഴുപ്പ് കൂടും; കടല കറിയിൽ എണ്ണ കുറച്ച് ഉപയോഗിക്കാം.",
  },
  {
    slug: "appam-stew",
    nameMl: "അപ്പവും സ്റ്റൂവും",
    nameEn: "Appam & Vegetable Stew",
    category: "breakfast",
    servingUnit: "2 appam + ½ bowl stew",
    servingUnitMl: "2 അപ്പം + ½ കിണ്ണം സ്റ്റൂ",
    calories: 420,
    proteinG: 9,
    carbsG: 60,
    fatG: 15,
    oilLevel: "medium",
    notesMl: "അപ്പം, തേങ്ങാപ്പാലും ശർക്കരയും ഉള്ള സ്റ്റൂ എന്നിവയിൽ കൊഴുപ്പും പഞ്ചസാരയും കൂടുതലാണ്.",
  },
  {
    slug: "idiyappam",
    nameMl: "ഇടിയപ്പം",
    nameEn: "Idiyappam (String Hoppers)",
    category: "breakfast",
    servingUnit: "2 idiyappam (120 g)",
    servingUnitMl: "2 ഇടിയപ്പം (120 g)",
    calories: 210,
    proteinG: 5,
    carbsG: 46,
    fatG: 1,
    oilLevel: "low",
    notesMl: "എണ്ണയില്ലാതെ ആവിയിൽ വേവിച്ചതാണ്; കറികളുടെ എണ്ണ വെവ്വേറെ ക്രമീകരിക്കാം.",
  },
  {
    slug: "pathiri",
    nameMl: "പത്തിരി",
    nameEn: "Kerala Pathiri",
    category: "breakfast",
    servingUnit: "2 pathiri",
    servingUnitMl: "2 പത്തിരി",
    calories: 275,
    proteinG: 7,
    carbsG: 56,
    fatG: 2,
    oilLevel: "low",
    notesMl: "അരിപ്പൊടി കൊണ്ടുള്ള പത്തിരി ഗ്ലൂറ്റൻ-ഫ്രീ ആണ്; നെയ്യ് ചേർത്താൽ കലോറി കൂടും.",
  },
  {
    slug: "malabar-parotta",
    nameMl: "മലബാർ പൊറോട്ട",
    nameEn: "Malabar Parotta",
    category: "breakfast",
    servingUnit: "1 parotta (90 g)",
    servingUnitMl: "1 പൊറോട്ട (90 g)",
    calories: 315,
    proteinG: 7,
    carbsG: 42,
    fatG: 13,
    oilLevel: "high",
    notesMl: "മൈദയും എണ്ണയും അടരുകളായി ചേർന്നതിനാൽ കലോറി കൂടുതലാണ്.",
  },
  {
    slug: "dosa-sambar",
    nameMl: "ദോശയും സാമ്പാറും",
    nameEn: "Dosa & Sambar",
    category: "breakfast",
    servingUnit: "1 medium dosa + 1 bowl sambar",
    servingUnitMl: "1 ഇടത്തരം ദോശ + 1 കിണ്ണം സാമ്പാർ",
    calories: 355,
    proteinG: 9,
    carbsG: 58,
    fatG: 9,
    oilLevel: "medium",
    notesMl: "തവയിൽ ഒഴിക്കുന്ന എണ്ണയുടെ അളവിനനുസരിച്ച് കൊഴുപ്പ് വ്യത്യാസപ്പെടും.",
  },
  {
    slug: "masala-dosa",
    nameMl: "മസാല ദോശ",
    nameEn: "Masala Dosa",
    category: "breakfast",
    servingUnit: "1 masala dosa",
    servingUnitMl: "1 മസാല ദോശ",
    calories: 480,
    proteinG: 10,
    carbsG: 65,
    fatG: 19,
    oilLevel: "high",
    notesMl: "ഉരുളക്കിഴങ്ങ് മസാല, നെയ്യ്, ചട്ണി എന്നിവയാണ് കലോറി വർദ്ധിപ്പിക്കുന്നത്.",
  },
  {
    slug: "idli-chutney",
    nameMl: "ഇഡലിയും ചട്ണിയും",
    nameEn: "Idli & Coconut Chutney",
    category: "breakfast",
    servingUnit: "2 idli + 2 tbsp chutney",
    servingUnitMl: "2 ഇഡലി + 2 ടേബിൾസ്പൂൺ ചട്ണി",
    calories: 245,
    proteinG: 7,
    carbsG: 42,
    fatG: 5,
    oilLevel: "low",
    notesMl: "ആവിയിൽ വേവിച്ച ഇഡലി ഭാരം കുറഞ്ഞ ഓപ്ഷൻ; തേങ്ങ ചട്ണി അളവ് നിയന്ത്രിക്കാം.",
  },
  {
    slug: "boiled-matta-rice",
    nameMl: "ചോറ് - മട്ട അരി",
    nameEn: "Boiled Matta Rice",
    category: "lunch",
    servingUnit: "1 cup (160 g cooked)",
    servingUnitMl: "1 കപ്പ് (160 g വേവിച്ചത്)",
    calories: 205,
    proteinG: 4,
    carbsG: 45,
    fatG: 1,
    oilLevel: "low",
    notesMl: "മട്ട അരിയിൽ നാരുകൾ കൂടുതലാണ്; നെയ്യ് ചേർക്കുന്നത് ഒഴിവാക്കിയാൽ കലോറി കുറയും.",
  },
  {
    slug: "fish-curry",
    nameMl: "മീൻ കറി",
    nameEn: "Kerala Fish Curry",
    category: "curry",
    servingUnit: "1 bowl (180 ml)",
    servingUnitMl: "1 കിണ്ണം (180 ml)",
    calories: 225,
    proteinG: 17,
    carbsG: 8,
    fatG: 13,
    oilLevel: "medium",
    notesMl: "വെളിച്ചെണ്ണയുടെ അളവ് കുറച്ചാൽ 15% വരെ കലോറി കുറയ്ക്കാം; മീൻ പ്രോട്ടീൻ നന്നായി നൽകുന്നു.",
  },
  {
    slug: "fish-fry",
    nameMl: "മീൻ വറുത്തത്",
    nameEn: "Fish Fry (Meen Porichathu)",
    category: "dinner",
    servingUnit: "1 medium piece (120 g)",
    servingUnitMl: "1 ഇടത്തരം കഷണം (120 g)",
    calories: 290,
    proteinG: 24,
    carbsG: 6,
    fatG: 18,
    oilLevel: "high",
    notesMl: "മണ്ണെണ്ണ/വെളിച്ചെണ്ണയിൽ വറുത്തതാണ്; പാൻ-ഫ്രൈ ചെയ്താൽ എണ്ണ കുറയും.",
  },
  {
    slug: "beef-roast",
    nameMl: "ബീഫ് റോസ്റ്റ്",
    nameEn: "Kerala Beef Roast",
    category: "dinner",
    servingUnit: "1 serving (150 g)",
    servingUnitMl: "1 സെർവിംഗ് (150 g)",
    calories: 415,
    proteinG: 26,
    carbsG: 8,
    fatG: 30,
    oilLevel: "high",
    notesMl: "സവാള, കുരുമുളക്, എണ്ണ എന്നിവ കൂടുതലുള്ളതിനാൽ കൊഴുപ്പ് ഉയർന്നതാണ്.",
  },
  {
    slug: "chicken-roast",
    nameMl: "ചിക്കൻ റോസ്റ്റ്",
    nameEn: "Kerala Chicken Roast",
    category: "dinner",
    servingUnit: "1 serving (150 g)",
    servingUnitMl: "1 സെർവിംഗ് (150 g)",
    calories: 355,
    proteinG: 29,
    carbsG: 6,
    fatG: 23,
    oilLevel: "medium",
    notesMl: "ചിക്കൻ പ്രോട്ടീൻ സമ്പന്നമാണ്; തോൽ നീക്കി വേവിച്ചാൽ കൊഴുപ്പ് കുറയും.",
  },
  {
    slug: "sambar",
    nameMl: "സാമ്പാർ",
    nameEn: "Kerala Sambar",
    category: "curry",
    servingUnit: "1 bowl (200 ml)",
    servingUnitMl: "1 കിണ്ണം (200 ml)",
    calories: 125,
    proteinG: 5,
    carbsG: 18,
    fatG: 4,
    oilLevel: "low",
    notesMl: "പരിപ്പ്, പച്ചക്കറികൾ, പുളി എന്നിവയുള്ള സാമ്പാർ നാരുകളാൽ സമ്പന്നമാണ്.",
  },
  {
    slug: "coconut-thoran",
    nameMl: "തേങ്ങാ തോരൻ",
    nameEn: "Coconut Thoran",
    category: "curry",
    servingUnit: "½ cup (75 g)",
    servingUnitMl: "½ കപ്പ് (75 g)",
    calories: 115,
    proteinG: 3,
    carbsG: 8,
    fatG: 8,
    oilLevel: "medium",
    notesMl: "തേങ്ങാ ചിരവിയും എണ്ണയും ചേരുന്നതിനാൽ ചെറിയ അളവിൽ കലോറി കൂടുന്നു.",
  },
  {
    slug: "pazham-pori",
    nameMl: "പഴം പൊരി",
    nameEn: "Pazham Pori (Banana Fritters)",
    category: "snacks",
    servingUnit: "2 pieces",
    servingUnitMl: "2 കഷണം",
    calories: 265,
    proteinG: 3,
    carbsG: 38,
    fatG: 11,
    oilLevel: "high",
    notesMl: "പച്ചവാഴപ്പഴം മൈദയിൽ പൊതിഞ്ഞ് എണ്ണയിൽ വറുത്തതാണ്; ഒരു കഷണം ചെറിയ ഭാഗമായി എടുക്കാം.",
  },
  {
    slug: "parippuvada",
    nameMl: "പരിപ്പ് വട",
    nameEn: "Parippuvada",
    category: "snacks",
    servingUnit: "1 vada",
    servingUnitMl: "1 വട",
    calories: 165,
    proteinG: 6,
    carbsG: 17,
    fatG: 8,
    oilLevel: "medium",
    notesMl: "പരിപ്പ് നന്നായി അരച്ച് വറുത്തതിനാൽ എണ്ണ ആഗിരണം കൂടാം.",
  },
  {
    slug: "unniyappam",
    nameMl: "ഉണ്ണിയപ്പം",
    nameEn: "Unniyappam",
    category: "snacks",
    servingUnit: "2 pieces",
    servingUnitMl: "2 ഉണ്ണിയപ്പം",
    calories: 245,
    proteinG: 4,
    carbsG: 34,
    fatG: 10,
    oilLevel: "medium",
    notesMl: "അരിപ്പൊടി, ശർക്കര, തേങ്ങ, നെയ്യ് എന്നിവയാണ് പ്രധാന ചേരുവകൾ.",
  },
  {
    slug: "tea-with-sugar",
    nameMl: "ചായ - പഞ്ചസാരയോടെ",
    nameEn: "Tea with Sugar",
    category: "drinks",
    servingUnit: "1 glass (180 ml)",
    servingUnitMl: "1 ഗ്ലാസ് (180 ml)",
    calories: 85,
    proteinG: 1,
    carbsG: 14,
    fatG: 2,
    oilLevel: "low",
    notesMl: "സാധാരണ 1 ടീസ്പൂൺ പഞ്ചസാരയാണ് കണക്കാക്കിയിട്ടുള്ളത്; പഞ്ചസാര ഇല്ലാത്ത ചായയ്ക്ക് കുറവായിരിക്കും.",
  },
  {
    slug: "black-coffee",
    nameMl: "കട്ടൻ കാപ്പി",
    nameEn: "Black Coffee (Kattan Kaapi)",
    category: "drinks",
    servingUnit: "1 small cup (100 ml)",
    servingUnitMl: "1 ചെറിയ കപ്പ് (100 ml)",
    calories: 5,
    proteinG: 0.3,
    carbsG: 1,
    fatG: 0,
    oilLevel: "low",
    notesMl: "പഞ്ചസാരയും പാലും ചേർക്കാത്ത കേരളത്തിലെ ശുദ്ധമായ കാപ്പി.",
  },
  {
    slug: "tender-coconut",
    nameMl: "കരിക്കിൻ വെള്ളം",
    nameEn: "Tender Coconut Water",
    category: "drinks",
    servingUnit: "1 tender coconut (300 ml)",
    servingUnitMl: "1 കരിക്ക് (300 ml)",
    calories: 65,
    proteinG: 1.5,
    carbsG: 13,
    fatG: 1,
    oilLevel: "low",
    notesMl: "സ്വാഭാവികമായി പൊട്ടാസ്യം അടങ്ങിയ പാനീയം; കരിക്കിന്റെ മാംസള ഭാഗം കൂടി കഴിച്ചാൽ അളവ് കൂട്ടുക.",
  },
  {
    slug: "filter-coffee",
    nameMl: "ഫിൽട്ടർ കാപ്പി",
    nameEn: "Filter Coffee with Milk",
    category: "drinks",
    servingUnit: "1 cup (150 ml)",
    servingUnitMl: "1 കപ്പ് (150 ml)",
    calories: 95,
    proteinG: 3,
    carbsG: 12,
    fatG: 4,
    oilLevel: "low",
    notesMl: "പാലും പഞ്ചസാരയും ചേർന്ന ഫിൽട്ടർ കാപ്പി; ഷുഗർ-ഫ്രീ ആക്കാൻ 1x ൽ കുറവ് ചേർക്കുക.",
  },
  {
    slug: "avial",
    nameMl: "അവിയൽ",
    nameEn: "Avial",
    category: "sadhya",
    servingUnit: "1 serving (100 g)",
    servingUnitMl: "1 സെർവിംഗ് (100 g)",
    calories: 145,
    proteinG: 3,
    carbsG: 13,
    fatG: 9,
    oilLevel: "medium",
    notesMl: "വിവിധ പച്ചക്കറികളും തേങ്ങയും ചേർന്ന സദ്യ വിഭവം; തേങ്ങാ പേസ്റ്റ് അളവ് വ്യത്യാസപ്പെടാം.",
  },
  {
    slug: "kootu-curry",
    nameMl: "കൂട്ടു കറി",
    nameEn: "Kootu Curry",
    category: "sadhya",
    servingUnit: "1 serving (100 g)",
    servingUnitMl: "1 സെർവിംഗ് (100 g)",
    calories: 195,
    proteinG: 5,
    carbsG: 13,
    fatG: 14,
    oilLevel: "medium",
    notesMl: "ചെറുപയർ, മുറിഞ്ഞ പഴം, കായ്, തേങ്ങ എന്നിവയിൽ നിന്നുള്ള സദ്യ കറി.",
  },
  {
    slug: "rasam",
    nameMl: "രസം",
    nameEn: "Kerala Rasam",
    category: "sadhya",
    servingUnit: "1 bowl (180 ml)",
    servingUnitMl: "1 കിണ്ണം (180 ml)",
    calories: 55,
    proteinG: 2,
    carbsG: 10,
    fatG: 1,
    oilLevel: "low",
    notesMl: "പുളിയും മസാലകളും ചേർന്ന ലഘുവായ സദ്യ പാനീയം.",
  },
  {
    slug: "parippu-curry",
    nameMl: "പരിപ്പ് കറി",
    nameEn: "Parippu Curry (Sadhya)",
    category: "sadhya",
    servingUnit: "1 serving (100 g)",
    servingUnitMl: "1 സെർവിംഗ് (100 g)",
    calories: 155,
    proteinG: 8,
    carbsG: 15,
    fatG: 7,
    oilLevel: "low",
    notesMl: "വേവിച്ച പരിപ്പ്, തേങ്ങാപ്പാൽ, നെയ്യ് എന്നിവ ചേർന്ന സദ്യയിലെ പ്രധാന കറി.",
  },
  {
    slug: "palada-payasam",
    nameMl: "പാലട പായസം",
    nameEn: "Palada Payasam",
    category: "sadhya",
    servingUnit: "1 small bowl (150 ml)",
    servingUnitMl: "1 ചെറിയ കിണ്ണം (150 ml)",
    calories: 220,
    proteinG: 4,
    carbsG: 35,
    fatG: 7,
    oilLevel: "medium",
    notesMl: "പാൽ, അട, ശർക്കര, നെയ്യ് എന്നിവയാൽ കലോറി കൂടുതലാണ്; ചെറിയ കിണ്ണമാണ് അളവ്.",
  },
  {
    slug: "pappadam",
    nameMl: "പപ്പടം",
    nameEn: "Pappadam",
    category: "sadhya",
    servingUnit: "1 medium pappadam",
    servingUnitMl: "1 ഇടത്തരം പപ്പടം",
    calories: 60,
    proteinG: 2,
    carbsG: 8,
    fatG: 2,
    oilLevel: "low",
    notesMl: "വറുത്തെടുത്ത പപ്പടത്തിലെ എണ്ണയുടെ അളവ് ശ്രദ്ധിക്കുക; വീട്ടിൽ ഉണ്ടാക്കുന്ന രീതിക്കനുസരിച്ച് വ്യത്യാസമുണ്ട്.",
  },
  {
    slug: "banana-chips",
    nameMl: "കേരള ബനാന ചിപ്സ്",
    nameEn: "Kerala Banana Chips",
    category: "snacks",
    servingUnit: "1 small handful (25 g)",
    servingUnitMl: "1 ചെറിയ മുഷ്ടി (25 g)",
    calories: 140,
    proteinG: 1,
    carbsG: 15,
    fatG: 8,
    oilLevel: "high",
    notesMl: "വെളിച്ചെണ്ണയിൽ വറുത്ത ചിപ്സ്; ഉപ്പിന്റെയും എണ്ണയുടെയും അളവ് ശ്രദ്ധിക്കുക.",
  },
  {
    slug: "egg-roast",
    nameMl: "മുട്ട റോസ്റ്റ്",
    nameEn: "Egg Roast (Mutta Roast)",
    category: "dinner",
    servingUnit: "1 serving (2 eggs)",
    servingUnitMl: "1 സെർവിംഗ് (2 മുട്ട)",
    calories: 320,
    proteinG: 15,
    carbsG: 7,
    fatG: 25,
    oilLevel: "medium",
    notesMl: "സവാളയും എണ്ണയും കൂടുതൽ ഉപയോഗിക്കുന്നതിനാൽ എണ്ണ ക്രമീകരണം ഉപയോഗിക്കാം.",
  },
  {
    slug: "prawn-roast",
    nameMl: "ചെമ്മീൻ റോസ്റ്റ്",
    nameEn: "Prawn Roast (Chemeen Roast)",
    category: "dinner",
    servingUnit: "1 serving (120 g)",
    servingUnitMl: "1 സെർവിംഗ് (120 g)",
    calories: 310,
    proteinG: 22,
    carbsG: 5,
    fatG: 21,
    oilLevel: "high",
    notesMl: "ചെമ്മീൻ നല്ല പ്രോട്ടീൻ സ്രോതസ്സ്; വറുത്തതിനു പകരം വേവിച്ചെടുത്താൽ കൊഴുപ്പ് കുറയും.",
  },
  {
    slug: "boli",
    nameMl: "ബോളി",
    nameEn: "Kerala Boli",
    category: "snacks",
    servingUnit: "1 boli",
    servingUnitMl: "1 ബോളി",
    calories: 215,
    proteinG: 4,
    carbsG: 28,
    fatG: 9,
    oilLevel: "medium",
    notesMl: "അരിപ്പൊടിയും ശർക്കരയും തേങ്ങയും ചേർന്ന മധുരമുള്ള ലഘുഭക്ഷണം.",
  },
  {
    slug: "kerala-veg-biriyani",
    nameMl: "കേരള വെജിറ്റബിൾ ബിരിയാണി",
    nameEn: "Kerala Vegetable Biriyani",
    category: "lunch",
    servingUnit: "1 plate",
    servingUnitMl: "1 പ്ലേറ്റ്",
    calories: 410,
    proteinG: 9,
    carbsG: 62,
    fatG: 13,
    oilLevel: "medium",
    notesMl: "ബാസ്മതി അരി, മസാല, തേങ്ങാപ്പാൽ, റൈത്ത എന്നിവയുടെ ശരാശരി മൂല്യം.",
  },
];

export async function seedDatabase(): Promise<{ foodCount: number }> {
  for (const item of KERALA_FOODS) {
    await db
      .insert(foods)
      .values(item)
      .onConflictDoUpdate({
        target: foods.slug,
        set: {
          nameMl: item.nameMl,
          nameEn: item.nameEn,
          category: item.category,
          servingUnit: item.servingUnit,
          servingUnitMl: item.servingUnitMl,
          calories: item.calories,
          proteinG: item.proteinG,
          carbsG: item.carbsG,
          fatG: item.fatG,
          oilLevel: item.oilLevel,
          notesMl: item.notesMl,
        },
      });
  }

  await db
    .insert(dailyGoals)
    .values({
      userKey: DEMO_USER_KEY,
      calorieTarget: 2000,
      proteinTargetG: 90,
      carbsTargetG: 230,
      fatTargetG: 65,
    })
    .onConflictDoNothing();

  const allFoods = await db.select().from(foods);
  const bySlug = new Map(allFoods.map((food) => [food.slug, food]));
  const [{ value: existingLogs }] = await db
    .select({ value: count() })
    .from(mealLogs)
    .where(eq(mealLogs.userKey, DEMO_USER_KEY));

  if (existingLogs === 0) {
    const today = getTodayDate();
    const samples = [
      { slug: "puttu-kadala", mealSlot: "breakfast" as const, multiplier: 1, oilAdjustment: 0 as const },
      { slug: "boiled-matta-rice", mealSlot: "lunch" as const, multiplier: 1, oilAdjustment: 0 as const },
      { slug: "fish-curry", mealSlot: "lunch" as const, multiplier: 1, oilAdjustment: -0.15 as const },
      { slug: "tea-with-sugar", mealSlot: "snacks" as const, multiplier: 1, oilAdjustment: 0 as const },
    ];

    const sampleRows = samples.flatMap((sample) => {
      const food = bySlug.get(sample.slug);
      if (!food) return [];
      const adjusted = calculateAdjustedMacros(
        { calories: food.calories, proteinG: food.proteinG, carbsG: food.carbsG, fatG: food.fatG },
        sample.multiplier,
        sample.oilAdjustment,
      );
      return [{
        userKey: DEMO_USER_KEY,
        foodId: food.id,
        customName: null,
        servingUnit: food.servingUnit,
        servingUnitMl: food.servingUnitMl,
        baseCalories: food.calories,
        baseProteinG: food.proteinG,
        baseCarbsG: food.carbsG,
        baseFatG: food.fatG,
        multiplier: sample.multiplier,
        oilAdjustment: sample.oilAdjustment,
        calculatedCalories: adjusted.calories,
        calculatedProteinG: adjusted.proteinG,
        calculatedCarbsG: adjusted.carbsG,
        calculatedFatG: adjusted.fatG,
        loggedDate: today,
        mealSlot: sample.mealSlot,
        photoUrl: null,
      }];
    });

    if (sampleRows.length > 0) {
      await db.insert(mealLogs).values(sampleRows);
    }
  }

  return { foodCount: allFoods.length };
}

let seedPromise: Promise<{ foodCount: number }> | null = null;

export async function ensureSeeded(): Promise<{ foodCount: number }> {
  if (!seedPromise) {
    seedPromise = (async () => {
      const [{ value }] = await db.select({ value: count() }).from(foods);
      if (value === 0) {
        return seedDatabase();
      }
      return { foodCount: value };
    })().catch((error) => {
      seedPromise = null;
      throw error;
    });
  }
  return seedPromise;
}

if (process.argv[1]?.endsWith("seed.ts")) {
  seedDatabase()
    .then(({ foodCount }) => {
      console.log(`Kerala Cal AI seeded successfully: ${foodCount} authentic Kerala foods.`);
    })
    .catch((error) => {
      console.error("Seed failed:", error);
      process.exitCode = 1;
    })
    .finally(async () => {
      await pool.end();
    });
}
