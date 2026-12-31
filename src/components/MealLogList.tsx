"use client";

import { useState } from "react";
import {
  Check,
  Coffee,
  Droplets,
  Moon,
  Pencil,
  Plus,
  Sun,
  Sunrise,
  Trash2,
  X,
} from "lucide-react";
import {
  MEAL_SLOTS,
  categoryImage,
  formatPortionLabel,
  type MealSlot,
  type OilAdjustment,
} from "@/lib/nutrition";
import type { Food, MealLog } from "@/lib/types";

interface MealLogListProps {
  logs: MealLog[];
  foods: Food[];
  onDelete: (id: number) => Promise<void>;
  onUpdate: (
    id: number,
    changes: { multiplier: number; oilAdjustment: OilAdjustment; mealSlot: MealSlot },
  ) => Promise<void>;
  onAddForSlot: (slot: MealSlot) => void;
}

const SLOT_ICONS = {
  sunrise: Sunrise,
  sun: Sun,
  coffee: Coffee,
  moon: Moon,
};

function oilText(adjustment: number) {
  if (adjustment < 0) return "Less oil âˆ’15%";
  if (adjustment > 0) return "Rich +20%";
  return null;
}

export function MealLogList({ logs, foods, onDelete, onUpdate, onAddForSlot }: MealLogListProps) {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editMultiplier, setEditMultiplier] = useState(1);
  const [editOil, setEditOil] = useState<OilAdjustment>(0);
  const [editSlot, setEditSlot] = useState<MealSlot>("lunch");
  const [busyId, setBusyId] = useState<number | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  const foodById = new Map(foods.map((food) => [food.id, food]));
  const loggedCount = logs.length;
  const totalCalories = logs.reduce((sum, log) => sum + log.calculatedCalories, 0);

  function startEditing(log: MealLog) {
    setEditingId(log.id);
    setEditMultiplier(log.multiplier);
    setEditOil((log.oilAdjustment as OilAdjustment) ?? 0);
    setEditSlot(log.mealSlot);
  }

  async function saveEdit(log: MealLog) {
    setBusyId(log.id);
    try {
      await onUpdate(log.id, {
        multiplier: editMultiplier,
        oilAdjustment: editOil,
        mealSlot: editSlot,
      });
      setEditingId(null);
    } catch {
      // The parent displays a toast; keep the inline editor open for another attempt.
    } finally {
      setBusyId(null);
    }
  }

  async function removeLog(id: number) {
    setBusyId(id);
    try {
      await onDelete(id);
      if (editingId === id) setEditingId(null);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="card-elevated overflow-hidden rounded-[24px]" aria-label="Today's meal log">
      <div className="flex items-center justify-between border-b border-[#ecddc9] bg-gradient-to-r from-[#fffaf2] to-[#fbf1e3] px-4 py-4 sm:px-5">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-[#2c1c18]">Today&apos;s food diary</h2>
            <span className="rounded-full bg-[#661c27] px-2 py-0.5 text-[10px] font-bold text-white">
              {loggedCount}
            </span>
          </div>
          <p className="font-malayalam text-[11px] text-[#7c685e]">
            à´‡à´¨àµà´¨à´¤àµà´¤àµ† à´­à´•àµà´·à´£à´‚ Â· {totalCalories.toLocaleString("en-IN")} kcal
          </p>
        </div>
        <button
          type="button"
          onClick={() => onAddForSlot("lunch")}
          className="flex items-center gap-1 rounded-full bg-[#661c27] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#4f141e]"
        >
          <Plus className="h-3.5 w-3.5" /> Add
        </button>
      </div>

      <div className="space-y-0 divide-y divide-[#ecddc9]">
        {MEAL_SLOTS.map((slot, sectionIndex) => {
          const Icon = SLOT_ICONS[slot.icon];
          const slotLogs = logs.filter((log) => log.mealSlot === slot.id);
          const slotCalories = slotLogs.reduce((sum, log) => sum + log.calculatedCalories, 0);

          return (
            <div key={slot.id} className="px-4 py-3.5 sm:px-5">
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#f4e7d6] text-[#661c27]">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-[#34221c]">{slot.labelEn}</h3>
                    <p className="font-malayalam text-[10px] text-[#89746a]">{slot.labelMl}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {slotCalories > 0 && (
                    <span className="text-xs font-bold text-[#661c27]">
                      {slotCalories.toLocaleString("en-IN")} kcal
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => onAddForSlot(slot.id)}
                    className="flex h-7 w-7 items-center justify-center rounded-full border border-[#dfc9b0] bg-white text-[#661c27] hover:bg-[#661c27] hover:text-white"
                    aria-label={`Add ${slot.labelEn}`}
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {slotLogs.length === 0 ? (
                <button
                  type="button"
                  onClick={() => onAddForSlot(slot.id)}
                  className="w-full rounded-xl border border-dashed border-[#e1cfb7] bg-[#fcf8f0] px-3 py-2.5 text-left text-[11px] text-[#9a8579] transition hover:border-[#b88979] hover:text-[#661c27]"
                >
                  + Log {slot.labelEn.toLowerCase()}...
                </button>
              ) : (
                <div className="space-y-2">
                  {slotLogs.map((log, rowIndex) => {
                    const food = log.foodId ? foodById.get(log.foodId) : null;
                    const title = food?.nameEn ?? log.customName ?? "Custom dish";
                    const subtitle = food?.nameMl ?? "Custom entry";
                    const oilLabel = oilText(log.oilAdjustment);
                    const editing = editingId === log.id;
                    const isBusy = busyId === log.id;

                    return (
                      <div
                        key={log.id}
                        className={`rounded-2xl border p-3 transition ${
                          rowIndex % 2 === 1 && sectionIndex % 2 === 0
                            ? "border-[#ecdfcd] bg-[#f8f0e5]"
                            : rowIndex % 2 === 0 && sectionIndex % 2 === 1
                              ? "border-[#ecdfcd] bg-[#fbf5eb]"
                              : "border-[#f0e3d2] bg-white"
                        }`}
                      >
                        <div className="flex items-start gap-2.5">
                          {log.photoUrl ? (
                            <button
                              type="button"
                              onClick={() => setPhotoPreview(log.photoUrl)}
                              className="h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-[#dfc9b0]"
                              aria-label={`View photo for ${title}`}
                            >
                              <img
                                src={log.photoUrl}
                                alt={title}
                                className="h-full w-full object-cover" onError={(e) => { e.currentTarget.style.display = "none"; }} />
                            </button>
                          ) : (
                            <img
                              src={food ? categoryImage(food.category) : "/images/hero-kerala-table.jpg"}
                              alt=""
                              className="h-11 w-11 shrink-0 rounded-xl object-cover" onError={(e) => { e.currentTarget.style.display = "none"; }} />
                          )}

                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-1.5">
                              <div className="min-w-0">
                                <p className="truncate text-xs font-bold text-[#2d1c17] sm:text-[13px]">
                                  {log.multiplier !== 1 ? `${log.multiplier}x Â· ` : ""}
                                  {title}
                                </p>
                                {food && (
                                  <p className="font-malayalam truncate text-[11px] text-[#78645a]">
                                    {subtitle}
                                  </p>
                                )}
                              </div>
                              <span className="shrink-0 text-sm font-bold text-[#661c27]">
                                {log.calculatedCalories}
                                <span className="ml-0.5 text-[10px] font-medium text-[#8b756a]">
                                  kcal
                                </span>
                              </span>
                            </div>

                            <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] text-[#79665c]">
                              <span>{formatPortionLabel(food?.servingUnit ?? log.servingUnit, log.multiplier)}</span>
                              <span>Â·</span>
                              <span>
                                P {log.calculatedProteinG}g / C {log.calculatedCarbsG}g / F{" "}
                                {log.calculatedFatG}g
                              </span>
                              {oilLabel && (
                                <span className="inline-flex items-center gap-0.5 rounded-full bg-[#f4e4d3] px-1.5 py-0.5 font-semibold text-[#75481a]">
                                  <Droplets className="h-2.5 w-2.5" /> {oilLabel}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {!editing ? (
                          <div className="mt-2 flex items-center justify-end gap-1 border-t border-[#eee1d0] pt-1.5">
                            <button
                              type="button"
                              onClick={() => startEditing(log)}
                              className="flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-[#7a5a4d] hover:bg-white hover:text-[#661c27]"
                              aria-label={`Adjust ${title}`}
                            >
                              <Pencil className="h-3 w-3" /> Adjust
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void removeLog(log.id)}
                              className="flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-[#9d4843] hover:bg-[#fae7e6] disabled:opacity-50"
                              aria-label={`Delete ${title}`}
                            >
                              <Trash2 className="h-3 w-3" /> Delete
                            </button>
                          </div>
                        ) : (
                          <div className="mt-3 space-y-2.5 rounded-xl border border-[#e6cfb5] bg-[#fffdf8] p-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-bold text-[#5b463d]">Portions</span>
                              <div className="flex items-center gap-1">
                                {[0.5, 1, 1.5, 2].map((value) => (
                                  <button
                                    key={value}
                                    type="button"
                                    onClick={() => setEditMultiplier(value)}
                                    className={`rounded-lg px-2 py-1 text-[11px] font-bold ${
                                      editMultiplier === value
                                        ? "bg-[#661c27] text-white"
                                        : "border border-[#e5d2ba] bg-white text-[#5a463e]"
                                    }`}
                                  >
                                    {value}x
                                  </button>
                                ))}
                                <input
                                  type="number"
                                  min="0.25"
                                  max="5"
                                  step="0.25"
                                  value={editMultiplier}
                                  onChange={(event) => {
                                    const next = Number(event.target.value);
                                    if (Number.isFinite(next) && next > 0) {
                                      setEditMultiplier(Math.min(5, Math.max(0.25, next)));
                                    }
                                  }}
                                  className="w-12 rounded-lg border border-[#e5d2ba] bg-white px-1 py-1 text-center text-[11px] font-bold text-[#3b2720]"
                                  aria-label="Custom portion multiplier"
                                />
                              </div>
                            </div>
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                              <label className="text-[11px] font-bold text-[#5b463d]">
                                Oil adjustment
                                <select
                                  value={editOil}
                                  onChange={(event) => setEditOil(Number(event.target.value) as OilAdjustment)}
                                  className="mt-1 w-full rounded-lg border border-[#e5d2ba] bg-white px-2 py-1.5 text-xs font-normal"
                                >
                                  <option value={-0.15}>Less oil (âˆ’15%)</option>
                                  <option value={0}>Standard</option>
                                  <option value={0.2}>Rich / extra oil (+20%)</option>
                                </select>
                              </label>
                              <label className="text-[11px] font-bold text-[#5b463d]">
                                Meal slot
                                <select
                                  value={editSlot}
                                  onChange={(event) => setEditSlot(event.target.value as MealSlot)}
                                  className="mt-1 w-full rounded-lg border border-[#e5d2ba] bg-white px-2 py-1.5 text-xs font-normal"
                                >
                                  {MEAL_SLOTS.map((item) => (
                                    <option key={item.id} value={item.id}>
                                      {item.labelEn}
                                    </option>
                                  ))}
                                </select>
                              </label>
                            </div>
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setEditingId(null)}
                                className="flex items-center gap-1 rounded-lg border border-[#e2ceb5] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#68544b]"
                              >
                                <X className="h-3 w-3" /> Cancel
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void saveEdit(log)}
                                className="flex items-center gap-1 rounded-lg bg-[#661c27] px-3 py-1.5 text-xs font-bold text-white disabled:opacity-50"
                              >
                                <Check className="h-3 w-3" /> {isBusy ? "Saving..." : "Save"}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {photoPreview && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Meal photo preview"
          onClick={() => setPhotoPreview(null)}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-4"
        >
          <div className="relative max-w-md" onClick={(event) => event.stopPropagation()}>
            <img
              src={photoPreview}
              alt="Logged meal photo"
              className="max-h-[75dvh] w-full rounded-2xl object-contain" onError={(e) => { e.currentTarget.style.display = "none"; }} />
            <button
              type="button"
              onClick={() => setPhotoPreview(null)}
              className="absolute top-2 right-2 flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#2a1b17]"
              aria-label="Close photo preview"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
