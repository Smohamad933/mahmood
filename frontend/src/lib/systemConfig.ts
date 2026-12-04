// =====================================================================
// پیکربندی سامانه — فقط مدیر ارشد (Root) دسترسی دارد.
// در این نسخه در localStorage نگه داشته می‌شود و در نسخهٔ عملیاتی
// معادل فیلدهای backend/Api/appsettings.json + جدول SystemConfig است.
// هیچ مقدار حساسی در لاگ یا UI نمایش داده نمی‌شود (ورودی‌ها masked).
// =====================================================================

export interface SystemConfig {
  fontId: string;
  /** فونت دلخواه آپلودشده (dataURL در localStorage) */
  fontCustom?: { name: string; dataUrl: string };
  telegram: {
    botToken: string;
    botUsername: string;
    proxyEnabled: boolean;
    socksHost: string;
    socksPort: string;
    /** کانفیگ کامل V2Ray — JSON یا لینک اشتراک (vmess:// / vless://) */
    v2rayConfig: string;
  };
  sms: {
    provider: 'kavenegar' | 'melipayamak' | 'ghasedak' | '';
    apiKey: string;
    senderLine: string;
    enabled: boolean;
  };
  database: {
    host: string;
    port: string;
    name: string;
    user: string;
    connected: boolean;
  };
  /** وضعیت نصب اولیه (میزبان /install) */
  install: {
    completed: boolean;
    completedAt: string | null;
    adminUsername: string | null;
  };
}

const KEY = 'minakari-system-config';

export const DEFAULT_SYSTEM_CONFIG: SystemConfig = {
  fontId: 'vazirmatn',
  telegram: { botToken: '', botUsername: '', proxyEnabled: true, socksHost: '127.0.0.1', socksPort: '10808', v2rayConfig: '' },
  sms: { provider: '', apiKey: '', senderLine: '', enabled: false },
  database: { host: 'localhost', port: '5678', name: 'gallery_mahmood', user: 'minakari_app', connected: false },
  install: { completed: false, completedAt: null, adminUsername: null },
};

export function getSystemConfig(): SystemConfig {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULT_SYSTEM_CONFIG };
    return { ...DEFAULT_SYSTEM_CONFIG, ...JSON.parse(raw) } as SystemConfig;
  } catch {
    return { ...DEFAULT_SYSTEM_CONFIG };
  }
}

export function saveSystemConfig(config: SystemConfig): void {
  localStorage.setItem(KEY, JSON.stringify(config));
}

export function resetSystemConfig(): void {
  localStorage.removeItem(KEY);
}
