"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";

interface AccountRow {
  id: number;
  mobile: string;
  householdName: string;
  isActive: boolean;
  memberCount: number;
  createdAt: string;
}

interface FoodCatalogRow {
  id: number;
  slug: string;
  nameEn: string;
  nameMl: string;
  category: "breakfast" | "lunch" | "dinner" | "snacks" | "curry" | "drinks" | "sadhya";
  servingUnit: string;
  servingUnitMl: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  oilLevel: "low" | "medium" | "high";
  notesMl: string;
}

interface CreatedCreds {
  mobile: string;
  householdName: string;
  otpOrPassword?: string;
}

export default function AdminPage() {
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [adminKey, setAdminKey] = useState("");
  const [authError, setAuthError] = useState("");

  const [accounts, setAccounts] = useState<AccountRow[]>([]);
  const [mobile, setMobile] = useState("");
  const [householdName, setHouseholdName] = useState("");
  const [password, setPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [createdCreds, setCreatedCreds] = useState<CreatedCreds | null>(null);

  // Compact inline edit state
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const [editPassword, setEditPassword] = useState("");
  const [editActive, setEditActive] = useState(true);
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  // Add new food item state
  const [foodNameEn, setFoodNameEn] = useState("");
  const [foodNameMl, setFoodNameMl] = useState("");
  const [foodCategory, setFoodCategory] = useState("lunch");
  const [foodServing, setFoodServing] = useState("1 serving (150g)");
  const [foodCalories, setFoodCalories] = useState("180");
  const [foodProtein, setFoodProtein] = useState("4");
  const [foodCarbs, setFoodCarbs] = useState("30");
  const [foodFat, setFoodFat] = useState("4");
  const [foodOil, setFoodOil] = useState("medium");
  const [foodMsg, setFoodMsg] = useState("");
  const [savingFood, setSavingFood] = useState(false);

  // Compact food list & inline edit
  const [showFoodList, setShowFoodList] = useState(false);
  const [foodList, setFoodList] = useState<FoodCatalogRow[]>([]);
  const [foodSearch, setFoodSearch] = useState("");
  const [loadingFoods, setLoadingFoods] = useState(false);
  const [editingFoodId, setEditingFoodId] = useState<number | null>(null);
  const [editFoodNameEn, setEditFoodNameEn] = useState("");
  const [editFoodNameMl, setEditFoodNameMl] = useState("");
  const [editFoodCalories, setEditFoodCalories] = useState("0");
  const [editFoodProtein, setEditFoodProtein] = useState("0");
  const [editFoodCarbs, setEditFoodCarbs] = useState("0");
  const [editFoodFat, setEditFoodFat] = useState("0");
  const [editFoodOil, setEditFoodOil] = useState<"low" | "medium" | "high">("medium");
  const [editFoodServing, setEditFoodServing] = useState("");
  const [savingFoodEdit, setSavingFoodEdit] = useState(false);

  async function loadAccounts() {
    const res = await fetch("/api/admin/accounts", { cache: "no-store" });
    if (res.status === 401) {
      setAuthorized(false);
      return;
    }
    if (res.ok) {
      const data = (await res.json()) as { accounts?: AccountRow[] };
      setAccounts(data.accounts ?? []);
      setAuthorized(true);
    }
  }

  useEffect(() => {
    void loadAccounts();
  }, []);

  async function handleAdminLogin(e: FormEvent) {
    e.preventDefault();
    setAuthError("");
    const res = await fetch("/api/admin/accounts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "admin-login", adminKey }),
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) {
      setAuthError(data.error || "Invalid admin key");
      return;
    }
    setAdminKey("");
    await loadAccounts();
  }

  async function handleCreateAccount(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setStatusMsg("");
    setCreatedCreds(null);
    try {
      const res = await fetch("/api/admin/accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mobile,
          householdName,
          password: password.trim() || undefined,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        account?: CreatedCreds;
      };
      if (!res.ok || !data.account) {
        setStatusMsg(data.error || "Could not create account");
        return;
      }
      setCreatedCreds(data.account);
      setStatusMsg("Customer OTP / password created successfully.");
      setMobile("");
      setPassword("");
      await loadAccounts();
    } finally {
      setSaving(false);
    }
  }

  function startEdit(acc: AccountRow) {
    setEditingId(acc.id);
    setEditName(acc.householdName);
    setEditPassword("");
    setEditActive(acc.isActive);
  }

  async function handleSaveEdit(acc: AccountRow) {
    setUpdatingId(acc.id);
    setStatusMsg("");
    try {
      const res = await fetch("/api/admin/accounts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: acc.id,
          householdName: editName,
          isActive: editActive,
          password: editPassword.trim() || undefined,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        account?: CreatedCreds;
      };
      if (!res.ok) {
        setStatusMsg(data.error || "Could not update account");
        return;
      }
      if (data.account?.otpOrPassword) {
        setCreatedCreds({
          mobile: acc.mobile,
          householdName: data.account.householdName,
          otpOrPassword: data.account.otpOrPassword,
        });
      }
      setStatusMsg(`Updated ${acc.mobile}`);
      setEditingId(null);
      setEditPassword("");
      await loadAccounts();
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleAddFood(e: FormEvent) {
    e.preventDefault();
    setSavingFood(true);
    setFoodMsg("");
    try {
      const res = await fetch("/api/foods", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nameEn: foodNameEn,
          nameMl: foodNameMl || foodNameEn,
          category: foodCategory,
          servingUnit: foodServing,
          servingUnitMl: foodServing,
          calories: Number(foodCalories) || 0,
          proteinG: Number(foodProtein) || 0,
          carbsG: Number(foodCarbs) || 0,
          fatG: Number(foodFat) || 0,
          oilLevel: foodOil,
          notesMl: "Added from Admin Console",
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setFoodMsg(data.error || "Could not add food");
        return;
      }
      setFoodMsg(`Added "${foodNameEn}" to food list.`);
      setFoodNameEn("");
      setFoodNameMl("");
    } finally {
      setSavingFood(false);
    }
  }

  async function loadFoodCatalog(query = "") {
    setLoadingFoods(true);
    try {
      const url = query.trim()
        ? `/api/foods?q=${encodeURIComponent(query.trim())}&limit=200`
        : "/api/foods?limit=200";
      const res = await fetch(url, { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { foods?: FoodCatalogRow[] } | FoodCatalogRow[];
        setFoodList(Array.isArray(data) ? data : data.foods ?? []);
      }
    } finally {
      setLoadingFoods(false);
    }
  }

  function handleToggleFoodList() {
    const next = !showFoodList;
    setShowFoodList(next);
    if (next && foodList.length === 0) {
      void loadFoodCatalog(foodSearch);
    }
  }

  function startEditFood(item: FoodCatalogRow) {
    setEditingFoodId(item.id);
    setEditFoodNameEn(item.nameEn);
    setEditFoodNameMl(item.nameMl);
    setEditFoodCalories(String(item.calories));
    setEditFoodProtein(String(item.proteinG));
    setEditFoodCarbs(String(item.carbsG));
    setEditFoodFat(String(item.fatG));
    setEditFoodOil(item.oilLevel);
    setEditFoodServing(item.servingUnit);
  }

  async function handleSaveFoodEdit(item: FoodCatalogRow) {
    setSavingFoodEdit(true);
    setFoodMsg("");
    try {
      const res = await fetch("/api/foods", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: item.id,
          nameEn: editFoodNameEn,
          nameMl: editFoodNameMl,
          calories: Number(editFoodCalories) || 0,
          proteinG: Number(editFoodProtein) || 0,
          carbsG: Number(editFoodCarbs) || 0,
          fatG: Number(editFoodFat) || 0,
          oilLevel: editFoodOil,
          servingUnit: editFoodServing,
          servingUnitMl: editFoodServing,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setFoodMsg(data.error || "Could not update food");
        return;
      }
      setFoodMsg(`Updated "${editFoodNameEn}".`);
      setEditingFoodId(null);
      await loadFoodCatalog(foodSearch);
    } finally {
      setSavingFoodEdit(false);
    }
  }

  async function handleAdminLogout() {
    await fetch("/api/admin/accounts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "admin-logout" }),
    });
    setAuthorized(false);
    setAccounts([]);
  }

  return (
    <main className="min-h-screen bg-[#f7efe4] px-4 py-8 text-[#2a1b17]">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e2ceb5] bg-white px-5 py-4 shadow-sm">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#661c27]">
              Kerala Cal AI · Admin Console
            </p>
            <h1 className="text-xl font-bold">Customer Mobile &amp; OTP Manager</h1>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="rounded-xl border border-[#e2ceb5] bg-[#fbf5ec] px-3.5 py-2 text-sm font-semibold text-[#2a1b17] hover:bg-[#f2e6d5]"
            >
              Back to Home
            </Link>
            {authorized && (
              <button
                type="button"
                onClick={handleAdminLogout}
                className="rounded-xl border border-[#661c27]/30 px-3.5 py-2 text-sm font-semibold text-[#661c27] hover:bg-[#661c27] hover:text-white"
              >
                Logout
              </button>
            )}
          </div>
        </div>

        {authorized === false && (
          <form
            onSubmit={handleAdminLogin}
            className="mx-auto max-w-md space-y-4 rounded-2xl border border-[#e2ceb5] bg-white p-6 shadow-sm"
          >
            <h2 className="text-lg font-bold">Admin Sign In</h2>
            <p className="text-xs text-[#6e5a52]">
              Enter your admin portal key (`ADMIN_PORTAL_KEY`) to create customer mobile
              accounts and OTPs.
            </p>
            <input
              type="password"
              value={adminKey}
              onChange={(e) => setAdminKey(e.target.value)}
              placeholder="Admin portal key"
              required
              className="w-full rounded-xl border border-[#e2ceb5] px-3.5 py-2.5 text-sm focus:border-[#661c27] focus:outline-none"
            />
            {authError && (
              <p className="text-xs font-semibold text-red-700">{authError}</p>
            )}
            <button
              type="submit"
              className="w-full rounded-xl bg-[#661c27] py-2.5 text-sm font-semibold text-white hover:bg-[#4e141d]"
            >
              Unlock Admin Console
            </button>
          </form>
        )}

        {authorized && (
          <>
            <form
              onSubmit={handleCreateAccount}
              className="grid gap-4 rounded-2xl border border-[#e2ceb5] bg-white p-6 shadow-sm sm:grid-cols-3"
            >
              <div className="sm:col-span-3">
                <h2 className="text-base font-bold">Create / Reset Customer Account</h2>
                <p className="text-xs text-[#6e5a52]">
                  Leave OTP/Password blank to auto-generate a 6-digit OTP.
                </p>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Mobile Number</label>
                <input
                  type="tel"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="9876543210"
                  required
                  className="w-full rounded-xl border border-[#e2ceb5] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Household Name</label>
                <input
                  type="text"
                  value={householdName}
                  onChange={(e) => setHouseholdName(e.target.value)}
                  placeholder="e.g. Nandi Family"
                  className="w-full rounded-xl border border-[#e2ceb5] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">OTP / Password</label>
                <input
                  type="text"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Auto 6-digit OTP"
                  className="w-full rounded-xl border border-[#e2ceb5] px-3 py-2 text-sm"
                />
              </div>
              <div className="flex flex-wrap items-center gap-3 sm:col-span-3">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#661c27] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#4e141d] disabled:opacity-60"
                >
                  {saving ? "Saving..." : "Create Customer Login"}
                </button>
                {statusMsg && (
                  <span className="text-xs font-semibold text-emerald-700">{statusMsg}</span>
                )}
              </div>
            </form>

            {createdCreds?.otpOrPassword && (
              <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-950">
                <p className="font-bold">Share with customer:</p>
                <p className="mt-1">
                  Mobile: <strong>{createdCreds.mobile}</strong> · Household:{" "}
                  <strong>{createdCreds.householdName}</strong> · OTP/Password:{" "}
                  <strong className="rounded bg-white px-2 py-0.5 font-mono">
                    {createdCreds.otpOrPassword}
                  </strong>
                </p>
              </div>
            )}


            <form
              onSubmit={handleAddFood}
              className="grid gap-3 rounded-2xl border border-[#e2ceb5] bg-white p-5 shadow-sm sm:grid-cols-6"
            >
              <div className="sm:col-span-6">
                <h2 className="text-base font-bold">Add New Food Item to List</h2>
                <p className="text-xs text-[#6e5a52]">
                  Add missing Kerala or custom dishes so users can pick them in Food Diary.
                </p>
              </div>
              <input
                type="text"
                value={foodNameEn}
                onChange={(e) => setFoodNameEn(e.target.value)}
                placeholder="Food name (English)"
                required
                className="rounded-xl border border-[#e2ceb5] px-3 py-2 text-xs sm:col-span-2"
              />
              <input
                type="text"
                value={foodNameMl}
                onChange={(e) => setFoodNameMl(e.target.value)}
                placeholder="Malayalam name (optional)"
                className="rounded-xl border border-[#e2ceb5] px-3 py-2 text-xs sm:col-span-2"
              />
              <select
                value={foodCategory}
                onChange={(e) => setFoodCategory(e.target.value)}
                className="rounded-xl border border-[#e2ceb5] px-2.5 py-2 text-xs"
              >
                <option value="breakfast">Breakfast</option>
                <option value="lunch">Lunch</option>
                <option value="dinner">Dinner</option>
                <option value="snacks">Snacks</option>
                <option value="curry">Curry</option>
                <option value="drinks">Drinks</option>
                <option value="sadhya">Sadhya</option>
              </select>
              <select
                value={foodOil}
                onChange={(e) => setFoodOil(e.target.value)}
                className="rounded-xl border border-[#e2ceb5] px-2.5 py-2 text-xs"
              >
                <option value="low">Low oil</option>
                <option value="medium">Medium oil</option>
                <option value="high">High oil</option>
              </select>
              <input
                type="text"
                value={foodServing}
                onChange={(e) => setFoodServing(e.target.value)}
                placeholder="Serving (e.g. 1 piece)"
                className="rounded-xl border border-[#e2ceb5] px-3 py-2 text-xs sm:col-span-2"
              />
              <input
                type="number"
                value={foodCalories}
                onChange={(e) => setFoodCalories(e.target.value)}
                placeholder="kcal"
                required
                className="rounded-xl border border-[#e2ceb5] px-3 py-2 text-xs"
              />
              <input
                type="number"
                step="0.1"
                value={foodProtein}
                onChange={(e) => setFoodProtein(e.target.value)}
                placeholder="Protein g"
                className="rounded-xl border border-[#e2ceb5] px-3 py-2 text-xs"
              />
              <input
                type="number"
                step="0.1"
                value={foodCarbs}
                onChange={(e) => setFoodCarbs(e.target.value)}
                placeholder="Carbs g"
                className="rounded-xl border border-[#e2ceb5] px-3 py-2 text-xs"
              />
              <input
                type="number"
                step="0.1"
                value={foodFat}
                onChange={(e) => setFoodFat(e.target.value)}
                placeholder="Fat g"
                className="rounded-xl border border-[#e2ceb5] px-3 py-2 text-xs"
              />
              <div className="flex flex-wrap items-center gap-3 sm:col-span-6">
                <button
                  type="submit"
                  disabled={savingFood}
                  className="rounded-xl bg-[#2a1b17] px-5 py-2 text-xs font-bold text-white hover:bg-[#3f2923] disabled:opacity-60"
                >
                  {savingFood ? "Adding..." : "+ Add Food to List"}
                </button>
                <button
                  type="button"
                  onClick={handleToggleFoodList}
                  className="rounded-xl border border-[#661c27]/30 bg-[#fbf5ec] px-4 py-2 text-xs font-bold text-[#661c27] hover:bg-[#f2e5d2]"
                >
                  {showFoodList ? "Hide List" : "Edit"}
                </button>
                {foodMsg && (
                  <span className="text-xs font-semibold text-emerald-700">{foodMsg}</span>
                )}
              </div>
            </form>


            {showFoodList && (
              <div className="overflow-hidden rounded-2xl border border-[#e2ceb5] bg-white shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e2ceb5] px-4 py-2.5">
                  <div className="text-xs font-bold text-[#2a1b17]">
                    Existing Food List ({foodList.length})
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={foodSearch}
                      onChange={(e) => {
                        setFoodSearch(e.target.value);
                        void loadFoodCatalog(e.target.value);
                      }}
                      placeholder="Search food..."
                      className="w-44 rounded-lg border border-[#e2ceb5] px-2.5 py-1 text-xs"
                    />
                  </div>
                </div>
                {loadingFoods ? (
                  <div className="px-4 py-4 text-xs text-[#6e5a52]">Loading foods...</div>
                ) : (
                  <div className="max-h-80 divide-y divide-[#f2e6d6] overflow-y-auto">
                    {foodList.map((item) => {
                      const isEditing = editingFoodId === item.id;
                      return (
                        <div
                          key={item.id}
                          className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs"
                        >
                          {isEditing ? (
                            <div className="flex w-full flex-wrap items-center gap-1.5">
                              <input
                                type="text"
                                value={editFoodNameEn}
                                onChange={(e) => setEditFoodNameEn(e.target.value)}
                                className="w-36 rounded border border-[#e2ceb5] px-2 py-1 text-xs"
                              />
                              <input
                                type="text"
                                value={editFoodNameMl}
                                onChange={(e) => setEditFoodNameMl(e.target.value)}
                                className="w-32 rounded border border-[#e2ceb5] px-2 py-1 text-xs"
                              />
                              <input
                                type="number"
                                value={editFoodCalories}
                                onChange={(e) => setEditFoodCalories(e.target.value)}
                                className="w-16 rounded border border-[#e2ceb5] px-2 py-1 text-xs"
                                title="Calories"
                              />
                              <input
                                type="text"
                                value={editFoodServing}
                                onChange={(e) => setEditFoodServing(e.target.value)}
                                className="w-28 rounded border border-[#e2ceb5] px-2 py-1 text-xs"
                                title="Serving"
                              />
                              <select
                                value={editFoodOil}
                                onChange={(e) =>
                                  setEditFoodOil(e.target.value as "low" | "medium" | "high")
                                }
                                className="rounded border border-[#e2ceb5] px-1.5 py-1 text-xs"
                              >
                                <option value="low">low</option>
                                <option value="medium">medium</option>
                                <option value="high">high</option>
                              </select>
                              <button
                                type="button"
                                disabled={savingFoodEdit}
                                onClick={() => void handleSaveFoodEdit(item)}
                                className="rounded bg-[#661c27] px-2.5 py-1 font-bold text-white"
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingFoodId(null)}
                                className="rounded border border-[#e2ceb5] px-2 py-1 font-semibold"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <>
                              <div className="truncate">
                                <span className="font-bold text-[#2a1b17]">{item.nameEn}</span>
                                <span className="ml-1.5 text-[#6e5a52]">· {item.nameMl}</span>
                                <span className="ml-2 text-[#661c27]">
                                  {item.calories} kcal · {item.servingUnit}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => startEditFood(item)}
                                className="rounded border border-[#e2ceb5] bg-[#fbf5ec] px-2.5 py-0.5 text-[11px] font-bold text-[#2a1b17] hover:bg-[#f2e5d2]"
                              >
                                Edit
                              </button>
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            <div className="overflow-hidden rounded-2xl border border-[#e2ceb5] bg-white shadow-sm">
              <div className="border-b border-[#e2ceb5] px-4 py-3">
                <h2 className="text-sm font-bold">
                  Registered Mobile Accounts ({accounts.length})
                </h2>
              </div>
              <div className="divide-y divide-[#f0e4d4]">
                {accounts.map((acc) => {
                  const isEditing = editingId === acc.id;
                  return (
                    <div
                      key={acc.id}
                      className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs sm:text-sm"
                    >
                      {isEditing ? (
                        <div className="flex w-full flex-wrap items-center gap-2">
                          <span className="font-bold text-[#2a1b17]">{acc.mobile}</span>
                          <input
                            type="text"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            placeholder="Household Name"
                            className="w-40 rounded-lg border border-[#e2ceb5] px-2.5 py-1.5 text-xs"
                          />
                          <input
                            type="text"
                            value={editPassword}
                            onChange={(e) => setEditPassword(e.target.value)}
                            placeholder="New OTP/Pass (optional)"
                            className="w-40 rounded-lg border border-[#e2ceb5] px-2.5 py-1.5 text-xs"
                          />
                          <label className="flex items-center gap-1 text-xs font-semibold">
                            <input
                              type="checkbox"
                              checked={editActive}
                              onChange={(e) => setEditActive(e.target.checked)}
                            />
                            Active
                          </label>
                          <div className="ml-auto flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={updatingId === acc.id}
                              onClick={() => void handleSaveEdit(acc)}
                              className="rounded-lg bg-[#661c27] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#4e141d]"
                            >
                              {updatingId === acc.id ? "Saving..." : "Save"}
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="rounded-lg border border-[#e2ceb5] px-2.5 py-1.5 text-xs font-semibold"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold">{acc.mobile}</span>
                            <span className="text-[#6e5a52]">· {acc.householdName}</span>
                            {!acc.isActive && (
                              <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">
                                Disabled
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="text-xs font-semibold text-[#661c27]">
                              {acc.memberCount} / 5 members
                            </span>
                            <button
                              type="button"
                              onClick={() => startEdit(acc)}
                              className="rounded-lg border border-[#e2ceb5] bg-[#fbf5ec] px-2.5 py-1 text-xs font-semibold text-[#2a1b17] hover:bg-[#f2e6d5]"
                            >
                              Edit
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
                {accounts.length === 0 && (
                  <div className="px-5 py-6 text-center text-sm text-[#6e5a52]">
                    No customer accounts created yet.
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </main>
  );
}