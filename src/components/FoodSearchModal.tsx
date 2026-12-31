"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Check,
  Droplets,
  Flame,
  Plus,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import { PortionControls } from "@/components/PortionControls";
import {
  FOOD_CATEGORIES,
  calculateAdjustedMacros,
  categoryImage,
  formatPortionLabel,
  type FoodCategory,
  type MealSlot,
  type OilAdjustment,
} from "@/lib/nutrition";
import type { Food, MealLog, OilAdjustment as OilAdjustmentType } from "@/lib/types";

interface FoodSearchModalProps {
  open: boolean;
  onClose: () => void;
  foods: Food[];
  initialFoodId?: number | null;
  initialCategory?: FoodCategory | "all";
  loggedDate: string;
  onLogged: (log: MealLog) => void;
}

function defaultSlotForCategory(category: Food["category"]): MealSlot {
  if (category === "breakfast") return "breakfast";
  if (category === "snacks" || category === "drinks") return "snacks";
  if (category === "dinner") return "dinner";
  return "lunch";
}

function oilBadgeClass(level: Food["oilLevel"]) {
  if (level === "high") return "bg-[#fde8e6] text-[#a3302b]";
  if (level === "medium") return "bg-[#fdf0d8] text-[#996014]";
  return "bg-[#e6f2ea] text-[#2d6944]";
}

export function FoodSearchModal(props: FoodSearchModalProps) {
  if (!props.open) return null;
  const initialFood = props.initialFoodId
    ? props.foods.find((food) => food.id === props.initialFoodId) ?? null
    : null;
  return (
    <FoodSearchModalInner
      key={`${props.initialFoodId ?? "catalog"}-${props.initialCategory ?? "all"}-${props.loggedDate}`}
      {...props}
      initialFood={initialFood}
    />
  );
}

