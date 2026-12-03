import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft02Icon as ArrowLeft,
  ArrowRight02Icon as ArrowRight,
  Building02Icon as Building2,
  Tick01Icon as Check,
  GemIcon as Gem,
  ImageAdd01Icon as ImagePlus,
  Mic01Icon as Mic,
  Package01Icon as Package,
  CallIcon as Phone,
  WeightScaleIcon as Scale,
  StopIcon as Square,
  Store01Icon as Store,
  Tag01Icon as Tag,
  Delete02Icon as Trash2,
  UserIcon as UserRound,
  Tick02Icon as CheckCircle2,
} from 'hugeicons-react';
import { useStore } from '../lib/store';
import { JalaliPicker, VoicePlayer } from '../components/ui';
import { toast } from '../lib/toast';
import { faNum, faDigits, isValidIranMobile, normalizePhone } from '../lib/fa';
import { fmtJalali } from '../lib/jalali';
import { PRIORITY_LABEL } from '../lib/statuses';
import { sootToGram } from '../lib/weight';

// =====================================================================
// فرم ثبت سفارش (بخش ۱۶.۷: order-create-page, order-form)
// ۴ گام: نوع و فوریت ← مشخصات سفارش (فشرده، فیلدها کنار هم) ←
// توضیحات دقیق + عکس طرح پیشنهادی + ویس توضیحات ← بازبینی و ثبت.
// وزن بر اساس «سوت» وارد می‌شود (۱ سوت ≈ ۰٫۰۴۶ گرم) و به گرم ذخیره می‌شود.
// سفارش مشتری: نام و شمارهٔ مشتری الزامی. سفارش مغازه: بدون مشتری.
// IDهای ثابت طبق بخش ۱۶.۸ سند.
// =====================================================================

type WizardStep = 0 | 1 | 2 | 3;

const STEP_TITLES = ['نوع و فوریت', 'مشخصات سفارش', 'توضیحات و طرح پیشنهادی', 'بازبینی و ثبت'];

/** انواع محصول طلای میناکاری — سفارشی هم قابل انتخاب است */
const PRODUCT_TYPES = [
  'انگشتر', 'گردن‌آویز', 'گوشواره', 'دستبند', 'ساعت میناکاری',
  'ست کامل', 'پلاک و تابلو', 'سفارشی دیگر',
];

