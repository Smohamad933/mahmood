import { useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import {
  Cancel01Icon as X,
  Image01Icon as ImageIcon,
  Key01Icon as KeyRound,
  Tick01Icon as Check,
  UserCircleIcon as UserCircle,
} from 'hugeicons-react';
import { useStore } from '../lib/store';
import { Avatar } from '../components/ui';
import { toast } from '../lib/toast';
import { sha256Hex } from '../lib/root';
import { ROOT_USERNAME } from '../lib/root';

// =====================================================================
// صفحهٔ «حساب من» — تغییر نام کاربری، رمز عبور و عکس پروفایل
// هر کاربر بعد از اولین ورود به این صفحه هدایت می‌شود.
// IDها: account-page, account-avatar-upload, account-username-*, account-pass-*
// =====================================================================

const MAX_AVATAR_BYTES = 2 * 1024 * 1024; // 2MB

export function AccountPage() {
  const { state, currentUser, actions } = useStore();
  const navigate = useNavigate();
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  const [username, setUsername] = useState(currentUser?.username ?? '');
  const [usernameError, setUsernameError] = useState<string | null>(null);

  const [passCurrent, setPassCurrent] = useState('');
  const [passNew, setPassNew] = useState('');
  const [passConfirm, setPassConfirm] = useState('');
  const [passError, setPassError] = useState<string | null>(null);

  if (!currentUser) return <Navigate to="/login" replace />;
  // حساب اپراتور سامانه از کنسول مدیریت می‌شود
  if (currentUser.role === 'ROOT') return <Navigate to="/system" replace />;

  const submitUsername = () => {
    const next = username.trim();
    if (!next) {
      setUsernameError('نام کاربری نمی‌تواند خالی باشد.');
      return;
    }
    if (next.toLowerCase() === ROOT_USERNAME.toLowerCase()) {
      setUsernameError('این نام کاربری در دسترس نیست.');
      return;
    }
    const taken = state.users.some((u) => u.id !== currentUser.id && u.username?.toLowerCase() === next.toLowerCase());
    if (taken) {
      setUsernameError('این نام کاربری قبلاً گرفته شده است.');
      return;
    }
    actions.updateAccount(currentUser.id, { username: next });
    setUsernameError(null);
    toast('نام کاربری به‌روزرسانی شد؛ از ورود بعدی با همین نام استفاده کنید', 'success');
  };

  const submitPassword = async () => {
    if (passNew.length < 4) {
      setPassError('رمز جدید باید حداقل ۴ نویسه باشد.');
      return;
    }
    if (passNew !== passConfirm) {
      setPassError('تکرار رمز جدید مطابقت ندارد.');
      return;
    }
    if (currentUser.passwordHash) {
      const currentHash = await sha256Hex(passCurrent);
      if (currentHash !== currentUser.passwordHash) {
        setPassError('رمز عبور فعلی نادرست است.');
        return;
      }
    }
    const newHash = await sha256Hex(passNew);
    actions.updateAccount(currentUser.id, { passwordHash: newHash });
    setPassCurrent(''); setPassNew(''); setPassConfirm(''); setPassError(null);
    toast('رمز عبور با موفقیت تغییر کرد', 'success');
  };

  const onAvatarFile = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast('فقط فایل تصویری مجاز است', 'error');
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      toast('حجم عکس باید کمتر از ۲ مگابایت باشد', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      actions.updateAccount(currentUser.id, { avatarUrl: String(reader.result) });
      toast('عکس پروفایل ذخیره شد', 'success');
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="account-page orders-page" id="account-page" data-testid="account-page">
      <div className="page-heading">
        <h1 className="page-heading__title">حساب من</h1>
        <span className="page-heading__count">{currentUser.name} · {currentUser.jobTitle}</span>
        <span className="page-heading__spacer" />
        <button className="btn btn--ghost btn--sm" onClick={() => navigate(-1)}>
          بازگشت
        </button>
      </div>

      <div className="dashboard-grid">
        <div className="stack">
          {/* تغییر رمز عبور */}
          <div className="card" data-testid="account-password-card">
            <div className="card__header">
              <KeyRound size={16} style={{ color: 'var(--brand-strong)' }} />
              <span className="card__title">تغییر رمز عبور</span>
            </div>
            <div className="card__body">
              {currentUser.passwordHash && (
                <div className="login-form__field">
                  <label className="login-form__label" htmlFor="account-pass-current">رمز عبور فعلی</label>
                  <input
                    id="account-pass-current"
                    type="password"
                    autoComplete="current-password"
                    className="form-field__control"
                    dir="ltr"
                    value={passCurrent}
                    onChange={(e) => { setPassCurrent(e.target.value); setPassError(null); }}
                    data-testid="account-pass-current"
                  />
                </div>
              )}
              <div className="form-row form-row--2">
                <div className="login-form__field">
                  <label className="login-form__label" htmlFor="account-pass-new">رمز عبور جدید</label>
                  <input
                    id="account-pass-new"
                    type="password"
                    autoComplete="new-password"
                    className="form-field__control"
                    dir="ltr"
                    value={passNew}
                    onChange={(e) => { setPassNew(e.target.value); setPassError(null); }}
                    data-testid="account-pass-new"
                  />
                </div>
                <div className="login-form__field">
                  <label className="login-form__label" htmlFor="account-pass-confirm">تکرار رمز جدید</label>
                  <input
                    id="account-pass-confirm"
                    type="password"
                    autoComplete="new-password"
                    className="form-field__control"
                    dir="ltr"
                    value={passConfirm}
                    onChange={(e) => { setPassConfirm(e.target.value); setPassError(null); }}
                    data-testid="account-pass-confirm"
                  />
                </div>
              </div>
              {passError && <p className="form-field__error" role="alert">{passError}</p>}
              <button className="btn btn--primary" onClick={() => { void submitPassword(); }} data-testid="account-pass-save">
                <Check size={15} />
                ذخیرهٔ رمز جدید
              </button>
            </div>
          </div>

          {/* نام کاربری */}
          <div className="card" data-testid="account-username-card">
            <div className="card__header">
              <UserCircle size={16} style={{ color: 'var(--brand-strong)' }} />
              <span className="card__title">نام کاربری</span>
              <span className="card__hint">برای ورود به‌جای شمارهٔ موبایل قابل استفاده است</span>
            </div>
            <div className="card__body">
              <div className="login-form__field">
                <label className="login-form__label" htmlFor="account-username-input">نام کاربری</label>
                <input
                  id="account-username-input"
                  type="text"
                  className="form-field__control"
                  dir="ltr"
                  style={{ textAlign: 'left' }}
                  value={username}
                  onChange={(e) => { setUsername(e.target.value); setUsernameError(null); }}
                  data-testid="account-username-input"
                />
              </div>
              {usernameError && <p className="form-field__error" role="alert">{usernameError}</p>}
              <button className="btn btn--primary" onClick={submitUsername} data-testid="account-username-save">
                <Check size={15} />
                ذخیرهٔ نام کاربری
              </button>
            </div>
          </div>
        </div>

        {/* عکس پروفایل */}
        <div className="card" data-testid="account-avatar-card">
          <div className="card__header">
            <ImageIcon size={16} style={{ color: 'var(--brand-strong)' }} />
            <span className="card__title">عکس پروفایل</span>
          </div>
          <div className="card__body account-avatar-body">
            <Avatar user={currentUser} size="lg" />
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={(e) => { onAvatarFile(e.target.files?.[0]); e.currentTarget.value = ''; }}
              data-testid="account-avatar-file"
            />
            <button className="btn btn--primary btn--sm" onClick={() => avatarInputRef.current?.click()} data-testid="account-avatar-upload">
              <ImageIcon size={14} />
              انتخاب عکس
            </button>
            {currentUser.avatarUrl && (
              <button
                className="btn btn--danger btn--sm"
                onClick={() => { actions.updateAccount(currentUser.id, { avatarUrl: null }); toast('عکس پروفایل حذف شد', 'info'); }}
                data-testid="account-avatar-remove"
              >
                <X size={14} />
                حذف عکس
              </button>
            )}
            <span className="text-muted" style={{ fontSize: 11 }}>
              JPG یا PNG · حداکثر ۲ مگابایت
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
