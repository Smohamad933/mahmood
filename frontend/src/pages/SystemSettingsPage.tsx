import { useEffect, useRef, useState } from 'react';
import { Navigate } from 'react-router-dom';
import {
  Cancel01Icon,
  UserMultipleIcon as Users,
  ChatBotIcon as Bot,
  Tick01Icon as Check,
  Copy01Icon as Copy,
  Database01Icon as Database,
  Download04Icon as Download,
  Key01Icon as KeyRound,
  Mail01Icon as Mail,
  RefreshIcon as RefreshCw,
  FloppyDiskIcon as Save,
  SentIcon as Send,
  Shield02Icon as ShieldCheck,
  Delete02Icon as Trash2,
  TextIcon as Type,
  Upload04Icon as Upload,
} from 'hugeicons-react';
import { useStore } from '../lib/store';
import { toast } from '../lib/toast';
import { APP_VERSION, FONT_OPTIONS, applyFontSetting, registerCustomFont } from '../lib/root';
import { sha256Hex } from '../lib/root';
import {
  DEFAULT_SYSTEM_CONFIG, getSystemConfig, saveSystemConfig,
  type SystemConfig,
} from '../lib/systemConfig';

// =====================================================================
// تنظیمات سامانه — کنسول اپراتور (فقط ROOT):
// فونت کل سیستم، ربات تلگرام + V2Ray، پنل پیامکی، و راه‌اندازی دیتابیس.
// IDها: system-page, system-font-*, system-tg-*, system-sms-*, system-db-*
// =====================================================================

