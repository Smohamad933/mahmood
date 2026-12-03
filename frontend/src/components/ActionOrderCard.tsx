import {
  Archive, Ban, ChevronLeft, Clock3, Hammer, PackageCheck, PackageOpen,
  PenTool, Search, Stamp, Truck, Undo2, XCircle, AlertTriangle,
} from 'lucide-react';
import type { OrderPriority, OrderStatus } from '../lib/types';
import { STATUS_META } from '../lib/statuses';
import { useNow } from './ui';
import { faNum } from '../lib/fa';
import { fmtTime, fmtJalaliShort } from '../lib/jalali';

// =====================================================================
// کارت اقدام/صف کار — ویجت تیرهٔ لاجوردی مینا (لایهٔ v3):
// زبانهٔ پوشه‌مانند با برچسب وضعیت، آیکون‌خانه با رنگ تأکید زنده،
// شمارش معکوس درشت + نوار مهلت (سفارش‌های دارای ددلاین ۲۴ ساعته)،
// چیپ زمان زنده برای بقیه، و ردیف متادیتا (شماره سفارش، فوریت، ادامه).
// =====================================================================

type WidgetAccent = string;

const STATUS_WIDGET: Record<OrderStatus, { accent: WidgetAccent; Icon: React.ComponentType<{ size?: number | string }> }> = {
  AWAITING_WORKSHOP_REVIEW: { accent: '#6c9bf0', Icon: Search },
  WAITING_FOR_STORE_INFO: { accent: '#e9b45c', Icon: Clock3 },
  DESIGN_IN_PROGRESS: { accent: '#5bc8d8', Icon: PenTool },
  AWAITING_STORE_DESIGN_APPROVAL: { accent: '#5bc8d8', Icon: Stamp },
  DESIGN_REVISION_REQUESTED: { accent: '#e8796e', Icon: Undo2 },
  IN_PRODUCTION: { accent: '#e07a9a', Icon: Hammer },
  READY_TO_SHIP: { accent: '#57cba0', Icon: PackageCheck },
  SHIPPED: { accent: '#6c9bf0', Icon: Truck },
  RECEIVED: { accent: '#57cba0', Icon: PackageOpen },
  COMPLETED: { accent: '#8fa0bc', Icon: Archive },
  REJECTED: { accent: '#e0574c', Icon: XCircle },
  CANCELLED: { accent: '#8fa0bc', Icon: Ban },
};

const H24 = 24 * 3600_000;

export function ActionOrderCard({
  title,
  orderNumber,
  timeText,
  subLine,
  status,
  priority = 'NORMAL',
  ring,
  onClick,
  testId,
}: {
  title: string;
  orderNumber: string;
  timeText: string;
  subLine?: string;
  status: OrderStatus;
  priority?: OrderPriority;
  /** اگر داده شود ویجت، شمارش معکوس درشت ۲۴ ساعتهٔ مهلت را نشان می‌دهد */
  ring?: { sentAt: string; escalated?: boolean };
  onClick: () => void;
  testId?: string;
}) {
  const now = useNow(15000);
  const { accent, Icon } = STATUS_WIDGET[status];
  const meta = STATUS_META[status];

  // محاسبهٔ مهلت فقط برای سفارش‌های دارای ring
  let hoursLeft: number | null = null;
  let percent = 0;
  let over = false;
  let warn = false;
  let deadlineLabel = '';
  let deadlineDate = '';
  let barAria = '';
  if (ring) {
    const deadline = Date.parse(ring.sentAt) + H24;
    const remaining = Math.max(0, deadline - now.getTime());
    hoursLeft = Math.ceil(remaining / 3600_000);
    percent = Math.max(0, Math.min(1, remaining / H24));
    over = remaining <= 0 || !!ring.escalated;
    warn = !over && remaining < 6 * 3600_000;
    deadlineLabel = over ? 'مهلت گذشته' : `مهلت ${fmtTime(new Date(deadline))}`;
    deadlineDate = fmtJalaliShort(new Date(deadline));
    barAria = over ? 'مهلت تأیید گذشته است' : `مهلت باقی‌مانده: ${faNum(hoursLeft ?? 0)} ساعت`;
  }

  return (
    <button
      className="action-widget"
      style={{ '--w-accent': accent } as React.CSSProperties}
      onClick={onClick}
      data-testid={testId}
    >
      <span className="action-widget__tab">
        <span className="action-widget__tab-dot" />
        {meta.label}
      </span>

      <span className="action-widget__head">
        <span className="action-widget__icon"><Icon size={19} /></span>
        <span className="action-widget__titles">
          <span className="action-widget__title">{title}</span>
          {subLine && <span className="action-widget__sub">{subLine}</span>}
        </span>
        <span className="action-widget__dots" aria-hidden="true">•••</span>
      </span>

      {ring ? (
        <span className="action-widget__body">
          <span className="action-widget__big">
            <span className={`action-widget__big-num ${over ? 'action-widget__big-num--over' : ''}`}>
              {over ? '!' : faNum(hoursLeft ?? 0)}
            </span>
            <span className="action-widget__big-unit">{over ? 'نیاز به اقدام فوری' : 'ساعت تا مهلت'}</span>
            <span className="action-widget__big-side">
              <span className="action-widget__big-side-label">مهلت تأیید طرح</span>
              <span className="action-widget__big-side-value">{deadlineDate}</span>
            </span>
          </span>
          <span
            className="action-widget__bar"
            role="img"
            aria-label={barAria}
          >
            <span
              className={`action-widget__bar-fill ${over ? 'action-widget__bar-fill--over' : warn ? 'action-widget__bar-fill--warn' : ''}`}
              style={{ width: over ? '100%' : `${Math.max(4, percent * 100)}%` }}
            />
            <span className="action-widget__bar-label action-widget__bar-label--start">
              ارسال {fmtTime(ring.sentAt)}
            </span>
            <span className="action-widget__bar-label action-widget__bar-label--end">
              {deadlineLabel}
            </span>
          </span>
        </span>
      ) : (
        <span className="action-widget__body">
          <span className="action-widget__chip">{timeText}</span>
        </span>
      )}

      <span className="action-widget__foot">
        <span className="action-widget__num">{orderNumber}</span>
        {priority === 'URGENT' && (
          <span className="action-widget__urgent">
            <AlertTriangle size={11} />
            فوری
          </span>
        )}
        <ChevronLeft size={16} className="action-widget__chevron" />
      </span>
    </button>
  );
}
