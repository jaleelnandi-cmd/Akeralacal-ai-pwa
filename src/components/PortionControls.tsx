"use client";

import { Minus, Plus } from "lucide-react";
import { MEAL_SLOTS, type MealSlot, type OilAdjustment } from "@/lib/nutrition";

interface PortionControlsProps {
  multiplier: number;
  onMultiplierChange: (value: number) => void;
  oilAdjustment: OilAdjustment;
  onOilAdjustmentChange: (value: OilAdjustment) => void;
  mealSlot: MealSlot;
  onMealSlotChange: (value: MealSlot) => void;
  compact?: boolean;
}

const QUICK_MULTIPLIERS = [0.5, 1, 1.5, 2];
const OIL_OPTIONS: Array<{ value: OilAdjustment; label: string; sublabel: string }> = [
  { value: -0.15, label: "Less oil", sublabel: "−15% kcal" },
  { value: 0, label: "Standard", sublabel: "As prepared" },
  { value: 0.2, label: "Rich / extra oil", sublabel: "+20% kcal" },
];

export function PortionControls({
  multiplier,
  onMultiplierChange,
  oilAdjustment,
  onOilAdjustmentChange,
  mealSlot,
  onMealSlotChange,
  compact = false,
}: PortionControlsProps) {
  function setMultiplier(next: number) {
    const clamped = Math.min(5, Math.max(0.25, Math.round(next * 4) / 4));
    onMultiplierChange(clamped);
  }

  return (
    <div className={compact ? "space-y-3" : "space-y-4"}>
      <div>
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-bold tracking-wide text-[#5d4b43] uppercase">
            Household portion
          </span>
          <div className="flex items-center gap-1 rounded-full border border-[#e5d2ba] bg-[#fbf4e9] p-0.5">
            <button
              type="button"
              onClick={() => setMultiplier(multiplier - 0.25)}
              className="flex h-6 w-6 items-center justify-center rounded-full text-[#661c27] hover:bg-white"
              aria-label="Decrease portions"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <input
              type="number"
              min="0.25"
              max="5"
              step="0.25"
              value={multiplier}
              onChange={(event) => {
                const parsed = Number(event.target.value);
                if (Number.isFinite(parsed) && parsed > 0) setMultiplier(parsed);
              }}
              className="w-11 bg-transparent text-center text-xs font-bold text-[#661c27] outline-none"
              aria-label="Portion multiplier"
            />
            <button
              type="button"
              onClick={() => setMultiplier(multiplier + 0.25)}
              className="flex h-6 w-6 items-center justify-center rounded-full text-[#661c27] hover:bg-white"
              aria-label="Increase portions"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {QUICK_MULTIPLIERS.map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => onMultiplierChange(value)}
              className={`rounded-xl border px-2 py-2 text-xs font-bold transition ${
                multiplier === value
                  ? "border-[#661c27] bg-[#661c27] text-white shadow-sm"
                  : "border-[#e7d7c2] bg-white text-[#4f3c35] hover:border-[#b57e72]"
              }`}
            >
              {value}x
            </button>
          ))}
        </div>
      </div>

      <div>
        <span className="mb-2 block text-xs font-bold tracking-wide text-[#5d4b43] uppercase">
          Oil adjustment
        </span>
        <div className="grid grid-cols-3 gap-2">
          {OIL_OPTIONS.map((option) => {
            const selected = oilAdjustment === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => onOilAdjustmentChange(option.value)}
                className={`rounded-xl border px-2 py-2 text-left transition ${
                  selected
                    ? "border-[#661c27] bg-[#faeff0] text-[#661c27]"
                    : "border-[#e7d7c2] bg-white text-[#4f3c35] hover:border-[#b57e72]"
                }`}
              >
                <span className="block text-[11px] font-bold leading-tight sm:text-xs">
                  {option.label}
                </span>
                <span className="mt-0.5 block text-[10px] opacity-75">{option.sublabel}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <span className="mb-2 block text-xs font-bold tracking-wide text-[#5d4b43] uppercase">
          Meal slot
        </span>
        <div className="grid grid-cols-4 gap-1.5">
          {MEAL_SLOTS.map((slot) => {
            const selected = mealSlot === slot.id;
            return (
              <button
                key={slot.id}
                type="button"
                onClick={() => onMealSlotChange(slot.id)}
                className={`rounded-xl border px-1 py-2 text-center text-[11px] font-bold transition sm:text-xs ${
                  selected
                    ? "border-[#38694c] bg-[#38694c] text-white"
                    : "border-[#e7d7c2] bg-white text-[#4f3c35] hover:border-[#89a994]"
                }`}
              >
                {slot.id === "snacks" ? "Snacks" : slot.labelEn}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
