"use client";

import { useEffect, useRef, useState } from "react";
import {
  Camera,
  Check,
  ChevronRight,
  ImagePlus,
  ScanLine,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { PortionControls } from "@/components/PortionControls";
import { calculateAdjustedMacros, formatPortionLabel, type MealSlot, type OilAdjustment } from "@/lib/nutrition";
import type { Food, MealLog, PhotoEstimateResult } from "@/lib/types";

interface PhotoScanSheetProps {
  open: boolean;
  onClose: () => void;
  foods: Food[];
  loggedDate: string;
  onLogged: (log: MealLog) => void;
}

async function compressImage(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read photo."));
    reader.onload = () => resolve(String(reader.result));
    reader.readAsDataURL(file);
  });

  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const element = new Image();
    element.onerror = () => reject(new Error("Unsupported image file."));
    element.onload = () => resolve(element);
    element.src = dataUrl;
  });

  for (const [maxDimension, quality] of [
    [900, 0.72],
    [650, 0.58],
    [500, 0.48],
  ] as const) {
    const scale = Math.min(1, maxDimension / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Could not process photo.");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const output = canvas.toDataURL("image/jpeg", quality);
    if (output.length <= 400_000) return output;
  }

  return "";
}

export function PhotoScanSheet({ open, onClose, foods, loggedDate, onLogged }: PhotoScanSheetProps) {
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const [hint, setHint] = useState("");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [photoToUpload, setPhotoToUpload] = useState<File | null>(null);
  const [photoUrlForLog, setPhotoUrlForLog] = useState<string | null>(null);
  const [estimate, setEstimate] = useState<PhotoEstimateResult | null>(null);
  const [selectedFoodId, setSelectedFoodId] = useState<number | null>(null);
  const [multiplier, setMultiplier] = useState(1);
  const [oilAdjustment, setOilAdjustment] = useState<OilAdjustment>(0);
  const [mealSlot, setMealSlot] = useState<MealSlot>("lunch");
  const [analyzing, setAnalyzing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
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
  }, [open, onClose]);

  if (!open) return null;

  const selectedFood = foods.find((food) => food.id === selectedFoodId) ?? null;
  const adjusted = selectedFood
    ? calculateAdjustedMacros(
        {
          calories: selectedFood.calories,
          proteinG: selectedFood.proteinG,
          carbsG: selectedFood.carbsG,
          fatG: selectedFood.fatG,
        },
        multiplier,
        oilAdjustment,
      )
    : null;

  function resetScan() {
    setPreviewUrl(null);
    setPhotoToUpload(null);
    setPhotoUrlForLog(null);
    setEstimate(null);
    setSelectedFoodId(null);
    setError(null);
  }

  async function analyzeFile(file: File) {
    setError(null);
    setAnalyzing(true);
    try {
      const compressed = await compressImage(file);
      setPhotoToUpload(file);
      setPreviewUrl(compressed || "/images/photo-scan-sample.jpg");
      setPhotoUrlForLog(compressed || null);

      const formData = new FormData();
      formData.append("photo", file);
      formData.append("hint", hint.trim());
      const response = await fetch("/api/estimate-photo", {
        method: "POST",
        body: formData,
      });
      const result = (await response.json()) as PhotoEstimateResult & { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Photo analysis failed.");
      applyEstimate(result, compressed);
    } catch (scanError) {
      setError((scanError as Error).message || "Could not analyze photo.");
    } finally {
      setAnalyzing(false);
    }
  }

  async function analyzeSample() {
    setError(null);
    setAnalyzing(true);
    try {
      const response = await fetch("/api/estimate-photo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fileName: hint.trim() ? `${hint.trim()}.jpg` : "malabar-porotta.jpg",
          hint: hint.trim() || "porotta curry",
        }),
      });
      const result = (await response.json()) as PhotoEstimateResult & { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Demo scan failed.");
      setPreviewUrl("/images/photo-scan-sample.jpg");
      setPhotoToUpload(null);
      setPhotoUrlForLog("/images/photo-scan-sample.jpg");
      applyEstimate(result, "/images/photo-scan-sample.jpg");
    } catch (scanError) {
      setError((scanError as Error).message || "Demo scan failed.");
    } finally {
      setAnalyzing(false);
    }
  }

  function applyEstimate(result: PhotoEstimateResult, localPreview: string) {
    setEstimate({ ...result, imageDataUrl: localPreview });
    setSelectedFoodId(result.suggestedFoodId);
    setMultiplier(result.suggestedMultiplier);
    setOilAdjustment(0);
    setMealSlot(result.suggestedMealSlot);
  }

  async function savePhotoLog() {
    if (!selectedFood) return;
    setSaving(true);
    setError(null);
    try {
      const response = await fetch("/api/logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          foodId: selectedFood.id,
          multiplier,
          oilAdjustment,
          loggedDate,
          mealSlot,
          photoUrl: photoUrlForLog,
        }),
      });
      const data = (await response.json()) as { log?: MealLog; error?: string };
      if (!response.ok || !data.log) throw new Error(data.error ?? "Could not log scanned meal.");
      onLogged(data.log);
      resetScan();
      setHint("");
      onClose();
    } catch (saveError) {
      setError((saveError as Error).message || "Could not log scanned meal.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#1b0e0b]/65 backdrop-blur-[3px] sm:items-center sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Snap and estimate Kerala meal"
        className="animate-sheet-in flex h-[94dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-[26px] border border-[#ead6bc] bg-[#fffcf6] shadow-2xl sm:h-[86dvh] sm:rounded-[26px]"
      >
        <div className="flex items-center justify-between border-b border-[#ebdcc9] bg-[#fffdf8] px-4 py-3.5 sm:px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#661c27] text-[#f6b64b]">
              <ScanLine className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#2a1b17]">Snap Kerala Meal</h2>
              <p className="font-malayalam text-[11px] text-[#7b685e]">
                à´«àµ‹à´Ÿàµà´Ÿàµ‹ à´Žà´Ÿàµà´¤àµà´¤àµ à´•à´²àµ‹à´±à´¿ à´•à´£à´•àµà´•à´¾à´•àµà´•àµ‚
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#f4e9db] text-[#5c4941]"
            aria-label="Close photo scanner"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-5">
          {!estimate ? (
            <>
              <div className="rounded-2xl border border-[#eadac5] bg-gradient-to-br from-[#fffaf1] to-[#f6e8d6] p-4">
                <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-[#661c27] px-2.5 py-1 text-[10px] font-bold tracking-wide text-white uppercase">
                  <Sparkles className="h-3 w-3 text-[#f6b64b]" /> Gemini-ready Vision preview
                </div>
                <p className="text-sm font-semibold text-[#3b2720]">
                  Photograph your plate, confirm the matched dish, then log.
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#766259]">
                  This demo estimator matches from your photo hint. The typed API response is ready
                  to swap directly to Gemini Vision without changing this UI.
                </p>
              </div>

              <label className="block text-xs font-bold text-[#554039]">
                Optional dish hint (improves match)
                <input
                  value={hint}
                  onChange={(event) => setHint(event.target.value)}
                  placeholder="e.g., puttu kadala, à´šàµ‹à´±àµà´‚ à´®àµ€àµ» à´•à´±à´¿à´¯àµà´‚, unnippam..."
                  className="mt-1.5 w-full rounded-xl border border-[#e2ceb5] bg-white px-3 py-2.5 text-sm font-normal text-[#2a1b17] placeholder:text-[#9b887d] focus:border-[#661c27] focus:outline-none"
                />
              </label>

              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void analyzeFile(file);
                  event.target.value = "";
                }}
              />
              <input
                ref={galleryInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void analyzeFile(file);
                  event.target.value = "";
                }}
              />

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={analyzing}
                  onClick={() => cameraInputRef.current?.click()}
                  className="flex min-h-[148px] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#c89681] bg-[#fff8f0] px-3 py-5 text-center transition hover:bg-[#faede0] disabled:opacity-60"
                >
                  <div className="mb-2.5 flex h-11 w-11 items-center justify-center rounded-full bg-[#661c27] text-white">
                    <Camera className="h-5 w-5" />
                  </div>
                  <span className="text-sm font-bold text-[#3a2520]">Take photo</span>
                  <span className="mt-1 text-[11px] text-[#806b61]">Camera / phone</span>
                </button>
                <button
                  type="button"
                  disabled={analyzing}
                  onClick={() => galleryInputRef.current?.click()}
                  className="flex min-h-[148px] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#d9c09f] bg-[#fbf6ec] px-3 py-5 text-center transition hover:bg-[#f6ead9] disabled:opacity-60"
                >
                  <div className="mb-2.5 flex h-11 w-11 items-center justify-center rounded-full bg-[#e9d5bc] text-[#661c27]">
                    <ImagePlus className="h-5 w-5" />
                  </div>
                  <span className="text-sm font-bold text-[#3a2520]">Upload photo</span>
                  <span className="mt-1 text-[11px] text-[#806b61]">JPG, PNG, WebP</span>
                </button>
              </div>

              <button
                type="button"
                disabled={analyzing}
                onClick={() => void analyzeSample()}
                className="flex w-full items-center justify-between rounded-2xl border border-[#e5d2b8] bg-white p-3 text-left transition hover:border-[#661c27]"
              >
                <div className="flex items-center gap-3">
                  <img
                    src="/images/photo-scan-sample.jpg"
                    alt="Sample Kerala porotta and curry meal"
                    className="h-14 w-14 rounded-xl object-cover" onError={(e) => { e.currentTarget.style.display = "none"; }} />
                  <div>
                    <p className="text-xs font-bold text-[#3b251f]">Try a sample meal photo</p>
                    <p className="text-[11px] text-[#806b61]">See the review-and-log flow instantly</p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-[#661c27]" />
              </button>

              {analyzing && (
                <div className="rounded-xl bg-[#f5e9d9] px-3 py-3 text-center text-xs font-semibold text-[#661c27]">
                  Analyzing photo & matching Kerala foods...
                </div>
              )}
              {error && <p className="rounded-xl bg-[#fde9e9] px-3 py-2 text-xs font-semibold text-[#a6262d]">{error}</p>}
            </>
          ) : (
            <>
              <div className="relative h-44 overflow-hidden rounded-2xl bg-[#3c1b1b]">
                {previewUrl && (
                  <img src={previewUrl} alt="Scanned Kerala meal" className="h-full w-full object-cover" onError={(e) => { e.currentTarget.style.display = "none"; }} />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#1d0d0b]/75 via-transparent to-transparent" />
                <div className="absolute top-3 left-3 rounded-full bg-[#661c27]/90 px-2.5 py-1 text-[10px] font-bold text-white">
                  {Math.round(estimate.confidence * 100)}% match suggestion
                </div>
                <button
                  type="button"
                  onClick={resetScan}
                  className="absolute top-3 right-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold text-[#661c27]"
                >
                  Scan another
                </button>
                <div className="absolute right-3 bottom-3 left-3 text-white">
                  <p className="text-sm font-bold">{estimate.explanationEn}</p>
                  <p className="font-malayalam text-[11px] text-white/85">{estimate.explanationMl}</p>
                </div>
              </div>

              <div className="rounded-xl border border-[#e9d7be] bg-[#fff9ef] px-3 py-2.5">
                <label className="flex items-center gap-2 text-xs font-bold text-[#59433a]">
                  <Upload className="h-3.5 w-3.5 text-[#661c27]" />
                  Matched Kerala dish (tap to edit)
                  <select
                    value={selectedFoodId ?? ""}
                    onChange={(event) => {
                      const next = foods.find((food) => food.id === Number(event.target.value));
                      if (next) {
                        setSelectedFoodId(next.id);
                        setMultiplier(1);
                      }
                    }}
                    className="min-w-0 flex-1 rounded-lg border border-[#dfc8ac] bg-white px-2 py-1.5 text-xs font-semibold text-[#2a1b17] outline-none"
                  >
                    {foods.map((food) => (
                      <option key={food.id} value={food.id}>
                        {food.nameEn} Â· {food.nameMl}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {estimate.alternatives.length > 0 && (
                <div>
                  <p className="mb-1.5 text-[11px] font-bold text-[#69554c] uppercase">
                    Other close matches
                  </p>
                  <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                    {estimate.alternatives.map((item) => {
                      const active = selectedFoodId === item.foodId;
                      return (
                        <button
                          key={item.foodId}
                          type="button"
                          onClick={() => {
                            setSelectedFoodId(item.foodId);
                            setMultiplier(1);
                          }}
                          className={`shrink-0 rounded-full border px-3 py-1.5 text-[11px] font-semibold ${
                            active
                              ? "border-[#661c27] bg-[#661c27] text-white"
                              : "border-[#e5d2b9] bg-white text-[#59463e]"
                          }`}
                        >
                          {item.nameEn} Â· {item.calories} kcal
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {selectedFood && (
                <div className="flex items-center justify-between rounded-xl border border-[#e9dac6] bg-[#fbf4e9] px-3 py-2.5 text-xs">
                  <div>
                    <p className="font-malayalam font-bold text-[#36241e]">{selectedFood.nameMl}</p>
                    <p className="text-[11px] text-[#756157]">
                      Base serving: {selectedFood.servingUnit} Â· {selectedFood.calories} kcal
                    </p>
                  </div>
                  <span className="text-[11px] font-semibold text-[#38694c]">Editable</span>
                </div>
              )}

              <PortionControls
                multiplier={multiplier}
                onMultiplierChange={setMultiplier}
                oilAdjustment={oilAdjustment}
                onOilAdjustmentChange={setOilAdjustment}
                mealSlot={mealSlot}
                onMealSlotChange={setMealSlot}
                compact
              />
            </>
          )}
        </div>

        {estimate && selectedFood && adjusted && (
          <div className="border-t border-[#e9d9c4] bg-[#fffdf8] px-4 py-3 sm:px-5">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="truncate text-[#6f5c52]">
                {formatPortionLabel(selectedFood.servingUnit, multiplier)}
              </span>
              <div className="flex gap-2 font-semibold text-[#4a362e]">
                <span>P {adjusted.proteinG}g</span>
                <span>C {adjusted.carbsG}g</span>
                <span>F {adjusted.fatG}g</span>
              </div>
            </div>
            {error && <p className="mb-2 text-xs font-semibold text-[#b3262e]">{error}</p>}
            <button
              type="button"
              disabled={saving}
              onClick={() => void savePhotoLog()}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#661c27] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#53151f] disabled:opacity-60"
            >
              <Check className="h-4 w-4" />
              {saving ? "Saving scanned meal..." : `Confirm & log Â· ${adjusted.calories} kcal`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
