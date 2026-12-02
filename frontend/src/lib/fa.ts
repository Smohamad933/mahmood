// =====================================================================
// ابزارهای نمایش فارسی — ارقام، اعداد و شمارهٔ موبایل.
// =====================================================================

const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';

/** تبدیل ارقام لاتین به فارسی برای نمایش */
export function faDigits(value: string | number): string {
  return String(value).replace(/\d/g, (d) => FA_DIGITS[Number(d)]);
}

/** قالب عدد فارسی با جداکنندهٔ هزارگان */
export function faNum(value: number, fractionDigits = 0): string {
  return value.toLocaleString('fa-IR', {
    maximumFractionDigits: fractionDigits,
    minimumFractionDigits: 0,
  });
}

/** قالب وزن با واحد */
export function faWeight(value: number, unit = 'گرم'): string {
  return `${faNum(value, value % 1 === 0 ? 0 : 2)} ${unit}`;
}

/**
 * یکسان‌سازی شمارهٔ موبایل پیش از مقایسه (بخش ۱۱.۱ سند):
 * ارقام فارسی/عربی به لاتین، حذف جداکننده‌ها، تبدیل +۹۸ و ۰۰۹۸ به 09xxxxxxxxx
 */
export function normalizePhone(input: string): string {
  if (!input) return '';
  let digits = '';
  for (const ch of input.trim()) {
    if (/[0-9]/.test(ch)) digits += ch;
    else if (/[\u06F0-\u06F9]/.test(ch)) digits += String(ch.charCodeAt(0) - 0x06f0);
    else if (/[\u0660-\u0669]/.test(ch)) digits += String(ch.charCodeAt(0) - 0x0660);
  }
  if (digits.startsWith('0098')) digits = '0' + digits.slice(4);
  else if (digits.startsWith('98') && digits.length === 12) digits = '0' + digits.slice(2);
  else if (digits.startsWith('9') && digits.length === 10) digits = '0' + digits;
  return digits;
}

export function isValidIranMobile(normalized: string): boolean {
  return /^09\d{9}$/.test(normalized);
}

/** نمایش ماسک‌شدهٔ شماره در لیست‌ها: ۰۹۱۲***۱۲۳۴ */
export function maskPhone(phone: string): string {
  if (phone.length < 11) return '***';
  return faDigits(`${phone.slice(0, 4)}***${phone.slice(7)}`);
}
