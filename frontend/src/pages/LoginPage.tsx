import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft02Icon as ArrowLeft,
  GemIcon as Gem,
  LockIcon as Lock,
  CallIcon as Phone,
  SparklesIcon as Sparkles,
  WorkflowSquare01Icon as Workflow,
} from 'hugeicons-react';
import { useStore } from '../lib/store';
import { Avatar } from '../components/ui';
import { toast } from '../lib/toast';
import { faDigits } from '../lib/fa';
import { ROOT_USER_ID, verifyRootCredentials } from '../lib/root';

// =====================================================================
// صفحهٔ ورود — شمارهٔ موبایل و رمز عبور (بخش ۴.۳)
// IDها طبق بخش ۱۶.۸ سند: login-form, login-phone, login-password, login-submit-button
// =====================================================================

export function LoginPage() {
  const { state, actions } = useStore();
  const navigate = useNavigate();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loginAs, setLoginAs] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    // نسخهٔ نمایشی: ورود با انتخاب کاربر یا رمز «minakari»
    const demoUser = loginAs ? state.users.find((u) => u.id === loginAs) : null;
    if (demoUser) {
      actions.login(demoUser.id);
      navigate('/');
      toast(`خوش آمدید ${demoUser.name}`, 'success');
      return;
    }
    const normalized = phone.trim();
    // مسیر اپراتور سامانه (در UI هیچ اشاره‌ای به آن نیست)
    if (await verifyRootCredentials(normalized, password)) {
      actions.login(ROOT_USER_ID);
      navigate('/system');
      toast('ورود اپراتور سامانه انجام شد', 'success');
      return;
    }
    const user = state.users.find((u) => u.phone === normalized);
    if (!user || password.length < 4) {
      setError('شمارهٔ موبایل یا رمز عبور نادرست است. برای نسخهٔ نمایشی از یکی از کاربرهای پایین استفاده کنید.');
      return;
    }
    actions.login(user.id);
    navigate('/');
    toast(`خوش آمدید ${user.name}`, 'success');
  };

  const quickLogin = (userId: string) => {
    setLoginAs(userId);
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
              با شمارهٔ موبایل و رمز عبوری که مدیر مرکزی برای شما ساخته است وارد شوید.
            </p>

            <div className="login-form__field">
              <label className="login-form__label" htmlFor="login-phone">شمارهٔ موبایل</label>
              <div className="app-header__search" style={{ maxWidth: 'none', borderRadius: 12 }}>
                <Phone size={15} />
                <input
                  id="login-phone"
                  name="phone"
                  type="tel"
                  dir="ltr"
                  autoComplete="tel"
                  placeholder="۰۹۱۲ ··· ···"
                  value={phone}
                  onChange={(e) => { setPhone(e.target.value); setError(null); setLoginAs(null); }}
                  data-testid="login-phone"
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
                  onChange={(e) => { setPassword(e.target.value); setError(null); setLoginAs(null); }}
                  data-testid="login-password"
                />
              </div>
              {error && (
                <p className="form-field__error" id="login-error" role="alert" aria-describedby="login-error">
                  {error}
                </p>
              )}
            </div>

            <button className="btn btn--primary btn--lg btn--block" type="submit" id="login-submit-button" data-testid="login-submit-button">
              ورود به سامانه
              <ArrowLeft size={16} />
            </button>

            <div className="login-form__demo-title">ورود نمایشی — برای تجربهٔ هر نقش یک‌بار کلیک و «ورود» بزنید</div>
            <div className="login-demo-chips" data-testid="login-demo-users">
              {state.users.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  className={`login-demo-chip ${loginAs === u.id ? 'type-option--selected' : ''}`}
                  onClick={() => quickLogin(u.id)}
                  data-testid={`login-demo-user-${u.id}`}
                >
                  <Avatar user={u} size="sm" />
                  <span>
                    <span className="login-demo-chip__name">{u.name}</span>
                    <br />
                    <span className="login-demo-chip__role">{u.jobTitle}</span>
                  </span>
                </button>
              ))}
            </div>
          </form>
        </motion.div>

        <div style={{ padding: '18px 0 4px', color: 'var(--ink-3)', fontSize: 11 }}>
          نسخهٔ نمایشی {faDigits('1.3')} — دادهٔ داخل مرورگر ذخیره می‌شود
        </div>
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
