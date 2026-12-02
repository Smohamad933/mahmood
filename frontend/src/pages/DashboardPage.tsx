import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertTriangle, Archive, ChevronLeft, Clock3, Flame, Gem, Hammer,
  Inbox, PackageCheck, PenTool, ShieldCheck, Sparkles, Stamp,
} from 'lucide-react';
import type { Order } from '../lib/types';
import { queueSort, useStore, visibleOrders, branchById, userById } from '../lib/store';
import { Avatar, CountdownRing, EmptyState, PriorityBadge, StatusBadge } from '../components/ui';
import { faNum, faWeight } from '../lib/fa';
import { fmtClock, fmtJalali, greeting, relTime } from '../lib/jalali';
import { EVENT_LABEL, STATUS_META } from '../lib/statuses';

// =====================================================================
// داشبورد — خلاصهٔ کار روزانه برای هر نقش (بخش ۱۶.۷: dashboard-page)
// =====================================================================

/** شمارندهٔ متحرک ساده */
function AnimatedNumber({ value }: { value: number }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    if (display === value) return;
    const diff = value - display;
    const step = Math.max(1, Math.round(Math.abs(diff) / 12));
    const t = window.setTimeout(() => {
      setDisplay((d) => d + Math.sign(diff) * Math.min(step, Math.abs(diff)));
    }, 24);
    return () => window.clearTimeout(t);
  }, [display, value]);
  return <span data-testid="animated-counter">{faNum(display)}</span>;
}

/** مهلت تأیید طرح سفارش (آخرین نسخه) */
function designDeadline(order: Order): string | null {
  const latest = [...order.designs].sort((a, b) => b.versionNo - a.versionNo)[0];
  return latest ? latest.submittedAt : null;
}

