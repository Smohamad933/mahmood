declare module 'jalaali-js' {
  export interface JalaaliDate {
    jy: number;
    jm: number;
    jd: number;
  }
  export function toJalaali(date: Date): JalaaliDate;
  export function toGregorian(jy: number, jm: number, jd: number): { gy: number; gm: number; gd: number };
  export function isValidJalaaliDate(jy: number, jm: number, jd: number): boolean;
  export function isLeapJalaaliYear(jy: number): boolean;
  export function jalaaliMonthLength(jy: number, jm: number): number;
  export function jalCal(jy: number): { leap: number; gy: number; march: number };
  const jalaali: {
    toJalaali: typeof import('jalaali-js').toJalaali;
    toGregorian: typeof import('jalaali-js').toGregorian;
    isValidJalaaliDate: typeof import('jalaali-js').isValidJalaaliDate;
    isLeapJalaaliYear: typeof import('jalaali-js').isLeapJalaaliYear;
    jalaaliMonthLength: typeof import('jalaali-js').jalaaliMonthLength;
  };
  export default jalaali;
}
