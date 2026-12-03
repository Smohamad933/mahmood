import React, { useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight02Icon as ArrowRight,
  CancelCircleIcon as Ban,
  Building02Icon as Building2,
  Calendar03Icon as CalendarClock,
  Tick01Icon as Check,
  TickDouble01Icon as CheckCheck,
  Clock03Icon as Clock3,
  FileAudioIcon as FileAudio,
  GemIcon as Gem,
  LegalHammerIcon as Hammer,
  WorkHistoryIcon as History,
  Image01Icon as ImageIcon,
  Message01Icon as MessageSquare,
  Mic01Icon as Mic,
  Package01Icon as Package,
  PackageDeliveredIcon as PackageCheck,
  Attachment01Icon as Paperclip,
  Edit01Icon as PenTool,
  Ticket01Icon as ReceiptText,
  RotateLeft01Icon as RotateCcw,
  WeightScaleIcon as Scale,
  SentIcon as Send,
  Shield02Icon as ShieldCheck,
  PencilEdit01Icon as SquarePen,
  StampIcon as Stamp,
  DeliveryTruck01Icon as Truck,
  Undo02Icon as Undo2,
  UserIcon as UserRound,
  CancelCircleIcon as XCircle,
} from 'hugeicons-react';
import type { OrderStatus } from '../lib/types';
import { branchById, useStore, userById } from '../lib/store';
import {
  Avatar, EmptyState, JalaliPicker, Lightbox, Modal, PillProgress, PriorityBadge,
  StatusBadge, VoicePlayer,
} from '../components/ui';
import { toast } from '../lib/toast';
import { faNum, faWeight } from '../lib/fa';
import { dayLabel, fmtClock, fmtJalali, fmtJalaliTime, fmtTime, fmtRemaining } from '../lib/jalali';
import { gramToSoot, sootToGram } from '../lib/weight';
import { EVENT_LABEL, STATUS_META } from '../lib/statuses';
import { WorkflowStepper } from '../components/WorkflowStepper';

// =====================================================================
// جزئیات سفارش — پروندهٔ مستقل هر سفارش (بخش ۵ و ۶ سند)
// کنترل‌های ثابت طبق بخش ۱۶.۸: order-design-approve-button و …
// =====================================================================

type TabKey = 'overview' | 'design' | 'chat' | 'tickets' | 'history';

const TABS: { key: TabKey; label: string; icon: React.ComponentType<{ size?: number | string }> }[] = [
  { key: 'overview', label: 'نمای کلی', icon: Package },
  { key: 'design', label: 'طراحی و تأیید', icon: PenTool },
  { key: 'chat', label: 'گفت‌وگو', icon: MessageSquare },
  { key: 'tickets', label: 'تیکت‌ها', icon: History },
  { key: 'history', label: 'تاریخچه', icon: Clock3 },
];

const DEMO_DESIGN_IMAGES = ['/img/design-v2.jpg', '/img/design-v1.jpg', '/img/product-ring.jpg', '/img/product-necklace.jpg', '/img/product-earrings.jpg', '/img/product-watch.jpg', '/img/product-bracelet.jpg'];
const DEMO_VOICE_CLIPS = ['/voice/msg-workshop-1.mp3', '/voice/msg-workshop-2.mp3'];

export function OrderDetailPage() {
  const { publicId } = useParams<{ publicId: string }>();
  const { state, currentUser, actions } = useStore();
  const navigate = useNavigate();
  const [tab, setTab] = useState<TabKey>('overview');
  const [lightbox, setLightbox] = useState<string | null>(null);

  const order = state.orders.find((o) => o.publicId === publicId);

  if (!order) {
    return (
      <div className="order-detail-page">
        <div className="card">
          <EmptyState icon={XCircle} title="سفارش یافت نشد" text="این سفارش در فهرست قابل‌مشاهدهٔ شما نیست." />
          <div style={{ paddingBottom: 20, textAlign: 'center' }}>
            <Link to="/orders" className="btn btn--ghost">بازگشت به فهرست</Link>
          </div>
        </div>
      </div>
    );
  }

  const branch = branchById(state, order.originBranchId);
  const workshop = branchById(state, order.workshopId);
  const creator = userById(state, order.createdById);
  const isWorkshopUser = currentUser?.role === 'WORKSHOP';
  const isStoreUser = currentUser?.role === 'STORE';
  const canDecideDesign = currentUser?.isAdmin || (isStoreUser && order.originBranchId === currentUser.branchId);
  const canConfirmReceipt = currentUser?.isAdmin || (isStoreUser && order.originBranchId === currentUser.branchId);
  const isTerminal = ['COMPLETED', 'REJECTED', 'CANCELLED'].includes(order.status);

  const latestDesign = [...order.designs].sort((a, b) => b.versionNo - a.versionNo)[0];
  const deadline = latestDesign ? Date.parse(latestDesign.submittedAt) + 24 * 3600_000 : null;
  const escalated = order.status === 'AWAITING_STORE_DESIGN_APPROVAL' && deadline !== null && deadline < Date.now();
  const remaining = deadline ? fmtRemaining(deadline - Date.now()) : null;

  return (
    <div className="order-detail-page">
      {/* راهنمای بازگشت و هدر */}
      <div className="order-hero">
        <div className="order-hero__top">
          <Link className="order-hero__back" to="/orders">
            <ArrowRight size={14} />
            بازگشت به فهرست
          </Link>
          <span className="order-hero__number">{order.orderNumber}</span>
        </div>
        <h1 className="order-hero__title">{order.title}</h1>
        <div className="order-hero__badges">
          <StatusBadge status={order.status} />
          <PriorityBadge priority={order.priority} />
          <span className="chip">{order.type === 'CUSTOMER' ? 'سفارش مشتری' : 'سفارش مغازه'}</span>
          {order.type === 'CUSTOMER' && order.customer && <span className="chip">مشتری: {order.customer.name}</span>}
          <span className="chip">ثبت: {relTimeStr(order.createdAt)}</span>
        </div>
      </div>

      {/* گام‌های گردش کار */}
      <div className="order-workflow">
        <WorkflowStepper order={order} />
      </div>

      {/* نوار ارجاع معوق */}
      {escalated && (
        <div className="escalation-banner" data-testid="escalation-banner">
          <ShieldCheck size={18} />
          <span>
            مهلت ۲۴ساعتهٔ تأیید این طرح گذشته است و به مدیر شعبهٔ {branch?.name} ارجاع شده؛
            تأیید خودکار انجام نمی‌شود و تصمیم واقعی لازم است.
          </span>
        </div>
      )}

      {/* پنل اقدام بر اساس نقش و وضعیت */}
      <ActionBar
        order={order}
        isWorkshopUser={!!isWorkshopUser}
        isStoreUser={!!isStoreUser}
        isAdmin={!!currentUser?.isAdmin}
      />

      {/* تب‌ها */}
      <div className="order-tabs" role="tablist" data-testid="order-tabs">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            role="tab"
            aria-selected={tab === key}
            className={`order-tabs__tab ${tab === key ? 'order-tabs__tab--active' : ''}`}
            onClick={() => setTab(key)}
            data-testid={`order-tab-${key}`}
          >
            <Icon size={15} />
            {label}
            {key === 'chat' && order.messages.filter((m) => m.kind !== 'SYSTEM').length > 0 && (
              <span className="chip" style={{ fontSize: 10, padding: '1px 8px' }}>
                {faNum(order.messages.filter((m) => m.kind !== 'SYSTEM').length)}
              </span>
            )}
            {key === 'tickets' && order.tickets.filter((t) => t.status === 'OPEN').length > 0 && (
              <span className="chip chip--gold" style={{ fontSize: 10, padding: '1px 8px' }}>
                {faNum(order.tickets.filter((t) => t.status === 'OPEN').length)}
              </span>
            )}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2 }}
        >
          {tab === 'overview' && (
            <OverviewTab order={order} escalated={escalated} remaining={remaining} onLightbox={setLightbox} />
          )}
          {tab === 'design' && (
            <DesignTab
              order={order}
              canDecide={!!canDecideDesign && !isTerminal}
              onLightbox={setLightbox}
            />
          )}
          {tab === 'chat' && <ChatTab order={order} />}
          {tab === 'tickets' && <TicketsTab order={order} />}
          {tab === 'history' && <HistoryTab order={order} />}
        </motion.div>
      </AnimatePresence>

      <Lightbox imageUrl={lightbox} onClose={() => setLightbox(null)} />
    </div>
  );
}