export function OrderCreatePage() {
  const { state, currentUser, actions } = useStore();
  const navigate = useNavigate();

  const [step, setStep] = useState<WizardStep>(0);
  const [type, setType] = useState<'CUSTOMER' | 'STORE'>('CUSTOMER');
  const [priority, setPriority] = useState<'URGENT' | 'NORMAL'>('NORMAL');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [purpose, setPurpose] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [productTitle, setProductTitle] = useState('');
  const [productType, setProductType] = useState('انگشتر');
  const [karat, setKarat] = useState('۱۸');
  const [sizeNote, setSizeNote] = useState('');
  const [initialWeightSoot, setInitialWeightSoot] = useState('');
  const [dueDate, setDueDate] = useState<string | undefined>(undefined);
  const [proposedImage, setProposedImage] = useState<string | undefined>(undefined);
  const [voiceUrl, setVoiceUrl] = useState<string | undefined>(undefined);
  const [voiceSeconds, setVoiceSeconds] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const branch = useMemo(
    () => state.branches.find((b) => b.id === currentUser?.branchId),
    [state.branches, currentUser],
  );

  const validateStep0 = () => true;

  const validateStep1 = () => {
    const errs: Record<string, string> = {};
    if (!title.trim()) errs.title = 'عنوان سفارش را بنویسید.';
    if (type === 'CUSTOMER') {
      if (!customerName.trim()) errs.customerName = 'نام مشتری برای سفارش مشتری الزامی است.';
      const normalized = normalizePhone(customerPhone);
      if (!isValidIranMobile(normalized)) errs.customerPhone = 'شمارهٔ موبایل مشتری باید به شکل 09xxxxxxxxx باشد.';
    }
    if (type === 'STORE' && !purpose.trim()) errs.purpose = 'هدف سفارش مغازه را بنویسید؛ مثلاً «تأمین جنس ویترین».';
    if (!productTitle.trim()) errs.productTitle = 'نام محصول را بنویسید.';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const submit = () => {
    if (!validateStep1()) { setStep(1); return; }
    const order = actions.createOrder({
      type, priority,
      title: title.trim(),
      description: description.trim() || undefined,
      purpose: type === 'STORE' ? purpose.trim() : undefined,
      customerName: type === 'CUSTOMER' ? customerName.trim() : undefined,
      customerPhone: type === 'CUSTOMER' ? customerPhone : undefined,
      productTitle: productTitle.trim() || title.trim(),
      productType,
      karat: karat.trim() || undefined,
      sizeNote: sizeNote.trim() || undefined,
      initialWeight: initialWeightSoot ? sootToGram(Number(initialWeightSoot)) : undefined,
      dueDate,
      proposedImage,
      proposedVoice: voiceUrl ? { audioUrl: voiceUrl, durationSeconds: voiceSeconds } : undefined,
    });
    toast(`سفارش ${order.orderNumber} ثبت شد و برای بررسی کارگاه ارسال گردید`, 'success');
    navigate(`/orders/${order.publicId}`);
  };

  if (currentUser?.isAdmin) {
    return (
      <div className="orders-page">
        <div className="card">
          <div className="card__body">
            <h2 style={{ fontSize: 17 }}>ثبت سفارش برای مدیر مرکزی</h2>
            <p className="text-muted" style={{ marginTop: 8, lineHeight: 2 }}>
              در این نسخه، سفارش توسط شعبهٔ مغازه ثبت می‌شود و تحویل هم به همان شعبه انجام می‌گردد.
              برای ثبت سفارش با حساب یکی از کاربران شعبه وارد شوید.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="orders-page">
      <div className="page-heading">
        <h1 className="page-heading__title">ثبت سفارش جدید</h1>
        <span className="page-heading__count">ثبت‌کننده: {currentUser?.name} — {branch?.name}</span>
        <span className="page-heading__spacer" />
      </div>

      <div className="order-form-wizard">
        {/* گام‌ها */}
        <div className="wizard-steps" data-testid="order-wizard-steps">
          {STEP_TITLES.map((t, i) => (
            <button
              key={t}
              className={`wizard-step ${step === i ? 'wizard-step--active' : ''} ${step > i ? 'wizard-step--done' : ''}`}
              onClick={() => { if (i === 0 || i === 2 || validateStep1()) setStep(i as WizardStep); }}
              disabled={i === 3}
            >
              <span className="wizard-step__num">{step > i ? <Check size={13} /> : faDigits(String(i + 1))}</span>
              {t}
            </button>
          ))}
          <div className="wizard-steps__hint" style={{ padding: '14px 16px', fontSize: 11.5, color: 'var(--ink-3)', lineHeight: 2.1 }}>
            هر سفارش یک پروندهٔ مستقل می‌سازد؛ پس از ثبت، کارگاه برای بررسی و پذیرش اعلان دریافت می‌کند.
          </div>
        </div>

        <div className="card">
          <div className="card__header">
            <Package size={16} style={{ color: 'var(--gold-strong)' }} />
            <span className="card__title">{STEP_TITLES[step]}</span>
          </div>
          <div className="card__body">
            <AnimatePresence mode="wait">
              {/* گام ۱: نوع و فوریت */}
              {step === 0 && (
                <motion.div key="s0" initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 16 }} transition={{ duration: 0.22 }}>
                  <div className="detail-section-title"><Tag size={14} /> نوع سفارش</div>
                  <div className="form-row">
                    <button
                      type="button"
                      className={`type-option ${type === 'CUSTOMER' ? 'type-option--selected' : ''}`}
                      onClick={() => setType('CUSTOMER')}
                      id="order-type-customer"
                      data-testid="order-type-customer"
                    >
                      <span className="type-option__title"><UserRound size={16} /> سفارش مشتری</span>
                      <span className="type-option__desc">
                        برای مشتری مشخص ثبت می‌شود. نام و شمارهٔ موبایل مشتری لازم است و
                        پیگیری وضعیت از طریق ربات بله و تلگرام در دسترس او قرار می‌گیرد.
                      </span>
                    </button>
                    <button
                      type="button"
                      className={`type-option ${type === 'STORE' ? 'type-option--selected' : ''}`}
                      onClick={() => setType('STORE')}
                      id="order-type-store"
                      data-testid="order-type-store"
                    >
                      <span className="type-option__title"><Building2 size={16} /> سفارش مغازه</span>
                      <span className="type-option__desc">
                        کار داخلی شعبه، مانند تأمین جنس ویترین. مشتری ندارد و در ربات مشتری نمایش داده نمی‌شود.
                      </span>
                    </button>
                  </div>

                  <div className="detail-section-title" style={{ marginTop: 20 }}><FlameIcon /> فوریت</div>
                  <div className="form-row">
                    <button
                      type="button"
                      className={`type-option ${priority === 'URGENT' ? 'type-option--selected' : ''}`}
                      onClick={() => setPriority('URGENT')}
                      id="order-priority-urgent"
                      data-testid="order-priority-urgent"
                    >
                      <span className="type-option__title">⚡ فوری</span>
                      <span className="type-option__desc">در صف کار بالاتر از سفارش‌های غیرفوری قرار می‌گیرد.</span>
                    </button>
                    <button
                      type="button"
                      className={`type-option ${priority === 'NORMAL' ? 'type-option--selected' : ''}`}
                      onClick={() => setPriority('NORMAL')}
                      id="order-priority-non-urgent"
                      data-testid="order-priority-non-urgent"
                    >
                      <span className="type-option__title">◷ غیرفوری</span>
                      <span className="type-option__desc">بسته به موعد تحویل در صف کار مرتب می‌شود.</span>
                    </button>
                  </div>

                  <div className="detail-section-title" style={{ marginTop: 20 }}><Scale size={14} /> موعد تحویل (اختیاری)</div>
                  <JalaliPicker value={dueDate} onChange={setDueDate} />
                  <p className="form-field__hint">فوریت جایگزین موعد تحویل نیست؛ هر دو مفهوم جدا هستند.</p>

                  <div style={{ marginTop: 24, display: 'flex', justifyContent: 'flex-start' }}>
                    <button className="btn btn--primary" onClick={() => { validateStep0(); setStep(1); }}>
                      مرحلهٔ بعد
                      <ArrowLeft size={15} />
                    </button>
                  </div>
                </motion.div>
              )}

              {/* گام ۲: مشخصات سفارش — فشرده با فیلدهای کنار هم */}
              {step === 1 && (
                <motion.div key="s1" initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 16 }} transition={{ duration: 0.22 }}>
                  {type === 'CUSTOMER' ? (
                    <>
                      <div className="detail-section-title"><UserRound size={14} /> اطلاعات مشتری</div>
                      <div className="form-row" style={{ marginBottom: 18 }}>
                        <div className="login-form__field" style={{ marginBottom: 0 }}>
                          <label className="login-form__label" htmlFor="order-customer-name">نام مشتری</label>
                          <input
                            id="order-customer-name"
                            className={`form-field__control ${errors.customerName ? 'form-field__control--error' : ''}`}
                            value={customerName}
                            onChange={(e) => setCustomerName(e.target.value)}
                            placeholder="مثلاً پریسا کاویانی"
                            data-testid="order-customer-name"
                          />
                          {errors.customerName && <p className="form-field__error">{errors.customerName}</p>}
                        </div>
                        <div className="login-form__field" style={{ marginBottom: 0 }}>
                          <label className="login-form__label" htmlFor="order-customer-phone">شمارهٔ موبایل مشتری</label>
                          <input
                            id="order-customer-phone"
                            className={`form-field__control ${errors.customerPhone ? 'form-field__control--error' : ''}`}
                            type="tel"
                            dir="ltr"
                            autoComplete="tel"
                            value={customerPhone}
                            onChange={(e) => setCustomerPhone(e.target.value)}
                            placeholder="09121234567"
                            data-testid="order-customer-phone"
                          />
                          {errors.customerPhone && <p className="form-field__error">{errors.customerPhone}</p>}
                          <p className="form-field__hint">
                            <Phone size={10} style={{ verticalAlign: 'middle' }} /> مبنای تطبیق مشتری در ربات.
                          </p>
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="detail-section-title"><Building2 size={14} /> هدف سفارش مغازه</div>
                      <div className="login-form__field" style={{ marginBottom: 18 }}>
                        <label className="login-form__label" htmlFor="order-store-purpose">هدف</label>
                        <input
                          id="order-store-purpose"
                          className={`form-field__control ${errors.purpose ? 'form-field__control--error' : ''}`}
                          value={purpose}
                          onChange={(e) => setPurpose(e.target.value)}
                          placeholder="مثلاً تأمین جنس ویترین — فروش پیش از عید"
                          data-testid="order-store-purpose"
                        />
                        {errors.purpose && <p className="form-field__error">{errors.purpose}</p>}
                      </div>
                    </>
                  )}

                  <div className="detail-section-title"><Gem size={14} /> عنوان سفارش</div>
                  <div className="login-form__field">
                    <input
                      id="order-title"
                      className={`form-field__control ${errors.title ? 'form-field__control--error' : ''}`}
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="مثلاً انگشتر میناکاری آبی لاجوردی با پلاک طلایی"
                      data-testid="order-title"
                    />
                    {errors.title && <p className="form-field__error">{errors.title}</p>}
                  </div>

                  <div className="detail-section-title"><Gem size={14} /> مشخصات محصول</div>
                  <div className="form-row" style={{ marginBottom: 14 }}>
                    <div className="login-form__field" style={{ marginBottom: 0 }}>
                      <label className="login-form__label" htmlFor="order-product-type">نوع محصول</label>
                      <select
                        id="order-product-type"
                        className="form-field__control"
                        value={productType}
                        onChange={(e) => setProductType(e.target.value)}
                        data-testid="order-product-type"
                      >
                        {PRODUCT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                      </select>
                    </div>
                    <div className="login-form__field" style={{ marginBottom: 0 }}>
                      <label className="login-form__label" htmlFor="order-product-description">نام محصول</label>
                      <input
                        id="order-product-description"
                        className={`form-field__control ${errors.productTitle ? 'form-field__control--error' : ''}`}
                        value={productTitle}
                        onChange={(e) => setProductTitle(e.target.value)}
                        placeholder={`مثلاً ${productType} میناکاری با نقش گل و بوته`}
                        data-testid="order-product-description"
                      />
                      {errors.productTitle && <p className="form-field__error">{errors.productTitle}</p>}
                    </div>
                  </div>
                  <div className="form-row form-row--3">
                    <div className="login-form__field" style={{ marginBottom: 0 }}>
                      <label className="login-form__label" htmlFor="order-karat">عیار</label>
                      <select id="order-karat" className="form-field__control" value={karat} onChange={(e) => setKarat(e.target.value)}>
                        <option value="۱۸">۱۸ عیار</option>
                        <option value="۲۰">۲۰ عیار</option>
                        <option value="۲۱">۲۱ عیار</option>
                        <option value="پوشش طلا روی مفرغ">پوشش طلا روی مفرغ</option>
                      </select>
                    </div>
                    <div className="login-form__field" style={{ marginBottom: 0 }}>
                      <label className="login-form__label" htmlFor="order-size">اندازه (اختیاری)</label>
                      <input id="order-size" className="form-field__control" value={sizeNote} onChange={(e) => setSizeNote(e.target.value)} placeholder="مثلاً اندازهٔ ۵۴" />
                    </div>
                    <div className="login-form__field" style={{ marginBottom: 0 }}>
                      <label className="login-form__label" htmlFor="order-initial-weight">وزن اولیه (سوت)</label>
                      <input
                        id="order-initial-weight"
                        className="form-field__control"
                        type="number"
                        dir="ltr"
                        min="0"
                        step="1"
                        value={initialWeightSoot}
                        onChange={(e) => setInitialWeightSoot(e.target.value)}
                        placeholder="مثلاً 250"
                        data-testid="order-initial-weight"
                      />
                      <p className="form-field__hint" data-testid="order-weight-hint">
                        {initialWeightSoot && Number(initialWeightSoot) > 0
                          ? `≈ ${faNum(sootToGram(Number(initialWeightSoot)), 2)} گرم`
                          : '۱ سوت ≈ ۰٫۰۴۶ گرم'}
                      </p>
                    </div>
                  </div>

                  <div style={{ marginTop: 24, display: 'flex', gap: 10 }}>
                    <button className="btn btn--ghost" onClick={() => setStep(0)}>
                      <ArrowRight size={15} />
                      مرحلهٔ قبل
                    </button>
                    <button className="btn btn--primary" onClick={() => { if (validateStep1()) setStep(2); }}>
                      مرحلهٔ بعد
                      <ArrowLeft size={15} />
                    </button>
                  </div>
                </motion.div>
              )}

              {/* گام ۳: توضیحات دقیق + عکس طرح پیشنهادی + ویس توضیحات */}
              {step === 2 && (
                <motion.div key="s2" initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 16 }} transition={{ duration: 0.22 }}>
                  <div className="detail-section-title"><Gem size={14} /> توضیحات دقیق سفارش</div>
                  <div className="login-form__field">
                    <textarea
                      id="order-description"
                      className="form-field__control"
                      rows={4}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="انتظار مشتری، سبک نقش، رنگ مینه، جزئیات ساخت و هر نکته‌ای که کارگاه باید بداند…"
                      data-testid="order-description"
                    />
                  </div>

                  <div className="detail-section-title"><ImagePlus size={14} /> عکس طرح پیشنهادی (اختیاری)</div>
                  <div className="proposal-upload">
                    {proposedImage ? (
                      <div className="proposal-upload__preview">
                        <img src={proposedImage} alt="طرح پیشنهادی" onClick={() => window.open(proposedImage, '_blank')} />
                        <button
                          type="button"
                          className="btn btn--danger btn--sm"
                          onClick={() => setProposedImage(undefined)}
                          data-testid="order-proposal-image-remove"
                        >
                          <Trash2 size={13} />
                          حذف تصویر
                        </button>
                      </div>
                    ) : (
                      <label className="proposal-upload__drop" htmlFor="order-proposal-image" data-testid="order-proposal-image">
                        <ImagePlus size={20} />
                        <span>بارگذاری عکس طرح یا نمونهٔ مشابه</span>
                        <span className="proposal-upload__hint">JPG یا PNG — طرح دستی، رفرنس یا عکس ویترین</span>
                      </label>
                    )}
                    <input
                      type="file"
                      id="order-proposal-image"
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = () => setProposedImage(String(reader.result));
                        reader.readAsDataURL(file);
                        e.target.value = '';
                      }}
                    />
                  </div>

                  <div className="detail-section-title" style={{ marginTop: 20 }}><Mic size={14} /> ویس توضیحات (اختیاری)</div>
                  <VoiceRecorder
                    audioUrl={voiceUrl}
                    seconds={voiceSeconds}
                    onDone={(url, s) => { setVoiceUrl(url); setVoiceSeconds(s); }}
                    onRemove={() => { setVoiceUrl(undefined); setVoiceSeconds(0); }}
                  />

                  <div style={{ marginTop: 24, display: 'flex', gap: 10 }}>
                    <button className="btn btn--ghost" onClick={() => setStep(1)}>
                      <ArrowRight size={15} />
                      مرحلهٔ قبل
                    </button>
                    <button className="btn btn--primary" onClick={() => setStep(3)}>
                      بازبینی نهایی
                      <ArrowLeft size={15} />
                    </button>
                  </div>
                </motion.div>
              )}

              {/* گام ۴: بازبینی */}
              {step === 3 && (
                <motion.div key="s3" initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 16 }} transition={{ duration: 0.22 }}>
                  <div className="form-row form-row--3" style={{ alignItems: 'stretch' }}>
                    <div className="measurement-card">
                      <div className="measurement-card__label">نوع سفارش</div>
                      <div style={{ fontWeight: 800, marginTop: 6, fontSize: 15 }}>
                        {type === 'CUSTOMER' ? 'سفارش مشتری' : 'سفارش مغازه'}
                      </div>
                    </div>
                    <div className="measurement-card">
                      <div className="measurement-card__label">فوریت</div>
                      <div style={{ fontWeight: 800, marginTop: 6, fontSize: 15 }}>{PRIORITY_LABEL[priority]}</div>
                    </div>
                    <div className="measurement-card">
                      <div className="measurement-card__label">موعد تحویل</div>
                      <div style={{ fontWeight: 800, marginTop: 6, fontSize: 15 }}>{dueDate ? fmtJalali(new Date(dueDate)) : 'ثبت نشده'}</div>
                    </div>
                    {type === 'CUSTOMER' && (
                      <div className="measurement-card">
                        <div className="measurement-card__label">مشتری</div>
                        <div style={{ fontWeight: 800, marginTop: 6, fontSize: 15 }}>{customerName}</div>
                        <div className="measurement-card__by" style={{ direction: 'ltr' }}>{customerPhone}</div>
                      </div>
                    )}
                    {type === 'STORE' && (
                      <div className="measurement-card">
                        <div className="measurement-card__label">هدف</div>
                        <div style={{ fontWeight: 800, marginTop: 6, fontSize: 15 }}>{purpose}</div>
                      </div>
                    )}
                    <div className="measurement-card">
                      <div className="measurement-card__label">محصول</div>
                      <div style={{ fontWeight: 800, marginTop: 6, fontSize: 15 }}>{productTitle || title}</div>
                      <div className="measurement-card__by">
                        {productType} · عیار {karat}{sizeNote ? ` · ${sizeNote}` : ''}
                        {initialWeightSoot ? ` · وزن اولیه ${faNum(Number(initialWeightSoot))} سوت` : ''}
                      </div>
                    </div>
                    <div className="measurement-card">
                      <div className="measurement-card__label">پیوست‌ها</div>
                      <div style={{ fontWeight: 800, marginTop: 6, fontSize: 13.5, lineHeight: 2 }}>
                        {proposedImage ? 'عکس طرح پیشنهادی ✓' : 'بدون عکس طرح'}
                        {voiceUrl ? ` · ویس توضیحات (${faDigits(String(Math.floor(voiceSeconds / 60)))}:${faDigits(String(voiceSeconds % 60).padStart(2, '0'))})` : ''}
                      </div>
                    </div>
                    <div className="measurement-card">
                      <div className="measurement-card__label">تحویل به</div>
                      <div style={{ fontWeight: 800, marginTop: 6, fontSize: 15 }}>{branch?.name}</div>
                      <div className="measurement-card__by">سفارش به شعبهٔ ثبت‌کننده تحویل می‌شود</div>
                    </div>
                  </div>
                  {description.trim() && (
                    <div style={{ marginTop: 14, padding: '12px 16px', borderRadius: 14, background: 'var(--surface-deep)', border: '1px solid var(--line)', fontSize: 12.5, lineHeight: 2, color: 'var(--ink-2)' }}>
                      <strong style={{ fontSize: 12 }}>توضیحات دقیق:</strong> {description}
                    </div>
                  )}

                  <div style={{ marginTop: 24, display: 'flex', gap: 10 }}>
                    <button className="btn btn--ghost" onClick={() => setStep(2)}>
                      <ArrowRight size={15} />
                      ویرایش
                    </button>
                    <button
                      className="btn btn--gold btn--lg"
                      onClick={submit}
                      id="order-submit-button"
                      data-testid="order-submit-button"
                    >
                      <CheckCircle2 size={17} />
                      ثبت نهایی و ارسال به کارگاه
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}