function FoodSearchModalInner({
  onClose,
  foods,
  initialCategory = "all",
  loggedDate,
  onLogged,
  initialFood,
}: FoodSearchModalProps & { initialFood: Food | null }) {
  const [view, setView] = useState<"browse" | "detail" | "custom">(
    initialFood ? "detail" : "browse",
  );
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<FoodCategory | "all">(initialCategory);
  const [matchedFoods, setMatchedFoods] = useState<Food[]>(foods);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedFood, setSelectedFood] = useState<Food | null>(initialFood);
  const [multiplier, setMultiplier] = useState(1);
  const [oilAdjustment, setOilAdjustment] = useState<OilAdjustmentType>(0);
  const [mealSlot, setMealSlot] = useState<MealSlot>(
    initialFood ? defaultSlotForCategory(initialFood.category) : "lunch",
  );
  const [customName, setCustomName] = useState("");
  const [customUnit, setCustomUnit] = useState("1 serving");
  const [customUnitMl, setCustomUnitMl] = useState("1 à´¸àµ†àµ¼à´µà´¿à´‚à´—àµ");
  const [customCalories, setCustomCalories] = useState("250");
  const [customProtein, setCustomProtein] = useState("10");
  const [customCarbs, setCustomCarbs] = useState("35");
  const [customFat, setCustomFat] = useState("8");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  useEffect(() => {
    if (view !== "browse") return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const params = new URLSearchParams();
        if (query.trim()) params.set("q", query.trim());
        if (category !== "all") params.set("category", category);
        const response = await fetch(`/api/foods?${params.toString()}`, {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Search failed");
        const data = (await response.json()) as { foods: Food[] };
        setMatchedFoods(data.foods);
      } catch (searchError) {
        if ((searchError as Error).name !== "AbortError") {
          setMatchedFoods(
            foods.filter(
              (food) =>
                (category === "all" || food.category === category) &&
                (!query.trim() ||
                  food.nameEn.toLowerCase().includes(query.trim().toLowerCase()) ||
                  food.nameMl.includes(query.trim())),
            ),
          );
        }
      } finally {
        if (!controller.signal.aborted) setIsSearching(false);
      }
    }, 160);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [view, query, category, foods]);

  const preview = useMemo(() => {
    if (view === "custom") {
      return calculateAdjustedMacros(
        {
          calories: Math.max(0, Number(customCalories) || 0),
          proteinG: Math.max(0, Number(customProtein) || 0),
          carbsG: Math.max(0, Number(customCarbs) || 0),
          fatG: Math.max(0, Number(customFat) || 0),
        },
        multiplier,
        oilAdjustment,
      );
    }
    if (!selectedFood) return null;
    return calculateAdjustedMacros(
      {
        calories: selectedFood.calories,
        proteinG: selectedFood.proteinG,
        carbsG: selectedFood.carbsG,
        fatG: selectedFood.fatG,
      },
      multiplier,
      oilAdjustment,
    );
  }, [view, selectedFood, multiplier, oilAdjustment, customCalories, customProtein, customCarbs, customFat]);

  function chooseFood(food: Food) {
    setSelectedFood(food);
    setMealSlot(defaultSlotForCategory(food.category));
    setMultiplier(1);
    setOilAdjustment(0);
    setError(null);
    setView("detail");
  }

  async function saveLog() {
    setSaving(true);
    setError(null);
    try {
      const payload =
        view === "custom"
          ? {
              customName: customName.trim(),
              servingUnit: customUnit.trim() || "1 serving",
              servingUnitMl: customUnitMl.trim() || customUnit.trim() || "1 à´¸àµ†àµ¼à´µà´¿à´‚à´—àµ",
              baseCalories: Math.max(0, Number(customCalories) || 0),
              baseProteinG: Math.max(0, Number(customProtein) || 0),
              baseCarbsG: Math.max(0, Number(customCarbs) || 0),
              baseFatG: Math.max(0, Number(customFat) || 0),
              multiplier,
              oilAdjustment,
              loggedDate,
              mealSlot,
            }
          : {
              foodId: selectedFood?.id,
              multiplier,
              oilAdjustment,
              loggedDate,
              mealSlot,
            };

      const response = await fetch("/api/logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await response.json()) as { log?: MealLog; error?: string };
      if (!response.ok || !data.log) {
        throw new Error(data.error ?? "Could not log this food.");
      }
      onLogged(data.log);
      onClose();
    } catch (saveError) {
      setError((saveError as Error).message || "Could not log this food.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#1b0e0b]/65 backdrop-blur-[3px] sm:items-center sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Log Kerala food"
        className="animate-sheet-in flex h-[94dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[26px] border border-[#ead6bc] bg-[#fffcf6] shadow-2xl sm:h-[86dvh] sm:rounded-[26px]"
      >
        <div className="flex items-center justify-between border-b border-[#ebdcc9] bg-[#fffdf8] px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            {view !== "browse" && (
              <button
                type="button"
                onClick={() => {
                  setView("browse");
                  setError(null);
                }}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#f4e9db] text-[#661c27]"
                aria-label="Back to food search"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}
            <div>
              <h2 className="text-base font-bold text-[#2a1b17]">
                {view === "browse"
                  ? "Log Kerala food"
                  : view === "custom"
                    ? "Add custom dish"
                    : "Adjust your portion"}
              </h2>
              <p className="font-malayalam text-[11px] text-[#7b685e]">
                {view === "browse"
                  ? "à´•àµ‡à´°à´³ à´µà´¿à´­à´µà´™àµà´™àµ¾ à´¤à´¿à´°à´¯àµ‚"
                  : view === "custom"
                    ? "à´¨à´¿à´™àµà´™à´³àµà´Ÿàµ† à´¸àµà´µà´¨àµà´¤à´‚ à´µà´¿à´­à´µà´‚ à´šàµ‡àµ¼à´•àµà´•àµ‚"
                    : "à´…à´³à´µàµà´‚ à´Žà´£àµà´£à´¯àµà´‚ à´¤à´¿à´°à´¿à´žàµà´žàµ†à´Ÿàµà´•àµà´•àµ‚"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#f4e9db] text-[#5c4941] hover:bg-[#ead8c3]"
            aria-label="Close food dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {view === "browse" && (
          <>
            <div className="space-y-3 border-b border-[#efe1ce] bg-[#fffcf6] px-4 pt-3 pb-3 sm:px-6">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#826d62]" />
                  <input
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search porotta, à´šàµ‹à´±àµ, puttu, à´•à´žàµà´žà´¿..."
                    className="w-full rounded-xl border border-[#e2ceb5] bg-white py-2.5 pr-9 pl-10 text-sm text-[#2a1b17] placeholder:text-[#9a887e] focus:border-[#661c27] focus:outline-none"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => setQuery("")}
                      className="absolute top-1/2 right-2.5 -translate-y-1/2 text-[#8c786e]"
                      aria-label="Clear search"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setView("custom");
                    setError(null);
                  }}
                  className="flex shrink-0 items-center gap-1.5 rounded-xl border border-[#d9bf9e] bg-[#f9eedf] px-3 text-xs font-bold text-[#661c27] hover:bg-[#f3e2cc]"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Custom</span>
                </button>
              </div>

              <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
                {FOOD_CATEGORIES.map((item) => {
                  const active = category === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setCategory(item.id)}
                      className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                        active
                          ? "bg-[#661c27] text-white"
                          : "border border-[#e6d5bf] bg-white text-[#645047] hover:bg-[#f7ecdc]"
                      }`}
                    >
                      {item.labelEn}
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center justify-between text-[11px] text-[#7a685f]">
                <span>
                  {isSearching
                    ? "Searching Malayalam + English..."
                    : `${matchedFoods.length} Kerala foods ready`}
                </span>
                <button
                  type="button"
                  onClick={() => setView("custom")}
                  className="font-semibold text-[#661c27] underline decoration-[#d8a28c] underline-offset-2"
                >
                  + Add custom dish
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-2 sm:px-6">
              {matchedFoods.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#f4e7d7] text-[#661c27]">
                    <Search className="h-5 w-5" />
                  </div>
                  <p className="font-semibold text-[#3a2822]">No dishes matched â€œ{query}â€</p>
                  <p className="mt-1 text-xs text-[#7e6b61]">
                    Try Malayalam or English, or add it as a custom dish.
                  </p>
                  <button
                    type="button"
                    onClick={() => setView("custom")}
                    className="mt-4 rounded-xl bg-[#661c27] px-4 py-2 text-xs font-bold text-white"
                  >
                    Add custom dish
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-[#efe2d0]">
                  {matchedFoods.map((food, index) => (
                    <div
                      key={food.id}
                      className={`flex items-center gap-3 px-1 py-3 transition ${
                        index % 2 === 1 ? "bg-[#faf3e8]/60" : "bg-transparent"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => chooseFood(food)}
                        className="flex min-w-0 flex-1 items-center gap-3 text-left"
                      >
                        <img
                          src={categoryImage(food.category)}
                          alt=""
                          className="h-14 w-14 shrink-0 rounded-xl object-cover" onError={(e) => { e.currentTarget.style.display = "none"; }} />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <p className="truncate text-sm font-bold text-[#2c1d18]">
                              {food.nameEn}
                            </p>
                            <span
                              className={`shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase ${oilBadgeClass(food.oilLevel)}`}
                            >
                              {food.oilLevel} oil
                            </span>
                          </div>
                          <p className="font-malayalam truncate text-xs text-[#6e5b52]">
                            {food.nameMl}
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#88746a]">
                            {food.servingUnit} Â· <strong className="text-[#661c27]">{food.calories} kcal</strong>
                          </p>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => chooseFood(food)}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#dfc8ae] bg-white text-[#661c27] hover:bg-[#661c27] hover:text-white"
                        aria-label={`Select ${food.nameEn}`}
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {view === "detail" && selectedFood && (
          <>
            <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-6">
              <div className="relative h-32 overflow-hidden rounded-2xl bg-[#4a111a]">
                <img
                  src={categoryImage(selectedFood.category)}
                  alt={selectedFood.nameEn}
                  className="h-full w-full object-cover" onError={(e) => { e.currentTarget.style.display = "none"; }} />
                <div className="absolute inset-0 bg-gradient-to-t from-[#260c10]/85 via-[#260c10]/25 to-transparent" />
                <div className="absolute right-3 bottom-3 left-4 text-white">
                  <span className="rounded-full bg-[#f6b64b] px-2 py-0.5 text-[10px] font-bold text-[#3f1b0b] uppercase">
                    {selectedFood.category}
                  </span>
                  <h3 className="mt-1 text-lg font-bold leading-tight">{selectedFood.nameEn}</h3>
                  <p className="font-malayalam text-xs text-white/90">{selectedFood.nameMl}</p>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-[#ecddca] bg-[#fbf5eb] px-3 py-2.5 text-xs">
                <div>
                  <p className="font-semibold text-[#3b2821]">Standard household serving</p>
                  <p className="text-[#77635a]">{selectedFood.servingUnit}</p>
                </div>
                <span className="font-bold text-[#661c27]">{selectedFood.calories} kcal</span>
              </div>

              <div className="rounded-xl border border-[#eadfce] bg-[#fffaf1] px-3.5 py-3">
                <p className="mb-1 flex items-center gap-1.5 text-[11px] font-bold text-[#7c5b22] uppercase">
                  <Sparkles className="h-3.5 w-3.5" /> Kerala kitchen note
                </p>
                <p className="font-malayalam text-xs leading-relaxed text-[#5e4b42]">
                  {selectedFood.notesMl}
                </p>
              </div>

              <PortionControls
                multiplier={multiplier}
                onMultiplierChange={setMultiplier}
                oilAdjustment={oilAdjustment}
                onOilAdjustmentChange={setOilAdjustment}
                mealSlot={mealSlot}
                onMealSlotChange={setMealSlot}
              />
            </div>

            <div className="border-t border-[#eadac6] bg-[#fffdf8] px-4 py-3 sm:px-6">
              {preview && (
                <div className="mb-2.5 flex items-center justify-between gap-2 text-xs">
                  <span className="truncate text-[#6a574e]">
                    {formatPortionLabel(selectedFood.servingUnit, multiplier)}
                  </span>
                  <div className="flex shrink-0 gap-2 font-semibold text-[#47332c]">
                    <span>P {preview.proteinG}g</span>
                    <span>C {preview.carbsG}g</span>
                    <span>F {preview.fatG}g</span>
                  </div>
                </div>
              )}
              {error && <p className="mb-2 text-xs font-semibold text-[#b3262e]">{error}</p>}
              <button
                type="button"
                disabled={saving}
                onClick={saveLog}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#661c27] px-4 py-3 text-sm font-bold text-white shadow-lg shadow-[#661c27]/20 transition hover:bg-[#53151f] disabled:opacity-60"
              >
                <Check className="h-4 w-4" />
                {saving ? "Saving to diary..." : `Log food Â· ${preview?.calories ?? 0} kcal`}
              </button>
            </div>
          </>
        )}

        {view === "custom" && (
          <>
            <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-6">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block text-xs font-bold text-[#55423a] sm:col-span-2">
                  Dish name / à´µà´¿à´­à´µà´¤àµà´¤à´¿à´¨àµà´±àµ† à´ªàµ‡à´°àµ
                  <input
                    value={customName}
                    onChange={(event) => setCustomName(event.target.value)}
                    placeholder="e.g., Amma's chicken curry"
                    maxLength={100}
                    className="mt-1.5 w-full rounded-xl border border-[#e2ceb5] bg-white px-3 py-2.5 text-sm font-normal text-[#2a1b17] focus:border-[#661c27] focus:outline-none"
                  />
                </label>
                <label className="block text-xs font-bold text-[#55423a]">
                  Serving unit
                  <input
                    value={customUnit}
                    onChange={(event) => setCustomUnit(event.target.value)}
                    placeholder="1 bowl"
                    maxLength={60}
                    className="mt-1.5 w-full rounded-xl border border-[#e2ceb5] bg-white px-3 py-2 text-sm font-normal focus:border-[#661c27] focus:outline-none"
                  />
                </label>
                <label className="block text-xs font-bold text-[#55423a]">
                  Serving unit (Malayalam)
                  <input
                    value={customUnitMl}
                    onChange={(event) => setCustomUnitMl(event.target.value)}
                    placeholder="1 à´•à´¿à´£àµà´£à´‚"
                    maxLength={60}
                    className="mt-1.5 w-full rounded-xl border border-[#e2ceb5] bg-white px-3 py-2 font-malayalam text-sm font-normal focus:border-[#661c27] focus:outline-none"
                  />
                </label>
              </div>

              <div>
                <p className="mb-2 flex items-center gap-1.5 text-xs font-bold text-[#55423a]">
                  <Flame className="h-3.5 w-3.5 text-[#d28a2c]" /> Base macros per serving
                </p>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {[
                    { label: "Calories (kcal)", value: customCalories, setter: setCustomCalories },
                    { label: "Protein (g)", value: customProtein, setter: setCustomProtein },
                    { label: "Carbs (g)", value: customCarbs, setter: setCustomCarbs },
                    { label: "Fat (g)", value: customFat, setter: setCustomFat },
                  ].map((field) => (
                    <label
                      key={field.label}
                      className="rounded-xl border border-[#e7d7c2] bg-white px-2.5 py-2 text-[11px] font-semibold text-[#756259]"
                    >
                      {field.label}
                      <input
                        type="number"
                        min="0"
                        step="0.5"
                        value={field.value}
                        onChange={(event) => field.setter(event.target.value)}
                        className="mt-1 w-full bg-transparent text-sm font-bold text-[#2a1b17] outline-none"
                      />
                    </label>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-[#e9d9c3] bg-[#fbf5eb] px-3 py-2 text-[11px] text-[#6c5950]">
                <Droplets className="mr-1 inline h-3.5 w-3.5 text-[#661c27]" />
                Portion size and oil adjustment are applied automatically on the server.
              </div>

              <PortionControls
                multiplier={multiplier}
                onMultiplierChange={setMultiplier}
                oilAdjustment={oilAdjustment}
                onOilAdjustmentChange={setOilAdjustment}
                mealSlot={mealSlot}
                onMealSlotChange={setMealSlot}
                compact
              />
            </div>

            <div className="border-t border-[#eadac6] bg-[#fffdf8] px-4 py-3 sm:px-6">
              {error && <p className="mb-2 text-xs font-semibold text-[#b3262e]">{error}</p>}
              <button
                type="button"
                disabled={saving || !customName.trim()}
                onClick={saveLog}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#661c27] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#53151f] disabled:opacity-50"
              >
                <Check className="h-4 w-4" />
                {saving ? "Saving custom dish..." : `Log custom dish Â· ${preview?.calories ?? 0} kcal`}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
