"use client";

import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from "react";
import { ThirtyDayBarChart, ThirtyDayClock, ThreeColorWeightChart, CalorieBarCurveChart, NutritionAreaCard, DailyNutritionBarsCard } from "./HealthClockAndChart";
import Link from "next/link";
import { calculateAgeFromDob, getBirthdayStatus } from "@/lib/birthday";

interface FoodItem {
  id: number;
  slug: string;
  nameMl: string;
  nameEn: string;
  category: string;
  servingUnit: string;
  servingUnitMl: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  oilLevel: string;
  notesMl: string;
}

interface MealLogItem {
  id: number;
  userKey: string;
  foodId: number | null;
  customName: string | null;
  servingUnit: string;
  servingUnitMl: string;
  calculatedCalories: number;
  calculatedProteinG: number;
  calculatedCarbsG: number;
  calculatedFatG: number;
  loggedDate: string;
  mealSlot: "breakfast" | "lunch" | "snacks" | "dinner";
}

interface FamilyMember {
  id: number;
  dob?: string | null;
  memberKey: string;
  name: string;
  relation: string;
  isPrimary: boolean;
  age: number | null;
  gender: "male" | "female" | "other" | null;
  heightCm: number | null;
  weightKg: number | null;
  activity: "sedentary" | "light" | "moderate" | "active" | "very_active" | null;
}

