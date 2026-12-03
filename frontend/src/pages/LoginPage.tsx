import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft02Icon as ArrowLeft,
  GemIcon as Gem,
  LockIcon as Lock,
  UserIcon as UserRound,
  SparklesIcon as Sparkles,
  WorkflowSquare01Icon as Workflow,
} from 'hugeicons-react';
import { useStore } from '../lib/store';
import { toast } from '../lib/toast';
import { faDigits, normalizePhone } from '../lib/fa';
import { APP_VERSION, ROOT_USER_ID, sha256Hex, verifyRootCredentials } from '../lib/root';

// =====================================================================
// صفحهٔ ورود — نسخهٔ فاینال: فقط نام کاربری/شمارهٔ موبایل + رمز عبور
// هیچ حساب نمایشی در این صفحه نشان داده نمی‌شود؛ حساب‌ها را مدیر می‌سازد.
// IDها: login-form, login-identifier, login-password, login-submit-button
// =====================================================================

const faVersion = APP_VERSION.replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

export function LoginPage() {
  const { state, actions } = useStore();
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = identifier.trim();
    if (!id || !password) {
      setError('نام کاربری و رمز عبور را وارد کنید.');
      return;
    }
    setBusy(true);
    try {
      // مسیر اپراتور سامانه (در UI هیچ اشاره‌ای به آن نیست)
      if (await verifyRootCredentials(id, password)) {
        actions.login(ROOT_USER_ID);
        navigate('/system');
        toast('ورود اپراتور سامانه انجام شد', 'success');
        return;
      }
      const hash = await sha256Hex(password);
      const user = state.users.find((u) =>
        u.id !== ROOT_USER_ID && (
          (u.username && u.username.toLowerCase() === id.toLowerCase())
          || (u.phone && normalizePhone(u.phone) === normalizePhone(id))
        ));
      if (!user || !user.passwordHash || user.passwordHash !== hash) {
        setError('نام کاربری یا رمز عبور نادرست است.');
        return;
      }
      const firstLogin = !user.everLoggedIn;
      actions.login(user.id);
      toast(`خوش آمدید ${user.name}`, 'success');
      navigate(firstLogin ? '/account' : '/');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-form-panel">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}
        >
          <div className="login-brand">
            <span className="login-brand__gem"><Gem size={24} /></span>
            <div>
              <div className="login-brand__title">گالری میناکاری</div>
              <div className="login-brand__subtitle">سامانهٔ مدیریت سفارش شعبه‌ها و کارگاه</div>
            </div>
          </div>

          <form className="login-form" onSubmit={(e) => { void submit(e); }} id="login-form" data-testid="login-form" noValidate>
            <h1 className="login-form__heading">ورود به سامانه</h1>
            <p className="login-form__hint">
              با نام کاربری و رمزی که مدیر برای حساب شما ساخته است وارد شوید.
            </p>

            <div className="login-form__field">
              <label className="login-form__label" htmlFor="login-identifier">نام کاربری یا شمارهٔ موبایل</label>
              <div className="app-header__search" style={{ maxWidth: 'none', borderRadius: 12 }}>
                <UserRound size={15} />
                <input
                  id="login-identifier"
                  name="identifier"
                  type="text"
                  dir="ltr"
                  autoComplete="username"
                  placeholder="username یا ۰۹۱۲ ··· ···"
                  value={identifier}
                  onChange={(e) => { setIdentifier(e.target.value); setError(null); }}
                  data-testid="login-identifier"
                  style={{ textAlign: 'left' }}
                />
              </div>
            </div>

            <div className="login-form__field">
              <label className="login-form__label" htmlFor="login-password">رمز عبور</label>
              <div className="app-header__search" style={{ maxWidth: 'none', borderRadius: 12 }}>
                <Lock size={15} />
                <input
                  id="login-password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="رمز عبور"
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setError(null); }}
                  data-testid="login-password"
                />
              </div>
              {error && (
                <p className="form-field__error" id="login-error" role="alert" aria-describedby="login-error">
                  {error}
                </p>
              )}
            </div>

            <button className="btn btn--primary btn--lg btn--block" type="submit" id="login-submit-button" data-testid="login-submit-button" disabled={busy}>
              {busy ? 'در حال بررسی…' : 'ورود به سامانه'}
              <ArrowLeft size={16} />
            </button>
          </form>

          <div style={{ padding: '18px 0 4px', color: 'var(--ink-3)', fontSize: 11 }}>
            نسخهٔ رسمی {faVersion} — رمزها به‌صورت هش‌شده ذخیره می‌شوند
          </div>
        </motion.div>
      </div>

      <div className="login-showcase">
          <div className="login-showcase__pattern" />
          <img className="login-showcase__ring" src="/img/product-ring.jpg" alt="انگشتر میناکاری" />
          <div style={{ position: 'relative' }}>
            <h2 className="login-showcase__title">از سفارش تا تحویل،<br />یک پروندهٔ شفاف و بی‌نقص</h2>
            <p className="login-showcase__text">
              ثبت سفارش شعبه‌ها، طراحی کارگاه، تأیید شفاف طرح با مهلت ۲۴ ساعته، گفت‌وگوی مستند،
              ثبت وزن اولیه و نهایی، و تحویل همان شعبهٔ ثبت‌کننده — همه در یک سامانهٔ راست‌چین و شمسی.
            </p>
            <div className="login-showcase__features">
              <span className="login-showcase__feature"><Workflow size={14} /> گردش کار ۹ مرحله‌ای</span>
              <span className="login-showcase__feature"><Sparkles size={14} /> تأیید اجباری طرح پیش از ساخت</span>
              <span className="login-showcase__feature"><Gem size={14} /> آرشیو ماندگار پرونده‌ها</span>
            </div>
          </div>
      </div>
    </div>
  );
}
