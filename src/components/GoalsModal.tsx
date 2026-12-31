"use client";

import { useEffect, useState } from "react";
import { Check, Target, X } from "lucide-react";
import type { DailyGoal } from "@/lib/types";

interface GoalsModalProps {
  open: boolean;
  onClose: () => void;
  goals: DailyGoal;
  onSaved: (goals: DailyGoal) => void;
}

const PRESETS = [
  { label: "Light", calories: 1600, protein: 80, carbs: 185, fat: 55 },
  { label: "Balanced", calories: 2000, protein: 90, carbs: 230, fat: 65 },
  { label: "Active", calories: 2400, protein: 115, carbs: 285, fat: 75 },
];

export function GoalsModal(props: GoalsModalProps) {
  if (!props.open) return null;
  return (
    <GoalsModalInner
      key={`${props.goals.calorieTarget}-${props.goals.proteinTargetG}-${props.goals.carbsTargetG}-${props.goals.fatTargetG}`}
      {...props}
    />
  );
}

function GoalsModalInner({ onClose, goals, onSaved }: GoalsModalProps) {
  const [calorieTarget, setCalorieTarget] = useState(String(goals.calorieTarget));
  const [proteinTargetG, setProteinTargetG] = useState(String(goals.proteinTargetG));
  const [carbsTargetG, setCarbsTargetG] = useState(String(goals.carbsTargetG));
  const [fatTargetG, setFatTargetG] = useState(String(goals.fatTargetG));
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

  async function saveGoals() {
    setSaving(true);
    setError(null);
    try {
      const response = await fetch("/api/goals", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          calorieTarget: Number(calorieTarget),
          proteinTargetG: Number(proteinTargetG),
          carbsTargetG: Number(carbsTargetG),
          fatTargetG: Number(fatTargetG),
        }),
      });
      const data = (await response.json()) as { goals?: DailyGoal; error?: string };
      if (!response.ok || !data.goals) throw new Error(data.error ?? "Could not save goals.");
      onSaved(data.goals);
      onClose();
    } catch (saveError) {
      setError((saveError as Error).message || "Could not save goals.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#1b0e0b]/65 backdrop-blur-[3px] sm:items-center sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Edit daily nutrition goals"
        className="animate-sheet-in w-full max-w-md overflow-hidden rounded-t-[26px] border border-[#ead6bc] bg-[#fffcf6] shadow-2xl sm:rounded-[26px]"
      >
        <div className="flex items-center justify-between border-b border-[#ebdcc9] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#661c27] text-[#f6b64b]">
              <Target className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#2a1b17]">Daily targets</h2>
              <p className="font-malayalam text-[11px] text-[#7a675d]">ദൈനംദിന ലക്ഷ്യങ്ങൾ</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#f3e7d8] text-[#5c4941]"
            aria-label="Close daily goals"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 px-5 py-4">
          <div>
            <p className="mb-2 text-xs font-bold text-[#5a463d]">Quick starting points</p>
            <div className="grid grid-cols-3 gap-2">
              {PRESETS.map((preset) => {
                const active = Number(calorieTarget) === preset.calories;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setCalorieTarget(String(preset.calories));
                      setProteinTargetG(String(preset.protein));
                      setCarbsTargetG(String(preset.carbs));
                      setFatTargetG(String(preset.fat));
                    }}
                    className={`rounded-xl border px-2 py-2 text-center text-xs font-bold transition ${
                      active
                        ? "border-[#661c27] bg-[#661c27] text-white"
                        : "border-[#e5d2ba] bg-white text-[#58443c]"
                    }`}
                  >
                    {preset.label}
                    <span className="block text-[10px] font-normal opacity-80">
                      {preset.calories} kcal
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {[
              { label: "Calories (kcal)", value: calorieTarget, setter: setCalorieTarget, min: 800, max: 6000 },
              { label: "Protein (g)", value: proteinTargetG, setter: setProteinTargetG, min: 20, max: 300 },
              { label: "Carbs (g)", value: carbsTargetG, setter: setCarbsTargetG, min: 50, max: 600 },
              { label: "Fat (g)", value: fatTargetG, setter: setFatTargetG, min: 20, max: 250 },
            ].map((field) => (
              <label
                key={field.label}
                className="rounded-xl border border-[#e6d4be] bg-white px-3 py-2.5 text-xs font-bold text-[#5e4a40]"
              >
                {field.label}
                <input
                  type="number"
                  min={field.min}
                  max={field.max}
                  value={field.value}
                  onChange={(event) => field.setter(event.target.value)}
                  className="mt-1 w-full bg-transparent text-lg font-bold text-[#2b1b16] outline-none"
                />
              </label>
            ))}
          </div>

          <div className="rounded-xl bg-[#f8efe2] p-3 text-[11px] leading-relaxed text-[#78655b]">
            These are informational tracking targets only. Ask a doctor or dietitian for personalized
            guidance, especially for diabetes, kidney, or cardiac conditions.
          </div>

          {error && <p className="text-xs font-semibold text-[#b3262e]">{error}</p>}
          <button
            type="button"
            disabled={saving}
            onClick={() => void saveGoals()}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#661c27] py-3 text-sm font-bold text-white transition hover:bg-[#53151f] disabled:opacity-60"
          >
            <Check className="h-4 w-4" /> {saving ? "Saving targets..." : "Save daily targets"}
          </button>
        </div>
      </div>
    </div>
  );
}