export function DashboardPage() {
  const { state, currentUser } = useStore();
  const navigate = useNavigate();

  const all = useMemo(() => visibleOrders(state, currentUser), [state, currentUser]);
  const active = useMemo(
    () => all.filter((o) => !['COMPLETED', 'REJECTED', 'CANCELLED'].includes(o.status)),
    [all],
  );
  const queue = useMemo(() => queueSort(active), [active]);

  const urgentCount = active.filter((o) => o.priority === 'URGENT').length;
  const designApproval = useMemo(
    () => active.filter((o) => o.status === 'AWAITING_STORE_DESIGN_APPROVAL'),
    [active],
  );
  const inProduction = active.filter((o) => o.status === 'IN_PRODUCTION').length;

  // قدیمی‌ترین انتظار تأیید طراحی — ویجت تیرهٔ تمرکز
  const oldestPending = useMemo(() => {
    let found: { order: Order; submittedAt: string; overdue: boolean } | null = null;
    for (const o of designApproval) {
      const latest = [...o.designs].sort((a, b) => b.versionNo - a.versionNo)[0];
      if (!latest) continue;
      const overdue = Date.parse(latest.submittedAt) + 24 * 3600_000 < Date.now();
      if (!found || Date.parse(latest.submittedAt) < Date.parse(found.submittedAt)) {
        found = { order: o, submittedAt: latest.submittedAt, overdue };
      }
    }
    return found;
  }, [designApproval]);
  const completedThisMonth = all.filter((o) => o.status === 'COMPLETED' && o.completedAt).length;

  const myActions = useMemo(() => {
    if (!currentUser) return [];
    const items: { order: Order; kind: string; title: string; sub: string; tone: 'danger' | 'gold' | 'info' }[] = [];
    const isWorkshop = currentUser.role === 'WORKSHOP';

    for (const o of queue) {
      if (isWorkshop) {
        if (o.status === 'AWAITING_WORKSHOP_REVIEW') {
          items.push({ order: o, kind: 'review', title: 'بررسی و پذیرش سفارش', sub: `${o.orderNumber} — ${branchById(state, o.originBranchId)?.name}`, tone: 'info' });
        } else if (o.status === 'DESIGN_REVISION_REQUESTED') {
          items.push({ order: o, kind: 'revision', title: 'اصلاح طرح و ارسال نسخهٔ جدید', sub: `${o.orderNumber} — بازخورد شعبه ثبت شده است`, tone: 'gold' });
        } else if (o.status === 'DESIGN_IN_PROGRESS') {
          items.push({ order: o, kind: 'design', title: 'ارسال طرح برای تأیید شعبه', sub: `${o.orderNumber} — در حال طراحی`, tone: 'gold' });
        } else if (o.status === 'READY_TO_SHIP') {
          items.push({ order: o, kind: 'ship', title: 'ثبت ارسال به شعبه', sub: `${o.orderNumber} — محصول آماده است`, tone: 'info' });
        }
      } else {
        if (o.status === 'AWAITING_STORE_DESIGN_APPROVAL') {
          const sentAt = designDeadline(o);
          const overdue = sentAt ? Date.parse(sentAt) + 24 * 3600_000 < Date.now() : false;
          items.push({
            order: o, kind: 'approval',
            title: overdue ? 'تأیید معوق — ارجاع‌شده به مدیر شعبه' : 'بررسی و تأیید طرح',
            sub: `${o.orderNumber} — مهلت ۲۴ ساعت از زمان ارسال طرح`,
            tone: overdue ? 'danger' : 'gold',
          });
        } else if (o.status === 'SHIPPED') {
          items.push({ order: o, kind: 'receipt', title: 'تأیید دریافت سفارش', sub: `${o.orderNumber} — از کارگاه ارسال شده است`, tone: 'info' });
        } else if (o.status === 'RECEIVED') {
          items.push({ order: o, kind: 'complete', title: 'تکمیل و آرشیو سفارش', sub: `${o.orderNumber} — دریافت تأیید شده است`, tone: 'gold' });
        } else if (o.status === 'WAITING_FOR_STORE_INFO') {
          items.push({ order: o, kind: 'info', title: 'ارسال اطلاعات تکمیلی به کارگاه', sub: `${o.orderNumber} — کارگاه منتظر است`, tone: 'info' });
        }
      }
      if (items.length >= 6) break;
    }
    return items;
  }, [queue, currentUser, state]);

  // نمودار هفتگی: سفارش‌های ثبت‌شده در ۷ روز اخیر
  const weekly = useMemo(() => {
    const days: { label: string; count: number; isToday: boolean }[] = [];
    for (let i = 6; i >= 0; i--) {
      const dayStart = new Date();
      dayStart.setHours(0, 0, 0, 0);
      dayStart.setDate(dayStart.getDate() - i);
      const dayEnd = new Date(dayStart.getTime() + 86400_000);
      const count = all.filter((o) => {
        const t = Date.parse(o.createdAt);
        return t >= dayStart.getTime() && t < dayEnd.getTime();
      }).length;
      days.push({
        label: new Intl.DateTimeFormat('fa-IR-u-ca-persian', { weekday: 'short' }).format(dayStart),
        count,
        isToday: i === 0,
      });
    }
    return days;
  }, [all]);
  const maxWeekly = Math.max(1, ...weekly.map((d) => d.count));

  // آخرین رویدادهای همهٔ سفارش‌های قابل مشاهده
  const recentEvents = useMemo(() => {
    const items = all.flatMap((o) =>
      o.events.map((e) => ({ o, e })));
    return items.sort((a, b) => Date.parse(b.e.at) - Date.parse(a.e.at)).slice(0, 7);
  }, [all]);

  if (!currentUser) return null;

  const totalInitial = active.reduce((acc, o) => {
    const m = o.measurements.find((x) => x.kind === 'INITIAL');
    return acc + (m?.value ?? 0);
  }, 0);

  return (
    <div className="dashboard-page">
      <div className="dashboard-greeting">
        <h1 className="dashboard-greeting__hello">
          {greeting()}، <strong>{currentUser.name.split(' ')[0]} جان</strong>
        </h1>
        <div className="dashboard-greeting__date">
          <Sparkles size={14} />
          امروز {fmtJalali(new Date())} — {faNum(active.length)} سفارش فعال در مجموعه
          {urgentCount > 0 && <span className="chip chip--danger"><Flame size={12} /> {faNum(urgentCount)} فوری</span>}
        </div>
      </div>

      {/* کارت‌های آماری */}
      <div className="dashboard-summary">
        <motion.div className="stat-card stat-card--featured" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} data-testid="stat-active">
          <div className="stat-card__label">سفارش‌های فعال</div>
          <div className="stat-card__value"><AnimatedNumber value={active.length} /></div>
          <div className="stat-card__meta">از {faNum(all.length)} پروندهٔ قابل مشاهدهٔ شما</div>
          <Link to="/orders" className="stat-card__arrow" aria-label="مشاهدهٔ سفارش‌ها">
            <ChevronLeft size={16} />
          </Link>
        </motion.div>

        <motion.div className="stat-card" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} data-testid="stat-urgent">
          <div className="stat-card__label">فوری</div>
          <div className="stat-card__value">{faNum(urgentCount)}</div>
          <div className="stat-card__meta">در بالای صف کار قرار دارند</div>
          <span className="stat-card__icon stat-card__icon--outline"><Flame size={17} /></span>
        </motion.div>

        <motion.div className="stat-card" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} data-testid="stat-approval">
          <div className="stat-card__label">در انتظار تأیید طرح</div>
          <div className="stat-card__value">{faNum(designApproval.length)}</div>
          <div className="stat-card__meta">مهلت هر مورد ۲۴ ساعت پس از ارسال است</div>
          <span className="stat-card__icon stat-card__icon--outline"><PenTool size={17} /></span>
        </motion.div>

        <motion.div className="stat-card" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} data-testid="stat-production">
          <div className="stat-card__label">در حال ساخت</div>
          <div className="stat-card__value">{faNum(inProduction)}</div>
          <div className="stat-card__meta">وزن برنامه‌ریزی‌شده: {faWeight(totalInitial)}</div>
          <span className="stat-card__icon stat-card__icon--outline"><Hammer size={17} /></span>
        </motion.div>

        <motion.div className="stat-card" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} data-testid="stat-completed">
          <div className="stat-card__label">تکمیل و آرشیو</div>
          <div className="stat-card__value">{faNum(completedThisMonth)}</div>
          <div className="stat-card__meta">سابقهٔ کامل باقی می‌ماند</div>
          <span className="stat-card__icon stat-card__icon--outline"><Archive size={17} /></span>
        </motion.div>
      </div>

      <div className="dashboard-grid">
        <div className="stack">
          {/* اقدام‌های لازم */}
          <div className="card" data-testid="dashboard-alerts">
            <div className="card__header">
              <Inbox size={16} style={{ color: 'var(--gold-strong)' }} />
              <span className="card__title">نیازمند اقدام شما</span>
              <span className="card__spacer" />
              <span className="card__hint">به ترتیب صف کار</span>
            </div>
            <div className="card__body card__body--flush" style={{ padding: 14 }}>
              {myActions.length === 0 ? (
                <EmptyState icon={PackageCheck} title="همه‌چیز مرتب است" text="فعلاً موردی برای اقدام شما نیست. سفارش‌های فعال را از صف کار پیگیری کنید." />
              ) : (
                <div className="action-list">
                  {myActions.map(({ order, title, sub, tone }) => {
                    const sentAt = designDeadline(order);
                    const escalated = order.status === 'AWAITING_STORE_DESIGN_APPROVAL'
                      && sentAt !== null && Date.parse(sentAt) + 24 * 3600_000 < Date.now();
                    return (
                      <button
                        key={order.publicId + title}
                        className="action-card"
                        onClick={() => navigate(`/orders/${order.publicId}`)}
                        data-testid={`dashboard-action-${order.publicId}`}
                      >
                        {order.status === 'AWAITING_STORE_DESIGN_APPROVAL' && sentAt ? (
                          <CountdownRing sentAt={sentAt} escalated={escalated} />
                        ) : (
                          <span
                            className={`action-card__icon action-card__icon--${tone}`}
                          >
                            {tone === 'danger' ? <AlertTriangle size={18} /> : tone === 'gold' ? <Stamp size={18} /> : <Clock3 size={18} />}
                          </span>
                        )}
                        <span style={{ flex: 1, minWidth: 0 }}>
                          <span className="action-card__title">{title}</span>
                          <span className="action-card__sub" style={{ display: 'block' }}>{sub}</span>
                        </span>
                        <span className="action-card__side">
                          {order.priority === 'URGENT' && <PriorityBadge priority="URGENT" />}
                          <StatusBadge status={order.status} size="sm" />
                          <ChevronLeft size={15} />
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* صف کار */}
          <div className="card" data-testid="dashboard-order-list">
            <div className="card__header">
              <Gem size={16} style={{ color: 'var(--gold-strong)' }} />
              <span className="card__title">صف کار</span>
              <span className="card__spacer" />
              <Link to="/orders" className="btn btn--ghost btn--sm">
                مشاهدهٔ همه
                <ChevronLeft size={13} />
              </Link>
            </div>
            <div className="card__body card__body--flush" style={{ padding: 14 }}>
              {queue.length === 0 ? (
                <EmptyState icon={PackageCheck} title="صف کار خالی است" text="سفارش جدیدی برای پیگیری وجود ندارد." />
              ) : (
                <div className="stack--tight stack">
                  {queue.slice(0, 6).map((o) => {
                    const branch = branchById(state, o.originBranchId);
                    const product = o.product?.title;
                    return (
                      <button
                        key={o.publicId}
                        className={`order-card ${o.priority === 'URGENT' ? 'order-card--urgent' : ''}`}
                        onClick={() => navigate(`/orders/${o.publicId}`)}
                        data-testid={`dashboard-order-${o.publicId}`}
                      >
                        <div className="order-card__main">
                          <div className="order-card__top">
                            <span className="order-card__number">{o.orderNumber}</span>
                            <PriorityBadge priority={o.priority} />
                            <StatusBadge status={o.status} size="sm" />
                            {o.product?.productType && <span className="chip chip--gold">{o.product.productType}</span>}
                          </div>
                          <div className="order-card__title">{o.title}</div>
                          <div className="order-card__meta">
                            <span className="order-card__meta-item">{branch?.name}</span>
                            <span className="order-card__meta-item">{product}</span>
                            {o.customer && <span className="order-card__meta-item">مشتری: {o.customer.name}</span>}
                            <span className="order-card__meta-item">به‌روزرسانی {relTime(o.updatedAt)}</span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="stack">
          {/* ویجت تیرهٔ تمرکز: قدیمی‌ترین انتظار تأیید */}
          {oldestPending && (
            <div className="dark-widget" data-testid="focus-widget">
              <div className="dark-widget__header">
                <span className={`dark-widget__dot ${oldestPending.overdue ? 'dark-widget__dot--red' : 'dark-widget__dot--green'}`} />
                <span className="dark-widget__title">
                  {oldestPending.overdue ? 'انتظار معوق — ارجاع به مدیر' : 'قدیمی‌ترین انتظار تأیید'}
                </span>
                <span className="dark-widget__badge">{oldestPending.order.orderNumber}</span>
              </div>
              <div className={`dark-widget__value ${oldestPending.overdue ? 'dark-widget__value--over' : ''}`}>
                {fmtClock(Date.now() - Date.parse(oldestPending.submittedAt))}
              </div>
              <div className="dark-widget__sub">در انتظار تصمیم شعبهٔ {branchById(state, oldestPending.order.originBranchId)?.name}</div>
              <button className="dark-widget__cta" onClick={() => navigate(`/orders/${oldestPending.order.publicId}`)}>
                بررسی همین حالا
                <ChevronLeft size={14} />
              </button>
            </div>
          )}

          {/* نمودار هفتگی */}
          <div className="card">
            <div className="card__header">
              <Sparkles size={16} style={{ color: 'var(--gold-strong)' }} />
              <span className="card__title">ثبت سفارش در ۷ روز اخیر</span>
            </div>
            <div className="card__body">
              <div className="weekly-chart" data-testid="weekly-chart">
                {weekly.map((d) => (
                  <div key={d.label + String(d.isToday)} className="weekly-chart__col">
                    <span className="weekly-chart__num">{faNum(d.count)}</span>
                    <span
                      className={`weekly-chart__bar ${d.isToday ? 'weekly-chart__bar--today' : ''}`}
                      style={{ height: `${(d.count / maxWeekly) * 100}%` }}
                    />
                    <span className="weekly-chart__day">{d.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* آخرین رویدادها */}
          <div className="card">
            <div className="card__header">
              <Clock3 size={16} style={{ color: 'var(--gold-strong)' }} />
              <span className="card__title">آخرین رویدادها</span>
            </div>
            <div className="card__body card__body--flush" style={{ padding: 14 }}>
              {recentEvents.length === 0 ? (
                <EmptyState icon={Archive} title="رویدادی ثبت نشده است" />
              ) : (
                <div className="stack stack--tight">
                  {recentEvents.map(({ o, e }) => {
                    const actor = userById(state, e.actorId ?? undefined);
                    return (
                      <button
                        key={o.publicId + e.id}
                        className="activity-row"
                        onClick={() => navigate(`/orders/${o.publicId}`)}
                        data-testid={`activity-${e.id}`}
                      >
                        {actor ? <Avatar user={actor} size="sm" /> : (
                          <span className="activity-row__system"><Clock3 size={13} /></span>
                        )}
                        <span className="activity-row__text">
                          <span className="activity-row__title">{EVENT_LABEL[e.key] ?? e.key}</span>
                          <span className="activity-row__sub">{o.orderNumber} — {actor ? actor.name : 'سامانه'}</span>
                        </span>
                        <span className="activity-row__time">{relTime(e.at)}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {currentUser.isBranchManager && (
            <div className="card" style={{ background: 'linear-gradient(140deg, #fdf8ec, #fff)' }}>
              <div className="card__body" style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                <span className="stat-card__icon stat-card__icon--gold"><ShieldCheck size={18} /></span>
                <div style={{ fontSize: 12.5, color: 'var(--ink-2)', lineHeight: 2 }}>
                  شما <strong>مدیر شعبه</strong> هستید. تأییدهای معوق پس از ۲۴ ساعت به شما ارجاع می‌شود و
                  تأیید خودکار هیچ‌گاه انجام نمی‌شود.
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
