import {
  Archive, Ban, ChevronLeft, Clock3, Hammer, PackageCheck, PackageOpen,
  PenTool, Search, Stamp, Truck, Undo2, XCircle,
} from 'lucide-react';
import type { OrderPriority, OrderStatus } from '../lib/types';
import { CountdownRing, PriorityBadge, StatusBadge } from './ui';

// =====================================================================
// کارت اقدام/صف کار — مطابق مکاپ تأییدشده:
// کرم گرادیانی، عنوان بولد، «ORD-… — زمان»، پیل وضعیت و فوریت،
// حلقهٔ شمارش مهلت یا دایرهٔ آیکون ملایم، و فلش ادامه.
// =====================================================================

type CircleTone = 'gold' | 'blue' | 'green' | 'orange' | 'violet' | 'teal' | 'ink';

const STATUS_CIRCLE: Record<OrderStatus, { tone: CircleTone; Icon: React.ComponentType<{ size?: number | string }> }> = {
  AWAITING_WORKSHOP_REVIEW: { tone: 'blue', Icon: Search },
  WAITING_FOR_STORE_INFO: { tone: 'orange', Icon: Clock3 },
  DESIGN_IN_PROGRESS: { tone: 'violet', Icon: PenTool },
  AWAITING_STORE_DESIGN_APPROVAL: { tone: 'gold', Icon: Stamp },
  DESIGN_REVISION_REQUESTED: { tone: 'orange', Icon: Undo2 },
  IN_PRODUCTION: { tone: 'gold', Icon: Hammer },
  READY_TO_SHIP: { tone: 'teal', Icon: PackageCheck },
  SHIPPED: { tone: 'blue', Icon: Truck },
  RECEIVED: { tone: 'green', Icon: PackageOpen },
  COMPLETED: { tone: 'ink', Icon: Archive },
  REJECTED: { tone: 'ink', Icon: XCircle },
  CANCELLED: { tone: 'ink', Icon: Ban },
};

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
  /** اگر داده شود به‌جای دایرهٔ آیکون، حلقهٔ شمارش معکوس مهلت نمایش داده می‌شود */
  ring?: { sentAt: string; escalated?: boolean };
  onClick: () => void;
  testId?: string;
}) {
  const { tone, Icon } = STATUS_CIRCLE[status];

  return (
    <button className="need-card" onClick={onClick} data-testid={testId}>
      <span className="need-card__main">
        <span className="need-card__title">{title}</span>
        <span className="need-card__meta">
          <span className="need-card__meta-number">{orderNumber}</span>
          <span aria-hidden="true">—</span>
          <span>{timeText}</span>
        </span>
        {subLine && <span className="need-card__meta2">{subLine}</span>}
      </span>

      <span className="need-card__side">
        <span className="need-card__pills">
          <StatusBadge status={status} size="sm" />
          {priority === 'URGENT' && <PriorityBadge priority="URGENT" />}
        </span>
        {ring ? (
          <CountdownRing sentAt={ring.sentAt} escalated={ring.escalated} size={46} />
        ) : (
          <span className={`need-card__circle need-card__circle--${tone}`}>
            <Icon size={17} />
          </span>
        )}
        <ChevronLeft size={16} className="need-card__chevron" />
      </span>
    </button>
  );
}
