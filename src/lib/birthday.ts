export function calculateAgeFromDob(dob?: string | null, fallbackAge?: number | null): number | null {
  if (!dob || !/^\d{4}-\d{2}-\d{2}$/.test(dob)) {
    return fallbackAge ?? null;
  }
  const [y, m, d] = dob.split("-").map(Number);
  const today = new Date();
  let age = today.getFullYear() - y;
  const monthDiff = today.getMonth() + 1 - m;
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < d)) {
    age -= 1;
  }
  return age >= 0 ? age : fallbackAge ?? null;
}

export function getBirthdayStatus(dob?: string | null): "today" | "tomorrow" | null {
  if (!dob || !/^\d{4}-\d{2}-\d{2}$/.test(dob)) return null;
  const [, m, d] = dob.split("-").map(Number);

  const today = new Date();
  if (today.getMonth() + 1 === m && today.getDate() === d) {
    return "today";
  }

  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);
  if (tomorrow.getMonth() + 1 === m && tomorrow.getDate() === d) {
    return "tomorrow";
  }
  return null;
}
