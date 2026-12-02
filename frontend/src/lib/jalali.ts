import { toJalaali, toGregorian, jalaaliMonthLength } from 'jalaali-js';
import { faNum, faDigits } from './fa';

// =====================================================================
// تقویم شمسی — طبق بخش ۸ سند: نمایش در UI با تقویم شمسی و منطقهٔ Asia/Tehran.
// زمان داخلی ISO-8601 UTC است؛ فقط در نمایش تبدیل می‌شود.
// =====================================================================

export const JALALI_MONTHS = [
  'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند',
];

export const WEEKDAYS_SHORT = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'];

export function toJalali(date: Date) {
  return toJalaali(date);
}

export function fromJalali(jy: number, jm: number, jd: number): Date {
  const g = toGregorian(jy, jm, jd);
  // ساعت تهران ۰۰:۰۰ → معادل UTC (تهران = +03:30 بدون DST از ۱۴۰۱)
  return new Date(Date.UTC(g.gy, g.gm - 1, g.gd, 20, 30, 0) - 30 * 60 * 1000);
}

export function daysInJalaliMonth(jy: number, jm: number): number {
  return jalaaliMonthLength(jy, jm);
}

/** قالب کامل تاریخ شمسی: ۱۱ آذر ۱۴۰۵ */
export function fmtJalali(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Tehran',
  }).format(d);
}

/** قالب کوتاه: ۱۱ آذر */
export function fmtJalaliShort(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
    day: 'numeric',
    month: 'long',
    timeZone: 'Asia/Tehran',
  }).format(d);
}

/** ساعت تهران: ۱۴:۰۵ */
export function fmtTime(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return new Intl.DateTimeFormat('fa-IR', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Tehran',
  }).format(d);
}

/** تاریخ و ساعت با هم: ۱۱ آذر ۱۴۰۵، ۱۴:۰۵ */
export function fmtJalaliTime(date: Date | string): string {
  return `${fmtJalali(date)}، ${fmtTime(date)}`;
}

/** برچسب روز برای جداکنندهٔ چت: امروز / دیروز / تاریخ کامل */
export function dayLabel(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  const now = new Date();
  const startOf = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diffDays = Math.round((startOf(now) - startOf(d)) / 86400000);
  if (diffDays === 0) return 'امروز';
  if (diffDays === 1) return 'دیروز';
  return fmtJalali(d);
}

/** زمان نسبی فارسی: «۳ ساعت پیش» */
export function relTime(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  const seconds = Math.floor((Date.now() - d.getTime()) / 1000);
  if (seconds < 45) return 'لحظه‌ای پیش';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${faNum(minutes)} دقیقه پیش`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${faNum(hours)} ساعت پیش`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${faNum(days)} روز پیش`;
  if (days < 30) return `${faNum(Math.floor(days / 7))} هفته پیش`;
  return fmtJalali(d);
}

/** زمان باقی‌مانده فارسی: «۱۶ ساعت و ۲۰ دقیقه» */
export function fmtRemaining(ms: number): string {
  if (ms <= 0) return 'مهلت گذشته';
  const totalMinutes = Math.floor(ms / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${faNum(minutes)} دقیقه`;
  if (minutes === 0) return `${faNum(hours)} ساعت`;
  return `${faNum(hours)} ساعت و ${faNum(minutes)} دقیقه`;
}

/** ساعت درشت hh:mm فارسی برای ویجت‌های تیره */
export function fmtClock(ms: number): string {
  const t = Math.max(0, ms);
  const hours = Math.floor(t / 3600000);
  const minutes = Math.floor((t % 3600000) / 60000);
  return `${faDigits(String(hours).padStart(2, '0'))}:${faDigits(String(minutes).padStart(2, '0'))}`;
}

export function greeting(d = new Date()): string {
  const hour = Number(new Intl.DateTimeFormat('en', { hour: 'numeric', hour12: false, timeZone: 'Asia/Tehran' }).format(d));
  if (hour < 12) return 'صبح‌ بخیر';
  if (hour < 17) return 'ظهر و بعدظهر بخیر';
  if (hour < 20) return 'عصر بخیر';
  return 'شب بخیر';
}