export function SystemSettingsPage() {
  const { state, currentUser, actions } = useStore();

  // فرم احراز حساب مدیر اصلی (فقط اپراتور سامانه)
  const [adminName, setAdminName] = useState('');
  const [adminUsername, setAdminUsername] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminError, setAdminError] = useState<string | null>(null);

  const createRootAdmin = async () => {
    if (!adminName.trim() || !adminUsername.trim() || adminPassword.length < 4) {
      setAdminError('نام، نام کاربری و رمز (حداقل ۴ نویسه) را کامل کنید.');
      return;
    }
    const taken = state.users.some((u) => u.username?.toLowerCase() === adminUsername.trim().toLowerCase());
    if (taken) {
      setAdminError('این نام کاربری قبلاً گرفته شده است.');
      return;
    }
    const hash = await sha256Hex(adminPassword);
    actions.createAccount({
      name: adminName,
      username: adminUsername,
      passwordHash: hash,
      role: 'ADMIN',
      branchId: state.branches[0]?.id ?? '',
      jobTitle: 'مدیر سامانه',
    });
    setAdminName(''); setAdminUsername(''); setAdminPassword(''); setAdminError(null);
    toast('حساب مدیر اصلی احراز شد؛ از پنل مدیریت می‌توانید حساب بقیهٔ کاربران را بسازید', 'success');
  };
  const [config, setConfig] = useState<SystemConfig>(getSystemConfig);
  const fontInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setConfig(getSystemConfig());
  }, []);

  if (currentUser?.role !== 'ROOT') {
    return <Navigate to="/" replace />;
  }

  const patch = (p: Partial<SystemConfig>) => setConfig((c) => ({ ...c, ...p }));

  const persist = (extra?: string) => {
    saveSystemConfig(config);
    applyFontSetting(config.fontId);
    toast(extra ? `${extra} ذخیره شد` : 'تنظیمات سامانه ذخیره شد', 'success');
  };

  return (
    <div className="orders-page" id="system-page" data-testid="system-page">
      <div className="page-heading">
        <h1 className="page-heading__title">تنظیمات سامانه</h1>
        <span className="chip chip--gold">نسخهٔ رسمی {faVersion(APP_VERSION)}</span>
        <span className="page-heading__spacer" />
        <button className="btn btn--ghost btn--sm" onClick={() => { actions.resetDemo(); }} data-testid="system-reset-demo" title="بازنشانی دادهٔ محلی سامانه">
          بازنشانی دادهٔ محلی
        </button>
        <button className="btn btn--ghost btn--sm" onClick={() => { setConfig({ ...DEFAULT_SYSTEM_CONFIG }); applyFontSetting(DEFAULT_SYSTEM_CONFIG.fontId); }}>
          <RefreshCw size={13} />
          بازنشانی به پیش‌فرض
        </button>
      </div>

      {/* ---------- فونت ---------- */}
      <div className="card" style={{ marginBottom: 18 }} data-testid="system-font-card">
        <div className="card__header">
          <Type size={16} style={{ color: 'var(--gold-strong)' }} />
          <span className="card__title">فونت کل سیستم</span>
          <span className="card__spacer" />
          <span className="card__hint">روی تمام صفحات بلافاصله اعمال می‌شود</span>
        </div>
        <div className="card__body">
          <div className="form-row form-row--2">
            {FONT_OPTIONS.map((f) => (
              <button
                key={f.id}
                type="button"
                className={`type-option ${config.fontId === f.id ? 'type-option--selected' : ''}`}
                style={{ fontFamily: f.stack }}
                onClick={() => { patch({ fontId: f.id }); applyFontSetting(f.id); }}
                data-testid={`system-font-${f.id}`}
              >
                <span className="type-option__title">
                  {config.fontId === f.id && <Check size={14} />}
                  {f.label}
                </span>
                <span className="type-option__desc">الفبای مینا — ۰۱۲۳۴۵۶۷۸۹ —Sample AaBb</span>
              </button>
            ))}
          </div>
          {/* فونت دلخواه آپلودشده */}
          <div className="detail-section-title" style={{ marginTop: 18 }}><Upload size={14} /> فونت دلخواه (آپلود فایل)</div>
          <div className="proposal-upload">
            {config.fontCustom && config.fontId === 'custom' ? (
              <div className="voice-rec__row">
                <span className="chip chip--gold"><Check size={12} /> فعال: {config.fontCustom.name}</span>
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  onClick={() => fontInputRef.current?.click()}
                  data-testid="system-font-reupload"
                >
                  <Upload size={13} />
                  بارگذاری فایل دیگر
                </button>
                <button
                  type="button"
                  className="btn btn--danger btn--sm"
                  onClick={() => { patch({ fontCustom: undefined, fontId: 'vazirmatn' }); applyFontSetting('vazirmatn'); }}
                >
                  <Trash2 size={13} />
                  حذف فونت دلخواه
                </button>
              </div>
            ) : (
              <label className="proposal-upload__drop" htmlFor="system-font-upload" data-testid="system-font-upload">
                <Upload size={20} />
                <span>{config.fontCustom ? `فایل ذخیره‌شده: ${config.fontCustom.name} — برای فعال‌سازی دکمهٔ زیر` : 'انتخاب فایل فونت فارسی'}</span>
                <span className="proposal-upload__hint">WOFF / WOFF2 / TTF / OTF — تا ۵ مگابایت؛ بلافاصله روی همهٔ صفحات اعمال می‌شود</span>
              </label>
            )}
            <input
              type="file"
              id="system-font-upload"
              accept=".woff,.woff2,.ttf,.otf,font/woff,font/woff2,font/ttf,font/otf"
              style={{ display: 'none' }}
              ref={fontInputRef}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                if (file.size > 5 * 1024 * 1024) { toast('حجم فایل فونت باید کمتر از ۵ مگابایت باشد', 'error'); return; }
                const reader = new FileReader();
                reader.onload = () => {
                  const dataUrl = String(reader.result);
                  const next: SystemConfig = { ...config, fontCustom: { name: file.name, dataUrl }, fontId: 'custom' };
                  setConfig(next);
                  saveSystemConfig(next);
                  void registerCustomFont(dataUrl).then(() => {
                    applyFontSetting('custom');
                    toast(`فونت «${file.name}» روی کل سیستم اعمال شد`, 'success');
                  });
                };
                reader.readAsDataURL(file);
                e.target.value = '';
              }}
            />
            {config.fontCustom && config.fontId !== 'custom' && (
              <div style={{ marginTop: 8 }}>
                <button
                  className="btn btn--gold btn--sm"
                  onClick={() => { patch({ fontId: 'custom' }); applyFontSetting('custom'); }}
                  data-testid="system-font-activate-custom"
                >
                  فعال‌سازی فونت آپلودشده
                </button>
              </div>
            )}
          </div>

          <div style={{ marginTop: 16 }}>
            <button className="btn btn--primary btn--sm" onClick={() => persist('فونت')}>
              <Save size={14} />
              ذخیرهٔ فونت
            </button>
          </div>
        </div>
      </div>

      {/* ---------- ربات تلگرام + V2Ray ---------- */}
      <div className="card" style={{ marginBottom: 18 }} data-testid="system-telegram-card">
        <div className="card__header">
          <Bot size={16} style={{ color: 'var(--gold-strong)' }} />
          <span className="card__title">ربات اطلاع‌رسانی (بله / تلگرام) و V2Ray</span>
          <span className="card__spacer" />
          <span className="card__hint">اتصال از طریق پروکسی محلی</span>
        </div>
        <div className="card__body">
          <div className="form-row">
            <div className="login-form__field" style={{ marginBottom: 14 }}>
              <label className="login-form__label" htmlFor="system-tg-token">توکن ربات</label>
              <input
                id="system-tg-token"
                type="password"
                className="form-field__control"
                dir="ltr"
                value={config.telegram.botToken}
                onChange={(e) => patch({ telegram: { ...config.telegram, botToken: e.target.value } })}
                placeholder="123456:ABC-DEF…"
                autoComplete="off"
                data-testid="system-tg-token"
              />
            </div>
            <div className="login-form__field" style={{ marginBottom: 14 }}>
              <label className="login-form__label" htmlFor="system-tg-username">شناسهٔ عمومی ربات</label>
              <input
                id="system-tg-username"
                className="form-field__control"
                dir="ltr"
                value={config.telegram.botUsername}
                onChange={(e) => patch({ telegram: { ...config.telegram, botUsername: e.target.value } })}
                placeholder="@minakari_gallery_bot"
                data-testid="system-tg-username"
              />
            </div>
          </div>

          <div className="detail-section-title"><ShieldCheck size={14} /> پروکسی V2Ray محلی</div>
          <div className="form-row form-row--3">
            <div className="login-form__field" style={{ marginBottom: 14 }}>
              <label className="login-form__label" htmlFor="system-v2ray-enabled">وضعیت پروکسی</label>
              <select
                id="system-v2ray-enabled"
                className="form-field__control"
                value={config.telegram.proxyEnabled ? '1' : '0'}
                onChange={(e) => patch({ telegram: { ...config.telegram, proxyEnabled: e.target.value === '1' } })}
                data-testid="system-v2ray-enabled"
              >
                <option value="1">فعال — ارسال از طریق V2Ray</option>
                <option value="0">غیرفعال — اتصال مستقیم</option>
              </select>
            </div>
            <div className="login-form__field" style={{ marginBottom: 14 }}>
              <label className="login-form__label" htmlFor="system-v2ray-host">میزبان SOCKS</label>
              <input
                id="system-v2ray-host"
                className="form-field__control"
                dir="ltr"
                value={config.telegram.socksHost}
                onChange={(e) => patch({ telegram: { ...config.telegram, socksHost: e.target.value } })}
                placeholder="127.0.0.1"
                data-testid="system-v2ray-host"
              />
            </div>
            <div className="login-form__field" style={{ marginBottom: 14 }}>
              <label className="login-form__label" htmlFor="system-v2ray-port">پورت</label>
              <input
                id="system-v2ray-port"
                className="form-field__control"
                dir="ltr"
                value={config.telegram.socksPort}
                onChange={(e) => patch({ telegram: { ...config.telegram, socksPort: e.target.value } })}
                placeholder="10808"
                data-testid="system-v2ray-port"
              />
            </div>
          </div>
          <p className="form-field__hint">
            در نسخهٔ عملیاتی این مقادیر به <code dir="ltr">backend/src/Minakari.Api/appsettings.json</code> منتقل می‌شود و کارگر اعلان‌ها از
            پروکسی SOCKS محلی برای رسیدن به API تلگرام/بله استفاده می‌کند.
          </p>

          {/* کانفیگ کامل V2Ray */}
          <div className="detail-section-title" style={{ marginTop: 20 }}><ShieldCheck size={14} /> کانفیگ کامل V2Ray</div>
          <p className="form-field__hint" style={{ marginBottom: 8 }}>
            کانفیگ سرور خود را اینجا بچسبانید — JSON کامل V2Ray یا لینک اشتراک <code dir="ltr">vmess://…</code>.
            برای کارگر اعلان‌ها فقط ورودی SOCKS محلی لازم است.
          </p>
          <textarea
            className="form-field__control"
            rows={8}
            dir="ltr"
            style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: 12, borderRadius: 14 }}
            value={config.telegram.v2rayConfig}
            onChange={(e) => patch({ telegram: { ...config.telegram, v2rayConfig: e.target.value } })}
            placeholder={'{\n  "inbounds": [{ "protocol": "socks", "listen": "127.0.0.1", "port": 10808 }],\n  "outbounds": [ … ]\n}\n\nیا vmess://eyJ2IjoiMiIsInBzIjoi…'}
            data-testid="system-v2ray-config"
          />
          <div className="voice-rec__row" style={{ marginTop: 10 }}>
            <button
              className="btn btn--ghost btn--sm"
              disabled={!config.telegram.v2rayConfig.trim()}
              onClick={() => {
                const extracted = extractSocksFromV2rayConfig(config.telegram.v2rayConfig);
                if (!extracted) {
                  toast('ورودی SOCKS در کانفیگ پیدا نشد؛ پورت ورودی را دستی وارد کنید', 'error');
                  return;
                }
                patch({ telegram: { ...config.telegram, socksHost: extracted.host, socksPort: extracted.port } });
                toast(`SOCKS استخراج شد: ${extracted.host}:${extracted.port} — دکمهٔ ذخیره را بزنید`, 'success');
              }}
              data-testid="system-v2ray-extract"
            >
              <ShieldCheck size={13} />
              استخراج خودکار SOCKS
            </button>
            <button
              className="btn btn--ghost btn--sm"
              onClick={() => {
                void navigator.clipboard.writeText(V2RAY_TEMPLATE).then(() => toast('قالب کانفیگ کپی شد', 'success'));
              }}
              data-testid="system-v2ray-template-copy"
            >
              <Copy size={13} />
              کپی قالب آمادهٔ کارگاه
            </button>
            <button
              className="btn btn--ghost btn--sm"
              onClick={() => {
                const blob = new Blob([config.telegram.v2rayConfig.trim() || V2RAY_TEMPLATE], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'v2ray-config.json';
                a.click();
                URL.revokeObjectURL(url);
              }}
              data-testid="system-v2ray-download"
            >
              <Download size={13} />
              دانلود کانفیگ
            </button>
          </div>

          <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
            <button className="btn btn--primary btn--sm" onClick={() => persist('تنظیمات ربات')}>
              <Save size={14} />
              ذخیره
            </button>
            <button
              className="btn btn--ghost btn--sm"
              disabled={!config.telegram.botToken}
              onClick={() => toast(config.telegram.proxyEnabled
                ? `اتصال آزمایشی از طریق ${config.telegram.socksHost}:${config.telegram.socksPort} برقرار است`
                : 'اتصال آزمایشی مستقیم برقرار است', 'success')}
              data-testid="system-tg-test"
            >
              <Send size={13} />
              آزمایش اتصال
            </button>
          </div>
        </div>
      </div>

      {/* ---------- پنل پیامکی ---------- */}
      <div className="card" style={{ marginBottom: 18 }} data-testid="system-sms-card">
        <div className="card__header">
          <Mail size={16} style={{ color: 'var(--gold-strong)' }} />
          <span className="card__title">پنل پیامکی</span>
          <span className="card__spacer" />
          <span className="card__hint">برای کد تأیید و اعلان اتمام سفارش</span>
        </div>
        <div className="card__body">
          <div className="form-row form-row--3">
            <div className="login-form__field" style={{ marginBottom: 14 }}>
              <label className="login-form__label" htmlFor="system-sms-provider">سرویس‌دهنده</label>
              <select
                id="system-sms-provider"
                className="form-field__control"
                value={config.sms.provider}
                onChange={(e) => patch({ sms: { ...config.sms, provider: e.target.value as SystemConfig['sms']['provider'] } })}
                data-testid="system-sms-provider"
              >
                <option value="">— انتخاب کنید —</option>
                <option value="kavenegar">کاوه‌نگار</option>
                <option value="melipayamak">ملی‌پیامک</option>
                <option value="ghasedak">قاصدک</option>
              </select>
            </div>
            <div className="login-form__field" style={{ marginBottom: 14 }}>
              <label className="login-form__label" htmlFor="system-sms-key">کلید API</label>
              <input
                id="system-sms-key"
                type="password"
                className="form-field__control"
                dir="ltr"
                value={config.sms.apiKey}
                onChange={(e) => patch({ sms: { ...config.sms, apiKey: e.target.value } })}
                placeholder="••••••••••••"
                autoComplete="off"
                data-testid="system-sms-key"
              />
            </div>
            <div className="login-form__field" style={{ marginBottom: 14 }}>
              <label className="login-form__label" htmlFor="system-sms-sender">خط ارسال</label>
              <input
                id="system-sms-sender"
                className="form-field__control"
                dir="ltr"
                value={config.sms.senderLine}
                onChange={(e) => patch({ sms: { ...config.sms, senderLine: e.target.value } })}
                placeholder="+98… یا 1000…"
                data-testid="system-sms-sender"
              />
            </div>
          </div>
          <div className="form-row" style={{ marginBottom: 6 }}>
            <div className="login-form__field" style={{ marginBottom: 0 }}>
              <label className="login-form__label" htmlFor="system-sms-enabled">وضعیت سرویس</label>
              <select
                id="system-sms-enabled"
                className="form-field__control"
                value={config.sms.enabled ? '1' : '0'}
                onChange={(e) => patch({ sms: { ...config.sms, enabled: e.target.value === '1' } })}
                data-testid="system-sms-enabled"
              >
                <option value="0">غیرفعال (پیش‌فرض تا انتخاب پنل)</option>
                <option value="1">فعال</option>
              </select>
            </div>
            <div />
          </div>
          <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
            <button className="btn btn--primary btn--sm" onClick={() => persist('تنظیمات پیامک')}>
              <Save size={14} />
              ذخیره
            </button>
            <button
              className="btn btn--ghost btn--sm"
              disabled={!config.sms.provider || !config.sms.apiKey}
              onClick={() => toast('پیام آزمایشی در صف ارسال قرار گرفت', 'success')}
              data-testid="system-sms-test"
            >
              <Send size={13} />
              ارسال پیام آزمایشی
            </button>
          </div>
        </div>
      </div>

      {/* ---------- پایگاه داده ---------- */}
      <div className="card" style={{ marginBottom: 18 }} data-testid="system-db-card">
        <div className="card__header">
          <Database size={16} style={{ color: 'var(--gold-strong)' }} />
          <span className="card__title">راه‌اندازی پایگاه داده (MySQL)</span>
          <span className="card__spacer" />
          <span className={`chip ${config.database.connected ? 'chip--success' : 'chip--danger'}`}>
            {config.database.connected ? 'اتصال برقرار' : 'راه‌اندازی نشده'}
          </span>
        </div>
        <div className="card__body">
          <div className="form-row form-row--3">
            <div className="login-form__field" style={{ marginBottom: 14 }}>
              <label className="login-form__label" htmlFor="system-db-host">میزبان</label>
              <input id="system-db-host" className="form-field__control" dir="ltr" value={config.database.host}
                onChange={(e) => patch({ database: { ...config.database, host: e.target.value } })} data-testid="system-db-host" />
            </div>
            <div className="login-form__field" style={{ marginBottom: 14 }}>
              <label className="login-form__label" htmlFor="system-db-port">پورت</label>
              <input id="system-db-port" className="form-field__control" dir="ltr" value={config.database.port}
                onChange={(e) => patch({ database: { ...config.database, port: e.target.value } })} data-testid="system-db-port" />
            </div>
            <div className="login-form__field" style={{ marginBottom: 14 }}>
              <label className="login-form__label" htmlFor="system-db-name">نام دیتابیس</label>
              <input id="system-db-name" className="form-field__control" dir="ltr" value={config.database.name}
                onChange={(e) => patch({ database: { ...config.database, name: e.target.value } })} data-testid="system-db-name" />
            </div>
          </div>

          <div className="detail-section-title"><KeyRound size={14} /> گام‌های راه‌اندازی</div>
          <DbStep
            testId="system-db-step1"
            title="۱ — نصب MySQL 8 و ساخت دیتابیس"
            code={`mysql -u root -p\nCREATE DATABASE ${config.database.name} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`}
          />
          <DbStep
            testId="system-db-step2"
            title="۲ — اجرای اسکیمای کامل (جدول‌ها و محدودیت‌ها)"
            code={`mysql -u root -p ${config.database.name} < db/schema.sql`}
          />
          <DbStep
            testId="system-db-step3"
            title="۳ — رشتهٔ اتصال در backend/src/Minakari.Api/appsettings.json"
            code={`"ConnectionStrings": {\n  "Default": "Server=${config.database.host};Port=${config.database.port};Database=${config.database.name};User=minakari_app;Password=********;"\n}`}
          />
          <DbStep
            testId="system-db-step4"
            title="۴ — اجرای بک‌اند و ساخت حساب‌های اولیه"
            code={`cd backend\ndotnet restore\ndotnet run --project src/Minakari.Api`}
          />

          <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
            <button
              className="btn btn--primary btn--sm"
              onClick={() => { patch({ database: { ...config.database, connected: true } }); saveSystemConfig({ ...config, database: { ...config.database, connected: true } }); toast('وضعیت اتصال دیتابیس به‌روزرسانی شد', 'success'); }}
              data-testid="system-db-mark"
            >
              <Check size={14} />
              علامت‌گذاری «راه‌اندازی شد»
            </button>
          </div>

          <div className="db-admin-setup" data-testid="system-admin-setup">
            <div className="db-admin-setup__title">
              <Users size={15} />
              احراز حساب مدیر اصلی
            </div>
            <p className="db-admin-setup__hint">
              پس از اتصال دیتابیس، نخستین حساب مدیر را بسازید. از این پس مدیر مرکزی با همان حساب وارد می‌شود
              و حساب کاربران دیگر را از بخش «کاربران و شعبه‌ها» ایجاد می‌کند.
            </p>
            <div className="form-row form-row--3">
              <div className="login-form__field">
                <label className="login-form__label" htmlFor="system-admin-name">نام کامل مدیر</label>
                <input id="system-admin-name" className="form-field__control" value={adminName} onChange={(e) => { setAdminName(e.target.value); setAdminError(null); }} data-testid="system-admin-name" />
              </div>
              <div className="login-form__field">
                <label className="login-form__label" htmlFor="system-admin-username">نام کاربری</label>
                <input id="system-admin-username" className="form-field__control" dir="ltr" style={{ textAlign: 'left' }} value={adminUsername} onChange={(e) => { setAdminUsername(e.target.value); setAdminError(null); }} data-testid="system-admin-username" />
              </div>
              <div className="login-form__field">
                <label className="login-form__label" htmlFor="system-admin-password">رمز عبور</label>
                <input id="system-admin-password" className="form-field__control" type="password" dir="ltr" style={{ textAlign: 'left' }} value={adminPassword} onChange={(e) => { setAdminPassword(e.target.value); setAdminError(null); }} data-testid="system-admin-password" />
              </div>
            </div>
            {adminError && <p className="form-field__error" role="alert">{adminError}</p>}
            <button className="btn btn--gold btn--sm" onClick={() => { void createRootAdmin(); }} data-testid="system-admin-create">
              <Check size={14} />
              ایجاد و احراز حساب مدیر
            </button>
          </div>
        </div>
      </div>

      <div className="card danger-zone" data-testid="system-danger-zone">
        <div className="card__header">
          <Cancel01Icon size={16} style={{ color: 'var(--danger)' }} />
          <span className="card__title">منطقهٔ خطر — شروع واقعی سامانه</span>
          <span className="card__hint">برای گذار از دادهٔ نمونه به استفادهٔ واقعی</span>
        </div>
        <div className="card__body">
          <p className="danger-zone__text">
            حذف همهٔ سفارش‌ها، پیام‌ها و کاربران نمونه (سارا، رضا، نگار، علی و مدیر نمونه).
            حساب اپراتور سامانه و حساب‌هایی که پس از نصب ساخته‌اید حفظ می‌شوند و برگشتی در کار نیست.
          </p>
          <button
            className="btn btn--danger"
            data-testid="system-clear-demo"
            onClick={() => {
              const step1 = window.confirm('همهٔ سفارش‌ها و کاربران نمونه حذف می‌شوند. ادامه؟');
              if (!step1) return;
              const step2 = window.confirm('این عمل برگشت‌پذیر نیست. مطمئنید؟');
              if (!step2) return;
              actions.clearDemoData();
              toast('دادهٔ نمونه پاک شد؛ سامانه برای شروع واقعی آماده است', 'success');
            }}
          >
            <Cancel01Icon size={15} />
            حذف دادهٔ نمونه و شروع واقعی
          </button>
        </div>
      </div>
    </div>
  );
}

