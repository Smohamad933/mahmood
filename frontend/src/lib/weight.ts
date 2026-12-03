import { faNum } from './fa';

// =====================================================================
// وزن بر اساس «سوت» — واحد رایج طلا در بازار ایران
// ۱ سوت = ۱/۱۰۰ مثقال = ۰٫۰۴۶۰۸ گرم ≈ و ۱ گرم ≈ ۲۱٫۷ سوت
// ذخیرهٔ داخلی همچنان گرم است (مطابق اسکیمای DB)؛ ورودی و نمایش سوت.
// =====================================================================

export const SOOT_GRAMS = 0.04608;

export function sootToGram(soot: number): number {
  return Math.round(soot * SOOT_GRAMS * 1000) / 1000;
}

export function gramToSoot(gram: number): number {
  return gram / SOOT_GRAMS;
}

/** نمایش اصلی سوت + معادل گرم در پرانتز */
export function fmtWeightSoat(gram: number, sootDigits = 1): string {
  const soot = gramToSoot(gram);
  return `${faNum(soot, sootDigits)} سوت (≈ ${faNum(gram, 2)} گرم)`;
}
