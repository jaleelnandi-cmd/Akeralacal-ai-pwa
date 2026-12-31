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

interface CreatedCreds {
  mobile: string;
  householdName: string;
  otpOrPassword: string;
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
              <div className="sm:col-span-3 flex flex-wrap items-center gap-3">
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

            {createdCreds && (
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

            <div className="overflow-hidden rounded-2xl border border-[#e2ceb5] bg-white shadow-sm">
              <div className="border-b border-[#e2ceb5] px-5 py-3.5">
                <h2 className="text-sm font-bold">
                  Registered Mobile Accounts ({accounts.length})
                </h2>
              </div>
              <div className="divide-y divide-[#f0e4d4]">
                {accounts.map((acc) => (
                  <div
                    key={acc.id}
                    className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-sm"
                  >
                    <div>
                      <span className="font-bold">{acc.mobile}</span>
                      <span className="ml-2 text-[#6e5a52]">· {acc.householdName}</span>
                    </div>
                    <div className="text-xs font-semibold text-[#661c27]">
                      {acc.memberCount} / 5 family members
                    </div>
                  </div>
                ))}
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