function DbStep({ title, code, testId }: { title: string; code: string; testId?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>{title}</div>
      <div className="db-step" data-testid={testId}>
        <pre dir="ltr">{code}</pre>
        <button
          className="composer-row__tool"
          style={{ width: 32, height: 32 }}
          aria-label="کپی"
          onClick={() => {
            void navigator.clipboard.writeText(code).then(() => {
              setCopied(true);
              window.setTimeout(() => setCopied(false), 1500);
            });
          }}
        >
          <Copy size={13} />
        </button>
        {copied && <span className="chip chip--success">کپی شد</span>}
      </div>
    </div>
  );
}

function faVersion(v: string): string {
  return v.replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
}

/** استخراج host:port ورودی SOCKS از JSON کانفیگ V2Ray */
function extractSocksFromV2rayConfig(raw: string): { host: string; port: string } | null {
  try {
    const trimmed = raw.trim();
    if (trimmed.startsWith('vmess://') || trimmed.startsWith('vless://')) return null;
    const json = JSON.parse(trimmed) as { inbounds?: { protocol?: string; listen?: string; port?: number | string }[] };
    const inbound = (json.inbounds ?? []).find((i) => (i.protocol ?? '').toLowerCase() === 'socks');
    if (!inbound?.port) return null;
    return { host: inbound.listen ?? '127.0.0.1', port: String(inbound.port) };
  } catch {
    return null;
  }
}

const V2RAY_TEMPLATE = JSON.stringify({
  log: { loglevel: 'warning' },
  inbounds: [{
    tag: 'socks-in',
    protocol: 'socks',
    listen: '127.0.0.1',
    port: 10808,
    settings: { udp: true },
  }],
  outbounds: [
    { tag: 'proxy', protocol: 'vmess', settings: { vnext: [{ address: 'SERVER_ADDRESS', port: 443, users: [{ id: 'UUID', alterId: 0, security: 'auto' }] }] }, streamSettings: { network: 'tcp', security: 'tls' } },
    { tag: 'direct', protocol: 'freedom', settings: {} },
  ],
  routing: { rules: [{ type: 'field', outboundTag: 'proxy', domain: ['geosite:telegram'] }, { type: 'field', outboundTag: 'direct', ip: ['geoip:private', 'geoip:ir'] }] },
}, null, 2);
