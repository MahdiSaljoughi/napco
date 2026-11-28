const FA = "۰۱۲۳۴۵۶۷۸۹";
const AR = "٠١٢٣٤٥٦٧٨٩";

export function toEnglishDigits(input: string): string {
  return input
    .replace(/[۰-۹]/g, (d) => String(FA.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(AR.indexOf(d)));
}

export function toFaDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => FA[Number(d)]);
}

/** همان نرمال‌سازی بک‌اند (normalizeIranMobile) تا خطای اعتبارسنجی اضافه نگیریم. */
export function normalizeMobile(input: string): string {
  let m = toEnglishDigits(input).replace(/[\s\-()]/g, "");
  if (m.startsWith("+98")) m = "0" + m.slice(3);
  else if (m.startsWith("0098")) m = "0" + m.slice(4);
  else if (/^98\d{10}$/.test(m)) m = "0" + m.slice(2);
  else if (/^9\d{9}$/.test(m)) m = "0" + m;
  return m;
}

export const isValidMobile = (m: string) => /^09\d{9}$/.test(m);

/** ۰۹۱۲۳۴۵۶۷۸۹ → ۰۹۱۲ ۳۴۵ ۶۷۸۹ */
export function formatMobile(m: string): string {
  const d = normalizeMobile(m);
  if (!isValidMobile(d)) return toFaDigits(m);
  return toFaDigits(`${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7)}`);
}
