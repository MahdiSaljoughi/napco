const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";

export function toEnglishDigits(input: string): string {
  return input
    .replace(/[۰-۹]/g, (d) => String(PERSIAN_DIGITS.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(ARABIC_DIGITS.indexOf(d)));
}

export function normalizeIranMobile(input: string): string {
  const value = toEnglishDigits(input);
  let mobile = value.replace(/[\s\-()]/g, "");
  if (mobile.startsWith("+98")) mobile = "0" + mobile.slice(3);
  else if (mobile.startsWith("0098")) mobile = "0" + mobile.slice(4);
  else if (/^98\d{10}$/.test(mobile)) mobile = "0" + mobile.slice(2);
  else if (/^9\d{9}$/.test(mobile)) mobile = "0" + mobile;
  return mobile;
}

export function isValidIranMobile(input: string): boolean {
  return /^09\d{9}$/.test(normalizeIranMobile(input));
}

export function formatMobileReadable(mobile: string): string {
  const clean = normalizeIranMobile(mobile);
  if (!/^09\d{9}$/.test(clean)) return mobile;
  return `${clean.slice(0, 4)} ${clean.slice(4, 7)} ${clean.slice(7)}`;
}

export function formatSecondsClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function formatPersianDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  try {
    return new Intl.DateTimeFormat("fa-IR", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  } catch {
    return date.toLocaleString();
  }
}
