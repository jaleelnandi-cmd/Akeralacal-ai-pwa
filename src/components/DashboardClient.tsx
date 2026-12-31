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

export function DashboardClient(props: { initialData?: unknown }) {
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
  const [newMemberRelation, setNewMemberRelation] = useState("Family");
  const [newMemberAge, setNewMemberAge] = useState<number>(32);
  const [newMemberGender, setNewMemberGender] = useState<"male" | "female">("male");
  const [newMemberHeight, setNewMemberHeight] = useState<number>(170);
  const [newMemberWeight, setNewMemberWeight] = useState<number>(68);
  const [newMemberActivity, setNewMemberActivity] = useState<string>("moderate");
  const [editingMember, setEditingMember] = useState(false);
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

  const statusLabel = useMemo(() => {
    if (totals.calories < tdeeResult.under) return "Under Target";
    if (totals.calories > tdeeResult.over) return "Over Target";
    return "Normal Range";
  }, [totals.calories, tdeeResult]);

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
        relation: newMemberRelation.trim() || "Family",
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
      setMemberSaveMsg("Member added with auto-calculated TDEE target.");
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
      setMemberSaveMsg("Profile stats & TDEE target updated.");
      await loadLogsAndGoals(activeMember.memberKey, loggedDate);
    }
  }

  async function handleSelectMember(member: FamilyMember) {
    setActiveMemberKey(member.memberKey);
    await fetch("/api/auth/members", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "select-member", memberId: member.id }),
    });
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
        setPhotoSummary(data.summary ?? "Item-by-item meal estimate");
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
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-[#e2ceb5] bg-[#fbf5ec]/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xl font-black tracking-tight text-[#2a1b17]">
                Kerala Cal AI
              </span>
              <span className="rounded-full bg-[#661c27] px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                PWA
              </span>
            </div>
            <p className="font-tagline mt-0.5 inline-block text-sm tracking-wide text-[#9c27b0]">
              Food is a habit, not a &apos;have it&apos;.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={loggedDate}
              onChange={(e) => setLoggedDate(e.target.value)}
              className="rounded-xl border border-[#e2ceb5] bg-white px-3 py-2 text-sm font-semibold"
            />
            {authenticated ? (
              <div className="flex items-center gap-2">
                <span className="rounded-xl border border-[#e2ceb5] bg-white px-3 py-2 text-xs font-semibold">
                  {householdName || accountMobile}
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-xl border border-[#661c27]/30 bg-white px-3 py-2 text-xs font-bold text-[#661c27] hover:bg-[#661c27] hover:text-white"
                >
                  Logout
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowLoginModal(true)}
                className="rounded-xl bg-[#661c27] px-4 py-2 text-sm font-bold text-white hover:bg-[#4e141d]"
              >
                User Login
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6">
        {/* Hero */}
        <section className="rounded-3xl bg-[#5b1721] px-6 py-6 text-white shadow-sm">
          <p className="font-tagline inline-block rounded-md bg-[#fff8ec] px-3 py-0.5 text-sm tracking-wide text-[#9c27b0]">
            Food is a habit, not a &apos;have it&apos;.
          </p>
          <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-3xl font-black tracking-tight">Your Daily Food Tracker</h1>
              <p className="mt-1 text-sm text-[#f7e6d5]">
                Active profile: <strong>{activeMember ? activeMember.name : "Guest"}</strong> ·{" "}
                Status: <strong>{statusLabel}</strong>
              </p>
            </div>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-2xl bg-white/10 px-4 py-2.5">
                <div className="text-[11px] uppercase text-[#f7e6d5]">Target</div>
                <div className="text-xl font-black">{goals.calorieTarget}</div>
              </div>
              <div className="rounded-2xl bg-white/10 px-4 py-2.5">
                <div className="text-[11px] uppercase text-[#f7e6d5]">Eaten</div>
                <div className="text-xl font-black text-[#ffcf70]">{totals.calories}</div>
              </div>
              <div className="rounded-2xl bg-white/10 px-4 py-2.5">
                <div className="text-[11px] uppercase text-[#f7e6d5]">Left</div>
                <div className={`text-xl font-black ${goals.calorieTarget - totals.calories < 0 ? "text-rose-300" : ""}`}>
                  {goals.calorieTarget - totals.calories}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Family Members (1-5) when logged in */}
        {authenticated && (
          <section className="rounded-2xl border border-[#e2ceb5] bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold">Family Profiles ({members.length} / 5)</h2>
                <p className="text-xs text-[#6e5a52]">
                  Select a member name to open their separate food diary.
                </p>
              </div>
              {members.length === 0 && (
                <div className="flex items-center gap-2">
                  <label className="text-xs font-semibold">How many members?</label>
                  <select
                    value={memberCountChoice}
                    onChange={(e) => setMemberCountChoice(Number(e.target.value))}
                    className="rounded-lg border border-[#e2ceb5] px-2.5 py-1.5 text-sm"
                  >
                    {[1, 2, 3, 4, 5].map((n) => (
                      <option key={n} value={n}>
                        {n} Members
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleSetupMemberCount}
                    className="rounded-lg bg-[#661c27] px-3 py-1.5 text-xs font-bold text-white"
                  >
                    Create Profiles
                  </button>
                </div>
              )}
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {members.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => void handleSelectMember(m)}
                  className={`rounded-xl border px-3.5 py-2 text-sm font-bold transition ${
                    m.memberKey === activeMemberKey
                      ? "border-[#661c27] bg-[#661c27] text-white"
                      : "border-[#e2ceb5] bg-[#fbf5ec] text-[#2a1b17] hover:bg-[#f2e5d2]"
                  }`}
                >
                  {m.name} <span className="text-xs opacity-80">({m.relation})</span>
                </button>
              ))}
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              {activeMember && (
                <button
                  type="button"
                  onClick={() => setEditingMember((v) => !v)}
                  className="rounded-lg border border-[#e2ceb5] bg-[#fbf5ec] px-3 py-1.5 text-xs font-bold text-[#661c27]"
                >
                  {editingMember ? "Close Edit Stats" : `Edit ${activeMember.name}'s Age / Weight / Job`}
                </button>
              )}
              {memberSaveMsg && (
                <span className="text-xs font-semibold text-emerald-700">{memberSaveMsg}</span>
              )}
            </div>

            {editingMember && activeMember && (
              <form
                onSubmit={handleSaveActiveMemberStats}
                className="mt-3 grid gap-2 rounded-xl border border-[#eadbc8] bg-[#fffaf3] p-3 sm:grid-cols-6"
              >
                <input
                  type="number"
                  value={age}
                  onChange={(e) => setAge(Number(e.target.value) || 25)}
                  placeholder="Age"
                  className="rounded-lg border border-[#e2ceb5] bg-white px-2.5 py-1.5 text-xs"
                />
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value as "male" | "female")}
                  className="rounded-lg border border-[#e2ceb5] bg-white px-2.5 py-1.5 text-xs"
                >
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                </select>
                <input
                  type="number"
                  value={heightCm}
                  onChange={(e) => setHeightCm(Number(e.target.value) || 165)}
                  placeholder="Height cm"
                  className="rounded-lg border border-[#e2ceb5] bg-white px-2.5 py-1.5 text-xs"
                />
                <input
                  type="number"
                  value={weightKg}
                  onChange={(e) => setWeightKg(Number(e.target.value) || 60)}
                  placeholder="Weight kg"
                  className="rounded-lg border border-[#e2ceb5] bg-white px-2.5 py-1.5 text-xs"
                />
                <select
                  value={activity}
                  onChange={(e) => setActivity(e.target.value)}
                  className="rounded-lg border border-[#e2ceb5] bg-white px-2.5 py-1.5 text-xs"
                >
                  {Object.entries(ACTIVITY_MULTIPLIERS).map(([key, info]) => (
                    <option key={key} value={key}>{info.label}</option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="rounded-lg bg-[#661c27] px-3 py-1.5 text-xs font-bold text-white"
                >
                  Save &amp; Sync Target
                </button>
              </form>
            )}

            {members.length < 5 && (
              <form onSubmit={handleAddMember} className="mt-4 grid gap-2 sm:grid-cols-7">
                <input
                  type="text"
                  value={newMemberName}
                  onChange={(e) => setNewMemberName(e.target.value)}
                  placeholder="Name (e.g. Amma)"
                  className="rounded-xl border border-[#e2ceb5] px-3 py-2 text-xs sm:col-span-2"
                />
                <input
                  type="text"
                  value={newMemberRelation}
                  onChange={(e) => setNewMemberRelation(e.target.value)}
                  placeholder="Relation"
                  className="rounded-xl border border-[#e2ceb5] px-3 py-2 text-xs"
                />
                <input
                  type="number"
                  value={newMemberAge}
                  onChange={(e) => setNewMemberAge(Number(e.target.value) || 25)}
                  placeholder="Age"
                  className="rounded-xl border border-[#e2ceb5] px-3 py-2 text-xs"
                />
                <select
                  value={newMemberGender}
                  onChange={(e) => setNewMemberGender(e.target.value as "male" | "female")}
                  className="rounded-xl border border-[#e2ceb5] px-3 py-2 text-xs"
                >
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                </select>
                <input
                  type="number"
                  value={newMemberHeight}
                  onChange={(e) => setNewMemberHeight(Number(e.target.value) || 165)}
                  placeholder="Height cm"
                  className="rounded-xl border border-[#e2ceb5] px-3 py-2 text-xs"
                />
                <div className="flex gap-1.5">
                  <input
                    type="number"
                    value={newMemberWeight}
                    onChange={(e) => setNewMemberWeight(Number(e.target.value) || 60)}
                    placeholder="Kg"
                    className="w-16 rounded-xl border border-[#e2ceb5] px-2 py-2 text-xs"
                  />
                  <button
                    type="submit"
                    className="flex-1 rounded-xl bg-[#2a1b17] px-3 py-2 text-xs font-bold text-white"
                  >
                    + Add
                  </button>
                </div>
                <select
                  value={newMemberActivity}
                  onChange={(e) => setNewMemberActivity(e.target.value)}
                  className="rounded-xl border border-[#e2ceb5] px-3 py-2 text-xs sm:col-span-2"
                >
                  {Object.entries(ACTIVITY_MULTIPLIERS).map(([key, info]) => (
                    <option key={key} value={key}>{info.label}</option>
                  ))}
                </select>
              </form>
            )}
          </section>
        )}

        {/* Split Workspace: Left = TDEE Calorie Chart + Photo Scan, Right = Food Diary */}
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-5">
            {/* TDEE / Calorie Chart */}
            <section className="rounded-2xl border border-[#e2ceb5] bg-white p-5 shadow-sm">
              <h2 className="text-base font-bold">Calorie &amp; TDEE Chart Checker</h2>
              <p className="text-xs text-[#6e5a52]">
                Check Under, Normal, and Over calorie ranges by age, gender, height, weight, and
                job.
              </p>

              <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                <label className="space-y-1">
                  <span className="text-xs font-semibold">Age</span>
                  <input
                    type="number"
                    value={age}
                    onChange={(e) => setAge(Number(e.target.value) || 18)}
                    className="w-full rounded-xl border border-[#e2ceb5] px-3 py-2"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-xs font-semibold">Gender</span>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value as "male" | "female")}
                    className="w-full rounded-xl border border-[#e2ceb5] px-3 py-2"
                  >
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-xs font-semibold">Height (cm)</span>
                  <input
                    type="number"
                    value={heightCm}
                    onChange={(e) => setHeightCm(Number(e.target.value) || 150)}
                    className="w-full rounded-xl border border-[#e2ceb5] px-3 py-2"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-xs font-semibold">Weight (kg)</span>
                  <input
                    type="number"
                    value={weightKg}
                    onChange={(e) => setWeightKg(Number(e.target.value) || 50)}
                    className="w-full rounded-xl border border-[#e2ceb5] px-3 py-2"
                  />
                </label>
                <label className="col-span-2 space-y-1">
                  <span className="text-xs font-semibold">Job / Activity Level</span>
                  <select
                    value={activity}
                    onChange={(e) => setActivity(e.target.value)}
                    className="w-full rounded-xl border border-[#e2ceb5] px-3 py-2"
                  >
                    {Object.entries(ACTIVITY_MULTIPLIERS).map(([key, info]) => (
                      <option key={key} value={key}>
                        {info.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-2.5">
                  <div className="font-semibold text-amber-900">Under</div>
                  <div className="mt-0.5 text-sm font-black text-amber-950">
                    &lt; {tdeeResult.under}
                  </div>
                </div>
                <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-2.5">
                  <div className="font-semibold text-emerald-900">Normal</div>
                  <div className="mt-0.5 text-sm font-black text-emerald-950">
                    {tdeeResult.normal}
                  </div>
                </div>
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-2.5">
                  <div className="font-semibold text-rose-900">Over</div>
                  <div className="mt-0.5 text-sm font-black text-rose-950">
                    &gt; {tdeeResult.over}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => void handleApplyTdeeGoal()}
                className="mt-4 w-full rounded-xl bg-[#661c27] py-2.5 text-sm font-bold text-white hover:bg-[#4e141d]"
              >
                Apply {tdeeResult.normal} kcal as Daily Target
              </button>
            </section>

            {/* Photo Scan -> Item-by-Item Breakdown */}
            <section className="rounded-2xl border border-[#e2ceb5] bg-white p-5 shadow-sm">
              <h2 className="text-base font-bold">Camera Meal Breakdown (Before Eating)</h2>
              <p className="text-xs text-[#6e5a52]">
                Take or upload a meal photo to inspect rice, sambar, fish, and upperi calories
                individually.
              </p>

              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#661c27] px-4 py-3.5 text-sm font-bold text-white shadow-sm hover:bg-[#4e141d]">
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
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

                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#d9be9d] bg-[#fbf5ec] px-4 py-3.5 text-sm font-bold text-[#2a1b17] hover:bg-[#f2e5d2]">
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
                <p className="mt-3 text-xs font-semibold text-[#5b1721]">{photoSummary}</p>
              )}

              {photoItems.length > 0 && (
                <div className="mt-3 space-y-2">
                  {photoItems.map((item, idx) => (
                    <div
                      key={`${item.name}-${idx}`}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[#eadbc8] bg-[#fffcf7] px-3 py-2 text-xs"
                    >
                      <div>
                        <div className="font-bold text-[#2a1b17]">{item.name}</div>
                        <div className="text-[#6e5a52]">
                          {item.portion} · {item.calories} kcal · P {item.proteinG}g / C{" "}
                          {item.carbsG}g / F {item.fatG}g
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleLogPhotoItem(item)}
                        className="rounded-lg bg-[#661c27] px-2.5 py-1.5 font-bold text-white"
                      >
                        + Add
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Right: Food Diary & Quick Log */}
          <section className="space-y-4 rounded-2xl border border-[#e2ceb5] bg-white p-5 shadow-sm lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold">Food Diary</h2>
                <p className="text-xs text-[#6e5a52]">
                  {logs.length} items · {totals.calories.toLocaleString()} kcal · P{" "}
                  {Math.round(totals.protein)}g · C {Math.round(totals.carbs)}g · F{" "}
                  {Math.round(totals.fat)}g
                </p>
              </div>
            </div>

            <form
              onSubmit={handleAddFoodLog}
              className="grid gap-2 rounded-2xl border border-[#efe2d1] bg-[#fbf5ec] p-3 sm:grid-cols-4"
            >
              <select
                value={selectedFoodId}
                onChange={(e) => setSelectedFoodId(Number(e.target.value))}
                className="rounded-xl border border-[#e2ceb5] bg-white px-3 py-2 text-sm sm:col-span-2"
              >
                {foods.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.nameEn} ({f.calories} kcal)
                  </option>
                ))}
              </select>
              <select
                value={mealSlot}
                onChange={(e) =>
                  setMealSlot(e.target.value as "breakfast" | "lunch" | "snacks" | "dinner")
                }
                className="rounded-xl border border-[#e2ceb5] bg-white px-3 py-2 text-sm"
              >
                <option value="breakfast">Breakfast</option>
                <option value="lunch">Lunch</option>
                <option value="snacks">Snacks</option>
                <option value="dinner">Dinner</option>
              </select>
              <div className="flex gap-2">
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  value={multiplier}
                  onChange={(e) => setMultiplier(Number(e.target.value) || 1)}
                  className="w-20 rounded-xl border border-[#e2ceb5] bg-white px-2.5 py-2 text-sm"
                />
                <button
                  type="submit"
                  disabled={savingLog}
                  className="flex-1 rounded-xl bg-[#661c27] px-3 py-2 text-sm font-bold text-white hover:bg-[#4e141d]"
                >
                  + Add
                </button>
              </div>
            </form>

            <div className="divide-y divide-[#f1e5d6]">
              {logs.map((log) => (
                <div
                  key={log.id}
                  className="flex items-center justify-between gap-3 py-3 text-sm"
                >
                  <div>
                    <div className="font-bold text-[#2a1b17]">
                      {log.customName || `Food #${log.foodId ?? ""}`}
                    </div>
                    <div className="text-xs text-[#6e5a52]">
                      {log.mealSlot} · {log.servingUnit} · P {Math.round(log.calculatedProteinG)}g /
                      C {Math.round(log.calculatedCarbsG)}g / F {Math.round(log.calculatedFatG)}g
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-black text-[#661c27]">
                      {log.calculatedCalories} kcal
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleDeleteLog(log.id)}
                      className="rounded-lg border border-[#e2ceb5] px-2.5 py-1 text-xs font-semibold text-[#6e5a52] hover:bg-rose-50 hover:text-rose-700"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
              {logs.length === 0 && (
                <div className="py-8 text-center text-sm text-[#6e5a52]">
                  No meals logged for this date yet.
                </div>
              )}
            </div>
          </section>
        </div>
      </main>

      {/* Footer */}
      <footer
        id="about-us"
        className="mt-10 border-t border-[#e2ceb5] bg-[#fbf5ec] px-4 py-5 text-xs text-[#5a463f]"
      >
        <div
          id="contact-us"
          className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3"
        >
          <div>
            <span className="font-bold text-[#2a1b17]">Kerala Cal AI</span>
            <span className="font-tagline ml-2 text-sm text-[#9c27b0]">
              Food is a habit, not a &apos;have it&apos;.
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-4 font-semibold">
            <a href="#about-us" className="hover:text-[#661c27]">
              About Us
            </a>
            <a href="#contact-us" className="hover:text-[#661c27]">
              Contact · 9961895075
            </a>
            <Link
              href="/admin"
              className="rounded-md border border-[#661c27]/30 bg-white px-3 py-1 font-bold text-[#661c27] hover:bg-[#661c27] hover:text-white"
            >
              Admin
            </Link>
          </div>
        </div>
      </footer>

      {/* User Login Popup Modal */}
      {showLoginModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleLoginSubmit}
            className="w-full max-w-sm space-y-4 rounded-2xl border border-[#e2ceb5] bg-white p-6 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">User Login</h2>
              <button
                type="button"
                onClick={() => setShowLoginModal(false)}
                className="text-sm font-bold text-[#6e5a52]"
              >
                Close
              </button>
            </div>
            <p className="text-xs text-[#6e5a52]">
              Enter the mobile number and OTP/password provided by Admin. Same device stays signed
              in automatically.
            </p>
            <input
              type="tel"
              value={loginMobile}
              onChange={(e) => setLoginMobile(e.target.value)}
              placeholder="Mobile number (10 digits)"
              required
              className="w-full rounded-xl border border-[#e2ceb5] px-3.5 py-2.5 text-sm"
            />
            <input
              type="password"
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              placeholder="OTP / Password"
              required
              className="w-full rounded-xl border border-[#e2ceb5] px-3.5 py-2.5 text-sm"
            />
            {loginError && <p className="text-xs font-semibold text-red-700">{loginError}</p>}
            <button
              type="submit"
              className="w-full rounded-xl bg-[#661c27] py-2.5 text-sm font-bold text-white hover:bg-[#4e141d]"
            >
              Login &amp; Open Family Profiles
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
export default DashboardClient;
