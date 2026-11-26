const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';

export function toEnglishDigits(input: unknown): unknown {
  if (typeof input !== 'string') return input;
  return input
    .replace(/[۰-۹]/g, (d) => String(PERSIAN_DIGITS.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(ARABIC_DIGITS.indexOf(d)));
}

export function normalizeIranMobile(input: unknown): unknown {
  const value = toEnglishDigits(input);
  if (typeof value !== 'string') return value;

  let mobile = value.replace(/[\s\-()]/g, '');
  if (mobile.startsWith('+98')) mobile = '0' + mobile.slice(3);
  else if (mobile.startsWith('0098')) mobile = '0' + mobile.slice(4);
  else if (/^98\d{10}$/.test(mobile)) mobile = '0' + mobile.slice(2);
  else if (/^9\d{9}$/.test(mobile)) mobile = '0' + mobile;
  return mobile;
}