interface PhotoItem {
  name: string;
  portion: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

interface GoalsState {
  calorieTarget: number;
  proteinTargetG: number;
  carbsTargetG: number;
  fatTargetG: number;
}

interface ShowcaseTile {
  id: string;
  title: string;
  src: string;
  fallbackBg: string;
}

interface YesterdaySummary {
  eaten: number;
  target: number;
  diff: number;
}
const MEAL_CARD_THEME: Record<"breakfast" | "lunch" | "dinner" | "snacks", string> = {
  breakfast: "bg-gradient-to-b from-[#9d174d] via-[#ec4899]/80 to-[#fce7f3] border-pink-300/70 text-white",
  lunch: "bg-gradient-to-b from-[#c2410c] via-[#f97316]/80 to-[#ffedd5] border-orange-300/70 text-white",
  dinner: "bg-gradient-to-b from-[#0369a1] via-[#38bdf8]/80 to-[#e0f2fe] border-sky-300/70 text-white",
  snacks: "bg-gradient-to-b from-[#6b21a8] via-[#a855f7]/80 to-[#f3e8ff] border-purple-300/70 text-white",
};

const MEAL_SLOTS: {
  id: "breakfast" | "lunch" | "dinner" | "snacks";
  label: string;
  ml: string;
}[] = [
  { id: "breakfast", label: "Breakfast", ml: "പ്രഭാതഭക്ഷണം" },
  { id: "lunch", label: "Lunch", ml: "ഉച്ചഭക്ഷണം" },
  { id: "dinner", label: "Dinner", ml: "രാത്രിഭക്ഷണം" },
  { id: "snacks", label: "Snacks", ml: "ലഘുഭക്ഷണം / പാനീയങ്ങൾ" },
];

const ACTIVITY_MULTIPLIERS: Record<string, { label: string; factor: number }> = {
  sedentary: { label: "Desk / Sedentary", factor: 1.2 },
  light: { label: "Light / Teacher / Shop", factor: 1.375 },
  moderate: { label: "Moderate / Field Work", factor: 1.55 },
  active: { label: "Active / Daily Exercise", factor: 1.725 },
  very_active: { label: "Heavy Labor / Athlete", factor: 1.9 },
};


const QUICK_CALORIE_LIST: { keywords: string[]; kcal: number }[] = [
  { keywords: ["lime juice", "lemon juice", "naranga vellam", "fresh lime"], kcal: 90 },
  { keywords: ["egg puff", "egg puffs", "mutta puffs", "puffs"], kcal: 260 },
  { keywords: ["chicken puff", "chicken puffs"], kcal: 290 },
  { keywords: ["veg puff", "veg puffs"], kcal: 230 },
  { keywords: ["porotta", "parotta", "malabar porotta"], kcal: 280 },
  { keywords: ["dosa", "masala dosa"], kcal: 150 },
  { keywords: ["idli", "iddli"], kcal: 50 },
  { keywords: ["appam", "palappam"], kcal: 110 },
  { keywords: ["puttu"], kcal: 180 },
  { keywords: ["chapati", "chappathi", "roti"], kcal: 100 },
  { keywords: ["pazham pori", "banana fry", "ethakkappam"], kcal: 160 },
  { keywords: ["uzhunnu vada", "vada", "parippu vada"], kcal: 140 },
  { keywords: ["tea", "chaya", "milk tea"], kcal: 80 },
  { keywords: ["coffee", "kappi"], kcal: 90 },
  { keywords: ["black tea", "kattan chaya", "sulaimani"], kcal: 20 },
  { keywords: ["biryani", "biriyani", "chicken biryani"], kcal: 480 },
  { keywords: ["beef biryani", "mutton biryani"], kcal: 550 },
  { keywords: ["meals", "oonu", "sadya", "rice"], kcal: 380 },
  { keywords: ["shawarma"], kcal: 350 },
  { keywords: ["burger"], kcal: 320 },
  { keywords: ["ice cream"], kcal: 210 },
  { keywords: ["cool drink", "pepsi", "coke", "sprite", "soda", "juice"], kcal: 140 },
  { keywords: ["cake", "pastry"], kcal: 250 },
  { keywords: ["samosa"], kcal: 180 },
  { keywords: ["cutlet"], kcal: 150 },
  { keywords: ["egg", "boiled egg", "mutta"], kcal: 75 },
  { keywords: ["omelette", "omlette"], kcal: 120 },
  { keywords: ["banana", "pazham"], kcal: 100 },
];


interface WorkoutEntry {
  id: string;
  label: string;
  amount: number;
  unit: "min" | "reps";
  burned: number;
}

const WORKOUT_ACTIVITIES: { id: string; label: string; unit: "min" | "reps"; kcalPerUnit: number }[] = [
  { id: "walking", label: "Walking (നടത്തം)", unit: "min", kcalPerUnit: 4 },
  { id: "running", label: "Running / Jogging", unit: "min", kcalPerUnit: 9 },
  { id: "pushups", label: "Push-ups", unit: "reps", kcalPerUnit: 0.5 },
  { id: "squats", label: "Squats", unit: "reps", kcalPerUnit: 0.4 },
  { id: "cycling", label: "Cycling", unit: "min", kcalPerUnit: 7 },
  { id: "gym", label: "Gym / Weight Training", unit: "min", kcalPerUnit: 6 },
  { id: "yoga", label: "Yoga / Stretching", unit: "min", kcalPerUnit: 3 },
  { id: "sports", label: "Football / Badminton", unit: "min", kcalPerUnit: 8 },
];


function buildFeastPlanReply(query: string, dailyTarget: number, eatenToday: number): string[] {
  const lower = query.toLowerCase();
  const controlTarget = Math.max(1200, dailyTarget - 350);
  const recoveryTarget = Math.max(1200, dailyTarget - 400);
  const isAlreadyOver =
    eatenToday > dailyTarget ||
    lower.includes("over") ||
    lower.includes("ഓവർ") ||
    lower.includes("കൂടി") ||
    lower.includes("കഴിച്ചു") ||
    lower.includes("ഇന്നലെ");

  if (isAlreadyOver) {
    return [
      `📌 ഇന്ന്/ഇന്നലെ ഭക്ഷണം ഓവർ ആയതിനാൽ, അടുത്ത 2 ദിവസം ${recoveryTarget} kcal-ൽ നിർത്തി ബാലൻസ് ചെയ്യാം:`,
      `• ദിവസം 1 (Recovery Day): രാവിലെ ചായ/കാപ്പി (പഞ്ചസാര കുറച്ച്) + 2 ഇഡ്ഡലി അല്ലെങ്കിൽ പുഴുങ്ങിയ മുട്ട. ഉച്ചയ്ക്ക് 1 കപ്പ് ചോറ് + മീൻകറി/പച്ചക്കറി. രാത്രി കഞ്ഞി, ഓട്സ് അല്ലെങ്കിൽ ഫ്രൂട്ട്സ് മാത്രം.`,
      `• ദിവസം 2 (Normal Control): വറുത്തവയും മധുരവും ഒഴിവാക്കി ധാരാളം വെള്ളം (8–10 ഗ്ലാസ്) കുടിക്കുക.`,
      `• വ്യായാമം: 30–40 മിനിറ്റ് വേഗത്തിലുള്ള നടത്തം (Walking) കൂടി ചേർത്താൽ എക്സ്ട്രാ കലോറി വേഗം ബാലൻസ് ആകും.`,
    ];
  }

  return [
    `🎉 3-ദിവസത്തെ Function / Feast Balance Plan (Target: ${dailyTarget} kcal):`,
    `• ഇന്ന് (Pre-Function Control - ${controlTarget} kcal): അരിഭക്ഷണവും പഞ്ചസാരയും കുറയ്ക്കുക. പ്രഭാതത്തിന് 2 ഇഡ്ഡലി/മുട്ട, ഉച്ചയ്ക്ക് കുറഞ്ഞ ചോറ് + കൂടുതൽ പച്ചക്കറി, രാത്രി ലഘുവായ ഭക്ഷണം.`,
    `• നാളെ (Function Day): പോകുന്നതിന് മുൻപ് 1 ഗ്ലാസ് വെള്ളം കുടിക്കുക. ഫങ്ഷനിൽ സാലഡും കറികളും ആദ്യം എടുക്കുക; പൊറോട്ട, ബിരിയാണി, പായസം എന്നിവ ചെറിയ അളവിൽ ആസ്വദിക്കുക.`,
    `• മറ്റന്നാൾ (Recovery Day - ${recoveryTarget} kcal): ഫുൾ ലൈറ്റ് ഫുഡ് (വെള്ളം 8–10 ഗ്ലാസ് + കഞ്ഞി/ഫ്രൂട്ട്സ്) + 30 മിനിറ്റ് നടത്തം.`,
  ];
}


function getFoodSlotGroup(food: FoodItem): "breakfast" | "lunch" | "dinner" | "snacks" | "other" {
  const text = `${food.nameEn} ${food.nameMl} ${food.category}`.toLowerCase();
  if (
    /tea|chaya|coffee|kappi|juice|lime|soda|drink|shake|puff|puffs|samosa|vada|pazham pori|cutlet|cake|ice cream|snack|biscuit|bakery|banana fry/.test(
      text
    )
  ) {
    return "snacks";
  }
  if (
    /biryani|biriyani|oonu|meals|sadya|matta rice|rice|fish curry|beef|chicken curry|avial|thoran|sambar|parippu|puliyinchi|pachadi/.test(
      text
    )
  ) {
    return "lunch";
  }
  if (/chapati|chappathi|porotta|parotta|kanji|oats|roti|dosa|appam/.test(text)) {
    return "dinner";
  }
  if (/idli|iddli|dosa|appam|puttu|upma|idiyappam|pathiri|poori|bread|egg|omelette/.test(text)) {
    return "breakfast";
  }
  return "other";
}

function getSlotPriorityFoods(
  allFoods: FoodItem[],
  slot: "breakfast" | "lunch" | "dinner" | "snacks"
): { recommended: FoodItem[]; others: FoodItem[] } {
  const recommended: FoodItem[] = [];
  const others: FoodItem[] = [];
  for (const f of allFoods) {
    const grp = getFoodSlotGroup(f);
    const name = `${f.nameEn} ${f.category}`.toLowerCase();
    const isMatch =
      grp === slot ||
      (slot === "breakfast" && /idli|dosa|appam|puttu|idiyappam|upma|pathiri|egg|omelette/.test(name)) ||
      (slot === "dinner" && /chapati|porotta|dosa|appam|kanji|oats|pathiri|idiyappam/.test(name)) ||
      (slot === "lunch" && /rice|oonu|meals|biryani|sadya|fish|chicken|beef|sambar|avial|thoran/.test(name));
    if (isMatch) {
      recommended.push(f);
    } else {
      others.push(f);
    }
  }
  return { recommended, others };
}

function guessCalories(name: string): number | null {
  const lower = name.trim().toLowerCase();
  if (lower.length < 3) return null;
  for (const item of QUICK_CALORIE_LIST) {
    if (item.keywords.some((k) => lower.includes(k))) {
      return item.kcal;
    }
  }
  return null;
}


const SIDE_COMBOS = [
  { name: "Fish Fry", unit: "1 piece", kcal: 160 },
  { name: "Beef Fry", unit: "1 cup", kcal: 310 },
  { name: "Chicken Curry", unit: "1 cup", kcal: 220 },
  { name: "Kadala Curry", unit: "1 cup", kcal: 190 },
  { name: "Boiled Egg", unit: "1 egg", kcal: 75 },
  { name: "Chutney / Sambar", unit: "1 small cup", kcal: 80 },
];


const EXTRA_KERALA_FOODS: FoodItem[] = [
  { id: 9001, slug: "veg-oonu", nameEn: "Kerala Vegetable Oonu", nameMl: "വെജിറ്റബിൾ ഊണ്", category: "lunch", servingUnit: "1 plate", servingUnitMl: "1 പ്ലേറ്റ്", calories: 420, proteinG: 10, carbsG: 72, fatG: 10, oilLevel: "medium", notesMl: "" },
  { id: 9002, slug: "fish-meals", nameEn: "Fish Curry Meals (Oonu)", nameMl: "മീൻകറി ഊണ്", category: "lunch", servingUnit: "1 plate", servingUnitMl: "1 പ്ലേറ്റ്", calories: 480, proteinG: 20, carbsG: 72, fatG: 12, oilLevel: "medium", notesMl: "" },
  { id: 9003, slug: "chicken-biryani", nameEn: "Chicken Biryani", nameMl: "ചിക്കൻ ബിരിയാണി", category: "lunch", servingUnit: "1 plate", servingUnitMl: "1 പ്ലേറ്റ്", calories: 520, proteinG: 24, carbsG: 65, fatG: 18, oilLevel: "high", notesMl: "" },
  { id: 9004, slug: "beef-biryani", nameEn: "Beef Biryani", nameMl: "ബീഫ് ബിരിയാണി", category: "lunch", servingUnit: "1 plate", servingUnitMl: "1 പ്ലേറ്റ്", calories: 590, proteinG: 26, carbsG: 65, fatG: 24, oilLevel: "high", notesMl: "" },
  { id: 9005, slug: "mutton-biryani", nameEn: "Mutton Biryani", nameMl: "മട്ടൺ ബിരിയാണി", category: "lunch", servingUnit: "1 plate", servingUnitMl: "1 പ്ലേറ്റ്", calories: 620, proteinG: 25, carbsG: 65, fatG: 26, oilLevel: "high", notesMl: "" },
  { id: 9006, slug: "veg-biryani", nameEn: "Vegetable Biryani", nameMl: "വെജ് ബിരിയാണി", category: "lunch", servingUnit: "1 plate", servingUnitMl: "1 പ്ലേറ്റ്", calories: 390, proteinG: 8, carbsG: 64, fatG: 11, oilLevel: "medium", notesMl: "" },
  { id: 9007, slug: "ghee-rice", nameEn: "Ghee Rice (Neychoru)", nameMl: "നെയ്‌ച്ചോറ്", category: "lunch", servingUnit: "1 cup", servingUnitMl: "1 കപ്പ്", calories: 310, proteinG: 5, carbsG: 48, fatG: 11, oilLevel: "high", notesMl: "" },
  { id: 9008, slug: "mandi", nameEn: "Alfaham / Kuzhimandi", nameMl: "കുഴിമന്തി", category: "lunch", servingUnit: "1 plate", servingUnitMl: "1 പ്ലേറ്റ്", calories: 600, proteinG: 28, carbsG: 68, fatG: 22, oilLevel: "high", notesMl: "" },
  { id: 9009, slug: "burger", nameEn: "Burger (Chicken/Veg)", nameMl: "ബർഗർ", category: "snacks", servingUnit: "1 piece", servingUnitMl: "1 എണ്ണം", calories: 320, proteinG: 14, carbsG: 34, fatG: 14, oilLevel: "high", notesMl: "" },
  { id: 9010, slug: "pizza", nameEn: "Pizza Slice", nameMl: "പിസ്സ", category: "snacks", servingUnit: "1 slice", servingUnitMl: "1 കഷ്ണം", calories: 270, proteinG: 11, carbsG: 32, fatG: 11, oilLevel: "high", notesMl: "" },
  { id: 9011, slug: "shawarma", nameEn: "Shawarma Roll", nameMl: "ഷവർമ", category: "dinner", servingUnit: "1 roll", servingUnitMl: "1 റോൾ", calories: 350, proteinG: 18, carbsG: 36, fatG: 15, oilLevel: "high", notesMl: "" },
  { id: 9012, slug: "soft-drink-100", nameEn: "Soft Drink (Coke/Pepsi)", nameMl: "സോഫ്റ്റ് ഡ്രിങ്ക്", category: "snacks", servingUnit: "100 ml", servingUnitMl: "100 മില്ലി", calories: 42, proteinG: 0, carbsG: 10.6, fatG: 0, oilLevel: "low", notesMl: "" },
  { id: 9013, slug: "soft-drink-250", nameEn: "Soft Drink (Coke/Pepsi)", nameMl: "സോഫ്റ്റ് ഡ്രിങ്ക്", category: "snacks", servingUnit: "250 ml glass", servingUnitMl: "250 മില്ലി", calories: 105, proteinG: 0, carbsG: 26, fatG: 0, oilLevel: "low", notesMl: "" },
  { id: 9014, slug: "cream-biscuit", nameEn: "Cream Biscuit", nameMl: "ക്രീം ബിസ്ക്കറ്റ്", category: "snacks", servingUnit: "2 biscuits", servingUnitMl: "2 എണ്ണം", calories: 110, proteinG: 1, carbsG: 15, fatG: 5, oilLevel: "medium", notesMl: "" },
  { id: 9015, slug: "marie-biscuit", nameEn: "Marie / Glucose Biscuit", nameMl: "മേരി ബിസ്ക്കറ്റ്", category: "snacks", servingUnit: "2 biscuits", servingUnitMl: "2 എണ്ണം", calories: 60, proteinG: 1, carbsG: 11, fatG: 1.5, oilLevel: "low", notesMl: "" },
];


function calcDailyNutrition(weightKg: number, dailyCalories: number) {
  const w = Math.max(30, Math.min(200, weightKg || 60));
  const c = Math.max(1200, dailyCalories || 2000);
  const proteinG = Math.round(w * 0.9);
  const fatG = Math.round((c * 0.25) / 9);
  const carbsG = Math.max(100, Math.round((c - proteinG * 4 - fatG * 9) / 4));
  const waterLiters = Number((w * 0.035).toFixed(1));
  const waterGlasses = Math.max(6, Math.round((w * 35) / 250));
  return { proteinG, fatG, carbsG, waterLiters, waterGlasses };
}

function todayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function yesterdayIso(dateStr: string): string {
  const d = new Date(`${dateStr}T00:00:00`);
  d.setDate(d.getDate() - 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function DashboardClient(_props: { initialData?: unknown }) {
  const [loggedDate, setLoggedDate] = useState<string>(todayIso);
  const [foods, setFoods] = useState<FoodItem[]>([]);
  const [logs, setLogs] = useState<MealLogItem[]>([]);
  const [goals, setGoals] = useState<GoalsState>({
    calorieTarget: 2000,
    proteinTargetG: 90,
    carbsTargetG: 230,
    fatTargetG: 65,
  });

  // Auth & Family Hub state
  const [authenticated, setAuthenticated] = useState(false);
  const [accountMobile, setAccountMobile] = useState("");
  const [householdName, setHouseholdName] = useState("");
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [selectedMember, setSelectedMember] = useState<FamilyMember | null>(null);

  useEffect(() => {
    const onPopState = () => {
      if (selectedMember) {
        setSelectedMember(null);
      }
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [selectedMember]);

  useEffect(() => {
    if (selectedMember && window.history.state?.view !== "nutritrack_member_view") {
      window.history.pushState({ view: "nutritrack_member_view" }, "");
    }
  }, [selectedMember]);
  const [yesterdayMap, setYesterdayMap] = useState<Record<string, YesterdaySummary>>({});

  // Login modal
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showContactModal, setShowContactModal] = useState(false);
  const [showAboutModal, setShowAboutModal] = useState(false);
  const [loginMobile, setLoginMobile] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");

  // Add/Edit member
  const [showAddMember, setShowAddMember] = useState(false);
  const [newMemberName, setNewMemberName] = useState("");
  const [newMemberRelation, setNewMemberRelation] = useState("Family");
  const [newMemberAge, setNewMemberAge] = useState<number>(30);
  const [newMemberGender, setNewMemberGender] = useState<"male" | "female">("male");
  const [newMemberHeight, setNewMemberHeight] = useState<number>(168);
  const [newMemberWeight, setNewMemberWeight] = useState<number>(65);
  const [newMemberActivity, setNewMemberActivity] = useState<string>("moderate");

  // Active meal slot panel inside Member Page
  const [activeSlot, setActiveSlot] = useState<"breakfast" | "lunch" | "dinner" | "snacks" | null>(
    null
  );

  // Edit / Delete member modal state
  const [editingMember, setEditingMember] = useState<FamilyMember | null>(null);
  const [editName, setEditName] = useState("");
  const [editDob, setEditDob] = useState("");
  const [editAge, setEditAge] = useState("");
  const [editGender, setEditGender] = useState("male");
  const [editHeight, setEditHeight] = useState("");
  const [editWeight, setEditWeight] = useState("");
  const [savingMember, setSavingMember] = useState(false);
  const [showPrevMonthReport, setShowPrevMonthReport] = useState(false);

  const openEditMember = (m: FamilyMember, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingMember(m);
    setEditName(m.name || "");
    setEditDob(m.dob || "");
    setEditAge(m.age != null ? String(m.age) : "");
    setEditGender(m.gender || "male");
    setEditHeight(m.heightCm != null ? String(m.heightCm) : "");
    setEditWeight(m.weightKg != null ? String(m.weightKg) : "");
  };

  const handleSaveMemberEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMember) return;
    setSavingMember(true);
    try {
      const res = await fetch("/api/admin/members", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingMember.id,
          name: editName,
          dob: editDob || undefined,
          age: !editDob && editAge ? Number(editAge) : undefined,
          gender: editGender,
          heightCm: editHeight ? Number(editHeight) : undefined,
          weightKg: editWeight ? Number(editWeight) : undefined,
        }),
      });
      if (res.ok) {
        setEditingMember(null);
        window.location.reload();
      } else {
        alert("Failed to update member");
      }
    } finally {
      setSavingMember(false);
    }
  };

  const handleDeleteMember = async (m: FamilyMember, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm(`Delete "${m.name}"?`)) return;
    const res = await fetch(`/api/admin/members?id=${m.id}`, { method: "DELETE" });
    if (res.ok) {
      window.location.reload();
    } else {
      alert("Failed to delete member");
    }
  };
  const [selectedFoodId, setSelectedFoodId] = useState<number>(0);
  const [customFoodName, setCustomFoodName] = useState("");
  const [customFoodCalories, setCustomFoodCalories] = useState("");
  const [customBaseKcal, setCustomBaseKcal] = useState<number>(0);
  const [foodSource, setFoodSource] = useState<"home" | "hotel">("home");
  const [estimatingAi, setEstimatingAi] = useState<boolean>(false);
  const [aiMacros, setAiMacros] = useState<{ proteinG: number; carbsG: number; fatG: number } | null>(null);
  const [recentFoods, setRecentFoods] = useState<
    { name: string; mealSlot: string; calories: number; proteinG: number; carbsG: number; fatG: number; source: "home" | "hotel"; count: number }[]
  >([]);
  const [multiplier, setMultiplier] = useState<number>(1);
  const [savingLog, setSavingLog] = useState(false);
  const [showWeightReminder, setShowWeightReminder] = useState(false);
  const [reminderWeight, setReminderWeight] = useState("");
  const [reminderHeight, setReminderHeight] = useState("");
  const [needsHeightUpdate, setNeedsHeightUpdate] = useState(false);
  const [healthCondition, setHealthCondition] = useState<string>("none");
  const [sugarControl, setSugarControl] = useState<string>("6months");
  const [scanLoading, setScanLoading] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [savedDoctorNote, setSavedDoctorNote] = useState<{
    detectedCondition?: string;
    waterLimitLiters?: number | null;
    restrictions?: string[];
    nextVisit?: string | null;
    testsMentioned?: string[];
    summaryMl?: string;
  } | null>(null);

  useEffect(() => {
    if (!selectedMember?.memberKey) {
      setSavedDoctorNote(null);
      return;
    }
    try {
      const raw = localStorage.getItem(`nutritrack_doctor_note_${selectedMember.memberKey}`);
      setSavedDoctorNote(raw ? JSON.parse(raw) : null);
    } catch {
      setSavedDoctorNote(null);
    }
  }, [selectedMember?.memberKey]);

  const [scanResult, setScanResult] = useState<{
    detectedCondition?: string;
    waterLimitLiters?: number | null;
    restrictions?: string[];
    nextVisit?: string | null;
    testsMentioned?: string[];
    summaryMl?: string;
  } | null>(null);

  async function handleScanDoctorNote(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setScanLoading(true);
    setScanError(null);
    setScanResult(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/parse-medical-summary", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        setScanError(data?.error || "Could not read doctor note. Please try a clearer photo.");
      } else {
        setScanResult(data.result);
      }
    } catch {
      setScanError("Network error while scanning doctor note.");
    } finally {
      setScanLoading(false);
      e.target.value = "";
    }
  }
  const [lastSavedWeight, setLastSavedWeight] = useState<number | null>(null);
  const [showSuggestionModal, setShowSuggestionModal] = useState(false);
  const [editingLogId, setEditingLogId] = useState<number | null>(null);

  // Guest home calculators
  const [age, setAge] = useState<number>(32);
  const [gender, setGender] = useState<"male" | "female">("male");
  const [heightCm, setHeightCm] = useState<number>(170);
  const [weightKg, setWeightKg] = useState<number>(68);
  const [activity, setActivity] = useState<string>("moderate");
  const [checkedHeight, setCheckedHeight] = useState<number>(170);
  const [checkedGender, setCheckedGender] = useState<"male" | "female">("male");
  const [showCalorieResult, setShowCalorieResult] = useState<boolean>(true);

  // Photo scan -> item-by-item breakdown
  const [photoItems, setPhotoItems] = useState<PhotoItem[]>([]);
  const [photoSummary, setPhotoSummary] = useState<string>("");
  const [scanningPhoto, setScanningPhoto] = useState(false);

  // 5 new compact features (client-side lightweight storage)
  const [waterGlasses, setWaterGlasses] = useState<number>(0);
  const [listeningVoice, setListeningVoice] = useState<boolean>(false);
  const [weightLogInput, setWeightLogInput] = useState<string>("");
  const [weightHistory, setWeightHistory] = useState<{ date: string; kg: number }[]>([]);
  const [reminderEnabled, setReminderEnabled] = useState<boolean>(false);
  const [workouts, setWorkouts] = useState<WorkoutEntry[]>([]);
  const [showWorkoutPanel, setShowWorkoutPanel] = useState<boolean>(false);
  const [selectedWorkoutId, setSelectedWorkoutId] = useState<string>("walking");
  const [workoutAmount, setWorkoutAmount] = useState<string>("30");
  const [showFeastPlanner, setShowFeastPlanner] = useState<boolean>(false);
  const [feastQuestion, setFeastQuestion] = useState<string>("");
  const [feastReply, setFeastReply] = useState<string[]>([]);
  const [listeningFeast, setListeningFeast] = useState<boolean>(false);

  const activeMemberKey = selectedMember?.memberKey ?? "guest";

  const tdeeResult = useMemo(() => {
    const baseBmr =
      gender === "male"
        ? 10 * weightKg + 6.25 * heightCm - 5 * age + 5
        : 10 * weightKg + 6.25 * heightCm - 5 * age - 161;
    const factor = ACTIVITY_MULTIPLIERS[activity]?.factor ?? 1.55;
    const maintenance = Math.max(1200, Math.round(baseBmr * factor));
    return {
      under: Math.round(maintenance * 0.85),
      normal: maintenance,
      over: Math.round(maintenance * 1.15),
    };
  }, [age, gender, heightCm, weightKg, activity]);

  const idealWeight = useMemo(() => {
    const hMeters = Math.max(1.2, checkedHeight / 100);
    const lowBmi = checkedGender === "female" ? 18.5 : 19.0;
    const highBmi = checkedGender === "female" ? 24.0 : 24.9;
    return {
      under: Math.round(lowBmi * hMeters * hMeters),
      normalMin: Math.round(lowBmi * hMeters * hMeters),
      normalMax: Math.round(highBmi * hMeters * hMeters),
      over: Math.round(highBmi * hMeters * hMeters),
    };
  }, [checkedHeight, checkedGender]);

  const totals = useMemo(() => {
    return logs.reduce(
      (acc, item) => ({
        calories: acc.calories + item.calculatedCalories,
        protein: acc.protein + item.calculatedProteinG,
        carbs: acc.carbs + item.calculatedCarbsG,
        fat: acc.fat + item.calculatedFatG,
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 }
    );
  }, [logs]);

  const burnedCalories = useMemo(
    () => workouts.reduce((sum, w) => sum + w.burned, 0),
    [workouts]
  );
  const balanceCalories = goals.calorieTarget - totals.calories + burnedCalories;

  const logsBySlot = useMemo(() => {
    const grouped: Record<"breakfast" | "lunch" | "dinner" | "snacks", MealLogItem[]> = {
      breakfast: [],
      lunch: [],
      dinner: [],
      snacks: [],
    };
    for (const l of logs) {
      grouped[l.mealSlot].push(l);
    }
    return grouped;
  }, [logs]);

  async function loadYesterdaySummaries(list: FamilyMember[], currentDate: string) {
    const yDate = yesterdayIso(currentDate);
    const entries = await Promise.all(
      list.map(async (m) => {
        const [logsRes, goalsRes] = await Promise.all([
          fetch(`/api/logs?userKey=${encodeURIComponent(m.memberKey)}&date=${encodeURIComponent(yDate)}`, {
            cache: "no-store",
          }),
          fetch(`/api/goals?userKey=${encodeURIComponent(m.memberKey)}`, { cache: "no-store" }),
        ]);
        let eaten = 0;
        let target = 2000;
        if (logsRes.ok) {
          const ld = (await logsRes.json()) as { logs?: MealLogItem[] } | MealLogItem[];
          const arr = Array.isArray(ld) ? ld : ld.logs ?? [];
          eaten = arr.reduce((sum, item) => sum + (item.calculatedCalories || 0), 0);
        }
        if (goalsRes.ok) {
          const gd = (await goalsRes.json()) as Partial<GoalsState>;
          if (gd.calorieTarget) target = gd.calorieTarget;
        }
        return [m.memberKey, { eaten, target, diff: eaten - target }] as const;
      })
    );
    const map: Record<string, YesterdaySummary> = {};
    for (const [k, v] of entries) {
      map[k] = v;
    }
    setYesterdayMap(map);
  }

  async function loadSessionAndMembers() {
    const res = await fetch("/api/auth/login", { cache: "no-store" });
    if (!res.ok) return;
    const data = (await res.json()) as {
      authenticated?: boolean;
      account?: { mobile: string; householdName: string };
      members?: FamilyMember[];
    };
    if (data.authenticated && data.account) {
      setAuthenticated(true);
      setAccountMobile(data.account.mobile);
      setHouseholdName(data.account.householdName || "Family Account");
      const list = data.members ?? [];
      setMembers(list);
      void loadYesterdaySummaries(list, loggedDate);
    } else {
      setAuthenticated(false);
      setMembers([]);
      setSelectedMember(null);
    }
  }

  async function loadFoods() {
    const res = await fetch("/api/foods", { cache: "no-store" });
    if (!res.ok) return;
    const data = (await res.json()) as { foods?: FoodItem[] } | FoodItem[];
    const apiList = Array.isArray(data) ? data : data.foods ?? [];
    const existingNames = new Set(apiList.map((f) => f.nameEn.toLowerCase()));
    const extras = EXTRA_KERALA_FOODS.filter((f) => !existingNames.has(f.nameEn.toLowerCase()));
    const list = [...apiList, ...extras];
    setFoods(list);
    if (list[0] && selectedFoodId === 0) setSelectedFoodId(list[0].id);
  }

  useEffect(() => {
    const key = selectedMember?.memberKey;
    if (!key) return;
    const storageKey = `nutritrack_recent_${key}`;
    try {
      const cached = localStorage.getItem(storageKey);
      if (cached) setRecentFoods(JSON.parse(cached));
    } catch {}
    fetch(`/api/recent-foods?userKey=${encodeURIComponent(key)}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && Array.isArray(d.items) && d.items.length > 0) {
          setRecentFoods(d.items);
          try {
            localStorage.setItem(storageKey, JSON.stringify(d.items));
          } catch {}
        }
      })
      .catch(() => {});
  }, [selectedMember?.memberKey, logs.length]);

  async function loadLogsAndGoals(memberKey: string, dateStr: string) {
    const [logsRes, goalsRes] = await Promise.all([
      fetch(`/api/logs?userKey=${encodeURIComponent(memberKey)}&date=${encodeURIComponent(dateStr)}`, {
        cache: "no-store",
      }),
      fetch(`/api/goals?userKey=${encodeURIComponent(memberKey)}`, { cache: "no-store" }),
    ]);

    if (logsRes.ok) {
      const logsData = (await logsRes.json()) as { logs?: MealLogItem[] } | MealLogItem[];
      setLogs(Array.isArray(logsData) ? logsData : logsData.logs ?? []);
    }
    if (goalsRes.ok) {
      const g = (await goalsRes.json()) as Partial<GoalsState>;
      if (g.calorieTarget) {
        setGoals({
          calorieTarget: g.calorieTarget,
          proteinTargetG: g.proteinTargetG ?? 90,
          carbsTargetG: g.carbsTargetG ?? 230,
          fatTargetG: g.fatTargetG ?? 65,
        });
      }
    }
  }

  useEffect(() => {
    void loadFoods();
    void loadSessionAndMembers();
  }, []);

  useEffect(() => {
    if (authenticated && members.length > 0) {
      void loadYesterdaySummaries(members, loggedDate);
    }
  }, [loggedDate, authenticated, members.length]);


  function waterStorageKey(memberKey: string, dateStr: string) {
    return `kerala_cal_water_${memberKey}_${dateStr}`;
  }
  function workoutStorageKey(memberKey: string, dateStr: string) {
    return `kerala_cal_workout_${memberKey}_${dateStr}`;
  }
  function handleAddWorkout() {
    if (!selectedMember) return;
    const act = WORKOUT_ACTIVITIES.find((a) => a.id === selectedWorkoutId);
    const amt = Number(workoutAmount);
    if (!act || !amt || amt <= 0) return;
    const burned = Math.max(1, Math.round(amt * act.kcalPerUnit));
    const entry: WorkoutEntry = {
      id: `${Date.now()}`,
      label: act.label,
      amount: amt,
      unit: act.unit,
      burned,
    };
    const next = [...workouts, entry];
    setWorkouts(next);
    try {
      localStorage.setItem(workoutStorageKey(selectedMember.memberKey, loggedDate), JSON.stringify(next));
    } catch {}
  }
  function handleDeleteWorkout(id: string) {
    if (!selectedMember) return;
    const next = workouts.filter((w) => w.id !== id);
    setWorkouts(next);
    try {
      localStorage.setItem(workoutStorageKey(selectedMember.memberKey, loggedDate), JSON.stringify(next));
    } catch {}
  }
  function weightStorageKey(memberKey: string) {
    return `kerala_cal_weights_${memberKey}`;
  }

  function updateWater(delta: number) {
    if (!selectedMember) return;
    setWaterGlasses((prev) => {
      const next = Math.max(0, Math.min(20, prev + delta));
      try {
        localStorage.setItem(waterStorageKey(selectedMember.memberKey, loggedDate), String(next));
      } catch {}
      return next;
    });
  }

  function handleSaveWeightLog() {
    if (!selectedMember) return;
    const kg = Number(weightLogInput);
    if (!kg || kg < 20 || kg > 250) return;
    const entry = { date: loggedDate, kg };
    const next = [entry, ...weightHistory.filter((w) => w.date !== loggedDate)].slice(0, 12);
    setWeightHistory(next);
    setWeightLogInput("");
    try {
      localStorage.setItem(weightStorageKey(selectedMember.memberKey), JSON.stringify(next));
    } catch {}
  }

  function handleVoiceInput(lang: "ml-IN" | "en-IN") {
    const w = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: { [i: number]: { [j: number]: { transcript: string } } } }) => void;
        onend: () => void;
        onerror: () => void;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: { [i: number]: { [j: number]: { transcript: string } } } }) => void;
        onend: () => void;
        onerror: () => void;
        start: () => void;
      };
    };
    const Rec = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Rec) {
      alert("Voice input is not supported in this browser. Please use Chrome.");
      return;
    }
    const recognition = new Rec();
    recognition.lang = lang;
    recognition.interimResults = false;
    setListeningVoice(true);
    recognition.onresult = async (event) => {
      const text = event.results[0]?.[0]?.transcript || "";
      if (!text) return;
      setCustomFoodName(text);
      setAiMacros(null);
      const guessed = guessCalories(text);
      if (guessed !== null) {
        const adj = foodSource === "hotel" ? Math.round(guessed * 1.2) : guessed;
        setCustomBaseKcal(guessed);
        setCustomFoodCalories(String(adj));
        return;
      }
      setEstimatingAi(true);
      try {
        const res = await fetch("/api/estimate-food-text", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text, source: foodSource }),
        });
        if (res.ok) {
          const data = await res.json();
          const kcal = Number(data.calories) || 150;
          setCustomBaseKcal(foodSource === "hotel" ? Math.round(kcal / 1.2) : kcal);
          setCustomFoodCalories(String(kcal));
          setAiMacros({
            proteinG: Number(data.proteinG) || Math.round((kcal * 0.15) / 4),
            carbsG: Number(data.carbsG) || Math.round((kcal * 0.55) / 4),
            fatG: Number(data.fatG) || Math.round((kcal * 0.30) / 9),
          });
        } else {
          setCustomBaseKcal(150);
          setCustomFoodCalories(String(foodSource === "hotel" ? 180 : 150));
        }
      } catch {
        setCustomBaseKcal(150);
        setCustomFoodCalories(String(foodSource === "hotel" ? 180 : 150));
      } finally {
        setEstimatingAi(false);
      }
    };
    recognition.onend = () => setListeningVoice(false);
    recognition.onerror = () => setListeningVoice(false);
    recognition.start();
  }

  
  function handleFeastVoice(lang: "ml-IN" | "en-IN") {
    const w = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: { [i: number]: { [j: number]: { transcript: string } } } }) => void;
        onend: () => void;
        onerror: () => void;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: { [i: number]: { [j: number]: { transcript: string } } } }) => void;
        onend: () => void;
        onerror: () => void;
        start: () => void;
      };
    };
    const Rec = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Rec) {
      alert("Voice input is not supported in this browser. Please use Chrome.");
      return;
    }
    const recognition = new Rec();
    recognition.lang = lang;
    recognition.interimResults = false;
    setListeningFeast(true);
    recognition.onresult = (event) => {
      const text = event.results[0]?.[0]?.transcript || "";
      if (text) {
        setFeastQuestion(text);
        setFeastReply(buildFeastPlanReply(text, goals.calorieTarget, totals.calories));
      }
    };
    recognition.onend = () => setListeningFeast(false);
    recognition.onerror = () => setListeningFeast(false);
    recognition.start();
  }

  async function toggleReminder() {
    if (typeof window === "undefined" || !("Notification" in window)) {
      alert("Notifications are not supported on this device.");
      return;
    }
    if (!reminderEnabled) {
      const perm = await Notification.requestPermission();
      if (perm === "granted") {
        setReminderEnabled(true);
        try {
          localStorage.setItem("kerala_cal_reminder_on", "1");
        } catch {}
        new Notification("NutriTrack Reminder", {
          body: "Daily 9 PM dinner reminder is now active!",
        });
      }
    } else {
      setReminderEnabled(false);
      try {
        localStorage.removeItem("kerala_cal_reminder_on");
      } catch {}
    }
  }

  function handleWhatsAppShare() {
    if (!selectedMember) return;
    const text = [
      `*NutriTrack — ${selectedMember.name}*`,
      `Date: ${loggedDate}`,
      `Target: ${goals.calorieTarget} kcal`,
      `Eaten: ${totals.calories} kcal`,
      `Burned: ${burnedCalories} kcal`,
      `Balance: ${balanceCalories} kcal`,
      `Water: ${waterGlasses} / 8 glasses`,
    ].join("\n");
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
  }

  useEffect(() => {
    try {
      setReminderEnabled(localStorage.getItem("kerala_cal_reminder_on") === "1");
    } catch {}
  }, []);

  useEffect(() => {
    if (selectedMember) {
      void loadLogsAndGoals(selectedMember.memberKey, loggedDate);
      try {
        const w = Number(localStorage.getItem(waterStorageKey(selectedMember.memberKey, loggedDate)) || "0");
        setWaterGlasses(Number.isFinite(w) ? w : 0);
        const rawWeights = localStorage.getItem(weightStorageKey(selectedMember.memberKey));
        setWeightHistory(rawWeights ? (JSON.parse(rawWeights) as { date: string; kg: number }[]) : []);
      } catch {
        setWaterGlasses(0);
        setWeightHistory([]);
      }
    }
  }, [selectedMember, loggedDate]);

  async function handleLoginSubmit(e: FormEvent) {
    e.preventDefault();
    setLoginError("");
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mobile: loginMobile, password: loginPassword }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      error?: string;
      account?: { mobile: string; householdName: string };
      members?: FamilyMember[];
    };
    if (!res.ok || !data.account) {
      setLoginError(data.error || "Login failed");
      return;
    }
    setAuthenticated(true);
    setAccountMobile(data.account.mobile);
    setHouseholdName(data.account.householdName || "Family Account");
    const list = data.members ?? [];
    setMembers(list);
    setSelectedMember(null);
    setShowLoginModal(false);
    setLoginPassword("");
    void loadYesterdaySummaries(list, loggedDate);
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setAuthenticated(false);
    setMembers([]);
    setSelectedMember(null);
    setActiveSlot(null);
  }

  async function handleOpenMember(member: FamilyMember) {
    setSelectedMember(member);
    setActiveSlot(null);
    setPhotoItems([]);
    setPhotoSummary("");
    document.cookie = `kerala_cal_member=${encodeURIComponent(member.memberKey)}; path=/; max-age=2592000`;
    await fetch("/api/auth/members", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "select-member", memberId: member.id }),
    });
  }

  async function handleAddMember(e: FormEvent) {
    e.preventDefault();
    if (!newMemberName.trim()) return;
    const res = await fetch("/api/auth/members", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "add-member",
        name: newMemberName.trim(),
        relation: newMemberRelation.trim() || "Family",
        age: newMemberAge,
        gender: newMemberGender,
        heightCm: newMemberHeight,
        weightKg: newMemberWeight,
        activity: newMemberActivity,
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as { members?: FamilyMember[] };
      const list = data.members ?? [];
      setMembers(list);
      setNewMemberName("");
      setShowAddMember(false);
      void loadYesterdaySummaries(list, loggedDate);
    }
  }

  async function handleAddFoodLog(e: FormEvent) {
    e.preventDefault();
    if (!selectedMember || !activeSlot) return;
    setSavingLog(true);
    if (editingLogId !== null) {
      await fetch(`/api/logs/${editingLogId}`, { method: "DELETE" });
      setEditingLogId(null);
    }
    try {
      if (customFoodName.trim() && Number(customFoodCalories) > 0) {
        const res = await fetch("/api/logs", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userKey: selectedMember.memberKey,
            customName: customFoodName.trim(),
            servingUnit: "1 serving",
            servingUnitMl: "1 സെർവിംഗ്",
            baseCalories: Number(customFoodCalories),
            baseProteinG: aiMacros ? aiMacros.proteinG : Math.round((Number(customFoodCalories) * 0.15) / 4),
            baseCarbsG: aiMacros ? aiMacros.carbsG : Math.round((Number(customFoodCalories) * 0.55) / 4),
            baseFatG: aiMacros ? aiMacros.fatG : Math.round((Number(customFoodCalories) * 0.30) / 9),
            multiplier: 1,
            oilAdjustment: 0,
            loggedDate,
            mealSlot: activeSlot,
          }),
        });
        if (res.ok) {
          setCustomFoodName("");
          setCustomFoodCalories("");
          setAiMacros(null);
          await loadLogsAndGoals(selectedMember.memberKey, loggedDate);
        }
      } else {
        const food = foods.find((f) => f.id === selectedFoodId) ?? foods[0];
        if (!food) return;
        const isExtraLocal = food.id >= 9000;
        const res = await fetch("/api/logs", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            isExtraLocal
              ? {
                  userKey: selectedMember.memberKey,
                  customName: food.nameEn,
                  servingUnit: food.servingUnit,
                  servingUnitMl: food.servingUnitMl,
                  baseCalories: food.calories,
                  baseProteinG: food.proteinG,
                  baseCarbsG: food.carbsG,
                  baseFatG: food.fatG,
                  multiplier,
                  oilAdjustment: 0,
                  loggedDate,
                  mealSlot: activeSlot,
                }
              : {
                  userKey: selectedMember.memberKey,
                  foodId: food.id,
                  loggedDate,
                  mealSlot: activeSlot,
                  multiplier,
                  oilAdjustment: 0,
                }
          ),
        });
        if (res.ok) {
          await loadLogsAndGoals(selectedMember.memberKey, loggedDate);
        } else {
          const err = await res.json().catch(() => ({}));
          alert(err.error || "Could not save meal log.");
        }
      }
    } finally {
      setSavingLog(false);
    }
  }

  async function handlePhotoChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !selectedMember || !activeSlot) return;
    setScanningPhoto(true);
    setPhotoItems([]);
    setPhotoSummary("");
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const res = await fetch("/api/estimate-photo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64: base64, mimeType: file.type || "image/jpeg" }),
      });
      if (res.ok) {
        const data = (await res.json()) as { items?: PhotoItem[]; summary?: string };
        setPhotoItems(data.items ?? []);
        setPhotoSummary(data.summary ?? "Meal breakdown");
      }
    } finally {
      setScanningPhoto(false);
    }
  }

  async function handleLogPhotoItem(item: PhotoItem) {
    if (!selectedMember || !activeSlot) return;
    const res = await fetch("/api/logs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userKey: selectedMember.memberKey,
        customName: `${item.name} (${item.portion})`,
        servingUnit: item.portion,
        servingUnitMl: item.portion,
        baseCalories: item.calories,
        baseProteinG: item.proteinG,
        baseCarbsG: item.carbsG,
        baseFatG: item.fatG,
        multiplier: 1,
        oilAdjustment: 0,
        loggedDate,
        mealSlot: activeSlot,
      }),
    });
    if (res.ok) {
      await loadLogsAndGoals(selectedMember.memberKey, loggedDate);
    }
  }

  
  function getLogDisplayName(log: MealLogItem): string {
    if (log.customName) return log.customName;
    const found = foods.find((f) => f.id === log.foodId);
    return found ? found.nameEn : `Food #${log.foodId ?? ""}`;
  }

  function handleStartEditLog(log: MealLogItem) {
    setEditingLogId(log.id);
    if (log.foodId && !log.customName) {
      setSelectedFoodId(log.foodId);
      setCustomFoodName("");
      setCustomFoodCalories("");
    } else {
      setCustomFoodName(log.customName || getLogDisplayName(log));
      setCustomBaseKcal(log.calculatedCalories);
      setCustomFoodCalories(String(log.calculatedCalories));
    }
  }

  
  async function handleAddQuickCombo(combo: { name: string; unit: string; kcal: number }) {
    if (!selectedMember || !activeSlot) return;
    setSavingLog(true);
    try {
      const res = await fetch("/api/logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userKey: selectedMember.memberKey,
          customName: combo.name,
          servingUnit: combo.unit,
          servingUnitMl: combo.unit,
          baseCalories: combo.kcal,
          baseProteinG: 0,
          baseCarbsG: 0,
          baseFatG: 0,
          multiplier: 1,
          oilAdjustment: 0,
          loggedDate,
          mealSlot: activeSlot,
        }),
      });
      if (res.ok) {
        await loadLogsAndGoals(selectedMember.memberKey, loggedDate);
      }
    } finally {
      setSavingLog(false);
    }
  }

  
  useEffect(() => {
    if (!selectedMember) return;
    try {
      const tsKey = `nutritrack_weight_ts_${selectedMember.memberKey}`;
      const valKey = `nutritrack_weight_val_${selectedMember.memberKey}`;
      const prevKey = `nutritrack_weight_prev_${selectedMember.memberKey}`;
      const lastTs = Number(localStorage.getItem(tsKey) || "0");
      const savedVal = Number(localStorage.getItem(valKey) || "0");
      if (savedVal > 0) setLastSavedWeight(savedVal);
      else if (localStorage.getItem(prevKey)) setLastSavedWeight(Number(localStorage.getItem(prevKey)));

      const isChildOrTeen = (Number(age) || 30) < 20;
      const hTsKey = `nutritrack_height_ts_${selectedMember.memberKey}`;
      const lastHTs = Number(localStorage.getItem(hTsKey) || "0");
      const heightDaysPassed = lastHTs ? (Date.now() - lastHTs) / (1000 * 60 * 60 * 24) : 999;
      const shouldAskHeight = isChildOrTeen && heightDaysPassed >= 180;
      setNeedsHeightUpdate(shouldAskHeight);
      const savedHealth = localStorage.getItem(`nutritrack_health_${selectedMember.memberKey}`) || "none";
      setHealthCondition(savedHealth);
      const savedSugarCtrl = localStorage.getItem(`nutritrack_sugar_ctrl_${selectedMember.memberKey}`) || "6months";
      fetch(`/api/family/health?memberKey=${encodeURIComponent(selectedMember.memberKey)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (!d) return;
          if (d.healthCondition) {
            setHealthCondition(d.healthCondition);
            localStorage.setItem(`nutritrack_health_${selectedMember.memberKey}`, d.healthCondition);
          }
          if (d.sugarControl) {
            setSugarControl(d.sugarControl);
            localStorage.setItem(`nutritrack_sugar_ctrl_${selectedMember.memberKey}`, d.sugarControl);
          }
          if (d.weightKg) setWeightKg(d.weightKg);
          if (d.heightCm) setHeightCm(d.heightCm);
        })
        .catch(() => {});
      setSugarControl(savedSugarCtrl);

      const daysPassed = lastTs ? (Date.now() - lastTs) / (1000 * 60 * 60 * 24) : 999;
      if (daysPassed >= 7 || shouldAskHeight) {
        setReminderWeight(String(weightKg || savedVal || 60));
        setReminderHeight(String(heightCm || 165));
        (() => {
      try {
        const key = "nt_last_weight_checkin_" + (selectedMember?.id || "global");
        const last = Number(localStorage.getItem(key) || "0");
        const isSpecialCare = healthCondition && healthCondition !== "none";
        const thirtyDays = (isSpecialCare ? 7 : 30) * 24 * 60 * 60 * 1000;
        if (!last || Date.now() - last >= thirtyDays) {
          setShowWeightReminder(true);
        }
      } catch {
        setShowWeightReminder(true);
      }
    })();
      }
    } catch {
      // ignore storage errors
    }
  }, [selectedMember?.memberKey]);

  function handleSaveReminderWeight() {
    if (!selectedMember) return;
    const newW = Number(reminderWeight);
    if (!newW || newW < 20 || newW > 200) return;
    try {
      const tsKey = `nutritrack_weight_ts_${selectedMember.memberKey}`;
      const valKey = `nutritrack_weight_val_${selectedMember.memberKey}`;
      const prevKey = `nutritrack_weight_prev_${selectedMember.memberKey}`;
      const oldW = Number(localStorage.getItem(valKey) || weightKg || 0);
      if (oldW > 0 && oldW !== newW) {
        localStorage.setItem(prevKey, String(oldW));
        setLastSavedWeight(oldW);
      }
      localStorage.setItem(valKey, String(newW));
      localStorage.setItem(tsKey, String(Date.now()));
    } catch {
      // ignore
    }
    setWeightKg(newW);
    if ((Number(age) || 30) < 20 && reminderHeight) {
      const newH = Number(reminderHeight);
      if (newH >= 60 && newH <= 220) {
        setHeightCm(newH);
        try {
          localStorage.setItem(`nutritrack_height_ts_${selectedMember.memberKey}`, String(Date.now()));
        } catch {
          // ignore
        }
      }
    }
    (() => {
      try {
        const key = "nt_last_weight_checkin_" + (selectedMember?.id || "global");
        localStorage.setItem(key, String(Date.now()));
      } catch {}
      setShowWeightReminder(false);
    })();
  }

  function getGentleSuggestion(): { title: string; message: string; tip: string } {
    const curW = Number(weightKg) || 60;
    const prevW = lastSavedWeight;
    const diff = prevW && prevW > 0 ? Number((curW - prevW).toFixed(1)) : 0;
    const eaten = logs.reduce((acc, l) => acc + (l.calculatedCalories || 0), 0);
    const doctorDisclaimer =
      "\n\n(കുറിപ്പ്: NutriTrack ഒരു ഡോക്ടറല്ല, ഇതൊരു ഭക്ഷണ ട്രാക്കിംഗ് ടൂൾ മാത്രമാണ്. ആരോഗ്യകാര്യങ്ങളിലും മരുന്നുകളിലും എപ്പോഴും നിങ്ങളുടെ ഡോക്ടറുടെ നിർദ്ദേശത്തെയാണ് ആശ്രയിക്കേണ്ടത്.)";

    if (healthCondition === "diabetes") {
      const interval =
        sugarControl === "monthly"
          ? "മാസത്തിലൊരിക്കലെങ്കിലും"
          : sugarControl === "3months"
            ? "3 മാസത്തിലൊരിക്കലെങ്കിലും"
            : "6 മാസത്തിലൊരിക്കലെങ്കിലും";
      return {
        title: "ഡോക്ടർ പരിശോധന ഓർമ്മപ്പെടുത്തൽ (Diabetes Care)",
        message: `നിങ്ങൾ പ്രമേഹം (Sugar) ഉള്ള പ്രൊഫൈൽ ആണ് തിരഞ്ഞെടുത്തിട്ടുള്ളത്. ${interval} ഷുഗർ ടെസ്റ്റ് നടത്തി ഡോക്ടറെ കൺസൾട്ട് ചെയ്ത് മരുന്നുകൾ അപ്‌ഡേറ്റ് ചെയ്യാൻ മറക്കരുത്.`,
        tip:
          "ആപ്പിന്റെ കലോറി കണക്കുകൾ നോക്കി മാത്രം മരുന്നുകളോ ഭക്ഷണമോ സ്വയം മാറ്റരുത്. ഡോക്ടറുടെ നിർദ്ദേശപ്രകാരം ഭക്ഷണക്രമവും പരിശോധനകളും കൃത്യമായി പാലിക്കുക." +
          (diff >= 0.8 ? ` (വെയിറ്റ് ${prevW} kg-ൽ നിന്ന് ${curW} kg ആയി ഉയരുന്നുണ്ട്; ഇതും ഡോക്ടറോട് സംസാരിക്കുന്നത് നല്ലതാണ്.)` : "") +
          doctorDisclaimer,
      };
    }

    if (healthCondition === "bp") {
      return {
        title: "ഡോക്ടർ പരിശോധന ഓർമ്മപ്പെടുത്തൽ (BP Care)",
        message:
          "രക്തസമ്മർദ്ദം (BP) ഉള്ള പ്രൊഫൈൽ ആയതിനാൽ കുറഞ്ഞത് 3 മാസത്തിൽ ഒരിക്കലെങ്കിലും ബി.പി. പരിശോധിച്ച് ഡോക്ടറെ കാണാൻ മറക്കരുത്.",
        tip:
          "മരുന്നുകൾ ഡോക്ടറുടെ നിർദ്ദേശപ്രകാരം മാത്രം ക്രമീകരിക്കുക. ഉപ്പ് കൂടിയ ഭക്ഷണങ്ങൾ മിതമായി കഴിക്കാനും ശ്രദ്ധിക്കുക." +
          (diff >= 0.8 ? ` (വെയിറ്റ് വർദ്ധനവ് ${prevW} → ${curW} kg കാണുന്നുണ്ട്; അടുത്ത ചെക്കപ്പിൽ ഡോക്ടറോട് സൂചിപ്പിക്കുക.)` : "") +
          doctorDisclaimer,
      };
    }

    if (healthCondition === "cholesterol") {
      return {
        title: "ഡോക്ടർ പരിശോധന ഓർമ്മപ്പെടുത്തൽ (Cholesterol Care)",
        message:
          "കൊളസ്ട്രോൾ ശ്രദ്ധിക്കുന്ന പ്രൊഫൈൽ ആയതിനാൽ 6 മാസത്തിൽ ഒരിക്കലെങ്കിലും ടെസ്റ്റ് ചെയ്ത് ഡോക്ടറെ കൺസൾട്ട് ചെയ്യുക.",
        tip:
          "ഡോക്ടറുടെ നിർദ്ദേശപ്രകാരം മരുന്നുകളും വ്യായാമവും തുടരുക. വറുത്തതും എണ്ണ കൂടിയതുമായ ഭക്ഷണങ്ങൾ കുറയ്ക്കുന്നത് നല്ലതാണ്." +
          doctorDisclaimer,
      };
    }

    if (healthCondition === "thyroid" || healthCondition === "medication") {
      return {
        title: "ഡോക്ടർ പരിശോധന ഓർമ്മപ്പെടുത്തൽ (Health Checkup)",
        message:
          "നിങ്ങൾ തൈറോയ്ഡ് / സ്ഥിരമായി മരുന്ന് കഴിക്കുന്ന പ്രൊഫൈൽ ആയതിനാൽ 3–6 മാസത്തിലൊരിക്കലെങ്കിലും ലാബ് ടെസ്റ്റ് നടത്തി ഡോക്ടറെ കണ്ട് മരുന്നുകൾ അപ്‌ഡേറ്റ് ചെയ്യുക.",
        tip:
          "ഇത്തരം ആരോഗ്യകാര്യങ്ങളിൽ ആപ്പിനെ മാത്രം ആശ്രയിക്കരുത്; നിങ്ങളുടെ ഡോക്ടറുടെ നിർദ്ദേശം തന്നെയാണ് ഏറ്റവും പ്രധാനം." +
          doctorDisclaimer,
      };
    }

    if (diff >= 1.5 || diff <= -1.5) {
      return {
        title: "വെയിറ്റ് മാറ്റം — ശ്രദ്ധിക്കുക (Weight Check)",
        message: `കഴിഞ്ഞ തവണത്തെ (${prevW} kg) അപേക്ഷിച്ച് വെയിറ്റിൽ ശ്രദ്ധേയമായ മാറ്റം (${curW} kg) കാണുന്നുണ്ട്.`,
        tip:
          "കാരണങ്ങൾ അറിയാനായി ഒരു ഡോക്ടറെ കണ്ട് പരിശോധന നടത്തുന്നത് നല്ലതാണ്. ചെറിയ വ്യായാമവും സമീകൃത ആഹാരവും പിന്തുടരുക." +
          doctorDisclaimer,
      };
    }

    if (diff >= 0.8) {
      return {
        title: "ചെറിയൊരു കരുതൽ (Gentle Suggestion)",
        message: `കഴിഞ്ഞ തവണത്തെ (${prevW} kg) അപേക്ഷിച്ച് വെയിറ്റിൽ ചെറിയ വർദ്ധനവ് (${curW} kg) കാണുന്നുണ്ട്.`,
        tip:
          "ഭക്ഷണം ഒറ്റയടിക്ക് കുറയ്ക്കേണ്ടതില്ല — ദിവസവും 20–30 മിനിറ്റ് ചെറിയൊരു നടത്തമോ വ്യായാമമോ ചേർത്താൽ നല്ല ബാലൻസ് ലഭിക്കും." +
          doctorDisclaimer,
      };
    }

    if (eaten > 2200) {
      return {
        title: "ഇന്നത്തെ ബാലൻസ് (Gentle Suggestion)",
        message: `ഇന്നത്തെ കലോറി ഏകദേശം ${eaten} kcal ആണ്.`,
        tip:
          "ഭക്ഷണത്തിനൊപ്പം വൈകുന്നേരം അല്പം നടക്കുകയോ ധാരാളം വെള്ളം കുടിക്കുകയോ ചെയ്താൽ കൂടുതൽ ഉന്മേഷം തോന്നും." +
          doctorDisclaimer,
      };
    }

    return {
      title: "നല്ല തുടക്കം! (Gentle Suggestion)",
      message: "നിങ്ങളുടെ ഇപ്പോഴത്തെ ഭക്ഷണരീതിയും വെയിറ്റും നല്ല ബാലൻസിലാണ്.",
      tip:
        "മാസത്തിൽ ഒരിക്കലെങ്കിലും വെയിറ്റ് അപ്‌ഡേറ്റ് ചെയ്യുകയും, ആരോഗ്യകാര്യങ്ങളിൽ സംശയമുണ്ടെങ്കിൽ ഡോക്ടറെ സമീപിക്കുകയും ചെയ്യുക." +
        doctorDisclaimer,
    };
  }

  async function handleDeleteLog(id: number) {
    const res = await fetch(`/api/logs/${id}`, { method: "DELETE" });
    if (res.ok) {
      setLogs((prev) => prev.filter((item) => item.id !== id));
    }
  }

  return (
    <div className="min-h-screen bg-[#f7efe4] text-[#2a1b17]">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-[#e2ceb5] bg-[#fbf5ec]/95 backdrop-blur flex-wrap gap-y-1.5">
        <div className="mx-auto flex max-w-5xl flex-col gap-1 px-2.5 py-1.5 sm:flex-row sm:items-center sm:justify-between sm:px-3 sm:py-2">
          <div className="flex w-full min-w-0 items-center justify-between gap-1.5 sm:w-auto sm:justify-start">
            <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden">
              <div className="flex min-w-0 flex-1 flex-col leading-tight">
                <div className="flex items-center gap-1.5"><img src="/nutritrack-logo.svg" alt="NutriTrack Logo" className="h-6 w-6 shrink-0 rounded-md shadow-xs" /><span className="text-base font-black text-[#2a1b17] sm:text-lg">NutriTrack</span>
              </div>
                <span className="mt-0.5 text-[9.5px] font-bold leading-snug text-[#2a1b17]">
                  ഭക്ഷണ ട്രാക്കിംഗ് ആപ്പ്<br />(മെഡിക്കൽ ഉപദേശമല്ല)
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0 sm:hidden">
              <input
                type="date"
                value={loggedDate}
                onChange={(e) => setLoggedDate(e.target.value)}
                className="w-[122px] rounded-lg border border-[#e2ceb5] bg-white px-1.5 py-1 text-[11px] font-semibold"
              />
              {authenticated ? (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-lg border border-[#661c27]/30 bg-white px-2 py-1 text-[11px] font-bold text-[#661c27]"
                >
                  Logout
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowLoginModal(true)}
                  className="rounded-lg bg-[#661c27] px-2.5 py-1 text-[11px] font-bold text-white"
                >Family Login</button>
              )}
            </div>
          </div>

          <div className="flex justify-center">
            <span className="font-habit inline-block whitespace-nowrap rounded-lg border border-[#d6c2a8] bg-white px-3 py-0.5 text-sm font-extrabold tracking-normal text-[#dc2626] shadow-xs sm:text-lg">
              Food is a habit, not a &apos;have it&apos;.
            </span>
          </div>

          <div className="hidden items-center gap-1.5 shrink-0 sm:flex">
            <input
              type="date"
              value={loggedDate}
              onChange={(e) => setLoggedDate(e.target.value)}
              className="rounded-lg border border-[#e2ceb5] bg-white px-2 py-1 text-xs font-semibold"
            />
            {authenticated ? (
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-lg border border-[#661c27]/30 bg-white px-2.5 py-1 text-xs font-bold text-[#661c27]"
              >
                Logout
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowLoginModal(true)}
                className="rounded-lg bg-[#661c27] px-3 py-1 text-xs font-bold text-white"
              >Family Login</button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-2 px-2.5 py-2 sm:px-3 sm:py-2.5">
        {/* Default Blue Heading Only (no member name or numbers here) */}
        <section className="flex items-center justify-between gap-2 rounded-xl border border-[#e2ceb5] bg-[#1e3a8a] px-3 py-2 text-white sm:rounded-2xl sm:py-2.5">
          <h1 className="text-base font-black tracking-wide sm:text-lg">Daily Food Tracker</h1>
          <div className="flex items-center gap-1.5">
            {selectedMember && (
              <button
                type="button"
                onClick={() => setShowSuggestionModal(true)}
                className="shrink-0 rounded-lg bg-emerald-100 px-2.5 py-1 text-[11px] font-black text-emerald-900 shadow-xs"
              >
                Suggestion
              </button>
            )}
            <Link
              href="/chart"
              className="shrink-0 rounded-lg bg-[#facc15] px-2.5 py-1 text-[11px] font-black text-[#1e3a8a] shadow-xs"
            >
              Food Calorie Chart
            </Link>
          </div>
        </section>

        {/* GUEST VIEW: Calculators + 3x3 Food Grid */}
        {!authenticated ? (
          <>
                    {/* Unified All-in-One Health, Calorie & Nutrition Calculator */}
        <section className="space-y-1.5 rounded-2xl border border-[#e2ceb5] bg-white p-2 shadow-xs sm:p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-black text-[#1e3a8a]">
              Health, Calorie &amp; Nutrition Calculator
            </h2>
            <span className="text-[9.5px] font-semibold leading-tight text-[#6e5a52] whitespace-nowrap">
              ഒരു തവണ വിവരങ്ങൾ നൽകിയാൽ 3 റിസൾട്ടും കാണാം
            </span>
          </div>

          {/* Single Input Row */}
          <div className="grid grid-cols-12 items-end gap-2 rounded-xl border border-[#e2ceb5] bg-[#fbf5ec] p-2.5">
            <div className="col-span-3 sm:col-span-2">
              <label className="mb-0.5 block text-[10px] font-bold text-[#6e5a52]">Age</label>
              <input
                type="number"
                min="10"
                max="100"
                value={age}
                onChange={(e) => setAge(Number(e.target.value) || 25)}
                className="h-10 w-full rounded-lg border border-[#d6c2a8] bg-white px-2 text-xs font-bold"
              />
            </div>
            <div className="col-span-4 sm:col-span-2">
              <label className="mb-0.5 block text-[10px] font-bold text-[#6e5a52]">Gender</label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value as "male" | "female")}
                className="h-10 w-full rounded-lg border border-[#d6c2a8] bg-white px-2 text-xs font-bold"
              >
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
            </div>
            <div className="col-span-5 sm:col-span-2">
              <label className="mb-0.5 block text-[10px] font-bold text-[#6e5a52]">Height (cm)</label>
              <input
                type="number"
                min="100"
                max="230"
                value={heightCm}
                onChange={(e) => setHeightCm(Number(e.target.value) || 165)}
                className="h-10 w-full rounded-lg border border-[#d6c2a8] bg-white px-2 text-xs font-bold"
              />
            </div>
            <div className="col-span-5 sm:col-span-2">
              <label className="mb-0.5 block text-[10px] font-bold text-[#6e5a52]">Weight (kg)</label>
              <input
                type="number"
                min="20"
                max="200"
                value={weightKg}
                onChange={(e) => setWeightKg(Number(e.target.value) || 60)}
                className="h-10 w-full rounded-lg border border-[#d6c2a8] bg-white px-2 text-xs font-bold"
              />
            </div>
            <div className="col-span-7 sm:col-span-4">
              <label className="mb-0.5 block text-[10px] font-bold text-[#6e5a52]">
                Work / Activity Level
              </label>
              <select
                value={activity}
                onChange={(e) => setActivity(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#d6c2a8] bg-white px-2 text-xs font-bold"
              >
                <option value="sedentary">Sedentary / Desk Work</option>
                <option value="light">Light Exercise / Walking</option>
                <option value="moderate">Moderate / Field Work</option>
                <option value="active">Heavy Work / Gym</option>
              </select>
            </div>
          </div>

          {/* 3 Color-Coded Result Rows */}
          {(() => {
            const hM = Math.max(1, (Number(heightCm) || 165) / 100);
            const minIdeal = Math.round(18.5 * hM * hM);
            const maxIdeal = Math.round(24.9 * hM * hM);
            const w = Number(weightKg) || 60;
            const a = Number(age) || 30;
            const bmr =
              gender === "male"
                ? 10 * w + 6.25 * (Number(heightCm) || 165) - 5 * a + 5
                : 10 * w + 6.25 * (Number(heightCm) || 165) - 5 * a - 161;
            const multMap: Record<string, number> = {
              sedentary: 1.2,
              light: 1.375,
              moderate: 1.55,
              active: 1.725,
            };
            const normalCal = Math.max(1200, Math.round(bmr * (multMap[activity] || 1.55)));
            const underCal = Math.round(normalCal * 0.85);
            const overCal = Math.round(normalCal * 1.15);
            const nut = calcDailyNutrition(w, normalCal);

            return (
              <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
                <ThreeColorWeightChart
                  weightKg={w}
                  idealMin={minIdeal}
                  idealMax={maxIdeal}
                />
                <CalorieBarCurveChart
                  underCal={underCal}
                  normalCal={normalCal}
                  overCal={overCal}
                />
                <NutritionAreaCard
                  proteinG={nut.proteinG}
                  fatG={nut.fatG}
                  waterL={nut.waterLiters}
                  waterGlasses={nut.waterGlasses}
                />
              </div>
            );
          })()}
        </section>
          </>
        ) : !selectedMember ? (
          /* LOGGED-IN VIEW 1: FAMILY HUB (Welcome + Member Rows with Yesterday Status) */
          <section className="space-y-2.5">
            <div className="rounded-2xl border border-[#e2ceb5] bg-white p-4 text-center shadow-xs">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6e5a52]">
                Welcome
              </p>
              <h2 className="mt-0.5 text-xl font-black text-[#661c27]">
                {householdName || accountMobile}
              </h2>
              <p className="mt-1 text-[11px] text-[#6e5a52]">
                Tap a family member to open today&apos;s meal diary.
              </p>
            </div>

            <div className="space-y-2">
              {members.map((m) => {
                const yStat = yesterdayMap[m.memberKey];
                const hasYesterday = yStat && yStat.eaten > 0;
                const isOver = hasYesterday && yStat.diff > 0;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => void handleOpenMember(m)}
                    className="flex w-full items-center justify-between rounded-2xl border border-[#e2ceb5] bg-white px-4 py-3 text-left shadow-xs transition hover:border-[#661c27]"
                  >
                    <div>
                      <div className="text-sm font-black text-[#2a1b17]">{m.name}</div>
                      <div className="text-xs font-semibold text-[#6e5a52]">
                        Age: {calculateAgeFromDob(m.dob, m.age) ?? "-"} · {m.gender ?? "-"}
                        {getBirthdayStatus(m.dob) === "today" && (
                          <span className="ml-1.5 rounded-full bg-emerald-100 px-1.5 py-0.5 text-[10px] font-black text-emerald-800">
                            🎂 Happy Birthday!
                          </span>
                        )}
                        {getBirthdayStatus(m.dob) === "tomorrow" && (
                          <span className="ml-1.5 rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-black text-amber-800">
                            🎉 Advance Happy Birthday!
                          </span>
                        )}
                        <span className="mt-1 flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={(e) => openEditMember(m, e)}
                            className="rounded border border-[#bfdbfe] bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold text-[#1e3a8a] hover:bg-blue-100"
                          >
                            ✏️ Edit
                          </button>
                          <button
                            type="button"
                            onClick={(e) => handleDeleteMember(m, e)}
                            className="rounded border border-rose-200 bg-rose-50 px-1.5 py-0.5 text-[10px] font-bold text-rose-700 hover:bg-rose-100"
                          >
                            🗑️ Delete
                          </button>
                        </span>
                      </div>
                    </div>
                    {/* 30-Day 4-Color Vertical Bar Chart */}
                    <div className="mx-2 flex shrink-0 items-center">
                      <ThirtyDayBarChart
                        height={34}
                        days={Array.from({ length: 30 }, (_, di) => ({
                          date: "",
                          calories: yStat ? yStat.eaten : 0,
                          status: !yStat
                            ? "empty"
                            : di === 29
                              ? isOver
                                ? "high"
                                : "good"
                              : di >= 25 && isOver
                                ? "warn"
                                : "empty",
                        }))}
                      />
                    </div>

                    <div className="text-right">
                      <div className="text-[10px] font-semibold text-[#6e5a52]">Yesterday</div>
                      {hasYesterday ? (
                        <div className="flex items-center">
                        <span
                          className={`inline-block rounded-lg px-2 py-0.5 text-xs font-extrabold ${
                            isOver
                              ? "bg-rose-50 text-rose-700"
                              : "bg-emerald-50 text-emerald-700"
                          }`}
                        >
                          {yStat.eaten} kcal · {isOver ? `Over +${yStat.diff}` : "Balanced"}
                        </span>
                        </div>
                      ) : (
                        <span className="inline-block rounded-lg bg-[#fbf5ec] px-2 py-0.5 text-xs font-semibold text-[#6e5a52]">
                          No log
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}

              {members.length < 5 && (
                <button
                  type="button"
                  onClick={() => setShowAddMember((v) => !v)}
                  className="w-full rounded-xl border border-dashed border-[#661c27]/50 bg-[#fbf5ec] py-2.5 text-xs font-bold text-[#661c27]"
                >
                  + Add Family Member ({members.length}/5)
                </button>
              )}

              {showAddMember && (
                <form
                  onSubmit={handleAddMember}
                  className="grid grid-cols-2 gap-2 rounded-2xl border border-[#e2ceb5] bg-white p-3"
                >
                  <input
                    type="text"
                    value={newMemberName}
                    onChange={(e) => setNewMemberName(e.target.value)}
                    placeholder="Name"
                    required
                    className="h-10 rounded-lg border border-[#d6c2a8] px-2.5 text-xs font-bold"
                  />
                  <input
                    type="number"
                    value={newMemberAge}
                    onChange={(e) => setNewMemberAge(Number(e.target.value) || 25)}
                    placeholder="Age"
                    className="h-10 rounded-lg border border-[#d6c2a8] px-2.5 text-xs font-bold"
                  />
                  <select
                    value={newMemberGender}
                    onChange={(e) => setNewMemberGender(e.target.value as "male" | "female")}
                    className="h-10 rounded-lg border border-[#d6c2a8] px-2.5 text-xs font-bold"
                  >
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                  </select>
                  <input
                    type="number"
                    value={newMemberHeight}
                    onChange={(e) => setNewMemberHeight(Number(e.target.value) || 165)}
                    placeholder="Height (cm)"
                    className="h-10 rounded-lg border border-[#d6c2a8] px-2.5 text-xs font-bold"
                  />
                  <input
                    type="number"
                    value={newMemberWeight}
                    onChange={(e) => setNewMemberWeight(Number(e.target.value) || 60)}
                    placeholder="Weight (kg)"
                    className="h-10 rounded-lg border border-[#d6c2a8] px-2.5 text-xs font-bold"
                  />
                  <select
                    value={newMemberActivity}
                    onChange={(e) => setNewMemberActivity(e.target.value)}
                    className="h-10 rounded-lg border border-[#d6c2a8] px-2.5 text-xs font-bold"
                  >
                    {Object.entries(ACTIVITY_MULTIPLIERS).map(([key, info]) => (
                      <option key={key} value={key}>
                        {info.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    className="col-span-2 h-10 rounded-lg bg-[#661c27] text-xs font-extrabold text-white"
                  >
                    Save Member
                  </button>
                </form>
              )}
            </div>
          </section>
        ) : (
          /* LOGGED-IN VIEW 2: INDIVIDUAL MEMBER PAGE (Stats + 4 Meal Slot Cards) */
          <section className="space-y-2.5">
            {/* Back + Member Profile Card */}
            <div className="rounded-2xl border border-[#e2ceb5] bg-white p-3 shadow-xs space-y-2">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedMember(null);
                    setActiveSlot(null);
                  }}
                  className="rounded-lg border border-[#e2ceb5] bg-[#fbf5ec] px-2.5 py-1 text-xs font-bold text-[#661c27]"
                >
                  &larr; Family
                </button>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void toggleReminder()}
                    className={`rounded-lg border px-2 py-1 text-[11px] font-bold ${
                      reminderEnabled
                        ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                        : "border-[#e2ceb5] bg-[#fbf5ec] text-[#6e5a52]"
                    }`}
                    title="Daily 9 PM Dinner Reminder"
                  >
                    {reminderEnabled ? "🔔 Reminder ON" : "🔔 Reminder"}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#f2e6d6] pt-2">
                <div>
                  <h2 className="text-lg font-black text-[#2a1b17]">{selectedMember.name}</h2>
                  <p className="text-xs font-semibold text-[#6e5a52]">
                    Age {selectedMember.age ?? "-"} · {selectedMember.weightKg ?? "-"} kg ·{" "}
                    {selectedMember.heightCm ?? "-"} cm · {selectedMember.gender ?? "-"}
                  </p>
                </div>
                <div className="grid grid-cols-3 gap-1.5 text-center text-xs">
                  <div className="rounded-lg bg-[#fbf5ec] px-2 py-1">
                    <div className="text-[10px] text-[#6e5a52]">Target</div>
                    <div className="font-black">{goals.calorieTarget}</div>
                  </div>
                  <div className="rounded-lg bg-blue-50 px-2 py-1">
                    <div className="text-[10px] text-[#1e3a8a]">Eaten</div>
                    <div className="font-black text-[#1e3a8a]">{totals.calories}</div>
                  </div>
                  <div
                    className={`rounded-lg px-2 py-1 ${
                      balanceCalories < 0 ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700"
                    }`}
                  >
                    <div className="text-[10px]">Balance</div>
                    <div className="font-black">{balanceCalories}</div>
                  </div>
                </div>
              </div>
            <div className="mt-2 grid grid-cols-1 gap-2 md:grid-cols-3">
              <ThreeColorWeightChart
                weightKg={Number(weightKg) || Number(selectedMember?.weightKg) || 56}
                idealMin={Math.round(18.5 * Math.pow((Number(selectedMember?.heightCm) || 160) / 100, 2))}
                idealMax={Math.round(24.9 * Math.pow((Number(selectedMember?.heightCm) || 160) / 100, 2))}
              />
              <div className="flex flex-col items-center justify-center rounded-2xl border border-indigo-900/50 bg-gradient-to-br from-[#060714] via-[#141738] to-[#312e81] p-4 text-white shadow-lg">
                <h4 className="mb-1 text-xs font-black text-[#1e3a8a]">
                  30-Day Food Tracking Clock
                </h4>
                <ThirtyDayClock
                  size={128}
                  days={Array.from({ length: 30 }, (_, di) => ({
                    date: "",
                    calories: logs.reduce((acc, l) => acc + (l.calculatedCalories || 0), 0),
                    status: di === 29 && logs.length > 0 ? "good" : "empty",
                  }))}
                />
              </div>
              <DailyNutritionBarsCard
                proteinG={Math.round(logs.reduce((acc, l) => acc + (Number(l.calculatedProteinG) || 0), 0))}
                carbsG={Math.round(logs.reduce((acc, l) => acc + (Number(l.calculatedCarbsG) || 0), 0))}
                fatG={Math.round(logs.reduce((acc, l) => acc + (Number(l.calculatedFatG) || 0), 0))}
                targetWeightKg={Number(weightKg) || Number(selectedMember?.weightKg) || 60}
              />
            </div>
            </div>

            {/* 4 Meal Slot Cards */}
            <div className="grid grid-cols-4 gap-2">
              {MEAL_SLOTS.map((slot) => {
                const items = logsBySlot[slot.id];
                const slotCalories = items.reduce((s, x) => s + x.calculatedCalories, 0);
                const isSelected = activeSlot === slot.id;
                return (
                  <button
                    key={slot.id}
                    type="button"
                    onClick={() => {
                      setActiveSlot(slot.id);
                      setPhotoItems([]);
                      setPhotoSummary("");
                    }}
                    className={`rounded-2xl border p-2 text-center shadow-md transition ${MEAL_CARD_THEME[slot.id]} ${
                      isSelected ? "ring-2 ring-white/90 scale-[1.02]" : "opacity-95 hover:opacity-100"
                    }`}
                  >
                    <div className="text-sm font-black text-white drop-shadow-sm">{slot.label}</div>
                    <div className="text-[10px] font-medium text-white/90 drop-shadow-sm">{slot.ml}</div>
                    <div className="mt-2">
                      {slotCalories > 0 ? (
                        <span className="inline-block rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-extrabold text-emerald-800">
                          {slotCalories} kcal ({items.length})
                        </span>
                      ) : (
                        <span className="inline-block rounded-md bg-[#fbf5ec] px-2 py-0.5 text-[11px] font-semibold text-[#6e5a52]">
                          + Add
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Compact 3-Card Row: Water | Workout | Feast Plan */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {/* Card 1: Water */}
              <div className="flex items-center justify-between gap-2 rounded-2xl border border-blue-400/50 bg-[linear-gradient(90deg,#bfdbfe_0%,#2563eb_50%,#bfdbfe_100%)] px-3 py-2.5 gap-2 text-white shadow-md">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sky-900">
                    💧 Water: {waterGlasses}/8 gl
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => updateWater(-1)}
                      className="h-7 w-7 rounded-lg border border-sky-300 bg-white font-black text-sky-900"
                    >
                      -
                    </button>
                    <button
                      type="button"
                      onClick={() => updateWater(1)}
                      className="h-7 rounded-lg bg-[#1e3a8a] px-2 text-[11px] font-bold text-white"
                    >
                      +1
                    </button>
                  </div>
                </div>
              </div>

              {/* Compact Workout / Calorie Burn Bar */}
            <div className="flex flex-col gap-2 rounded-2xl border border-rose-400/50 bg-[linear-gradient(90deg,#fbcfe8_0%,#e11d48_50%,#fbcfe8_100%)] px-3.5 py-2.5 text-white shadow-md">
              <div className="flex items-center justify-between">
                <span className="font-bold text-white font-bold drop-shadow whitespace-nowrap pr-2">
                  🔥 Workout: {burnedCalories} kcal
                </span>
                <button
                  type="button"
                  onClick={() => setShowWorkoutPanel((v) => !v)}
                  className="rounded-lg border border-[#d6c2a8] bg-[#fbf5ec] px-2.5 py-1 text-[11px] font-bold text-[#2a1b17]"
                >
                  {showWorkoutPanel ? "Close" : "+ Log Workout"}
                </button>
              </div>

              {showWorkoutPanel && (
                <div className="space-y-2 border-t border-[#f2e6d6] pt-2">
                  <div className="grid grid-cols-12 gap-1.5">
                    <select
                      value={selectedWorkoutId}
                      onChange={(e) => {
                        const nextId = e.target.value;
                        setSelectedWorkoutId(nextId);
                        const act = WORKOUT_ACTIVITIES.find((a) => a.id === nextId);
                        setWorkoutAmount(act?.unit === "reps" ? "20" : "30");
                      }}
                      className="col-span-6 h-9 rounded-lg border border-[#d6c2a8] bg-white px-2 text-[11px] font-bold text-[#2a1b17]"
                    >
                      {WORKOUT_ACTIVITIES.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.label}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min="1"
                      max="500"
                      value={workoutAmount}
                      onChange={(e) => setWorkoutAmount(e.target.value)}
                      placeholder="Qty"
                      className="col-span-3 h-9 rounded-lg border border-[#d6c2a8] bg-white px-2 text-[11px] font-bold text-[#2a1b17]"
                    />
                    <button
                      type="button"
                      onClick={handleAddWorkout}
                      className="col-span-3 h-9 rounded-lg bg-[#661c27] text-[11px] font-bold text-white"
                    >
                      + Add
                    </button>
                  </div>

                  {workouts.length > 0 && (
                    <div className="divide-y divide-[#f2e6d6] rounded-lg border border-[#f2e6d6] px-2">
                      {workouts.map((w) => (
                        <div key={w.id} className="flex items-center justify-between py-1 text-[11px]">
                          <span className="font-semibold">
                            {w.label} · {w.amount} {w.unit}
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-emerald-700">-{w.burned} kcal</span>
                            <button
                              type="button"
                              onClick={() => handleDeleteWorkout(w.id)}
                              className="rounded border border-[#e2ceb5] px-1.5 py-0.5 text-[10px]"
                            >
                              Del
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Compact Function / Feast Balance Planner */}
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 px-3 py-2 text-xs space-y-2">
              
              <div className="flex items-center justify-between gap-2 rounded-2xl border border-teal-400/50 bg-[linear-gradient(90deg,#99f6e4_0%,#0d9488_50%,#99f6e4_100%)] px-3 py-2.5 gap-2 text-white shadow-md">
                <span className="font-bold text-[#1e3a8a]">
                  🎉 Feast Plan
                </span>
                <button
                  type="button"
                  onClick={() => setShowFeastPlanner((v) => !v)}
                  className="rounded-lg border border-[#d6c2a8] bg-[#fbf5ec] px-2.5 py-1 text-[11px] font-bold text-[#2a1b17]"
                >
                  {showFeastPlanner ? "Close" : "Ask Plan"}
                </button>
              </div>

              {showFeastPlanner && (
                <div className="space-y-2 border-t border-[#f2e6d6] pt-2">
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={feastQuestion}
                      onChange={(e) => setFeastQuestion(e.target.value)}
                      placeholder="നാളെ ഫങ്ഷൻ ഉണ്ട് / ഇന്ന് ഓവർ ആയി..."
                      className="h-9 flex-1 rounded-lg border border-[#d6c2a8] px-2 text-[11px]"
                    />
                    <button
                      type="button"
                      onClick={() => handleFeastVoice("ml-IN")}
                      className={`h-9 rounded-lg border px-2 text-[11px] font-bold ${
                        listeningFeast
                          ? "border-rose-400 bg-rose-50 text-rose-700"
                          : "border-[#d6c2a8] bg-[#fbf5ec]"
                      }`}
                      title="Ask in Malayalam"
                    >
                      🎤ML
                    </button>
                    <button
                      type="button"
                      onClick={() => handleFeastVoice("en-IN")}
                      className={`h-9 rounded-lg border px-2 text-[11px] font-bold ${
                        listeningFeast
                          ? "border-rose-400 bg-rose-50 text-rose-700"
                          : "border-[#d6c2a8] bg-[#fbf5ec]"
                      }`}
                      title="Ask in English"
                    >
                      🎤EN
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setFeastReply(
                          buildFeastPlanReply("നാളെ ഫങ്ഷൻ ഉണ്ട്", goals.calorieTarget, totals.calories)
                        )
                      }
                      className="rounded-md bg-[#1e3a8a] px-2.5 py-1 text-[10px] font-bold text-white"
                    >
                      നാളെ ഫങ്ഷൻ (3-Day Plan)
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setFeastReply(
                          buildFeastPlanReply("ഇന്ന് ഭക്ഷണം ഓവർ ആയി", goals.calorieTarget, totals.calories)
                        )
                      }
                      className="rounded-md bg-[#661c27] px-2.5 py-1 text-[10px] font-bold text-white"
                    >
                      ഇന്ന് ഓവർ ആയി (Recovery)
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setFeastReply(
                          buildFeastPlanReply(feastQuestion || "function", goals.calorieTarget, totals.calories)
                        )
                      }
                      className="rounded-md border border-[#d6c2a8] bg-[#fbf5ec] px-2.5 py-1 text-[10px] font-bold text-[#2a1b17]"
                    >
                      Get Reply
                    </button>
                  </div>

                  {feastReply.length > 0 && (
                    <div className="space-y-1 rounded-xl border border-emerald-200 bg-emerald-50/70 p-2.5 text-[11px] leading-relaxed text-[#2a1b17]">
                      {feastReply.map((line, i) => (
                        <p key={i} className={i === 0 ? "font-bold text-emerald-950" : ""}>
                          {line}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Add Food / Photo Panel for Selected Slot */}
            {activeSlot && (
              <div className="space-y-2.5 rounded-2xl border border-[#661c27]/30 bg-white p-3 shadow-sm">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-black text-[#661c27]">
                    Add to {MEAL_SLOTS.find((s) => s.id === activeSlot)?.label}
                  </h3>
                  <button
                    type="button"
                    onClick={() => { setActiveSlot(null); setEditingLogId(null); }}
                    className="text-xs font-bold text-[#6e5a52]"
                  >
                    Close
                  </button>
                </div>

                {/* Items already added in this slot */}
                {logsBySlot[activeSlot].length > 0 && (
                  <div className="divide-y divide-[#f2e6d6] rounded-xl border border-[#f2e6d6] px-2.5">
                    {logsBySlot[activeSlot].map((log) => (
                      <div
                        key={log.id}
                        className="flex items-center justify-between py-1.5 text-xs"
                      >
                        <span className="font-bold">
                          {getLogDisplayName(log)}{log.servingUnit ? ` · ${log.servingUnit}` : ""}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-[#661c27]">
                            {log.calculatedCalories} kcal
                          </span>
                          <button
                            type="button"
                            onClick={() => handleStartEditLog(log)}
                            className="rounded border border-[#1e3a8a]/40 bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-[#1e3a8a]"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteLog(log.id)}
                            className="rounded border border-[#e2ceb5] px-1.5 py-0.5 text-[10px]"
                          >
                            Del
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Quick Add from list OR custom type */}
                <form onSubmit={handleAddFoodLog} className="space-y-2">
                  <div className="grid grid-cols-12 gap-1.5">
                    <select
                      value={selectedFoodId}
                      onChange={(e) => setSelectedFoodId(Number(e.target.value))}
                      className="col-span-8 h-9 rounded-lg border border-[#d6c2a8] bg-white px-2 text-xs font-bold text-[#2a1b17] truncate"
                    >
                      {(() => {
                        const { recommended, others } = getSlotPriorityFoods(foods, activeSlot);
                        const slotLabel = MEAL_SLOTS.find((ms) => ms.id === activeSlot)?.label || activeSlot;
                        return (
                          <>
                            {recommended.length > 0 && (
                              <optgroup label={`★ Recommended for ${slotLabel}`}>
                                {recommended.map((f) => (
                                  <option key={f.id} value={f.id}>
                                    {f.nameEn}
                                  </option>
                                ))}
                              </optgroup>
                            )}
                            {others.length > 0 && (
                              <optgroup label="Other Foods">
                                {others.map((f) => (
                                  <option key={f.id} value={f.id}>
                                    {f.nameEn}
                                  </option>
                                ))}
                              </optgroup>
                            )}
                          </>
                        );
                      })()}
                    </select>
                    <input
                      type="number"
                      step="0.5"
                      min="0.5"
                      value={multiplier}
                      onChange={(e) => setMultiplier(Number(e.target.value) || 1)}
                      className="col-span-3 h-10 rounded-lg border border-[#d6c2a8] px-2 text-xs font-bold"
                      title="Portion"
                    />
                  </div>

                  <div className="grid grid-cols-12 gap-1.5">
                    {recentFoods.filter((rf) => rf.mealSlot === activeSlot).length > 0 && (
                    <div className="mb-1.5 flex flex-wrap items-center gap-1">
                      <span className="text-[10px] font-bold text-[#661c27]">⚡ Quick Repeat:</span>
                      {recentFoods
                        .filter((rf) => rf.mealSlot === activeSlot)
                        .slice(0, 5)
                        .map((rf) => (
                          <button
                            key={`${rf.mealSlot}-${rf.name}`}
                            type="button"
                            onClick={() => {
                              setCustomFoodName(rf.name);
                              setFoodSource(rf.source);
                              setCustomBaseKcal(rf.source === "hotel" ? Math.round(rf.calories / 1.2) : rf.calories);
                              setCustomFoodCalories(String(rf.calories));
                              setAiMacros({ proteinG: rf.proteinG, carbsG: rf.carbsG, fatG: rf.fatG });
                            }}
                            className="rounded-full border border-[#d6c2a8] bg-[#fff8ee] px-2 py-0.5 text-[10px] font-bold text-[#2a1b17] hover:bg-[#fde8c8]"
                          >
                            {rf.name} ({rf.calories})
                          </button>
                        ))}
                    </div>
                  )}
                  <div className="mb-1.5 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setFoodSource("home");
                        if (customBaseKcal > 0) setCustomFoodCalories(String(customBaseKcal));
                      }}
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold transition ${
                        foodSource === "home"
                          ? "bg-emerald-600 text-white shadow-sm"
                          : "bg-emerald-50 text-emerald-800 border border-emerald-200"
                      }`}
                    >
                      🏠 Home (വീട്)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setFoodSource("hotel");
                        if (customBaseKcal > 0) setCustomFoodCalories(String(Math.round(customBaseKcal * 1.2)));
                      }}
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold transition ${
                        foodSource === "hotel"
                          ? "bg-amber-600 text-white shadow-sm"
                          : "bg-amber-50 text-amber-800 border border-amber-200"
                      }`}
                    >
                      🍽️ Hotel (ഹോട്ടൽ +20%)
                    </button>
                    {estimatingAi && (
                      <span className="text-[10px] font-bold text-indigo-600 animate-pulse">AI Checking...</span>
                    )}
                  </div>
                  <input
                      type="text"
                      value={customFoodName}
                      onChange={(e) => {
                        const val = e.target.value;
                        setCustomFoodName(val);
                        const guessed = guessCalories(val);
                        if (guessed !== null) {
                          setCustomBaseKcal(guessed);
                          setCustomFoodCalories(String(guessed));
                        }
                      }}
                      placeholder="Type food or use mic"
                      className="col-span-5 h-10 rounded-lg border border-[#d6c2a8] px-2 text-xs"
                    />
                    <input
                      type="number"
                      value={customFoodCalories}
                      onChange={(e) => setCustomFoodCalories(e.target.value)}
                      placeholder="kcal"
                      className="col-span-3 h-10 rounded-lg border border-[#d6c2a8] px-2 text-xs font-bold"
                    />
                    <button
                      type="button"
                      onClick={() => handleVoiceInput("ml-IN")}
                      title="Speak in Malayalam"
                      className={`col-span-2 h-10 rounded-lg border text-[11px] font-bold ${
                        listeningVoice
                          ? "border-rose-400 bg-rose-50 text-rose-700"
                          : "border-[#d6c2a8] bg-[#fbf5ec] text-[#2a1b17]"
                      }`}
                    >
                      🎤ML
                    </button>
                    <button
                      type="button"
                      onClick={() => handleVoiceInput("en-IN")}
                      title="Speak in English"
                      className={`col-span-2 h-10 rounded-lg border text-[11px] font-bold ${
                        listeningVoice
                          ? "border-rose-400 bg-rose-50 text-rose-700"
                          : "border-[#d6c2a8] bg-[#fbf5ec] text-[#2a1b17]"
                      }`}
                    >
                      🎤EN
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={savingLog}
                    className="h-11 w-full rounded-xl bg-[#661c27] text-sm font-extrabold text-white"
                  >
                    {editingLogId !== null ? "Update Entry" : `+ Save to ${MEAL_SLOTS.find((s) => s.id === activeSlot)?.label}`}
                  </button>
                </form>

                {/* Quick One-Tap Side / Combo Add-ons */}
                <div className="space-y-1 pt-0.5">
                  <div className="text-[10px] font-bold text-[#6e5a52]">+ Add Side / Combo:</div>
                  <div className="flex flex-wrap gap-1.5">
                    {SIDE_COMBOS.map((combo) => (
                      <button
                        key={combo.name}
                        type="button"
                        disabled={savingLog}
                        onClick={() => void handleAddQuickCombo(combo)}
                        className="rounded-lg border border-[#d6c2a8] bg-[#fbf5ec] px-2 py-1 text-[10px] font-bold text-[#2a1b17] hover:border-[#661c27]"
                      >
                        + {combo.name} ({combo.kcal})
                      </button>
                    ))}
                  </div>
                </div>

                {/* Camera Capture / Upload */}
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <label className="flex h-11 cursor-pointer items-center justify-center rounded-xl bg-[#1e3a8a] text-xs font-bold text-white">
                    <span>{scanningPhoto ? "Scanning..." : "Capture Photo"}</span>
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={(e) => void handlePhotoChange(e)}
                      className="hidden"
                    />
                  </label>
                  <label className="flex h-11 cursor-pointer items-center justify-center rounded-xl border border-[#d6c2a8] bg-[#fbf5ec] text-xs font-bold text-[#2a1b17]">
                    <span>Upload Photo</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => void handlePhotoChange(e)}
                      className="hidden"
                    />
                  </label>
                </div>

                {photoSummary && (
                  <p className="text-[11px] font-semibold text-[#661c27]">{photoSummary}</p>
                )}
                {photoItems.length > 0 && (
                  <div className="space-y-1">
                    {photoItems.map((item, idx) => (
                      <div
                        key={`${item.name}-${idx}`}
                        className="flex items-center justify-between rounded-lg border border-[#eadbc8] bg-[#fffcf7] px-2.5 py-1.5 text-xs"
                      >
                        <span className="truncate font-semibold">
                          {item.name} ({item.portion}) · {item.calories} kcal
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleLogPhotoItem(item)}
                          className="rounded bg-[#661c27] px-2 py-1 text-[11px] font-bold text-white"
                        >
                          + Add
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
            </div>
          </section>
        )}
      
                    {/* Medical Disclaimer Footer */}
        <footer className="mt-3 rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2 text-[10.5px] leading-relaxed text-[#2a1b17]">
          <p className="font-bold text-amber-900">
            ⚠️ ശ്രദ്ധിക്കുക (Medical Disclaimer):
          </p>
          <p>
            NutriTrack ഒരു മെഡിക്കൽ ഉപദേശമല്ല; ഭക്ഷണ വിവരങ്ങൾ ട്രാക്ക് ചെയ്യാനുള്ള ഒരു സ്മാർട്ട് ടൂൾ
            മാത്രമാണ്. ഏതെങ്കിലും അസുഖമുള്ളവരോ മരുന്ന് കഴിക്കുന്നവരോ ഇതിലെ കലോറി കണക്കുകൾ നോക്കി
            സ്വയം ഭക്ഷണനിയന്ത്രണം വരുത്തരുത്. നിങ്ങളുടെ ഡോക്ടറുടെ നിർദ്ദേശപ്രകാരം മാത്രം ഭക്ഷണത്തിൽ
            മാറ്റങ്ങൾ വരുത്തുക.
          </p>
          <p className="mt-1 text-[9.5px] text-[#6e5a52]">
            This app is a smart food-tracking tool, not medical advice. If you have any medical
            condition or take medication, follow your doctor&apos;s guidance before making dietary
            changes.
          </p>
        </footer>

      
      {/* Weekly / Monthly Weight Reminder Modal */}
      {selectedMember && showWeightReminder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm space-y-3 rounded-2xl border border-[#e2ceb5] bg-white p-4 shadow-lg">
            <h3 className="text-sm font-black text-[#1e3a8a]">
              {healthCondition && healthCondition !== "none" ? "Weekly Special Care Check-in" : "Monthly Weight Check-in"}
            </h3>
            <p className="text-xs leading-relaxed text-[#2a1b17]">
              നിങ്ങളുടെ പുരോഗതി കൃത്യമായി അറിയാൻ ആഴ്ചയിലോ മാസത്തിൽ ഒരിക്കലെങ്കിലുമോ പുതിയ
              വെയിറ്റ് അപ്‌ഡേറ്റ് ചെയ്യാൻ ശ്രമിക്കണേ.
            </p>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min="20"
                max="200"
                value={reminderWeight}
                onChange={(e) => setReminderWeight(e.target.value)}
                placeholder="Weight in kg"
                className="h-10 flex-1 rounded-lg border border-[#d6c2a8] bg-[#fbf5ec] px-3 text-sm font-bold"
              />
              <span className="text-xs font-bold text-[#6e5a52]">kg</span>
            </div>
            {(Number(age) || 30) < 20 && (
              <div className="space-y-1.5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-2.5">
                <p className="text-[11px] font-semibold leading-snug text-emerald-950">
                  🌱 20 വയസ്സിന് താഴെയുള്ള കുട്ടികൾ വളരുന്ന പ്രായമായതിനാൽ{" "}
                  <strong>6 മാസത്തിൽ ഒരിക്കലെങ്കിലും Height (ഉയരം)</strong> അപ്‌ഡേറ്റ് ചെയ്യാൻ
                  മറക്കല്ലേ!
                </p>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="60"
                    max="220"
                    value={reminderHeight}
                    onChange={(e) => setReminderHeight(e.target.value)}
                    placeholder="Height in cm"
                    className="h-9 flex-1 rounded-lg border border-emerald-300 bg-white px-3 text-sm font-bold"
                  />
                  <span className="text-xs font-bold text-emerald-900">cm</span>
                </div>
              </div>
            )}
                        <div className="space-y-1">
              <label className="block text-[10px] font-bold text-[#6e5a52]">
                Health Status / Medication (Optional)
              </label>
              <select
                value={healthCondition}
                onChange={(e) => setHealthCondition(e.target.value)}
                className="h-9 w-full rounded-lg border border-[#d6c2a8] bg-[#fbf5ec] px-2 text-xs font-bold"
              >
                <option value="none">No Major Health Issues</option>
                <option value="diabetes">Diabetes / Sugar (പ്രമേഹം)</option>
                <option value="bp">High BP (രക്തസമ്മർദ്ദം)</option>
                <option value="cholesterol">Cholesterol (കൊളസ്ട്രോൾ)</option>
                <option value="thyroid">Thyroid (തൈറോയ്ഡ്)</option>
                <option value="medication">Heart / Blood Thinner / Regular Medication</option>
              </select>
            </div>
            <div className="space-y-1.5 rounded-lg border border-sky-200 bg-sky-50/70 p-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10.5px] font-bold text-sky-900">
                  📄 Doctor Note / Discharge Summary (Optional)
                </span>
                <label className="cursor-pointer rounded-md bg-sky-700 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-sky-800">
                  {scanLoading ? "Reading..." : "Scan Photo"}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleScanDoctorNote}
                    disabled={scanLoading}
                    className="hidden"
                  />
                </label>
              </div>
              {scanError && (
                <p className="text-[10px] font-semibold text-red-700">{scanError}</p>
              )}
              {scanResult && (
                <div className="space-y-1 rounded-md border border-emerald-200 bg-white p-2 text-[10.5px]">
                  {scanResult.summaryMl && (
                    <p className="font-semibold text-[#2a1b17]">{scanResult.summaryMl}</p>
                  )}
                  {scanResult.waterLimitLiters && (
                    <p className="text-sky-800">
                      💧 Water limit: <strong>{scanResult.waterLimitLiters} L/day</strong>
                    </p>
                  )}
                  {Array.isArray(scanResult.restrictions) && scanResult.restrictions.length > 0 && (
                    <ul className="list-disc pl-4 text-[#5a463f]">
                      {scanResult.restrictions.map((r, i) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>
                  )}
                  <div className="flex justify-end gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => setScanResult(null)}
                      className="rounded border border-[#d6c2a8] px-2 py-0.5 text-[10px] font-bold text-[#5a463f]"
                    >
                      Dismiss
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (scanResult.detectedCondition && scanResult.detectedCondition !== "none") {
                          setHealthCondition(scanResult.detectedCondition);
                        }
                        if (selectedMember?.memberKey) {
                          localStorage.setItem(
                            `nutritrack_doctor_note_${selectedMember.memberKey}`,
                            JSON.stringify(scanResult)
                          );
                          setSavedDoctorNote(scanResult);
                        }
                        setScanResult(null);
                      }}
                      className="rounded bg-emerald-700 px-2 py-0.5 text-[10px] font-bold text-white"
                    >
                      ✅ Confirm &amp; Save
                    </button>
                  </div>
                </div>
              )}
            </div>
            {healthCondition === "diabetes" && (
              <div className="space-y-1 rounded-lg border border-amber-200 bg-amber-50/70 p-2">
                <label className="block text-[10px] font-bold text-amber-900">
                  Sugar Variation / Control (ഷുഗറിന്റെ വ്യതിയാനം)
                </label>
                <select
                  value={sugarControl}
                  onChange={(e) => setSugarControl(e.target.value)}
                  className="h-8 w-full rounded-md border border-amber-300 bg-white px-2 text-xs font-bold"
                >
                  <option value="monthly">Frequent Variation / High (മാസത്തിൽ ഒരിക്കൽ)</option>
                  <option value="3months">Moderate Variation (3 മാസത്തിൽ ഒരിക്കൽ)</option>
                  <option value="6months">Mostly Controlled (6 മാസത്തിൽ ഒരിക്കൽ)</option>
                </select>
              </div>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => (() => {
      try {
        const key = "nt_last_weight_checkin_" + (selectedMember?.id || "global");
        localStorage.setItem(key, String(Date.now()));
      } catch {}
      setShowWeightReminder(false);
    })()}
                className="rounded-lg border border-[#e2ceb5] bg-[#fbf5ec] px-3 py-1.5 text-xs font-bold text-[#2a1b17]"
              >
                Skip / Later
              </button>
              <button
                type="button"
                onClick={handleSaveReminderWeight}
                className="rounded-lg bg-[#661c27] px-3 py-1.5 text-xs font-bold text-white"
              >
                Update Weight
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Gentle Suggestion Modal */}
      {showSuggestionModal && (() => {
        const sug = getGentleSuggestion();
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div className="w-full max-w-sm space-y-2.5 rounded-2xl border border-emerald-200 bg-white p-4 shadow-lg">
              <h3 className="text-sm font-black text-emerald-900">{sug.title}</h3>
              <p className="text-xs font-semibold text-[#2a1b17]">{sug.message}</p>
              <p className="whitespace-pre-line rounded-lg border border-emerald-100 bg-emerald-50/70 p-2.5 text-xs leading-relaxed text-emerald-950">
                {sug.tip}
              </p>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowSuggestionModal(false)}
                  className="rounded-lg bg-[#1e3a8a] px-4 py-1.5 text-xs font-bold text-white"
                >
                  OK
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      </main>

      {/* Footer */}
      <footer className="border-t border-[#e2ceb5] bg-[#fbf5ec] px-3 py-2.5 text-xs text-[#5a463f]">
        {!authenticated ? (
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowContactModal(true)}
                className="rounded border border-[#e2ceb5] bg-white px-2.5 py-1 font-bold text-[#2a1b17] hover:border-[#661c27]"
              >
                Contact Us
              </button>
              <button
                type="button"
                onClick={() => setShowAboutModal(true)}
                className="rounded border border-[#e2ceb5] bg-white px-2.5 py-1 font-bold text-[#2a1b17] hover:border-[#661c27]"
              >
                About
              </button>
            </div>
            <Link
              href="/admin"
              className="rounded border border-[#661c27]/30 bg-white px-2.5 py-1 font-bold text-[#661c27]"
            >
              Admin
            </Link>
          </div>
        ) : (
          <div className="mx-auto flex max-w-5xl items-center justify-center gap-2">
            <Link
              href="/statement"
              className="rounded-lg border border-[#e2ceb5] bg-white px-3 py-1.5 font-bold text-[#2a1b17] shadow-xs"
            >
              Previous Activities
            </Link>
            <Link
              href="/statement"
              className="rounded-lg bg-[#1e3a8a] px-3 py-1.5 font-bold text-white shadow-xs"
            >
              30 / 90 Days Chart (PDF)
            </Link>
          </div>
        )}
      </footer>

      {/* Login Modal */}
      {showLoginModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleLoginSubmit}
            className="w-full max-w-sm space-y-3 rounded-2xl border border-[#e2ceb5] bg-white p-5 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold">User Login</h2>
              <button
                type="button"
                onClick={() => setShowLoginModal(false)}
                className="text-xs font-bold text-[#6e5a52]"
              >
                Close
              </button>
            </div>
            <input
              type="tel"
              value={loginMobile}
              onChange={(e) => setLoginMobile(e.target.value)}
              placeholder="Mobile number"
              required
              className="h-11 w-full rounded-xl border border-[#e2ceb5] px-3 text-sm"
            />
            <input
              type="password"
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              placeholder="OTP / Password"
              required
              className="h-11 w-full rounded-xl border border-[#e2ceb5] px-3 text-sm"
            />
            {loginError && <p className="text-xs font-semibold text-red-700">{loginError}</p>}
            <button
              type="submit"
              className="h-11 w-full rounded-xl bg-[#661c27] text-sm font-bold text-white"
            >Family Login</button>
          </form>
        </div>
      )}

      {/* Contact Us Modal */}
      {showContactModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm space-y-3 rounded-2xl border border-[#e2ceb5] bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#f2e6d6] pb-2">
              <h2 className="text-base font-black text-[#661c27]">Contact Us</h2>
              <button
                type="button"
                onClick={() => setShowContactModal(false)}
                className="rounded-lg border border-[#e2ceb5] px-2.5 py-1 text-xs font-bold text-[#2a1b17]"
              >
                Close
              </button>
            </div>
            <div className="space-y-2 text-xs leading-relaxed text-[#2a1b17]">
              <div>
                <div className="text-[10px] font-bold uppercase text-[#6e5a52]">Address</div>
                <p className="font-bold">
                  STARTECNANDI, KATALUR POST, KOYILANDY, KOZHIKODE, KERALA, PIN 673529
                </p>
              </div>
              <div>
                <div className="text-[10px] font-bold uppercase text-[#6e5a52]">Email</div>
                <a
                  href="mailto:startechnandi@gmail.com"
                  className="font-bold text-[#1e3a8a] underline"
                >
                  startechnandi@gmail.com
                </a>
              </div>
              <div>
                <div className="text-[10px] font-bold uppercase text-[#6e5a52]">Mobile</div>
                <a href="tel:+919961895075" className="font-bold text-[#1e3a8a] underline">
                  +91 9961895075
                </a>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowContactModal(false)}
              className="h-10 w-full rounded-xl bg-[#661c27] text-xs font-extrabold text-white"
            >
              Close &amp; Back to Home
            </button>
          </div>
        </div>
      )}

      {/* About Modal */}
      {showAboutModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md space-y-3 rounded-2xl border border-[#e2ceb5] bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#f2e6d6] pb-2">
              <h2 className="text-base font-black text-[#1e3a8a]">About NutriTrack</h2>
              <button
                type="button"
                onClick={() => setShowAboutModal(false)}
                className="rounded-lg border border-[#e2ceb5] px-2.5 py-1 text-xs font-bold text-[#2a1b17]"
              >
                Close
              </button>
            </div>
            <div className="space-y-3 text-xs leading-relaxed text-[#2a1b17]">
              <p>
                <strong>NutriTrack</strong> is a simple daily food and calorie tracker designed
                for Kerala families. Check your ideal weight, track daily meals (Breakfast, Lunch,
                Dinner, Snacks), and download 30/90-day calorie summary charts. Photos are never
                stored on our server, and data older than 100 days is automatically removed.
              </p>
              <p className="border-t border-[#f2e6d6] pt-2.5">
                കേരളത്തിലെ കുടുംബങ്ങൾക്കായി തയ്യാറാക്കിയ ലളിതമായ ഒരു ഡെയിലി ഫുഡ് &amp; കലോറി
                ട്രാക്കറാണ് <strong>കേരള കാൽ</strong>. നിങ്ങളുടെ ഉയരത്തിനനുസരിച്ചുള്ള ശരിയായ
                തൂക്കം പരിശോധിക്കാനും, ദിവസേനയുള്ള ഭക്ഷണം (പ്രഭാതഭക്ഷണം, ഉച്ചഭക്ഷണം,
                രാത്രിഭക്ഷണം, സ്നാക്സ്) രേഖപ്പെടുത്താനും, 30/90 ദിവസത്തെ കലോറി ചാർട്ട് PDF ആയി
                ഡൗൺലോഡ് ചെയ്യാനും ഇതിലൂടെ സാധിക്കും. ഫോട്ടോകൾ സെർവറിൽ സേവ് ചെയ്യാറില്ല, 100
                ദിവസത്തിലധികം പഴക്കമുള്ള വിവരങ്ങൾ ഓട്ടോമാറ്റിക് ആയി ഡിലീറ്റ് ആകും.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAboutModal(false)}
              className="h-10 w-full rounded-xl bg-[#1e3a8a] text-xs font-extrabold text-white"
            >
              Close &amp; Back to Home
            </button>
          </div>
        </div>
      )}
    
      {/* Edit Member (DOB / Auto-Age / Details) Modal */}
      {editingMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-3">
          <form
            onSubmit={handleSaveMemberEdit}
            className="w-full max-w-sm space-y-2.5 rounded-2xl border border-[#e2ceb5] bg-white p-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-[#1e3a8a]">Edit Member Details</h3>
              <button
                type="button"
                onClick={() => setEditingMember(null)}
                className="rounded px-2 py-0.5 text-xs font-bold text-[#6e5a52] hover:bg-gray-100"
              >
                ✕
              </button>
            </div>
            <div>
              <label className="text-[11px] font-bold text-[#6e5a52]">Name</label>
              <input
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="mt-0.5 w-full rounded-lg border border-[#e2ceb5] px-2.5 py-1.5 text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] font-bold text-[#6e5a52]">Date of Birth (Auto Age)</label>
                <input
                  type="date"
                  value={editDob}
                  onChange={(e) => setEditDob(e.target.value)}
                  className="mt-0.5 w-full rounded-lg border border-[#e2ceb5] px-2 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-[#6e5a52]">Age (fallback)</label>
                <input
                  type="number"
                  value={editAge}
                  onChange={(e) => setEditAge(e.target.value)}
                  disabled={Boolean(editDob)}
                  placeholder={editDob ? "Auto" : "Age"}
                  className="mt-0.5 w-full rounded-lg border border-[#e2ceb5] px-2 py-1.5 text-xs disabled:bg-gray-100"
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-[11px] font-bold text-[#6e5a52]">Gender</label>
                <select
                  value={editGender}
                  onChange={(e) => setEditGender(e.target.value)}
                  className="mt-0.5 w-full rounded-lg border border-[#e2ceb5] px-1.5 py-1.5 text-xs"
                >
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] font-bold text-[#6e5a52]">Height (cm)</label>
                <input
                  type="number"
                  value={editHeight}
                  onChange={(e) => setEditHeight(e.target.value)}
                  className="mt-0.5 w-full rounded-lg border border-[#e2ceb5] px-2 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-[#6e5a52]">Weight (kg)</label>
                <input
                  type="number"
                  value={editWeight}
                  onChange={(e) => setEditWeight(e.target.value)}
                  className="mt-0.5 w-full rounded-lg border border-[#e2ceb5] px-2 py-1.5 text-xs"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setEditingMember(null)}
                className="rounded-lg border border-[#e2ceb5] px-3 py-1.5 text-xs font-bold text-[#6e5a52]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingMember}
                className="rounded-lg bg-[#1e3a8a] px-3 py-1.5 text-xs font-black text-white disabled:opacity-60"
              >
                {savingMember ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Positive Previous Month Report Modal */}
      {showPrevMonthReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-3">
          <div className="w-full max-w-sm space-y-3 rounded-2xl border border-emerald-200 bg-white p-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-[#1e3a8a]">Previous Month Report</h3>
              <button
                type="button"
                onClick={() => setShowPrevMonthReport(false)}
                className="rounded px-2 py-0.5 text-xs font-bold text-[#6e5a52] hover:bg-gray-100"
              >
                ✕
              </button>
            </div>
            <div className="space-y-1.5 rounded-xl bg-emerald-50/70 p-3 text-xs leading-relaxed text-[#2a1b17]">
              <p className="font-bold text-emerald-900">🌟 കഴിഞ്ഞ മാസം നിങ്ങൾ വളരെ നന്നായി ശ്രമിച്ചു!</p>
              <ul className="list-disc space-y-1 pl-4">
                <li>ആഹാര വിവരങ്ങൾ കൃത്യമായി ട്രാക്ക് ചെയ്യാൻ നിങ്ങൾ കാണിച്ച ശ്രദ്ധ പ്രശംസനീയമാണ്.</li>
                <li>നല്ല ശീലങ്ങൾ തുടരാൻ നിങ്ങൾ സ്ഥിരമായി ആപ്പ് ഉപയോഗിക്കുന്നത് വലിയ മാറ്റം ഉണ്ടാക്കും.</li>
                <li>നിങ്ങളുടെ പ്രോട്ടീനും വെള്ളത്തിന്റെ അളവും ശ്രദ്ധിക്കുന്നത് ആരോഗ്യത്തിന് വലിയ കരുത്താണ്.</li>
                <li>ഇതേ പോസിറ്റീവ് മനോഭാവം ഈ മാസവും നിലനിർത്താൻ നിങ്ങൾക്ക് കഴിയും!</li>
              </ul>
            </div>
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-2.5 text-xs font-semibold text-amber-900">
              💡 ഒരു ചെറിയ ശ്രദ്ധ: ഈ മാസം ദിവസവും കുറഞ്ഞത് 20–30 മിനിറ്റ് നടത്തവും, എണ്ണ/മധുരം അല്പം കുറയ്ക്കലും ശീലമാക്കൂ — മാറ്റം ഉടൻ കാണാം!
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setShowPrevMonthReport(false)}
                className="rounded-lg bg-[#1e3a8a] px-3 py-1.5 text-xs font-black text-white"
              >
                ശരി, നന്നായി!
              </button>
            </div>
          </div>
        </div>
      )}
</div>
  );
}

export default DashboardClient;