// =====================================================================
// ضبط ویس توضیحات — MediaRecorder؛ خروجی به‌صورت زنده پخش می‌شود
// =====================================================================
function VoiceRecorder({
  audioUrl,
  seconds,
  onDone,
  onRemove,
}: {
  audioUrl?: string;
  seconds: number;
  onDone: (url: string, seconds: number) => void;
  onRemove: () => void;
}) {
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const elapsedRef = useRef(0);
  const timerRef = useRef<number | null>(null);

  useEffect(() => () => { if (timerRef.current) window.clearInterval(timerRef.current); }, []);

  const start = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        onDone(URL.createObjectURL(blob), Math.max(1, elapsedRef.current));
        stream.getTracks().forEach((t) => t.stop());
      };
      recorderRef.current = rec;
      rec.start();
      setRecording(true);
      setElapsed(0);
      elapsedRef.current = 0;
      timerRef.current = window.setInterval(() => {
        elapsedRef.current += 1;
        setElapsed(elapsedRef.current);
      }, 1000);
    } catch {
      toast('دسترسی به میکروفون ممکن نشد؛ می‌توانید ویس را بعداً در گفت‌وگو ضبط کنید', 'error');
    }
  };

  const stop = () => {
    if (timerRef.current) window.clearInterval(timerRef.current);
    recorderRef.current?.stop();
    setRecording(false);
  };

  const fmt = (s: number) => `${faDigits(String(Math.floor(s / 60)))}:${faDigits(String(s % 60).padStart(2, '0'))}`;

  return (
    <div className="voice-rec" data-testid="order-voice-recorder">
      {audioUrl ? (
        <div className="voice-rec__row">
          <VoicePlayer audioUrl={audioUrl} durationSeconds={seconds} />
          <button type="button" className="btn btn--danger btn--sm" onClick={onRemove} data-testid="order-voice-remove">
            <Trash2 size={13} />
            حذف ویس
          </button>
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => { onRemove(); void start(); }}>
            <Mic size={13} />
            ضبط دوباره
          </button>
        </div>
      ) : recording ? (
        <div className="voice-rec__row">
          <button type="button" className="composer-row__tool composer-row__tool--active" onClick={stop} aria-label="پایان ضبط" data-testid="order-voice-stop">
            <Square size={15} />
          </button>
          <span className="voice-rec__timer">در حال ضبط… {fmt(elapsed)}</span>
        </div>
      ) : (
        <div className="voice-rec__row">
          <button type="button" className="composer-row__tool" onClick={() => void start()} aria-label="شروع ضبط ویس" data-testid="order-voice-record">
            <Mic size={16} />
          </button>
          <span className="voice-rec__hint">ضبط توضیحات صوتی برای کارگاه — توضیح شفاهی سریع‌تر از تایپ است.</span>
        </div>
      )}
    </div>
  );
}

function FlameIcon() {
  return <span style={{ display: 'inline-flex' }}>⚡</span>;
}
