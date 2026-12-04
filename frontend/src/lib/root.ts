// =====================================================================
// حساب مدیر ارشد (Root) — خارج از کاربران نمایشی؛ هیچ‌جا نمایش داده
// نمی‌شود. رمز به‌صورت SHA-256 نگه داشته می‌شود (در نسخهٔ عملیاتی
// این اعتبارسنجی سمت سرور و از پایگاه داده انجام می‌شود).
// همچنین: شمارهٔ نسخهٔ رسمی و اعمال فونت ذخیره‌شدهٔ سامانه.
// =====================================================================

export const APP_VERSION = '1.1.0';

export const ROOT_USERNAME = 'Mohusyn';
export const ROOT_PASSWORD_SHA256 = 'cb9f119135f250edf742bf2c1e924ba85db4892b2bda503b8f25bc6f720b8360';

export async function sha256Hex(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function verifyRootCredentials(username: string, password: string): Promise<boolean> {
  if (username.trim() !== ROOT_USERNAME) return false;
  const hash = await sha256Hex(password);
  return hash === ROOT_PASSWORD_SHA256;
}

export const ROOT_USER_ID = 'u-root';

// ---------------------------------------------------------------------
// فونت سامانه — انتخاب مدیر ارشد، روی همهٔ UI اعمال می‌شود
// ---------------------------------------------------------------------

export interface FontOption {
  id: string;
  label: string;
  /** مقدار متغیر --font */
  stack: string;
  /** CSS فونت‌فیس در صورت نیاز به بارگیری از CDN (اختیاری) */
  cssUrl?: string;
}

export const FONT_OPTIONS: FontOption[] = [
  { id: 'vazirmatn', label: 'وزیرمتن (پیش‌فرض)', stack: "'Vazirmatn', system-ui, sans-serif" },
  { id: 'shabnam', label: 'شبنم', stack: "'Shabnam', 'Vazirmatn', system-ui, sans-serif", cssUrl: 'https://cdn.jsdelivr.net/gh/rastikerdar/shabnam-font@v5.0.1/dist/font-face.css' },
  { id: 'sahel', label: 'ساحل', stack: "'Sahel', 'Vazirmatn', system-ui, sans-serif", cssUrl: 'https://cdn.jsdelivr.net/gh/rastikerdar/sahel-font@v3.4.0/dist/font-face.css' },
  { id: 'system', label: 'فونت سیستم', stack: "system-ui, -apple-system, 'Segoe UI', Tahoma, sans-serif" },
];

export const FONT_STORAGE_KEY = 'minakari-font';

/** فونت دلخواه آپلودشده — از dataURL فونت‌فیس می‌سازد */
export const CUSTOM_FONT_FAMILY = 'MinaCustomFont';
export async function registerCustomFont(dataUrl: string): Promise<void> {
  const existing = [...document.fonts].find((f) => f.family === CUSTOM_FONT_FAMILY);
  if (existing) document.fonts.delete(existing);
  const face = new FontFace(CUSTOM_FONT_FAMILY, `url(${dataUrl})`);
  await face.load();
  document.fonts.add(face);
}

import { getSystemConfig } from './systemConfig';

export function applyFontSetting(fontId?: string): void {
  if (fontId === 'custom') {
    const { fontCustom } = getSystemConfig();
    if (fontCustom?.dataUrl) {
      void registerCustomFont(fontCustom.dataUrl).then(() => {
        document.documentElement.style.setProperty('--font', `'${CUSTOM_FONT_FAMILY}', system-ui, sans-serif`);
      });
    }
    return;
  }
  const option = FONT_OPTIONS.find((f) => f.id === fontId) ?? FONT_OPTIONS[0];
  if (option.cssUrl && !document.querySelector(`link[data-font="${option.id}"]`)) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = option.cssUrl;
    link.dataset.font = option.id;
    document.head.appendChild(link);
  }
  document.documentElement.style.setProperty('--font', option.stack);
}
