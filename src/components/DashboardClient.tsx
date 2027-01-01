"use client";

import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";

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
  memberKey: string;
  name: string;
  relation: string;
  isPrimary: boolean;
  age: number | null;
  gender: "male" | "female" | "other" | null;
  heightCm: number | null;
  weightKg: number | null;
  activityLevel: "sedentary" | "light" | "moderate" | "active" | "very_active" | null;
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
  bg: string;
  accent: string;
  kind:
    | "veggies"
    | "fruits"
    | "nuts"
    | "icecream"
    | "bakery"
    | "meatfish"
    | "meals"
    | "porotta"
    | "dosa";
}

const SHOWCASE_TILES: ShowcaseTile[] = [
  { id: "veggies", title: "Veggies", bg: "#ecfdf5", accent: "#16a34a", kind: "veggies" },
  { id: "fruits", title: "Fruits", bg: "#fff7ed", accent: "#ea580c", kind: "fruits" },
  { id: "nuts", title: "Nuts", bg: "#fefce8", accent: "#b45309", kind: "nuts" },
  { id: "icecream", title: "Ice Cream", bg: "#fdf2f8", accent: "#db2777", kind: "icecream" },
  { id: "bakery", title: "Bakery", bg: "#fffbeb", accent: "#d97706", kind: "bakery" },
  { id: "meatfish", title: "Meat & Fish", bg: "#fef2f2", accent: "#dc2626", kind: "meatfish" },
  { id: "meals", title: "Banana Leaf", bg: "#f0fdf4", accent: "#15803d", kind: "meals" },
  { id: "porotta", title: "Porotta", bg: "#fef3c7", accent: "#92400e", kind: "porotta" },
  { id: "dosa", title: "Dosa & Idli", bg: "#eff6ff", accent: "#1d4ed8", kind: "dosa" },
];

const ACTIVITY_MULTIPLIERS: Record<string, { label: string; factor: number }> = {
  sedentary: { label: "Desk / Sedentary", factor: 1.2 },
  light: { label: "Light / Teacher / Shop", factor: 1.375 },
  moderate: { label: "Moderate / Field Work", factor: 1.55 },
  active: { label: "Active / Daily Exercise", factor: 1.725 },
  very_active: { label: "Heavy Labor / Athlete", factor: 1.9 },
};

function todayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function TileArtwork({ kind }: { kind: ShowcaseTile["kind"] }) {
  return (
    <svg viewBox="0 0 120 84" className="h-16 w-full sm:h-20" aria-hidden="true">
      {kind === "veggies" && (
        <>
          <path d="M22 48h76l-8 24H30l-8-24z" fill="#b45309" />
          <circle cx="42" cy="40" r="14" fill="#22c55e" />
          <circle cx="66" cy="36" r="15" fill="#ef4444" />
          <circle cx="84" cy="44" r="11" fill="#f97316" />
        </>
      )}
      {kind === "fruits" && (
        <>
          <path d="M20 48h80l-9 24H29l-9-24z" fill="#92400e" />
          <circle cx="40" cy="38" r="13" fill="#facc15" />
          <circle cx="62" cy="35" r="14" fill="#fb7185" />
          <circle cx="82" cy="42" r="12" fill="#f97316" />
        </>
      )}
      {kind === "nuts" && (
        <>
          <ellipse cx="60" cy="54" rx="40" ry="18" fill="#fde68a" stroke="#b45309" strokeWidth="2.5" />
          <ellipse cx="44" cy="52" rx="9" ry="5" fill="#78350f" />
          <ellipse cx="61" cy="56" rx="10" ry="5" fill="#d97706" />
          <ellipse cx="78" cy="51" rx="8" ry="5" fill="#92400e" />
        </>
      )}
      {kind === "icecream" && (
        <>
          <path d="M44 48h32l-16 30-16-30z" fill="#d97706" />
          <circle cx="52" cy="36" r="15" fill="#5c2c16" />
          <circle cx="69" cy="38" r="13" fill="#fbcfe8" />
          <circle cx="60" cy="24" r="4" fill="#ef4444" />
        </>
      )}
      {kind === "bakery" && (
        <>
          <rect x="20" y="34" width="34" height="28" rx="6" fill="#f59e0b" />
          <circle cx="76" cy="48" r="20" fill="#fbbf24" stroke="#b45309" strokeWidth="3" />
          <circle cx="70" cy="44" r="4" fill="#dc2626" />
          <circle cx="83" cy="52" r="4" fill="#16a34a" />
        </>
      )}
      {kind === "meatfish" && (
        <>
          <ellipse cx="44" cy="48" rx="22" ry="15" fill="#b91c1c" />
          <ellipse cx="78" cy="50" rx="22" ry="12" fill="#0284c7" />
          <polygon points="98,50 112,41 112,59" fill="#0284c7" />
        </>
      )}
      {kind === "meals" && (
        <>
          <rect x="14" y="22" width="92" height="44" rx="14" fill="#22c55e" />
          <circle cx="64" cy="44" r="16" fill="#fef9c3" />
          <circle cx="34" cy="36" r="6" fill="#eab308" />
          <circle cx="34" cy="52" r="6" fill="#ef4444" />
          <circle cx="92" cy="44" r="6" fill="#f97316" />
        </>
      )}
      {kind === "porotta" && (
        <>
          <circle cx="44" cy="48" r="22" fill="#fef3c7" stroke="#d97706" strokeWidth="3" />
          <circle cx="74" cy="44" r="20" fill="#fde68a" stroke="#b45309" strokeWidth="2.5" />
          <circle cx="60" cy="58" r="10" fill="#991b1b" />
        </>
      )}
      {kind === "dosa" && (
        <>
          <ellipse cx="52" cy="48" rx="34" ry="15" fill="#f59e0b" />
          <circle cx="88" cy="38" r="8" fill="#ffffff" stroke="#cbd5e1" strokeWidth="2" />
          <circle cx="90" cy="56" r="8" fill="#f97316" />
        </>
      )}
    </svg>
  );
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

  // Auth & family members (1-5)
  const [authenticated, setAuthenticated] = useState(false);
  const [accountMobile, setAccountMobile] = useState("");
  const [householdName, setHouseholdName] = useState("");
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [activeMemberKey, setActiveMemberKey] = useState<string>("guest");
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [loginMobile, setLoginMobile] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [memberCountChoice, setMemberCountChoice] = useState<number>(3);
  const [newMemberName, setNewMemberName] = useState("");
  const [newMemberRelation, setNewMemberRelation] = useState("Self");
  const [newMemberAge, setNewMemberAge] = useState<number>(32);
  const [newMemberGender, setNewMemberGender] = useState<"male" | "female">("male");
  const [newMemberHeight, setNewMemberHeight] = useState<number>(170);
  const [newMemberWeight, setNewMemberWeight] = useState<number>(68);
  const [newMemberActivity, setNewMemberActivity] = useState<string>("moderate");
  const [editingMember, setEditingMember] = useState(false);
  const [showAddMember, setShowAddMember] = useState(false);
  const [memberSaveMsg, setMemberSaveMsg] = useState("");

  // Quick add food
  const [selectedFoodId, setSelectedFoodId] = useState<number>(0);
  const [mealSlot, setMealSlot] = useState<"breakfast" | "lunch" | "snacks" | "dinner">("lunch");
  const [multiplier, setMultiplier] = useState<number>(1);
  const [savingLog, setSavingLog] = useState(false);

  // TDEE / Calorie Chart Calculator
  const [age, setAge] = useState<number>(32);
  const [gender, setGender] = useState<"male" | "female">("male");
  const [heightCm, setHeightCm] = useState<number>(170);
  const [weightKg, setWeightKg] = useState<number>(68);
  const [activity, setActivity] = useState<string>("moderate");

  // Photo scan -> item-by-item breakdown
  const [photoItems, setPhotoItems] = useState<PhotoItem[]>([]);
  const [photoSummary, setPhotoSummary] = useState<string>("");
  const [scanningPhoto, setScanningPhoto] = useState(false);

  const activeMember = useMemo(
    () => members.find((m) => m.memberKey === activeMemberKey) ?? null,
    [members, activeMemberKey],
  );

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

  const totals = useMemo(() => {
    return logs.reduce(
      (acc, item) => ({
        calories: acc.calories + item.calculatedCalories,
        protein: acc.protein + item.calculatedProteinG,
        carbs: acc.carbs + item.calculatedCarbsG,
        fat: acc.fat + item.calculatedFatG,
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 },
    );
  }, [logs]);

  const leftCalories = goals.calorieTarget - totals.calories;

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
      setHouseholdName(data.account.householdName);
      const list = data.members ?? [];
      setMembers(list);
      const cookieMatch = document.cookie
        .split("; ")
        .find((row) => row.startsWith("kerala_cal_member="))
        ?.split("=")[1];
      if (cookieMatch && list.some((m) => m.memberKey === cookieMatch)) {
        setActiveMemberKey(cookieMatch);
      } else if (list[0]) {
        setActiveMemberKey(list[0].memberKey);
      }
    } else {
      setAuthenticated(false);
      setMembers([]);
      setActiveMemberKey("guest");
    }
  }

  async function loadFoods() {
    const res = await fetch("/api/foods", { cache: "no-store" });
    if (!res.ok) return;
    const data = (await res.json()) as { foods?: FoodItem[] } | FoodItem[];
    const list = Array.isArray(data) ? data : data.foods ?? [];
    setFoods(list);
    if (list[0] && selectedFoodId === 0) setSelectedFoodId(list[0].id);
  }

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
    void loadLogsAndGoals(activeMemberKey, loggedDate);
    if (activeMember) {
      if (activeMember.age) setAge(activeMember.age);
      if (activeMember.gender === "female" || activeMember.gender === "male") {
        setGender(activeMember.gender);
      }
      if (activeMember.heightCm) setHeightCm(activeMember.heightCm);
      if (activeMember.weightKg) setWeightKg(activeMember.weightKg);
      if (activeMember.activityLevel) setActivity(activeMember.activityLevel);
    }
  }, [activeMemberKey, loggedDate, activeMember]);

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
    setHouseholdName(data.account.householdName);
    const list = data.members ?? [];
    setMembers(list);
    if (list[0]) setActiveMemberKey(list[0].memberKey);
    setShowLoginModal(false);
    setLoginPassword("");
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setAuthenticated(false);
    setMembers([]);
    setActiveMemberKey("guest");
  }

  async function handleSetupMemberCount() {
    const res = await fetch("/api/auth/members", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "setup-count", count: memberCountChoice }),
    });
    if (res.ok) {
      const data = (await res.json()) as { members?: FamilyMember[] };
      const list = data.members ?? [];
      setMembers(list);
      if (list[0]) setActiveMemberKey(list[0].memberKey);
    }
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
        relation: newMemberRelation.trim() || "Self",
        age: newMemberAge,
        gender: newMemberGender,
        heightCm: newMemberHeight,
        weightKg: newMemberWeight,
        activityLevel: newMemberActivity,
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as { members?: FamilyMember[]; member?: FamilyMember };
      setMembers(data.members ?? []);
      setNewMemberName("");
      setShowAddMember(false);
      setMemberSaveMsg("Added.");
      if (data.member) setActiveMemberKey(data.member.memberKey);
    }
  }

  async function handleSaveActiveMemberStats(e: FormEvent) {
    e.preventDefault();
    if (!activeMember) return;
    setMemberSaveMsg("");
    const res = await fetch("/api/auth/members", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "update-member",
        memberId: activeMember.id,
        name: activeMember.name,
        relation: activeMember.relation,
        age,
        gender,
        heightCm,
        weightKg,
        activityLevel: activity,
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as { members?: FamilyMember[] };
      setMembers(data.members ?? []);
      setEditingMember(false);
      setMemberSaveMsg("Saved.");
      await loadLogsAndGoals(activeMember.memberKey, loggedDate);
    }
  }

  async function handleSelectMemberKey(nextKey: string) {
    setActiveMemberKey(nextKey);
    const found = members.find((m) => m.memberKey === nextKey);
    if (found) {
      await fetch("/api/auth/members", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "select-member", memberId: found.id }),
      });
    }
  }

  async function handleApplyTdeeGoal() {
    const target = tdeeResult.normal;
    const nextGoals: GoalsState = {
      calorieTarget: target,
      proteinTargetG: Math.round((target * 0.2) / 4),
      carbsTargetG: Math.round((target * 0.5) / 4),
      fatTargetG: Math.round((target * 0.3) / 9),
    };
    setGoals(nextGoals);
    await fetch("/api/goals", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userKey: activeMemberKey, ...nextGoals }),
    });
  }

  async function handleAddFoodLog(e: FormEvent) {
    e.preventDefault();
    const food = foods.find((f) => f.id === selectedFoodId) ?? foods[0];
    if (!food) return;
    setSavingLog(true);
    try {
      const res = await fetch("/api/logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userKey: activeMemberKey,
          foodId: food.id,
          loggedDate,
          mealSlot,
          multiplier,
          oilAdjustment: 0,
        }),
      });
      if (res.ok) {
        await loadLogsAndGoals(activeMemberKey, loggedDate);
      }
    } finally {
      setSavingLog(false);
    }
  }

  async function handlePhotoChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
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
    const res = await fetch("/api/logs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userKey: activeMemberKey,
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
        mealSlot,
      }),
    });
    if (res.ok) {
      await loadLogsAndGoals(activeMemberKey, loggedDate);
    }
  }

  async function handleDeleteLog(id: number) {
    const res = await fetch(`/api/logs/${id}`, { method: "DELETE" });
    if (res.ok) {
      setLogs((prev) => prev.filter((item) => item.id !== id));
    }
  }

  return (
    <div className="min-h-screen bg-[#f7efe4] text-[#2a1b17]">
      {/* Header: White box + Red script text + thin black outline */}
      <header className="sticky top-0 z-20 border-b border-[#e2ceb5] bg-[#fbf5ec]/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-3 py-2">
          <div className="leading-tight">
            <div className="flex items-center gap-1.5">
              <span className="text-lg font-black text-[#2a1b17]">Kerala Cal</span>
              <span className="rounded bg-[#1d4ed8] px-1.5 py-0.5 text-[9px] font-bold uppercase text-white">
                PWA
              </span>
            </div>
            <span className="font-tagline mt-0.5 inline-block rounded-md border border-[#d6c2a8] bg-white px-2 py-0.5 text-xs font-bold tracking-wide text-[#dc2626] [text-shadow:0_0_1px_#000,-0.6px_0_#000,0.6px_0_#000,0_-0.6px_#000,0_0.6px_#000]">
              Food is a habit, not a &apos;have it&apos;.
            </span>
          </div>

          <div className="flex items-center gap-1.5">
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
                title={householdName || accountMobile}
              >
                Logout
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowLoginModal(true)}
                className="rounded-lg bg-[#661c27] px-3 py-1 text-xs font-bold text-white"
              >
                Login
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-2.5 px-3 py-2.5">
        {/* Hero Banner (keep as-is) */}
        <section className="flex items-center justify-between rounded-2xl border border-[#e2ceb5] bg-[#1e3a8a] px-4 py-2.5 text-white">
          <div className="leading-snug">
            <h1 className="text-base font-black">Daily Food Tracker</h1>
            <p className="text-xs text-blue-100">
              Active profile: <strong>{activeMember ? activeMember.name : "Guest"}</strong>
            </p>
          </div>
          <span
            className={`rounded-lg px-2.5 py-1 text-xs font-black ${
              leftCalories < 0 ? "bg-rose-500 text-white" : "bg-amber-300 text-[#1e3a8a]"
            }`}
          >
            {totals.calories} / {goals.calorieTarget} ({leftCalories})
          </span>
        </section>

        {/* Normal Range Strip (keep as-is) */}
        <section className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#e2ceb5] bg-white px-3 py-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded bg-amber-50 px-2 py-0.5 font-bold text-amber-900">
              Under &lt;{tdeeResult.under}
            </span>
            <span className="rounded bg-emerald-50 px-2 py-0.5 font-bold text-emerald-900">
              Normal {tdeeResult.normal}
            </span>
            <span className="rounded bg-rose-50 px-2 py-0.5 font-bold text-rose-900">
              Over &gt;{tdeeResult.over}
            </span>
          </div>
          <button
            type="button"
            onClick={() => void handleApplyTdeeGoal()}
            className="rounded-lg bg-[#1e3a8a] px-2.5 py-1 font-bold text-white"
          >
            Set {tdeeResult.normal}
          </button>
        </section>

        {/* Guest Showcase: 3x3 Kerala Food & Ingredients Grid (no camera/diary for outsiders) */}
        {!authenticated ? (
          <section className="rounded-2xl border border-[#e2ceb5] bg-white p-2.5">
            <div className="grid grid-cols-3 gap-2">
              {SHOWCASE_TILES.map((tile) => (
                <button
                  key={tile.id}
                  type="button"
                  onClick={() => setShowLoginModal(true)}
                  style={{ backgroundColor: tile.bg }}
                  className="flex flex-col items-center justify-between rounded-xl border border-[#eadbc8] p-1.5 text-center transition hover:scale-[1.01]"
                >
                  <TileArtwork kind={tile.kind} />
                  <span
                    className="mt-0.5 text-[11px] font-extrabold leading-tight"
                    style={{ color: tile.accent }}
                  >
                    {tile.title}
                  </span>
                </button>
              ))}
            </div>
          </section>
        ) : (
          <>
            {/* Single-line Family Selector */}
            <section className="rounded-xl border border-[#e2ceb5] bg-white px-3 py-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-[#661c27]">Family</span>
                  {members.length > 0 ? (
                    <select
                      value={activeMemberKey}
                      onChange={(e) => void handleSelectMemberKey(e.target.value)}
                      className="rounded-lg border border-[#e2ceb5] bg-[#fbf5ec] px-2.5 py-1 text-xs font-bold"
                    >
                      {members.map((m) => (
                        <option key={m.id} value={m.memberKey}>
                          {m.name}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <select
                        value={memberCountChoice}
                        onChange={(e) => setMemberCountChoice(Number(e.target.value))}
                        className="rounded border border-[#e2ceb5] px-2 py-1 text-xs"
                      >
                        {[1, 2, 3, 4, 5].map((n) => (
                          <option key={n} value={n}>
                            {n}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={handleSetupMemberCount}
                        className="rounded bg-[#661c27] px-2.5 py-1 text-xs font-bold text-white"
                      >
                        Create
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  {activeMember && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingMember((v) => !v);
                        setShowAddMember(false);
                      }}
                      className="rounded-lg border border-[#e2ceb5] px-2.5 py-1 text-xs font-semibold"
                    >
                      Edit Stats
                    </button>
                  )}
                  {members.length < 5 && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowAddMember((v) => !v);
                        setEditingMember(false);
                      }}
                      className="rounded-lg bg-[#2a1b17] px-2.5 py-1 text-xs font-semibold text-white"
                    >
                      + Add
                    </button>
                  )}
                  {memberSaveMsg && (
                    <span className="text-[11px] font-bold text-emerald-700">{memberSaveMsg}</span>
                  )}
                </div>
              </div>

              {editingMember && activeMember && (
                <form
                  onSubmit={handleSaveActiveMemberStats}
                  className="mt-2 grid grid-cols-2 gap-1.5 border-t border-[#f1e5d6] pt-2 sm:grid-cols-6"
                >
                  <input
                    type="number"
                    value={age}
                    onChange={(e) => setAge(Number(e.target.value) || 25)}
                    placeholder="Age"
                    className="rounded border border-[#e2ceb5] px-2 py-1 text-xs"
                  />
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value as "male" | "female")}
                    className="rounded border border-[#e2ceb5] px-2 py-1 text-xs"
                  >
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                  </select>
                  <input
                    type="number"
                    value={heightCm}
                    onChange={(e) => setHeightCm(Number(e.target.value) || 165)}
                    placeholder="cm"
                    className="rounded border border-[#e2ceb5] px-2 py-1 text-xs"
                  />
                  <input
                    type="number"
                    value={weightKg}
                    onChange={(e) => setWeightKg(Number(e.target.value) || 60)}
                    placeholder="kg"
                    className="rounded border border-[#e2ceb5] px-2 py-1 text-xs"
                  />
                  <select
                    value={activity}
                    onChange={(e) => setActivity(e.target.value)}
                    className="rounded border border-[#e2ceb5] px-2 py-1 text-xs"
                  >
                    {Object.entries(ACTIVITY_MULTIPLIERS).map(([key, info]) => (
                      <option key={key} value={key}>
                        {info.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    className="rounded bg-[#661c27] px-2.5 py-1 text-xs font-bold text-white"
                  >
                    Save
                  </button>
                </form>
              )}

              {showAddMember && members.length < 5 && (
                <form
                  onSubmit={handleAddMember}
                  className="mt-2 grid grid-cols-2 gap-1.5 border-t border-[#f1e5d6] pt-2 sm:grid-cols-7"
                >
                  <input
                    type="text"
                    value={newMemberName}
                    onChange={(e) => setNewMemberName(e.target.value)}
                    placeholder="Name"
                    required
                    className="rounded border border-[#e2ceb5] px-2 py-1 text-xs"
                  />
                  <input
                    type="text"
                    value={newMemberRelation}
                    onChange={(e) => setNewMemberRelation(e.target.value)}
                    placeholder="Relation"
                    className="rounded border border-[#e2ceb5] px-2 py-1 text-xs"
                  />
                  <input
                    type="number"
                    value={newMemberAge}
                    onChange={(e) => setNewMemberAge(Number(e.target.value) || 25)}
                    placeholder="Age"
                    className="rounded border border-[#e2ceb5] px-2 py-1 text-xs"
                  />
                  <select
                    value={newMemberGender}
                    onChange={(e) => setNewMemberGender(e.target.value as "male" | "female")}
                    className="rounded border border-[#e2ceb5] px-2 py-1 text-xs"
                  >
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                  </select>
                  <input
                    type="number"
                    value={newMemberHeight}
                    onChange={(e) => setNewMemberHeight(Number(e.target.value) || 165)}
                    placeholder="cm"
                    className="rounded border border-[#e2ceb5] px-2 py-1 text-xs"
                  />
                  <input
                    type="number"
                    value={newMemberWeight}
                    onChange={(e) => setNewMemberWeight(Number(e.target.value) || 60)}
                    placeholder="kg"
                    className="rounded border border-[#e2ceb5] px-2 py-1 text-xs"
                  />
                  <button
                    type="submit"
                    className="rounded bg-[#2a1b17] px-2.5 py-1 text-xs font-bold text-white"
                  >
                    Add
                  </button>
                  <select
                    value={newMemberActivity}
                    onChange={(e) => setNewMemberActivity(e.target.value)}
                    className="col-span-2 rounded border border-[#e2ceb5] px-2 py-1 text-xs sm:col-span-7"
                  >
                    {Object.entries(ACTIVITY_MULTIPLIERS).map(([key, info]) => (
                      <option key={key} value={key}>
                        {info.label}
                      </option>
                    ))}
                  </select>
                </form>
              )}
            </section>

            {/* Logged-in Diary + Camera Capture/Upload */}
            <section className="space-y-2.5 rounded-xl border border-[#e2ceb5] bg-white p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold">
                  Diary ({logs.length}) · {totals.calories} kcal
                </span>
                <span className="text-[#6e5a52]">
                  P {Math.round(totals.protein)}g · C {Math.round(totals.carbs)}g · F{" "}
                  {Math.round(totals.fat)}g
                </span>
              </div>

              <form onSubmit={handleAddFoodLog} className="grid grid-cols-1 gap-1.5 sm:grid-cols-12">
                <select
                  value={selectedFoodId}
                  onChange={(e) => setSelectedFoodId(Number(e.target.value))}
                  className="rounded-lg border border-[#e2ceb5] bg-[#fbf5ec] px-2.5 py-1.5 text-xs sm:col-span-6"
                >
                  {foods.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.nameEn} ({f.calories})
                    </option>
                  ))}
                </select>
                <select
                  value={mealSlot}
                  onChange={(e) =>
                    setMealSlot(e.target.value as "breakfast" | "lunch" | "snacks" | "dinner")
                  }
                  className="rounded-lg border border-[#e2ceb5] bg-white px-2 py-1.5 text-xs sm:col-span-3"
                >
                  <option value="breakfast">Breakfast</option>
                  <option value="lunch">Lunch</option>
                  <option value="snacks">Snacks</option>
                  <option value="dinner">Dinner</option>
                </select>
                <div className="flex gap-1.5 sm:col-span-3">
                  <input
                    type="number"
                    step="0.5"
                    min="0.5"
                    value={multiplier}
                    onChange={(e) => setMultiplier(Number(e.target.value) || 1)}
                    className="w-14 rounded-lg border border-[#e2ceb5] px-2 py-1.5 text-xs"
                  />
                  <button
                    type="submit"
                    disabled={savingLog}
                    className="flex-1 rounded-lg bg-[#661c27] px-2.5 py-1.5 text-xs font-bold text-white"
                  >
                    + Add
                  </button>
                </div>
              </form>

              <div className="max-h-48 divide-y divide-[#f2e6d6] overflow-y-auto rounded-lg border border-[#f2e6d6] px-2.5">
                {logs.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-center justify-between gap-2 py-1.5 text-xs"
                  >
                    <div className="truncate">
                      <span className="font-bold">
                        {log.customName || `Food #${log.foodId ?? ""}`}
                      </span>
                      <span className="ml-1.5 text-[#6e5a52]">· {log.mealSlot}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[#661c27]">{log.calculatedCalories}</span>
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
                {logs.length === 0 && (
                  <div className="py-3 text-center text-xs text-[#6e5a52]">No meals logged.</div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#661c27] px-3 py-2.5 text-xs font-bold text-white">
                  <svg
                    className="h-4 w-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                    <circle cx="12" cy="13" r="4" />
                  </svg>
                  <span>{scanningPhoto ? "Scanning..." : "Capture Photo"}</span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={(e) => void handlePhotoChange(e)}
                    className="hidden"
                  />
                </label>
                <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#d9be9d] bg-[#fbf5ec] px-3 py-2.5 text-xs font-bold text-[#2a1b17]">
                  <span>Upload Meal Photo</span>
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
                        className="rounded bg-[#661c27] px-2 py-0.5 text-[11px] font-bold text-white"
                      >
                        + Add
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </main>

      {/* Compact Footer */}
      <footer className="border-t border-[#e2ceb5] bg-[#fbf5ec] px-3 py-2.5 text-xs text-[#5a463f]">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <span className="font-bold text-[#2a1b17]">Kerala Cal · 9961895075</span>
          <Link
            href="/admin"
            className="rounded border border-[#661c27]/30 bg-white px-2.5 py-0.5 font-bold text-[#661c27]"
          >
            Admin
          </Link>
        </div>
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
              className="w-full rounded-xl border border-[#e2ceb5] px-3 py-2 text-sm"
            />
            <input
              type="password"
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              placeholder="OTP / Password"
              required
              className="w-full rounded-xl border border-[#e2ceb5] px-3 py-2 text-sm"
            />
            {loginError && <p className="text-xs font-semibold text-red-700">{loginError}</p>}
            <button
              type="submit"
              className="w-full rounded-xl bg-[#661c27] py-2 text-sm font-bold text-white"
            >
              Login
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

export default DashboardClient;