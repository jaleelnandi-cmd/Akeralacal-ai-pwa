"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  Camera,
  ChevronLeft,
  ChevronRight,
  Download,
  Flame,
  HeartPulse,
  Home,
  Leaf,
  Plus,
  Search,
  Settings2,
  Sparkles,
  Target,
} from "lucide-react";
import { CalorieRing } from "@/components/CalorieRing";
import { FoodSearchModal } from "@/components/FoodSearchModal";
import { GoalsModal } from "@/components/GoalsModal";
import { MealLogList } from "@/components/MealLogList";
import { PhotoScanSheet } from "@/components/PhotoScanSheet";
import { usePwaInstall } from "@/components/PwaRegister";
import {
  categoryImage,
  formatDateLabel,
  sumDailyMacros,
  type FoodCategory,
  type MealSlot,
  type OilAdjustment,
} from "@/lib/nutrition";
import type { DailyGoal, DashboardPayload, Food, MealLog } from "@/lib/types";

function shiftDate(dateStr: string, deltaDays: number): string {
  const [year, month, day] = dateStr.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + deltaDays));
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

interface DashboardClientProps {
  initialData: DashboardPayload;
}

export function DashboardClient({ initialData }: DashboardClientProps) {
  const { canInstall, isInstalled, isIos, installApp } = usePwaInstall();
  const [selectedDate, setSelectedDate] = useState(initialData.date);
  const [logs, setLogs] = useState<MealLog[]>(initialData.logs);
  const [goals, setGoals] = useState<DailyGoal>(initialData.goals);
  const [foods] = useState<Food[]>(initialData.foods);
  const [isLoadingDate, setIsLoadingDate] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchFoodId, setSearchFoodId] = useState<number | null>(null);
  const [searchCategory, setSearchCategory] = useState<FoodCategory | "all">("all");
  const [photoOpen, setPhotoOpen] = useState(false);
  const [goalsOpen, setGoalsOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const totals = useMemo(
    () =>
      sumDailyMacros(
        logs.map((log) => ({
          calories: log.calculatedCalories,
          proteinG: log.calculatedProteinG,
          carbsG: log.calculatedCarbsG,
          fatG: log.calculatedFatG,
        })),
      ),
    [logs],
  );

  const remaining = goals.calorieTarget - totals.calories;
  const dateLabel = useMemo(() => formatDateLabel(selectedDate), [selectedDate]);
  const bySlug = useMemo(() => new Map(foods.map((food) => [food.slug, food])), [foods]);

  async function changeDate(nextDate: string) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(nextDate)) return;
    setSelectedDate(nextDate);
    setIsLoadingDate(true);
    try {
      const response = await fetch(`/api/logs?date=${encodeURIComponent(nextDate)}`, {
        cache: "no-store",
      });
      if (!response.ok) throw new Error("Could not load logs for that date.");
      const data = (await response.json()) as { logs: MealLog[] };
      setLogs(data.logs);
    } catch {
      showToast("Could not load that day's meals. Please retry.");
    } finally {
      setIsLoadingDate(false);
    }
  }

  function openSearch(options?: { foodId?: number; category?: FoodCategory | "all" }) {
    setSearchFoodId(options?.foodId ?? null);
    setSearchCategory(options?.category ?? "all");
    setSearchOpen(true);
  }

  function handleLogged(log: MealLog) {
    if (log.loggedDate === selectedDate) {
      setLogs((current) => [...current, log]);
    } else {
      void changeDate(log.loggedDate);
    }
    const food = log.foodId ? foods.find((item) => item.id === log.foodId) : null;
    showToast(`Logged ${food?.nameEn ?? log.customName ?? "custom dish"} Â· ${log.calculatedCalories} kcal`);
  }

  async function handleDeleteLog(id: number) {
    try {
      const response = await fetch(`/api/logs/${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Delete failed");
      setLogs((current) => current.filter((log) => log.id !== id));
      showToast("Meal removed from diary.");
    } catch {
      showToast("Could not delete that meal. Please retry.");
    }
  }

  async function handleUpdateLog(
    id: number,
    changes: { multiplier: number; oilAdjustment: OilAdjustment; mealSlot: MealSlot },
  ) {
    try {
      const response = await fetch(`/api/logs/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(changes),
      });
      const data = (await response.json()) as { log?: MealLog; error?: string };
      if (!response.ok || !data.log) throw new Error(data.error ?? "Update failed");
      setLogs((current) => current.map((log) => (log.id === id ? data.log! : log)));
      showToast(`Portion updated Â· ${data.log.calculatedCalories} kcal`);
    } catch (updateError) {
      showToast((updateError as Error).message || "Could not adjust this meal.");
      throw updateError;
    }
  }

  function handleInstall() {
    if (isIos && !canInstall) {
      showToast("On iPhone/iPad, tap Share in Safari â†’ Add to Home Screen.");
      return;
    }
    void installApp();
  }

  const macroRows = [
    {
      label: "Protein",
      malayalam: "à´ªàµà´°àµ‹à´Ÿàµà´Ÿàµ€àµ»",
      value: totals.proteinG,
      target: goals.proteinTargetG,
      color: "bg-[#661c27]",
      pale: "bg-[#f7e7e9]",
      text: "text-[#661c27]",
    },
    {
      label: "Carbs",
      malayalam: "à´•à´¾àµ¼à´¬àµà´¸àµ",
      value: totals.carbsG,
      target: goals.carbsTargetG,
      color: "bg-[#d28a2c]",
      pale: "bg-[#faecd7]",
      text: "text-[#a56413]",
    },
    {
      label: "Fat",
      malayalam: "à´•àµŠà´´àµà´ªàµà´ªàµ",
      value: totals.fatG,
      target: goals.fatTargetG,
      color: "bg-[#38694c]",
      pale: "bg-[#e5f0e8]",
      text: "text-[#38694c]",
    },
  ];

  const favorites = ["puttu-kadala", "malabar-parotta", "kanji-cherupayar", "appam-stew"]
    .map((slug) => bySlug.get(slug))
    .filter((food): food is Food => Boolean(food));

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-[#eadac5] bg-[#fcf7ee]/92 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-2.5 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5">
            <img
              src="/icons/icon-192.png"
              alt="Kerala Cal AI app icon"
              className="h-10 w-10 shrink-0 rounded-xl border border-[#e3c6a4] shadow-sm" onError={(e) => { e.currentTarget.style.display = "none"; }} />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-display text-lg font-bold leading-tight tracking-tight text-[#5d1722] sm:text-xl">
                  Kerala Cal AI
                </span>
                <span className="hidden rounded-full bg-[#f1dec4] px-1.5 py-0.5 text-[9px] font-bold text-[#855014] uppercase sm:inline-block">
                  PWA
                </span>
              </div>
              <p className="font-malayalam text-[10px] leading-tight text-[#7d685f] sm:text-[11px]">
                à´•àµ‡à´°à´³ à´•à´¾àµ½ AI Â· à´¨à´®àµà´®àµà´Ÿàµ† à´­à´•àµà´·à´£à´‚
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {(!isInstalled && (canInstall || isIos)) && (
              <button
                type="button"
                onClick={handleInstall}
                className="flex h-9 items-center gap-1.5 rounded-full border border-[#dcc1a2] bg-white px-2.5 text-xs font-bold text-[#661c27] hover:bg-[#f7ead9]"
                aria-label="Install Kerala Cal AI"
              >
                <Download className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Install</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setGoalsOpen(true)}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#e2cdb4] bg-white text-[#661c27] transition hover:bg-[#f5e7d5]"
              aria-label="Adjust daily goals"
            >
              <Settings2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => openSearch()}
              className="hidden h-9 items-center gap-1.5 rounded-full bg-[#661c27] px-4 text-xs font-bold text-white shadow-sm transition hover:bg-[#53151f] sm:flex"
            >
              <Plus className="h-3.5 w-3.5" /> Log food
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-4 pb-28 sm:px-6 lg:px-8 lg:pb-12">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="font-malayalam text-[11px] font-semibold text-[#8b6a2d]">
              à´¸àµà´ªàµà´°à´­à´¾à´¤à´‚ Â· à´¨à´®àµà´®àµà´Ÿàµ† à´•àµ‡à´°à´³ à´­à´•àµà´·à´£à´‚
            </p>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-[#34201b] sm:text-[28px]">
              Your daily Kerala food tracker
            </h1>
          </div>

          <div className="flex items-center gap-1.5 rounded-2xl border border-[#e5d3bc] bg-[#fffdf8] p-1 shadow-sm">
            <button
              type="button"
              onClick={() => void changeDate(shiftDate(selectedDate, -1))}
              className="flex h-8 w-8 items-center justify-center rounded-xl text-[#644d44] hover:bg-[#f5eadc]"
              aria-label="Previous day"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <label className="relative flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#fbf3e7] px-2.5 py-1.5">
              <CalendarDays className="h-3.5 w-3.5 text-[#661c27]" />
              <span className="text-xs font-bold text-[#3a251f]">{dateLabel.english}</span>
              <input
                type="date"
                value={selectedDate}
                onChange={(event) => void changeDate(event.target.value)}
                className="absolute inset-0 cursor-pointer opacity-0"
                aria-label="Select diary date"
              />
            </label>
            <button
              type="button"
              onClick={() => void changeDate(shiftDate(selectedDate, 1))}
              className="flex h-8 w-8 items-center justify-center rounded-xl text-[#644d44] hover:bg-[#f5eadc]"
              aria-label="Next day"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            {selectedDate !== initialData.date && (
              <button
                type="button"
                onClick={() => void changeDate(initialData.date)}
                className="rounded-xl bg-[#661c27] px-2 py-1.5 text-[11px] font-bold text-white"
              >
                Today
              </button>
            )}
          </div>
        </div>
        <p className="font-malayalam mb-4 -mt-1 text-[11px] text-[#856f64]">{dateLabel.malayalam}</p>

        <div className="grid gap-4 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <section className="relative min-h-[264px] overflow-hidden rounded-[26px] bg-[#561620] text-white shadow-lg shadow-[#5a1c26]/20 sm:min-h-[278px]">
              <img
                src="/images/hero-kerala-table.jpg"
                alt="Kerala meals on a banana leaf with appam and puttu"
                className="absolute inset-0 h-full w-full object-cover object-[72%_center] opacity-85" onError={(e) => { e.currentTarget.style.display = "none"; }} />
              <div className="absolute inset-0 bg-gradient-to-r from-[#431019] via-[#5b1822]/92 to-[#4e1420]/20" />
              <div className="relative z-10 flex h-full min-h-[264px] flex-col justify-between p-5 sm:min-h-[278px] sm:p-6">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-bold tracking-wide text-[#fde2aa] uppercase backdrop-blur-sm">
                      <Leaf className="h-3 w-3" /> Made for Kerala kitchens
                    </span>
                    <h2 className="font-display mt-3 max-w-[270px] text-[26px] leading-[1.1] font-semibold tracking-tight sm:text-[31px]">
                      Every familiar meal, clearly counted.
                    </h2>
                    <p className="font-malayalam mt-1.5 max-w-[270px] text-[11px] text-white/85">
                      à´ªàµŠà´±àµ‹à´Ÿàµà´Ÿ, à´•à´žàµà´žà´¿, à´šàµ‹à´±àµà´‚ à´•à´±à´¿à´¯àµà´‚ â€” à´Žà´²àµà´²à´¾à´‚ à´Žà´³àµà´ªàµà´ªà´¤àµà´¤à´¿àµ½ à´°àµ‡à´–à´ªàµà´ªàµ†à´Ÿàµà´¤àµà´¤à´¾à´‚.
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/20 bg-[#3a0e16]/70 p-3 backdrop-blur-md sm:flex-nowrap sm:justify-start">
                  <CalorieRing consumed={totals.calories} target={goals.calorieTarget} />
                  <div className="grid flex-1 grid-cols-3 gap-2 text-center sm:text-left">
                    <div>
                      <p className="text-[10px] font-semibold text-white/70">Target</p>
                      <p className="mt-0.5 text-base font-bold text-white">
                        {goals.calorieTarget.toLocaleString("en-IN")}
                      </p>
                    </div>
                    <div className="border-x border-white/20 px-2">
                      <p className="text-[10px] font-semibold text-white/70">Eaten</p>
                      <p className="mt-0.5 text-base font-bold text-[#f6b64b]">
                        {totals.calories.toLocaleString("en-IN")}
                      </p>
                    </div>
                    <div className="pl-1">
                      <p className="text-[10px] font-semibold text-white/70">Left</p>
                      <p className="mt-0.5 text-base font-bold text-[#c6e6cf]">
                        {remaining.toLocaleString("en-IN")}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => openSearch()}
                className="flex items-center justify-center gap-2 rounded-2xl bg-[#661c27] px-4 py-3.5 text-sm font-bold text-white shadow-md shadow-[#661c27]/20 transition hover:bg-[#53151f]"
              >
                <Plus className="h-4 w-4" /> Log Food
              </button>
              <button
                type="button"
                onClick={() => setPhotoOpen(true)}
                className="flex items-center justify-center gap-2 rounded-2xl border border-[#d9bfa1] bg-[#fffaf2] px-4 py-3.5 text-sm font-bold text-[#661c27] shadow-sm transition hover:bg-[#f7e9d7]"
              >
                <Camera className="h-4 w-4" /> Snap Photo
              </button>
            </div>

            <section className="card-elevated rounded-[24px] p-4 sm:p-5" aria-label="Daily macro progress">
              <div className="mb-3.5 flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-[#2e1d18]">Daily summary &amp; macros</h2>
                  <p className="font-malayalam text-[11px] text-[#7e6a60]">
                    à´¦à´¿à´µà´¸à´¤àµà´¤àµ† à´Šàµ¼à´œàµà´œà´µàµà´‚ à´ªàµ‹à´·à´•à´™àµà´™à´³àµà´‚
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setGoalsOpen(true)}
                  className="rounded-full border border-[#e5d2ba] bg-[#fbf4e9] px-2.5 py-1 text-[11px] font-bold text-[#661c27] hover:bg-[#f4e4d0]"
                >
                  Edit goals
                </button>
              </div>

              <div className="mb-4 grid grid-cols-3 gap-2">
                <div className="rounded-2xl bg-[#f9f1e5] p-2.5">
                  <span className="text-[10px] font-semibold text-[#7c675d]">Goal</span>
                  <p className="mt-0.5 text-sm font-bold text-[#36231d] sm:text-base">
                    {goals.calorieTarget.toLocaleString("en-IN")}
                  </p>
                </div>
                <div className="rounded-2xl bg-[#f6e9db] p-2.5">
                  <span className="text-[10px] font-semibold text-[#7c675d]">Consumed</span>
                  <p className="mt-0.5 text-sm font-bold text-[#661c27] sm:text-base">
                    {totals.calories.toLocaleString("en-IN")}
                  </p>
                </div>
                <div
                  className={`rounded-2xl p-2.5 ${
                    remaining < 0 ? "bg-[#fbe6e5]" : "bg-[#e8f1e9]"
                  }`}
                >
                  <span className="text-[10px] font-semibold text-[#627367]">
                    {remaining < 0 ? "Over target" : "Remaining"}
                  </span>
                  <p
                    className={`mt-0.5 text-sm font-bold sm:text-base ${
                      remaining < 0 ? "text-[#a7282f]" : "text-[#2f6543]"
                    }`}
                  >
                    {Math.abs(remaining).toLocaleString("en-IN")}
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                {macroRows.map((macro) => {
                  const percent = macro.target > 0 ? Math.min(100, (macro.value / macro.target) * 100) : 0;
                  return (
                    <div key={macro.label}>
                      <div className="mb-1 flex items-center justify-between text-xs">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-[#3b2821]">{macro.label}</span>
                          <span className="font-malayalam text-[10px] text-[#927c71]">
                            {macro.malayalam}
                          </span>
                        </div>
                        <span className="font-semibold text-[#67534a]">
                          <strong className={macro.text}>{macro.value}g</strong> / {macro.target}g
                        </span>
                      </div>
                      <div className={`h-2.5 w-full overflow-hidden rounded-full ${macro.pale}`}>
                        <div
                          className={`h-full rounded-full transition-[width] duration-500 ${macro.color}`}
                          style={{ width: `${Math.max(percent, macro.value > 0 ? 4 : 0)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          <div className="lg:col-span-5">
            <MealLogList
              logs={logs}
              foods={foods}
              onDelete={handleDeleteLog}
              onUpdate={handleUpdateLog}
              onAddForSlot={(slot) => {
                const categoryMap: Record<MealSlot, FoodCategory> = {
                  breakfast: "breakfast",
                  lunch: "lunch",
                  snacks: "snacks",
                  dinner: "dinner",
                };
                openSearch({ category: categoryMap[slot] });
              }}
            />
          </div>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-12">
          <section className="card-elevated rounded-[24px] p-4 sm:p-5 lg:col-span-7">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-[#2e1d18]">Kerala favorites</h2>
                <p className="font-malayalam text-[11px] text-[#7c685d]">
                  à´ªàµ†à´Ÿàµà´Ÿàµ†à´¨àµà´¨àµ à´šàµ‡àµ¼à´•àµà´•à´¾à´¨àµà´³àµà´³ à´µà´¿à´­à´µà´™àµà´™àµ¾
                </p>
              </div>
              <button
                type="button"
                onClick={() => openSearch({ category: "all" })}
                className="text-xs font-bold text-[#661c27] hover:underline"
              >
                Browse {foods.length} foods â†’
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {favorites.map((food) => (
                <button
                  key={food.id}
                  type="button"
                  onClick={() => openSearch({ foodId: food.id })}
                  className="group overflow-hidden rounded-2xl border border-[#eadac5] bg-white text-left transition hover:border-[#b77c6d] hover:shadow-md"
                >
                  <div className="relative h-24 overflow-hidden">
                    <img
                      src={categoryImage(food.category)}
                      alt=""
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105" onError={(e) => { e.currentTarget.style.display = "none"; }} />
                    <span className="absolute right-1.5 bottom-1.5 rounded-full bg-[#661c27] px-1.5 py-0.5 text-[10px] font-bold text-white">
                      {food.calories} kcal
                    </span>
                  </div>
                  <div className="p-2.5">
                    <p className="truncate text-xs font-bold text-[#30201a]">{food.nameEn}</p>
                    <p className="font-malayalam truncate text-[10px] text-[#7d695f]">{food.nameMl}</p>
                  </div>
                </button>
              ))}
            </div>
          </section>

          <aside
            className="rounded-[24px] border border-[#e7cfa8] bg-[#fff6e5] p-4 sm:p-5 lg:col-span-5"
            aria-label="Health disclaimer and estimation note"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#f2dcb8] text-[#854d0e]">
                <HeartPulse className="h-4.5 w-4.5" />
              </div>
              <div className="space-y-1.5">
                <h2 className="text-xs font-bold text-[#5c3612] uppercase">
                  Informational tracking only Â· Not medical advice
                </h2>
                <p className="text-xs leading-relaxed text-[#6f5336]">
                  Calorie and macro figures are household estimates and can vary with ingredients,
                  coconut milk, and cooking oil. Please consult a doctor or registered dietitian
                  for diabetes, kidney disease, cardiac conditions, or any medical nutrition plan.
                </p>
                <p className="font-malayalam text-[11px] leading-relaxed text-[#7b5e3e]">
                  à´‡à´¤àµ à´µà´¿à´µà´°à´¾à´¤àµà´®à´•à´®à´¾à´¯ à´­à´•àµà´·à´£ à´°àµ‡à´–à´¯àµà´•àµà´•àµà´³àµà´³à´¤à´¾à´£àµ; à´°àµ‹à´—à´™àµà´™àµ¾à´•àµà´•àµ à´¡àµ‹à´•àµà´Ÿà´±àµ†à´¯à´¨àµà´¤àµà´°à´‚ à´¡à´¯à´±àµà´±àµ€à´·àµà´¯à´¨àµ†à´¯àµà´‚ à´¸à´®à´¾à´²àµ‹à´šà´¿à´•àµà´•àµà´•.
                </p>
              </div>
            </div>
            <div className="mt-3 flex items-center gap-2 rounded-xl border border-[#efdcbc] bg-white/70 px-3 py-2 text-[11px] text-[#6f5441]">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#b6731d]" />
              <span>Photo matching runs in Gemini-ready demo mode. Always confirm portions before logging.</span>
            </div>
          </aside>
        </div>

        {isLoadingDate && (
          <div className="fixed top-16 left-1/2 z-40 -translate-x-1/2 rounded-full bg-[#661c27] px-3 py-1.5 text-xs font-semibold text-white shadow-lg">
            Loading meals...
          </div>
        )}
      </main>

      <nav
        className="fixed right-0 bottom-0 left-0 z-40 border-t border-[#e7d3b9] bg-[#fffaf2]/95 px-2 pt-2 pb-[max(0.65rem,env(safe-area-inset-bottom))] backdrop-blur-md lg:hidden"
        aria-label="Primary mobile navigation"
      >
        <div className="mx-auto flex max-w-md items-center justify-around">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="flex w-1/5 flex-col items-center gap-0.5 text-[#661c27]"
          >
            <Home className="h-5 w-5" />
            <span className="text-[10px] font-bold">Today</span>
          </button>
          <button
            type="button"
            onClick={() => openSearch()}
            className="flex w-1/5 flex-col items-center gap-0.5 text-[#6e5b52]"
          >
            <Search className="h-5 w-5" />
            <span className="text-[10px] font-semibold">Foods</span>
          </button>
          <button
            type="button"
            onClick={() => setPhotoOpen(true)}
            className="-mt-7 flex w-1/5 flex-col items-center gap-1"
            aria-label="Snap a meal photo"
          >
            <span className="flex h-13 w-13 items-center justify-center rounded-2xl bg-[#661c27] text-[#f6b64b] shadow-lg shadow-[#661c27]/30 ring-4 ring-[#fffaf2]">
              <Camera className="h-6 w-6" />
            </span>
            <span className="text-[10px] font-bold text-[#661c27]">Snap</span>
          </button>
          <button
            type="button"
            onClick={() => openSearch({ category: "sadhya" })}
            className="flex w-1/5 flex-col items-center gap-0.5 text-[#6e5b52]"
          >
            <Leaf className="h-5 w-5" />
            <span className="text-[10px] font-semibold">Sadhya</span>
          </button>
          <button
            type="button"
            onClick={() => setGoalsOpen(true)}
            className="flex w-1/5 flex-col items-center gap-0.5 text-[#6e5b52]"
          >
            <Target className="h-5 w-5" />
            <span className="text-[10px] font-semibold">Goals</span>
          </button>
        </div>
      </nav>

      {toast && (
        <div
          role="status"
          className="fixed right-4 bottom-22 left-4 z-[70] mx-auto flex max-w-sm items-center gap-2 rounded-2xl bg-[#3b1a1e] px-4 py-3 text-xs font-semibold text-white shadow-xl sm:bottom-6"
        >
          <Flame className="h-4 w-4 shrink-0 text-[#f6b64b]" />
          <span>{toast}</span>
        </div>
      )}

      <FoodSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        foods={foods}
        initialFoodId={searchFoodId ?? undefined}
        initialCategory={searchCategory}
        loggedDate={selectedDate}
        onLogged={handleLogged}
      />
      <PhotoScanSheet
        open={photoOpen}
        onClose={() => setPhotoOpen(false)}
        foods={foods}
        loggedDate={selectedDate}
        onLogged={handleLogged}
      />
      <GoalsModal open={goalsOpen} onClose={() => setGoalsOpen(false)} goals={goals} onSaved={setGoals} />
    </div>
  );
}