function relTimeStr(iso: string) {
  const diffMin = Math.floor((Date.now() - Date.parse(iso)) / 60000);
  if (diffMin < 60) return `${faNum(diffMin)} دقیقه پیش`;
  if (diffMin < 1440) return `${faNum(Math.floor(diffMin / 60))} ساعت پیش`;
  return fmtJalali(iso);
}

// =====================================================================
// نوار اقدام — دکمه‌ها فقط برای نقش مجاز و وضعیت درست نمایش داده می‌شوند؛
// کنترل نهایی دسترسی در سرور انجام می‌شود (اصل ۶ سند).
// =====================================================================

function ActionBar({
  order, isWorkshopUser, isStoreUser, isAdmin,
}: {
  order: { publicId: string; status: OrderStatus; orderNumber: string; workshopId: string; originBranchId: string; type: string };
  isWorkshopUser: boolean;
  isStoreUser: boolean;
  isAdmin: boolean;
}) {
  const { actions } = useStore();
  const navigate = useNavigate();
  const [rejectOpen, setRejectOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [submitDesignOpen, setSubmitDesignOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [selectedImage, setSelectedImage] = useState(DEMO_DESIGN_IMAGES[0]);
  const [designNote, setDesignNote] = useState('');
  const [confirming, setConfirming] = useState(false);

  const s = order.status;
  const showWorkshopReviewActions = (isWorkshopUser || isAdmin) && s === 'AWAITING_WORKSHOP_REVIEW';
  const showSubmitDesign = (isWorkshopUser || isAdmin) && (s === 'DESIGN_IN_PROGRESS' || s === 'DESIGN_REVISION_REQUESTED');
  const showReady = (isWorkshopUser || isAdmin) && s === 'IN_PRODUCTION';
  const showShip = (isWorkshopUser || isAdmin) && s === 'READY_TO_SHIP';
  const showApproval = (isStoreUser || isAdmin) && s === 'AWAITING_STORE_DESIGN_APPROVAL';
  const showProvideInfo = (isStoreUser || isAdmin) && s === 'WAITING_FOR_STORE_INFO';
  const showReceipt = (isStoreUser || isAdmin) && s === 'SHIPPED';
  const showComplete = (isStoreUser || isAdmin) && s === 'RECEIVED';
  const showCancel = (isStoreUser || isAdmin) && !isTerminalLike(s);
  const anything = showWorkshopReviewActions || showSubmitDesign || showReady || showShip
    || showApproval || showProvideInfo || showReceipt || showComplete || showCancel;

  if (!anything) return null;

  return (
    <div className="action-bar" data-testid="order-action-bar">
      <span className="action-bar__label"><SquarePen size={14} /> اقدام‌های این مرحله:</span>

      {showWorkshopReviewActions && (
        <>
          <button className="btn btn--success" onClick={() => { actions.acceptOrder(order.publicId); toast('سفارش پذیرفته شد؛ طراحی آغاز می‌شود'); }} data-testid="order-accept-button">
            <Check size={15} /> پذیرش سفارش
          </button>
          <button className="btn btn--ghost" onClick={() => { actions.requestInfo(order.publicId); toast('درخواست اطلاعات تکمیلی ثبت شد', 'info'); }} data-testid="order-request-info-button">
            <MessageSquare size={15} /> درخواست اطلاعات بیشتر
          </button>
          <button className="btn btn--danger" onClick={() => { setReason(''); setRejectOpen(true); }} data-testid="order-reject-button">
            <XCircle size={15} /> رد سفارش
          </button>
        </>
      )}

      {showProvideInfo && (
        <button className="btn btn--success" onClick={() => { actions.provideInfo(order.publicId); toast('اطلاعات تکمیلی ثبت شد و برای کارگاه برگشت'); }} data-testid="order-provide-info-button">
          <CheckCheck size={15} /> ارسال اطلاعات تکمیلی و برگشت به کارگاه
        </button>
      )}

      {showSubmitDesign && (
        <button className="btn btn--gold" onClick={() => { setSelectedImage(DEMO_DESIGN_IMAGES[0]); setDesignNote(''); setSubmitDesignOpen(true); }} data-testid="order-submit-design-button">
          <PenTool size={15} /> ارسال طرح جدید برای تأیید شعبه
        </button>
      )}

      {showApproval && (
        <>
          <button className="btn btn--success" onClick={() => { actions.approveDesign(order.publicId); toast('طرح تأیید شد و ساخت آغاز می‌شود'); }} data-testid="order-design-approve-button">
            <Stamp size={15} /> تأیید طرح و شروع ساخت
          </button>
          <button className="btn btn--ghost" onClick={() => { actions.requestRevision(order.publicId); toast('درخواست اصلاح طرح ثبت شد', 'info'); }} data-testid="order-design-revision-button">
            <Undo2 size={15} /> درخواست اصلاح
          </button>
        </>
      )}

      {showReady && (
        <button className="btn btn--gold" onClick={() => { actions.markReady(order.publicId); toast('محصول آمادهٔ ارسال ثبت شد'); }} data-testid="order-ready-button">
          <PackageCheck size={15} /> ثبت آمادگی برای ارسال
        </button>
      )}

      {showShip && (
        <button className="btn btn--gold" onClick={() => { actions.shipOrder(order.publicId, 'ارسال با پیک'); toast('ارسال ثبت شد؛ شعبه اکنون باید دریافت را تأیید کند'); }} data-testid="order-ship-button">
          <Truck size={15} /> ثبت ارسال به شعبهٔ ثبت‌کننده
        </button>
      )}

      {showReceipt && (
        <button
          className="btn btn--success"
          disabled={confirming}
          onClick={() => { setConfirming(true); actions.confirmReceipt(order.publicId); toast('دریافت سفارش تأیید شد'); setConfirming(false); }}
          data-testid="order-confirm-receipt-button"
        >
          <ReceiptText size={15} /> تأیید دریافت سفارش در شعبه
        </button>
      )}

      {showComplete && (
        <button className="btn btn--gold" onClick={() => { actions.completeOrder(order.publicId); toast('سفارش تکمیل و آرشیو شد؛ پیامک مشتری در صف ارسال قرار گرفت'); }} data-testid="order-complete-button">
          <ArchiveIcon /> تکمیل و آرشیو سفارش
        </button>
      )}

      {showCancel && (
        <button className="btn btn--ghost" style={{ color: '#a03c35' }} onClick={() => { setReason(''); setCancelOpen(true); }} data-testid="order-cancel-button">
          <Ban size={15} /> لغو سفارش
        </button>
      )}

      {/* مودال‌ها */}
      <Modal
        open={rejectOpen}
        onClose={() => setRejectOpen(false)}
        title="رد سفارش — ثبت دلیل الزامی است"
        footer={
          <>
            <button
              className="btn btn--danger"
              disabled={!reason.trim()}
              onClick={() => { actions.rejectOrder(order.publicId, reason.trim()); setRejectOpen(false); toast('سفارش رد شد و دلیل ثبت شد', 'info'); }}
            >
              ثبت رد سفارش
            </button>
            <button className="btn btn--ghost" onClick={() => setRejectOpen(false)}>انصراف</button>
          </>
        }
      >
        <label className="login-form__label" htmlFor="reject-reason">دلیل رد</label>
        <textarea id="reject-reason" className="form-field__control" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="مثلاً ظرفیت کارگاه تکمیل است؛ پیشنهاد تغییر مهلت…" />
      </Modal>

      <Modal
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        title="لغو سفارش — ثبت دلیل الزامی است"
        footer={
          <>
            <button
              className="btn btn--danger"
              disabled={!reason.trim()}
              onClick={() => { actions.cancelOrder(order.publicId, reason.trim()); setCancelOpen(false); toast('سفارش لغو شد و دلیل ثبت شد', 'info'); }}
            >
              ثبت لغو سفارش
            </button>
            <button className="btn btn--ghost" onClick={() => setCancelOpen(false)}>انصراف</button>
          </>
        }
      >
        <label className="login-form__label" htmlFor="cancel-reason">دلیل لغو</label>
        <textarea id="cancel-reason" className="form-field__control" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="مثلاً مشتری از سفارش منصرف شد" />
      </Modal>

      <Modal
        open={submitDesignOpen}
        onClose={() => setSubmitDesignOpen(false)}
        title="ارسال طرح برای تأیید شعبهٔ ثبت‌کننده"
        wide
        footer={
          <>
            <button
              className="btn btn--gold"
              onClick={() => {
                actions.submitDesign(order.publicId, selectedImage, designNote.trim() || undefined);
                setSubmitDesignOpen(false);
                toast('طرح ارسال شد؛ مهلت ۲۴ساعتهٔ تأیید از همین لحظه شروع شد');
              }}
              data-testid="submit-design-confirm-button"
            >
              <PenTool size={15} /> ثبت و ارسال طرح
            </button>
            <button className="btn btn--ghost" onClick={() => setSubmitDesignOpen(false)}>انصراف</button>
          </>
        }
      >
        <div className="detail-section-title">انتخاب تصویر طرح</div>
        <div className="design-grid">
          {DEMO_DESIGN_IMAGES.map((img) => (
            <button
              key={img}
              type="button"
              className={`design-card ${selectedImage === img ? 'type-option--selected' : ''}`}
              style={{ textAlign: 'start', padding: 0, overflow: 'hidden', cursor: 'pointer' }}
              onClick={() => setSelectedImage(img)}
            >
              <img className="design-card__img" src={img} alt="طرح" />
            </button>
          ))}
        </div>
        <div style={{ marginTop: 14 }}>
          <label className="login-form__label" htmlFor="design-note">توضیح طرح</label>
          <input id="design-note" className="form-field__control" value={designNote} onChange={(e) => setDesignNote(e.target.value)} placeholder="مثلاً حاشیه پهن‌تر شد و پایه کوتاه شد" />
        </div>
      </Modal>
    </div>
  );
}

function isTerminalLike(s: OrderStatus) {
  return ['COMPLETED', 'REJECTED', 'CANCELLED'].includes(s);
}

// =====================================================================
// تب نمای کلی
// =====================================================================

function OverviewTab({
  order, escalated, remaining, onLightbox,
}: {
  order: { publicId: string; orderNumber: string; type: string; title: string; description?: string; purpose?: string; customer?: { name: string; phone: string }; proposedImage?: string; proposedVoice?: { audioUrl: string; durationSeconds: number }; createdAt: string; dueDate?: string; product: { title: string; productType?: string; description?: string; karat?: string; sizeNote?: string }; measurements: { id: string; kind: 'INITIAL' | 'FINAL'; value: number; unit: string; note?: string; byId: string; at: string }[]; shippedAt?: string; receivedAt?: string; completedAt?: string; status: OrderStatus; originBranchId: string; workshopId: string; createdById: string; designs: { imageUrl?: string; versionNo: number; submittedAt: string }[] };
  escalated: boolean;
  remaining: string | null;
  onLightbox: (url: string) => void;
}) {
  const { state, currentUser, actions } = useStore();
  const branch = branchById(state, order.originBranchId);
  const workshop = branchById(state, order.workshopId);
  const creator = userById(state, order.createdById);

  const latestDesign = [...order.designs].sort((a, b) => b.versionNo - a.versionNo)[0];
  const deadline = latestDesign ? Date.parse(latestDesign.submittedAt) + 24 * 3600_000 : null;

  const initial = order.measurements.find((x) => x.kind === 'INITIAL');
  const final = order.measurements.find((x) => x.kind === 'FINAL');
  const delta = initial && final ? final.value - initial.value : null;
  const [weightValue, setWeightValue] = useState('');
  const isWorkshopUser = currentUser?.role === 'WORKSHOP';
  const canAddFinal = (isWorkshopUser || currentUser?.isAdmin) && order.status === 'IN_PRODUCTION';

  return (
    <div className="order-detail-grid">
      <div className="stack">
        <div className="card order-summary" data-testid="order-summary">
          <div className="card__header">
            <Gem size={16} style={{ color: 'var(--gold-strong)' }} />
            <span className="card__title">مشخصات سفارش</span>
          </div>
          <div className="card__body">
            <dl>
              <dt>شمارهٔ سفارش</dt>
              <dd style={{ direction: 'ltr', textAlign: 'end' }}>{order.orderNumber}</dd>
              <dt>نوع</dt>
              <dd>{order.type === 'CUSTOMER' ? 'سفارش مشتری' : 'سفارش مغازه'}</dd>
              {order.type === 'CUSTOMER' && order.customer && (
                <>
                  <dt>مشتری</dt>
                  <dd>{order.customer.name} <span className="text-muted" style={{ direction: 'ltr', display: 'inline-block' }}>{order.customer.phone}</span></dd>
                </>
              )}
              {order.purpose && (
                <>
                  <dt>هدف سفارش مغازه</dt>
                  <dd>{order.purpose}</dd>
                </>
              )}
              <dt>شعبهٔ ثبت‌کننده</dt>
              <dd>{branch?.name}</dd>
              <dt>کارگاه مسئول</dt>
              <dd>{workshop?.name}</dd>
              <dt>ثبت‌کننده</dt>
              <dd>{creator?.name}</dd>
              <dt>زمان ثبت</dt>
              <dd>{fmtJalaliTime(order.createdAt)}</dd>
              <dt>موعد تحویل</dt>
              <dd>{order.dueDate ? fmtJalali(order.dueDate) : 'ثبت نشده'}</dd>
            </dl>
            {order.description && (
              <>
                <hr className="hairline" />
                <div style={{ fontSize: 13, lineHeight: 2.2, color: 'var(--ink-2)' }}>{order.description}</div>
              </>
            )}
            {order.proposedImage && (
              <>
                <hr className="hairline" />
                <div className="detail-section-title" style={{ marginBottom: 10 }}>طرح پیشنهادی ثبت‌کننده</div>
                <img
                  src={order.proposedImage}
                  alt="طرح پیشنهادی"
                  style={{ width: 132, height: 132, borderRadius: 16, objectFit: 'cover', border: '1px solid var(--line)', cursor: 'zoom-in' }}
                  onClick={() => onLightbox(order.proposedImage!)}
                  data-testid="order-proposed-image"
                />
              </>
            )}
            {order.proposedVoice && (
              <>
                <hr className="hairline" />
                <div className="detail-section-title" style={{ marginBottom: 10 }}>ویس توضیحات ثبت‌کننده</div>
                <VoicePlayer audioUrl={order.proposedVoice.audioUrl} durationSeconds={order.proposedVoice.durationSeconds} />
              </>
            )}
          </div>
        </div>

        {/* محصول */}
        <div className="card" data-testid="order-product">
          <div className="card__header">
            <Package size={16} style={{ color: 'var(--gold-strong)' }} />
            <span className="card__title">محصول سفارش</span>
            <span className="card__spacer" />
            <span className="card__hint">هر سفارش در این نسخه یک محصول دارد</span>
          </div>
          <div className="card__body">
            <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start', flexWrap: 'wrap' }}>
              {latestImageFor(order) && (
                <img
                  src={latestImageFor(order)!}
                  alt={order.product.title}
                  style={{ width: 120, height: 120, borderRadius: 16, objectFit: 'cover', border: '1px solid var(--line)', cursor: 'zoom-in' }}
                  onClick={() => onLightbox(latestImageFor(order)!)}
                />
              )}
              <div style={{ flex: 1, minWidth: 200 }}>
                <div style={{ fontWeight: 800, fontSize: 15 }}>{order.product.title}</div>
                {order.product.description && <p style={{ marginTop: 8, fontSize: 12.5, color: 'var(--ink-2)', lineHeight: 2.1 }}>{order.product.description}</p>}
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
                  {order.product.productType && <span className="chip chip--gold">{order.product.productType}</span>}
                  {order.product.karat && <span className="chip chip--gold">عیار {order.product.karat}</span>}
                  {order.product.sizeNote && <span className="chip">{order.product.sizeNote}</span>}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* وزن‌ها */}
        <div className="card" data-testid="order-measurements">
          <div className="card__header">
            <Scale size={16} style={{ color: 'var(--gold-strong)' }} />
            <span className="card__title">وزن اولیه و نهایی</span>
            <span className="card__spacer" />
            {delta !== null && (
              <span className={`measurement-delta ${delta > 0 ? 'measurement-delta--up' : delta < 0 ? 'measurement-delta--down' : 'measurement-delta--same'}`}>
                اختلاف: {delta > 0 ? '+' : ''}{faNum(gramToSoot(delta), 1)} سوت (≈ {faNum(delta, 2)} گرم)
              </span>
            )}
          </div>
          <div className="card__body">
            <div className="order-measurements">
              <div className="measurement-card order-measurements__initial">
                <div className="measurement-card__label">وزن اولیه (برآورد)</div>
                <div className="measurement-card__value">
                  {initial ? faNum(gramToSoot(initial.value), 1) : '—'} <small>{initial ? 'سوت' : ''}</small>
                </div>
                {initial && (
                  <div className="measurement-card__by">
                    ≈ {faNum(initial.value, 2)} گرم · {userById(state, initial.byId)?.name} · {fmtJalali(initial.at)}
                    {initial.note ? ` — ${initial.note}` : ''}
                  </div>
                )}
              </div>
              <div className="measurement-card measurement-card--final order-measurements__final">
                <div className="measurement-card__label">وزن نهایی (پس از تولید)</div>
                <div className="measurement-card__value">
                  {final ? faNum(gramToSoot(final.value), 1) : 'ثبت نشده'} <small>{final ? 'سوت' : ''}</small>
                </div>
                {final && (
                  <div className="measurement-card__by">
                    ≈ {faNum(final.value, 2)} گرم · {userById(state, final.byId)?.name} · {fmtJalali(final.at)}
                    {final.note ? ` — ${final.note}` : ''}
                  </div>
                )}
              </div>
            </div>

            {canAddFinal && (
              <div style={{ display: 'flex', gap: 8, marginTop: 14, alignItems: 'center' }}>
                <input
                  className="form-field__control"
                  style={{ width: 150 }}
                  type="number"
                  step="1"
                  min="0"
                  dir="ltr"
                  placeholder="وزن نهایی (سوت)"
                  value={weightValue}
                  onChange={(e) => setWeightValue(e.target.value)}
                  data-testid="order-final-weight"
                />
                <button
                  className="btn btn--ghost btn--sm"
                  disabled={!weightValue || Number(weightValue) <= 0}
                  onClick={() => {
                    actions.addMeasurement(order.publicId, 'FINAL', sootToGram(Number(weightValue)));
                    setWeightValue('');
                    toast('وزن نهایی ثبت شد و اختلاف نمایش داده می‌شود');
                  }}
                >
                  <Scale size={13} />
                  ثبت وزن نهایی
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="stack">
        {/* ویجت تیرهٔ مهلت تأیید — نوار کپسولی بین زمان ارسال و پایان مهلت */}
        {order.status === 'AWAITING_STORE_DESIGN_APPROVAL' && latestDesign && deadline && (
          <div className="dark-widget" data-testid="deadline-widget">
            <div className="dark-widget__header">
              <span className={`dark-widget__dot ${escalated ? 'dark-widget__dot--red' : 'dark-widget__dot--green'}`} />
              <span className="dark-widget__title">
                {escalated ? 'مهلت گذشته — ارجاع به مدیر شعبه' : 'مهلت تأیید طراحی'}
              </span>
              <span className="dark-widget__badge">نسخهٔ {faNum(latestDesign.versionNo)}</span>
            </div>
            <div className={`dark-widget__value ${escalated ? 'dark-widget__value--over' : ''}`}>
              {escalated ? fmtClock(0) : fmtClock(deadline - Date.now())}
            </div>
            <PillProgress start={latestDesign.submittedAt} end={new Date(deadline).toISOString()} />
            <div className="dark-widget__foot">
              ۲۴ ساعت واقعی و پیوسته از زمان ارسال طرح؛ تأیید خودکار انجام نمی‌شود.
              {remaining && !escalated ? ` حدود ${remaining} باقی مانده.` : ''}
            </div>
          </div>
        )}

        {/* ارسال و دریافت */}
        <div className="card order-shipment-card" data-testid="order-shipment">
          <div className="card__header">
            <Truck size={16} style={{ color: 'var(--gold-strong)' }} />
            <span className="card__title">ارسال و دریافت</span>
          </div>
          <div className="card__body">
            <div className="order-shipment">
              <div className="shipment-step">
                <span className="shipment-step__icon shipment-step__icon--done"><Check size={15} /></span>
                <span>ثبت سفارش در {branch?.name}</span>
              </div>
              <div className="shipment-step">
                <span className={`shipment-step__icon ${order.shippedAt ? 'shipment-step__icon--done' : order.status === 'READY_TO_SHIP' ? 'shipment-step__icon--current' : ''}`}>
                  {order.shippedAt ? <Check size={15} /> : <Send size={15} />}
                </span>
                <span>
                  <span className="shipment-step__label">آماده‌سازی در کارگاه</span>
                  {order.shippedAt && <span className="shipment-step__time"> · ارسال {fmtJalaliTime(order.shippedAt)}</span>}
                </span>
              </div>
              <div className="shipment-step">
                <span className={`shipment-step__icon ${order.receivedAt ? 'shipment-step__icon--done' : order.status === 'SHIPPED' ? 'shipment-step__icon--current' : ''}`}>
                  {order.receivedAt ? <Check size={15} /> : <Truck size={15} />}
                </span>
                <span>
                  <span className="shipment-step__label">دریافت در شعبهٔ ثبت‌کننده</span>
                  {order.receivedAt && <span className="shipment-step__time"> · {fmtJalaliTime(order.receivedAt)}</span>}
                </span>
              </div>
              <div className="shipment-step">
                <span className={`shipment-step__icon ${order.completedAt ? 'shipment-step__icon--done' : ''}`}>
                  {order.completedAt ? <Check size={15} /> : <ArchiveIcon />}
                </span>
                <span>تکمیل و آرشیو</span>
              </div>
            </div>
            <hr className="hairline" />
            <p className="text-muted" style={{ lineHeight: 2 }}>
              «ارسال‌شده» با «دریافت‌شده» یک وضعیت نیست؛ تأیید دریافت فقط توسط {branch?.name} انجام می‌شود و
              پس از آن پیامک مشتری (در سفارش مشتری) در صف قرار می‌گیرد.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function latestImageFor(order: { designs: { imageUrl?: string; versionNo: number }[] }): string | null {
  const latest = [...order.designs].sort((a, b) => b.versionNo - a.versionNo)[0];
  return latest?.imageUrl ?? null;
}

function ArchiveIcon() {
  return <span style={{ display: 'inline-flex' }}>📦</span>;
}

// =====================================================================
// تب طراحی و تأیید
// =====================================================================

function DesignTab({
  order, canDecide, onLightbox,
}: {
  order: { publicId: string; designs: { id: string; publicId: string; versionNo: number; note?: string; imageUrl?: string; submittedById: string; submittedAt: string; approvals: { id: string; action: 'APPROVED' | 'REVISION_REQUESTED'; comment?: string; byId: string; at: string }[] }[]; status: OrderStatus };
  canDecide: boolean;
  onLightbox: (url: string) => void;
}) {
  const { state, actions } = useStore();
  const versions = [...order.designs].sort((a, b) => b.versionNo - a.versionNo);
  const latest = versions[0];

  return (
    <div className="order-detail-grid">
      <div className="stack">
        {versions.length === 0 ? (
          <div className="card">
            <EmptyState
              icon={PenTool}
              title="هنوز طرحی ارسال نشده است"
              text="کارگاه پس از پذیرش سفارش، طرح را برای تأیید شعبه ارسال می‌کند. ساخت فقط پس از تأیید طراحی آغاز می‌شود."
            />
          </div>
        ) : (
          <div className="card">
            <div className="card__header">
              <PenTool size={16} style={{ color: 'var(--gold-strong)' }} />
              <span className="card__title">نسخه‌های طرح</span>
              <span className="card__spacer" />
              <span className="card__hint">اگر طرح پس از تأیید تغییر کند، نسخهٔ جدید دوباره باید تأیید شود</span>
            </div>
            <div className="card__body">
              <div className="design-grid">
                {versions.map((v) => {
                  const approval = v.approvals[v.approvals.length - 1];
                  const submitter = userById(state, v.submittedById);
                  return (
                    <div key={v.id} className="design-card" data-testid={`design-version-${v.versionNo}`}>
                      {v.imageUrl && (
                        <img className="design-card__img" src={v.imageUrl} alt={`طرح نسخهٔ ${v.versionNo}`} onClick={() => onLightbox(v.imageUrl!)} />
                      )}
                      <div className="design-card__body">
                        <div className="design-card__version">
                          نسخهٔ {faNum(v.versionNo)}
                          {approval ? (
                            approval.action === 'APPROVED'
                              ? <span className="chip chip--success">تأییدشده</span>
                              : <span className="chip chip--danger">اصلاح requested</span>
                          ) : order.status === 'AWAITING_STORE_DESIGN_APPROVAL'
                            ? <span className="chip chip--gold">در انتظار تأیید</span>
                            : null}
                        </div>
                        <div className="design-card__note">{v.note ?? '—'}</div>
                        <div className="design-card__meta">
                          {submitter?.name} · {fmtJalaliTime(v.submittedAt)}
                        </div>
                        {approval && (
                          <div className="history-timeline__payload" style={{ marginTop: 10 }}>
                            <strong>{approval.action === 'APPROVED' ? 'تأیید' : 'درخواست اصلاح'}:</strong>{' '}
                            {approval.comment ?? 'بدون توضیح'}
                            <br />
                            <span className="text-muted">{userById(state, approval.byId)?.name} · {fmtJalaliTime(approval.at)}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="stack">
        {/* پنل تأیید */}
        {order.status === 'AWAITING_STORE_DESIGN_APPROVAL' && latest && (
          <div className="design-approval-panel" data-testid="design-approval-panel">
            <div className="design-approval-panel__title">
              <Stamp size={16} />
              تصمیم تأیید طرح — نسخهٔ {faNum(latest.versionNo)}
            </div>
            <p className="design-approval-panel__text">
              تأیید باید توسط کارمند مجاز شعبهٔ ثبت‌کننده انجام شود. مهلت پاسخ ۲۴ ساعت واقعی از زمان ارسال طرح است؛
              پس از آن مورد به مدیر شعبه ارجاع می‌شود، اما تأیید خودکار هرگز انجام نمی‌شود.
            </p>
            <div className="design-approval-actions">
              <button
                className="btn btn--success btn--lg"
                onClick={() => {
                  actions.approveDesign(order.publicId);
                  toast('طرح تأیید شد و ساخت آغاز می‌شود');
                }}
                id={`order-${order.publicId}-design-approve-button`}
                data-testid="order-design-approve-button"
                style={{ opacity: canDecide ? 1 : 0.5, pointerEvents: canDecide ? 'auto' : 'none' }}
                disabled={!canDecide}
              >
                <Stamp size={16} />
                تأیید طرح و شروع ساخت
              </button>
              <button
                className="btn btn--ghost"
                onClick={() => {
                  actions.requestRevision(order.publicId);
                  toast('درخواست اصلاح طرح ثبت شد؛ با ارسال نسخهٔ جدید، مهلت ۲۴ ساعت تازه آغاز می‌شود', 'info');
                }}
                id={`order-${order.publicId}-design-revision-button`}
                data-testid="order-design-revision-button"
                style={{ opacity: canDecide ? 1 : 0.5, pointerEvents: canDecide ? 'auto' : 'none' }}
                disabled={!canDecide}
              >
                <Undo2 size={15} />
                درخواست اصلاح
              </button>
            </div>
          </div>
        )}

        {order.status === 'IN_PRODUCTION' && latest?.approvals.some((a) => a.action === 'APPROVED') && (
          <div className="design-approved-banner" data-testid="design-approved-banner">
            <Check size={18} />
            <span>
              نسخهٔ {faNum(latest.versionNo)} طرح تأیید شد و ساخت آغاز شده است.
              نسخهٔ تأییدشده، تأییدکننده و زمان تأیید در سابقهٔ سفارش ذخیره شده‌اند.
            </span>
          </div>
        )}

        {order.status === 'DESIGN_REVISION_REQUESTED' && (
          <div className="card">
            <div className="card__body" style={{ fontSize: 12.5, color: 'var(--ink-2)', lineHeight: 2.2 }}>
              <strong style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <Undo2 size={15} /> طرح برای اصلاح برگشته است
              </strong>
              پس از ارسال نسخهٔ جدید توسط کارگاه، مهلت ۲۴ساعته از زمان ارسال نسخهٔ جدید محاسبه می‌شود.
            </div>
          </div>
        )}

        {order.status !== 'AWAITING_STORE_DESIGN_APPROVAL' && order.status !== 'IN_PRODUCTION' && order.status !== 'DESIGN_REVISION_REQUESTED' && versions.length === 0 && (
          <div className="card">
            <div className="card__body" style={{ fontSize: 12.5, color: 'var(--ink-2)', lineHeight: 2.2 }}>
              <strong style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <CalendarClock size={15} /> قاعدهٔ تأیید طراحی
              </strong>
              ساخت فقط پس از تأیید طرح توسط شعبه آغاز می‌شود. اگر ظرف ۲۴ ساعت تأییدی ثبت نشود،
              مورد به مدیر شعبه ارجاع می‌شود و در نبود مدیر شعبه، به مدیر مرکزی.
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// =====================================================================
// تب گفت‌وگو
// =====================================================================

function ChatTab({ order }: { order: { publicId: string; messages: { id: string; publicId: string; authorId: string; kind: 'TEXT' | 'VOICE' | 'IMAGE' | 'FILE' | 'SYSTEM'; body?: string; audioUrl?: string; durationSeconds?: number; imageUrl?: string; fileName?: string; fileSize?: number; createdAt: string }[]; status: OrderStatus } }) {
  const { state, currentUser, actions } = useStore();
  const [text, setText] = useState('');
  const [recording, setRecording] = useState(false);
  const [recSeconds, setRecSeconds] = useState(0);
  const [lightbox, setLightbox] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const timerRef = useRef<number | null>(null);

  const messages = [...order.messages].sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));

  const send = () => {
    const body = text.trim();
    if (!body) return;
    actions.postMessage(order.publicId, { kind: 'TEXT', body });
    setText('');
    toast('پیام ثبت شد', 'success');
  };

  const startRecording = () => {
    setRecording(true);
    setRecSeconds(0);
    timerRef.current = window.setInterval(() => setRecSeconds((s) => s + 1), 1000);
  };

  const stopRecording = (sendIt: boolean) => {
    if (timerRef.current) window.clearInterval(timerRef.current);
    setRecording(false);
    if (sendIt && recSeconds >= 1) {
      const clip = DEMO_VOICE_CLIPS[Math.floor(Math.random() * DEMO_VOICE_CLIPS.length)];
      actions.postMessage(order.publicId, {
        kind: 'VOICE',
        audioUrl: clip,
        durationSeconds: Math.max(1, recSeconds),
        body: 'پیام صوتی',
      });
      toast('ویس ثبت شد — تغییر مهم مشخصات باید به‌صورت درخواست رسمی ثبت شود', 'info');
    }
    setRecSeconds(0);
  };

  const sendImage = () => {
    const img = DEMO_DESIGN_IMAGES[Math.floor(Math.random() * DEMO_DESIGN_IMAGES.length)];
    actions.postMessage(order.publicId, { kind: 'IMAGE', imageUrl: img, body: 'تصویر پیوست' });
    toast('تصویر در گفت‌وگو ثبت شد', 'success');
  };

  const sendFile = () => {
    actions.postMessage(order.publicId, {
      kind: 'FILE',
      fileName: 'مشخصات-سفارش.pdf',
      fileSize: 184320,
      body: 'فایل پیوست',
    });
    toast('فایل در گفت‌وگو ثبت شد', 'success');
  };

  let lastDay = '';

  return (
    <div className="order-detail-grid">
      <div className="card order-chat" data-testid="order-chat">
        <div className="card__header">
          <MessageSquare size={16} style={{ color: 'var(--gold-strong)' }} />
          <span className="card__title">گفت‌وگوی اختصاصی سفارش</span>
          <span className="card__spacer" />
          <span className="card__hint">مغازه و کارگاه · پیام‌ها به پروندهٔ سفارش وصل می‌شوند</span>
        </div>
        <div className="order-chat__messages" ref={scrollRef} data-testid="order-chat-messages">
          {messages.length === 0 && (
            <EmptyState icon={MessageSquare} title="هنوز پیامی نیست" text="اولین پیام این گفت‌وگو را بنویسید." />
          )}
          {messages.map((msg) => {
            const author = userById(state, msg.authorId);
            const mine = msg.authorId === currentUser?.id;
            const day = dayLabel(msg.createdAt);
            const showDay = day !== lastDay;
            lastDay = day;
            if (msg.kind === 'SYSTEM') {
              return (
                <div key={msg.id} className="chat-bubble chat-bubble--theirs">
                  <span className="chat-bubble__body chat-bubble__body--system">
                    ✦ کارگاه سفارش را پذیرفت و طراحی آغاز شد
                  </span>
                </div>
              );
            }
            return (
              <React.Fragment key={msg.id}>
                {showDay && <div className="chat-day">{day}</div>}
                <div className={`chat-bubble ${mine ? 'chat-bubble--mine' : 'chat-bubble--theirs'}`} data-testid={`chat-message-${msg.id}`}>
                  <div className="chat-bubble__header">
                    {author && <Avatar user={author} size="sm" />}
                    <span className="chat-bubble__author">{author?.name ?? 'سامانه'}</span>
                    <span className="chat-bubble__time">{fmtTime(msg.createdAt)}</span>
                  </div>
                  <div className={`chat-bubble__body ${msg.kind === 'VOICE' ? 'chat-bubble__body--voice' : ''} ${msg.kind === 'IMAGE' ? 'chat-bubble__body--image' : ''}`}>
                    {msg.kind === 'TEXT' && msg.body}
                    {msg.kind === 'VOICE' && msg.audioUrl && (
                      <VoicePlayer audioUrl={msg.audioUrl} durationSeconds={msg.durationSeconds} />
                    )}
                    {msg.kind === 'IMAGE' && msg.imageUrl && (
                      <span>
                        <img className="chat-bubble__img" src={msg.imageUrl} alt="پیوست تصویری" onClick={() => setLightbox(msg.imageUrl!)} />
                        {msg.body && <span className="chat-bubble__caption" style={{ display: 'block' }}>{msg.body}</span>}
                      </span>
                    )}
                    {msg.kind === 'FILE' && (
                      <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <FileAudio size={18} style={{ color: 'var(--gold-strong)' }} />
                        <span>
                          <strong style={{ fontSize: 13 }}>{msg.fileName}</strong>
                          <br />
                          <span className="text-muted">{msg.fileSize ? `${faNum(Math.round(msg.fileSize / 1024))} کیلوبایت` : ''}</span>
                        </span>
                        <button className="btn btn--ghost btn--sm">دانلود</button>
                      </span>
                    )}
                  </div>
                </div>
              </React.Fragment>
            );
          })}
        </div>
        <div className="order-chat__composer" data-testid="order-chat-composer">
          {recording ? (
            <div className="composer-recording">
              <span className="composer-recording__dot" />
              در حال ضبط ویس — {faNum(recSeconds)} ثانیه
              <span style={{ flex: 1 }} />
              <button className="btn btn--ghost btn--sm" onClick={() => stopRecording(false)}>لغو</button>
              <button className="btn btn--gold btn--sm" onClick={() => stopRecording(true)} data-testid="voice-stop-button">پایان و ارسال ویس</button>
            </div>
          ) : (
            <div className="composer-row">
              <button
                className="composer-row__tool"
                onClick={startRecording}
                title="ضبط ویس"
                aria-label="ضبط ویس"
                data-testid="order-chat-voice-button"
              >
                <Mic size={16} />
              </button>
              <button className="composer-row__tool" onClick={sendImage} title="ارسال تصویر" aria-label="ارسال تصویر">
                <ImageIcon size={16} />
              </button>
              <button className="composer-row__tool" onClick={sendFile} title="ارسال فایل" aria-label="ارسال فایل">
                <Paperclip size={16} />
              </button>
              <textarea
                className="composer-row__input"
                placeholder="پیام خود را بنویسید… (تغییر مهم مشخصات باید به‌صورت درخواست رسمی ثبت شود)"
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
                data-testid="order-chat-message-input"
                id="order-chat-message-input"
                aria-label="متن پیام"
              />
              <button className="composer-row__send" onClick={send} disabled={!text.trim()} data-testid="order-chat-send-button" id="order-chat-send-button">
                <Send size={15} />
                ارسال
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="stack">
        <div className="card">
          <div className="card__body" style={{ fontSize: 12.5, color: 'var(--ink-2)', lineHeight: 2.3 }}>
            <strong style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <SquarePen size={15} /> قواعد گفت‌وگو
            </strong>
            • پیام و ویس توضیح سفارش هستند، اما <strong>تغییر مهم مشخصات</strong> باید به‌صورت درخواست رسمی ثبت و تأیید شود.
            <br />
            • پیام‌های مهم حذف یا بازنویسی نمی‌شوند؛ اصلاح با پیام اصلاحی جدید ثبت می‌گردد.
            <br />
            • برای پیگیری موضوع مشخص، از تب تیکت‌ها استفاده کنید.
          </div>
        </div>
      </div>

      <Lightbox imageUrl={lightbox} onClose={() => setLightbox(null)} />
    </div>
  );
}

// =====================================================================
// تب تیکت‌ها
// =====================================================================

function TicketsTab({ order }: { order: { publicId: string; tickets: { id: string; publicId: string; subject: string; description?: string; voice?: { audioUrl: string; durationSeconds: number }; assigneeSide: 'STORE' | 'WORKSHOP'; relatedStatus?: OrderStatus; status: 'OPEN' | 'ANSWERED' | 'CLOSED'; byId: string; createdAt: string }[]; status: OrderStatus } }) {
  const { state, actions } = useStore();
  const [open, setOpen] = useState(false);
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [side, setSide] = useState<'STORE' | 'WORKSHOP'>('WORKSHOP');
  const [recording, setRecording] = useState(false);
  const [recSeconds, setRecSeconds] = useState(0);
  const [voice, setVoice] = useState<{ audioUrl: string; durationSeconds: number } | null>(null);
  const timerRef = useRef<number | null>(null);

  const startRecording = () => {
    setRecording(true);
    setRecSeconds(0);
    timerRef.current = window.setInterval(() => setRecSeconds((s) => s + 1), 1000);
  };

  const stopRecording = (keep: boolean) => {
    if (timerRef.current) window.clearInterval(timerRef.current);
    setRecording(false);
    if (keep && recSeconds >= 1) {
      const clip = DEMO_VOICE_CLIPS[Math.floor(Math.random() * DEMO_VOICE_CLIPS.length)];
      setVoice({ audioUrl: clip, durationSeconds: Math.max(1, recSeconds) });
      toast('ویس روی تیکت ضبط شد', 'success');
    }
    setRecSeconds(0);
  };

  const openModal = () => {
    setSubject('');
    setDescription('');
    setVoice(null);
    setRecording(false);
    setOpen(true);
  };

  const submitTicket = () => {
    actions.createTicket(order.publicId, subject.trim(), side, order.status, description.trim() || undefined, voice ?? undefined);
    setOpen(false);
    toast('تیکت با توضیحات ثبت شد', 'success');
  };

  return (
    <div className="order-detail-grid">
      <div className="card">
        <div className="card__header">
          <History size={16} style={{ color: 'var(--gold-strong)' }} />
          <span className="card__title">تیکت‌های پیگیری سفارش</span>
          <span className="card__spacer" />
          <button className="btn btn--gold btn--sm" onClick={openModal} data-testid="ticket-create-button">
            <SquarePen size={13} />
            تیکت جدید
          </button>
        </div>
        <div className="card__body card__body--flush" style={{ padding: 14 }}>
          {order.tickets.length === 0 ? (
            <EmptyState icon={History} title="تیکتی ثبت نشده است" text="برای سؤال طراحی یا اصلاح در مرحلهٔ ساخت، تیکت مستقل با موضوع و توضیحات ثبت کنید." />
          ) : (
            <div className="stack stack--tight">
              {order.tickets.map((t) => {
                const creator = userById(state, t.byId);
                return (
                  <div key={t.id} className={`order-ticket ${t.status === 'OPEN' ? 'order-ticket--open' : ''}`} data-testid={`order-ticket-${t.id}`}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="order-ticket__subject">{t.subject}</div>
                      {t.description && (
                        <div className="order-ticket__description">{t.description}</div>
                      )}
                      {t.voice && (
                        <div className="order-ticket__voice">
                          <VoicePlayer audioUrl={t.voice.audioUrl} durationSeconds={t.voice.durationSeconds} />
                        </div>
                      )}
                      <div className="order-ticket__meta">
                        {creator?.name} · {fmtJalaliTime(t.createdAt)} · پاسخ‌گو: {t.assigneeSide === 'WORKSHOP' ? 'کارگاه' : 'مغازه'}
                        {t.relatedStatus && ` · مرحله: ${STATUS_META[t.relatedStatus].label}`}
                      </div>
                    </div>
                    {t.status === 'OPEN' && <span className="chip chip--gold">باز</span>}
                    {t.status === 'ANSWERED' && <span className="chip chip--info">پاسخ‌داده‌شده</span>}
                    {t.status === 'CLOSED' && <span className="chip">بسته</span>}
                    {t.status !== 'CLOSED' && (
                      <button className="btn btn--ghost btn--sm" onClick={() => { actions.closeTicket(order.publicId, t.id); toast('تیکت بسته شد'); }}>
                        بستن
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="ثبت تیکت پیگیری"
        wide
        footer={
          <>
            <button
              className="btn btn--gold"
              disabled={!subject.trim() || (!description.trim() && !voice) || recording}
              onClick={submitTicket}
              data-testid="ticket-submit-button"
            >
              ثبت تیکت
            </button>
            <button className="btn btn--ghost" onClick={() => setOpen(false)}>انصراف</button>
          </>
        }
      >
        <label className="login-form__label" htmlFor="ticket-subject">موضوع تیکت</label>
        <input
          id="ticket-subject"
          className="form-field__control"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="مثلاً تغییر رنگ مینه در مرحلهٔ ساخت"
          data-testid="ticket-subject-input"
        />

        <div style={{ marginTop: 16 }}>
          <label className="login-form__label" htmlFor="ticket-description">توضیحات تیکت</label>
          <textarea
            id="ticket-description"
            className="form-field__control"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="شرح کامل موضوع، انتظار شما از طرف پاسخ‌گو و…"
            data-testid="ticket-description-input"
          />
          <p className="form-field__hint">توضیحات الزامی است، یا می‌توانید به‌جای آن ویس ضبط کنید.</p>
        </div>

        {/* ویس روی تیکت */}
        <div className="detail-section-title" style={{ marginTop: 18 }}>ویس روی تیکت (اختیاری)</div>
        {recording ? (
          <div className="composer-recording">
            <span className="composer-recording__dot" />
            در حال ضبط ویس تیکت — {faNum(recSeconds)} ثانیه
            <span style={{ flex: 1 }} />
            <button className="btn btn--ghost btn--sm" onClick={() => stopRecording(false)}>لغو ضبط</button>
            <button className="btn btn--gold btn--sm" onClick={() => stopRecording(true)} data-testid="ticket-voice-stop-button">پایان ضبط</button>
          </div>
        ) : voice ? (
          <div className="order-ticket__voice" style={{ background: 'var(--surface-2)', border: '1px solid var(--line)', borderRadius: 12, padding: '8px 12px' }}>
            <VoicePlayer audioUrl={voice.audioUrl} durationSeconds={voice.durationSeconds} />
            <button className="btn btn--ghost btn--sm" style={{ marginTop: 8 }} onClick={() => setVoice(null)}>
              حذف ویس
            </button>
          </div>
        ) : (
          <button className="composer-row__tool" style={{ width: 'auto', padding: '0 16px', height: 42, display: 'inline-flex', alignItems: 'center', gap: 8 }} onClick={startRecording} data-testid="ticket-voice-record-button">
            <Mic size={16} />
            ضبط ویس روی تیکت
          </button>
        )}

        <div className="detail-section-title" style={{ marginTop: 18 }}>طرف پاسخ‌گو</div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className={`type-option ${side === 'WORKSHOP' ? 'type-option--selected' : ''}`} style={{ flex: 1 }} onClick={() => setSide('WORKSHOP')}>
            <span className="type-option__title">کارگاه</span>
          </button>
          <button className={`type-option ${side === 'STORE' ? 'type-option--selected' : ''}`} style={{ flex: 1 }} onClick={() => setSide('STORE')}>
            <span className="type-option__title">مغازه</span>
          </button>
        </div>
        <p className="form-field__hint" style={{ marginTop: 10 }}>
          تیکت به همین سفارش و مرحلهٔ فعلی متصل می‌شود.
        </p>
      </Modal>
    </div>
  );
}

// =====================================================================
// تب تاریخچه — سابقهٔ کامل، بدون حذف (بخش ۷ سند)
// =====================================================================

function HistoryTab({ order }: { order: { events: { id: string; key: string; fromStatus?: OrderStatus; toStatus?: OrderStatus; payload?: Record<string, unknown>; actorId?: string | null; at: string }[] } }) {
  const { state } = useStore();
  const events = [...order.events].sort((a, b) => Date.parse(a.at) - Date.parse(b.at));

  return (
    <div className="card">
      <div className="card__header">
        <Clock3 size={16} style={{ color: 'var(--gold-strong)' }} />
        <span className="card__title">تاریخچهٔ کامل سفارش</span>
        <span className="card__spacer" />
        <span className="card__hint">هر تغییر مرحله، تأیید و اصلاح با نام و زمان — سابقهٔ قبلی حذف نمی‌شود</span>
      </div>
      <div className="card__body">
        <div className="order-history history-timeline" data-testid="order-history">
          {events.map((e) => {
            const actor = userById(state, e.actorId ?? undefined);
            return (
              <div key={e.id} className="history-timeline__item">
                <span className={`history-timeline__dot ${actor ? '' : 'history-timeline__dot--system'}`} />
                <div className="history-timeline__title">{EVENT_LABEL[e.key] ?? e.key}</div>
                <div className="history-timeline__meta">
                  <span>{actor ? actor.name : 'پردازشگر سامانه'}</span>
                  <span>·</span>
                  <span>{fmtJalaliTime(e.at)}</span>
                  {(e.fromStatus || e.toStatus) && (
                    <>
                      <span>·</span>
                      <span>
                        {e.fromStatus && STATUS_META[e.fromStatus] ? STATUS_META[e.fromStatus].label : '—'}
                        {' ← '}
                        {e.toStatus && STATUS_META[e.toStatus] ? STATUS_META[e.toStatus].label : '—'}
                      </span>
                    </>
                  )}
                </div>
                {e.payload && (
                  <div className="history-timeline__payload">
                    {formatPayload(e.payload)}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function formatPayload(payload: Record<string, unknown>): string {
  return Object.entries(payload)
    .map(([k, v]) => {
      const labels: Record<string, string> = {
        reason: 'دلیل', note: 'یادداشت', versionNo: 'نسخهٔ طرح', escalatedTo: 'ارجاع به',
        kind: 'نوع اندازه‌گیری', value: 'مقدار', unit: 'واحد', comment: 'توضیح', deadlineUtc: 'مهلت',
      };
      const valueStr = typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(v) ? fmtJalali(v) : String(v);
      return `${labels[k] ?? k}: ${valueStr}`;
    })
    .join(' — ');
}
