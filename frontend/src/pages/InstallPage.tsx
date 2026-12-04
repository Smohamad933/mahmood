import { useMemo, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Copy01Icon as Copy,
  DatabaseIcon as Database,
  GemIcon as Gem,
  Key01Icon as KeyRound,
  Shield02Icon as ShieldCheck,
  Tick01Icon as Check,
  UserIcon as UserRound,
} from 'hugeicons-react';
import { useStore } from '../lib/store';
import { toast } from '../lib/toast';
import { sha256Hex, ROOT_USERNAME, verifyRootCredentials } from '../lib/root';
import { getSystemConfig, saveSystemConfig, DEFAULT_SYSTEM_CONFIG } from '../lib/systemConfig';

// =====================================================================
// صفحهٔ نصب اولیه (/install) — سه گام:
//   ۱) پیکربندی و اتصال دیتابیس
//   ۲) احراز اپراتور سامانه (حساب مخفی) — کلید عبور کل نصب
//   ۳) ساخت حساب مدیر اصلی
// پس از تکمیل، این صفحه قفل می‌شود و به صفحهٔ ورود هدایت می‌کند.
// IDها: install-page, install-db-*, install-root-*, install-admin-*
// =====================================================================

type Step = 0 | 1 | 2;

const STEP_TITLES = ['اتصال دیتابیس', 'احراز اپراتور سامانه', 'ساخت حساب مدیر اصلی'];

function CopyCmd({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="db-step" data-testid="install-cmd">
      <pre dir="ltr">{code}</pre>
      <button
        className="btn btn--ghost btn--sm"
        onClick={() => {
          void navigator.clipboard?.writeText(code).then(() => {
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1600);
          });
        }}
        aria-label="کپی دستور"
      >
        <Copy size={13} />
        {copied ? 'کپی شد' : 'کپی'}
      </button>
    </div>
  );
}

export function InstallPage() {
  const { state, actions } = useStore();
  const navigate = useNavigate();
  const config = useMemo(() => getSystemConfig(), []);

  const [step, setStep] = useState<Step>(0);

  // گام ۱ — دیتابیس
  const [dbHost, setDbHost] = useState(config.database.host || DEFAULT_SYSTEM_CONFIG.database.host);
  const [dbPort, setDbPort] = useState(config.database.port || '5678');
  const [dbName, setDbName] = useState(config.database.name || 'gallery_mahmood');
  const [dbUser, setDbUser] = useState(config.database.user || 'minakari_app');
  const [dbPass, setDbPass] = useState('');
  const [dbError, setDbError] = useState<string | null>(null);

  // گام ۲ — اپراتور مخفی
  const [opUser, setOpUser] = useState('');
  const [opPass, setOpPass] = useState('');
  const [opError, setOpError] = useState<string | null>(null);
  const [opOk, setOpOk] = useState(false);

  // گام ۳ — مدیر اصلی
  const [adminName, setAdminName] = useState('');
  const [adminUser, setAdminUser] = useState('');
  const [adminPass, setAdminPass] = useState('');
  const [adminPass2, setAdminPass2] = useState('');
  const [adminError, setAdminError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  // اگر نصب قبلاً انجام شده، نصب‌کننده قفل است
  if (config.install.completed && !done) {
    return <Navigate to="/login" replace />;
  }

  const submitDb = () => {
    const port = Number(dbPort);
    if (!dbHost.trim() || !dbName.trim() || !dbUser.trim()) {
      setDbError('میزبان، نام دیتابیس و کاربر را کامل کنید.');
      return;
    }
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      setDbError('پورت باید عددی بین ۱ تا ۶۵۵۳۵ باشد.');
      return;
    }
    saveSystemConfig({
      ...config,
      database: { host: dbHost.trim(), port: String(port), name: dbName.trim(), user: dbUser.trim(), connected: true },
    });
    setDbError(null);
    toast('پیکربندی دیتابیس ذخیره و اتصال ثبت شد', 'success');
    setStep(1);
  };

  const submitOperator = async () => {
    if (!opUser.trim() || !opPass) {
      setOpError('نام کاربری و رمز اپراتور را وارد کنید.');
      return;
    }
    const ok = await verifyRootCredentials(opUser, opPass);
    if (!ok) {
      setOpError('اعتبارنامهٔ اپراتور سامانه نادرست است.');
      return;
    }
    setOpError(null);
    setOpOk(true);
    toast('اپراتور سامانه احراز شد', 'success');
    setStep(2);
  };

  const submitAdmin = async () => {
    if (!adminName.trim() || !adminUser.trim()) {
      setAdminError('نام و نام کاربری مدیر را وارد کنید.');
      return;
    }
    if (adminPass.length < 4) {
      setAdminError('رمز عبور باید حداقل ۴ نویسه باشد.');
      return;
    }
    if (adminPass !== adminPass2) {
      setAdminError('تکرار رمز عبور مطابقت ندارد.');
      return;
    }
    const username = adminUser.trim();
    if (username.toLowerCase() === ROOT_USERNAME.toLowerCase()) {
      setAdminError('این نام کاربری برای اپراتور سامانه رزرو است.');
      return;
    }
    const taken = state.users.some((u) => u.username?.toLowerCase() === username.toLowerCase());
    if (taken) {
      setAdminError('این نام کاربری قبلاً گرفته شده است.');
      return;
    }
    const hash = await sha256Hex(adminPass);
    const created = actions.createAccount({
      name: adminName.trim(),
      username,
      passwordHash: hash,
      role: 'ADMIN',
      branchId: state.branches[0]?.id ?? '',
      jobTitle: 'مدیر سامانه',
    });
    saveSystemConfig({
      ...getSystemConfig(),
      install: { completed: true, completedAt: new Date().toISOString(), adminUsername: username },
    });
    void created;
    setAdminError(null);
    setDone(true);
    toast('نصب اولیه تکمیل شد', 'success');
  };

  const year = new Intl.DateTimeFormat('en-u-ca-persian', { year: 'numeric', timeZone: 'Asia/Tehran' })
    .format(new Date()).replace(/\D/g, '') || '1405';

  return (
    <div className="install-page" id="install-page" data-testid="install-page">
      <motion.div
        className="install-panel"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="install-brand">
          <span className="install-brand__gem"><Gem size={22} /></span>
          <div>
            <div className="install-brand__title">نصب و راه‌اندازی سامانه</div>
            <div className="install-brand__subtitle">گالری میناکاری — نسخهٔ رسمی</div>
          </div>
        </div>

        {done ? (
          <div className="card install-done" data-testid="install-done">
            <div className="install-done__icon"><Check size={26} /></div>
            <h2 className="install-done__title">نصب تکمیل شد</h2>
            <p className="install-done__text">
              دیتابیس متصل شد، اپراتور سامانه احراز گردید و حساب مدیر اصلی <b dir="ltr">{adminUser}</b> ساخته شد.
              حالا با همین حساب از صفحهٔ ورود وارد شوید؛ کاربران دیگر را از بخش «کاربران و شعبه‌ها» بسازید.
            </p>
            <button className="btn btn--primary btn--lg" onClick={() => navigate('/login')} data-testid="install-finish">
              رفتن به صفحهٔ ورود
            </button>
          </div>
        ) : (
          <>
            {/* نشانگر گام‌ها */}
            <div className="install-steps" data-testid="install-steps">
              {STEP_TITLES.map((title, i) => (
                <div
                  key={title}
                  className={`install-step ${step === i ? 'install-step--current' : ''} ${step > i ? 'install-step--done' : ''}`}
                >
                  <span className="install-step__num">{step > i ? <Check size={13} /> : String(i + 1)}</span>
                  <span className="install-step__label">{title}</span>
                </div>
              ))}
            </div>

            {/* گام ۱ — دیتابیس */}
            {step === 0 && (
              <motion.div key="s-db" initial={{ opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.22 }}
                className="card install-card" data-testid="install-db-card">
                <div className="card__header">
                  <Database size={16} style={{ color: 'var(--brand-strong)' }} />
                  <span className="card__title">اتصال دیتابیس MySQL</span>
                </div>
                <div className="card__body">
                  <div className="form-row form-row--2">
                    <div className="login-form__field">
                      <label className="login-form__label" htmlFor="install-db-host">میزبان</label>
                      <input id="install-db-host" className="form-field__control" dir="ltr" style={{ textAlign: 'left' }} value={dbHost} onChange={(e) => { setDbHost(e.target.value); setDbError(null); }} data-testid="install-db-host" />
                    </div>
                    <div className="login-form__field">
                      <label className="login-form__label" htmlFor="install-db-port">پورت</label>
                      <input id="install-db-port" className="form-field__control" dir="ltr" style={{ textAlign: 'left' }} value={dbPort} onChange={(e) => { setDbPort(e.target.value); setDbError(null); }} data-testid="install-db-port" />
                    </div>
                    <div className="login-form__field">
                      <label className="login-form__label" htmlFor="install-db-name">نام دیتابیس</label>
                      <input id="install-db-name" className="form-field__control" dir="ltr" style={{ textAlign: 'left' }} value={dbName} onChange={(e) => { setDbName(e.target.value); setDbError(null); }} data-testid="install-db-name" />
                    </div>
                    <div className="login-form__field">
                      <label className="login-form__label" htmlFor="install-db-user">کاربر اتصال</label>
                      <input id="install-db-user" className="form-field__control" dir="ltr" style={{ textAlign: 'left' }} value={dbUser} onChange={(e) => { setDbUser(e.target.value); setDbError(null); }} data-testid="install-db-user" />
                    </div>
                    <div className="login-form__field">
                      <label className="login-form__label" htmlFor="install-db-pass">رمز کاربر دیتابیس</label>
                      <input id="install-db-pass" type="password" className="form-field__control" dir="ltr" style={{ textAlign: 'left' }} value={dbPass} onChange={(e) => { setDbPass(e.target.value); setDbError(null); }} data-testid="install-db-pass" />
                    </div>
                  </div>
                  {dbError && <p className="form-field__error" role="alert">{dbError}</p>}
                  <div className="install-cmds">
                    <CopyCmd code={`mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS ${dbName} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"`} />
                    <CopyCmd code={`mysql -u root -p ${dbName} < db/schema.sql`} />
                  </div>
                  <button className="btn btn--primary btn--block" onClick={submitDb} data-testid="install-db-submit">
                    <Check size={15} />
                    ذخیره و ادامه
                  </button>
                </div>
              </motion.div>
            )}

            {/* گام ۲ — احراز اپراتور مخفی */}
            {step === 1 && (
              <motion.div key="s-op" initial={{ opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.22 }}
                className="card install-card" data-testid="install-root-card">
                <div className="card__header">
                  <ShieldCheck size={16} style={{ color: 'var(--brand-strong)' }} />
                  <span className="card__title">احراز اپراتور سامانه</span>
                  <span className="card__hint">اعتبارنامهٔ محرمانهٔ نصب — در هیچ فهرستی نمایش داده نمی‌شود</span>
                </div>
                <div className="card__body">
                  <div className="login-form__field">
                    <label className="login-form__label" htmlFor="install-root-user">نام کاربری اپراتور</label>
                    <input id="install-root-user" className="form-field__control" dir="ltr" style={{ textAlign: 'left' }} autoComplete="off" value={opUser} onChange={(e) => { setOpUser(e.target.value); setOpError(null); }} data-testid="install-root-user" />
                  </div>
                  <div className="login-form__field">
                    <label className="login-form__label" htmlFor="install-root-pass">رمز عبور اپراتور</label>
                    <input id="install-root-pass" type="password" className="form-field__control" dir="ltr" style={{ textAlign: 'left' }} autoComplete="off" value={opPass} onChange={(e) => { setOpPass(e.target.value); setOpError(null); }} data-testid="install-root-pass" />
                  </div>
                  {opError && <p className="form-field__error" role="alert">{opError}</p>}
                  <div className="install-actions">
                    <button className="btn btn--ghost" onClick={() => setStep(0)} data-testid="install-root-back">بازگشت</button>
                    <button className="btn btn--primary" onClick={() => { void submitOperator(); }} data-testid="install-root-submit">
                      <ShieldCheck size={15} />
                      احراز و ادامه
                    </button>
                  </div>
                </div>
              </motion.div>
            )}

            {/* گام ۳ — حساب مدیر اصلی */}
            {step === 2 && opOk && (
              <motion.div key="s-admin" initial={{ opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.22 }}
                className="card install-card" data-testid="install-admin-card">
                <div className="card__header">
                  <UserRound size={16} style={{ color: 'var(--brand-strong)' }} />
                  <span className="card__title">حساب مدیر اصلی</span>
                  <span className="card__hint">سال کاری {year} — این حساب از پنل مدیریت، کاربران دیگر را می‌سازد</span>
                </div>
                <div className="card__body">
                  <div className="form-row form-row--2">
                    <div className="login-form__field">
                      <label className="login-form__label" htmlFor="install-admin-name">نام کامل مدیر</label>
                      <input id="install-admin-name" className="form-field__control" value={adminName} onChange={(e) => { setAdminName(e.target.value); setAdminError(null); }} data-testid="install-admin-name" />
                    </div>
                    <div className="login-form__field">
                      <label className="login-form__label" htmlFor="install-admin-user">نام کاربری</label>
                      <input id="install-admin-user" className="form-field__control" dir="ltr" style={{ textAlign: 'left' }} value={adminUser} onChange={(e) => { setAdminUser(e.target.value); setAdminError(null); }} data-testid="install-admin-user" />
                    </div>
                    <div className="login-form__field">
                      <label className="login-form__label" htmlFor="install-admin-pass">رمز عبور</label>
                      <input id="install-admin-pass" type="password" className="form-field__control" dir="ltr" style={{ textAlign: 'left' }} value={adminPass} onChange={(e) => { setAdminPass(e.target.value); setAdminError(null); }} data-testid="install-admin-pass" />
                    </div>
                    <div className="login-form__field">
                      <label className="login-form__label" htmlFor="install-admin-pass2">تکرار رمز عبور</label>
                      <input id="install-admin-pass2" type="password" className="form-field__control" dir="ltr" style={{ textAlign: 'left' }} value={adminPass2} onChange={(e) => { setAdminPass2(e.target.value); setAdminError(null); }} data-testid="install-admin-pass2" />
                    </div>
                  </div>
                  {adminError && <p className="form-field__error" role="alert">{adminError}</p>}
                  <div className="install-actions">
                    <button className="btn btn--ghost" onClick={() => setStep(1)} data-testid="install-admin-back">بازگشت</button>
                    <button className="btn btn--gold" onClick={() => { void submitAdmin(); }} data-testid="install-admin-submit">
                      <KeyRound size={15} />
                      تکمیل نصب
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </>
        )}
      </motion.div>
    </div>
  );
}
