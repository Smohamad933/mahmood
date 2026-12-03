import {
  Archive02Icon as Archive,
  Tick01Icon as Check,
  ClipboardIcon as ClipboardCheck,
  FileAddIcon as FilePlus2,
  LegalHammerIcon as Hammer,
  PackageDeliveredIcon as PackageCheck,
  PackageOpenIcon as PackageOpen,
  Edit01Icon as PenTool,
  StampIcon as Stamp,
  DeliveryTruck01Icon as Truck,
  Cancel01Icon as X,
} from 'hugeicons-react';
import type { Order } from '../lib/types';
import { WORKFLOW_STEPS, STATUS_STEP } from '../lib/statuses';
import { faDigits } from '../lib/fa';

// =====================================================================
// تایم‌لاین افقی گردش کار سفارش (بخش ۶ سند) — سبک milestones در رفرنس PMO
// =====================================================================

const STEP_ICONS = [
  FilePlus2, ClipboardCheck, PenTool, Stamp, Hammer,
  PackageCheck, Truck, PackageOpen, Archive,
];

export function WorkflowStepper({ order }: { order: Order }) {
  if (order.status === 'REJECTED' || order.status === 'CANCELLED') {
    const reason = order.status === 'REJECTED' ? order.rejectReason : order.cancelReason;
    return (
      <div className="workflow-terminal workflow-terminal--rejected" style={order.status === 'CANCELLED' ? { background: '#efece6', color: '#6b6257', borderColor: '#d6cfc2' } : undefined}>
        <X size={18} />
        <span>
          {order.status === 'REJECTED' ? 'این سفارش توسط کارگاه رد شده است' : 'این سفارش لغو شده است'}
          {reason && <span style={{ fontWeight: 600 }}> — {reason}</span>}
        </span>
      </div>
    );
  }

  const currentIndex = STATUS_STEP[order.status];

  return (
    <div className="workflow-stepper" data-testid="workflow-stepper" role="list">
      {WORKFLOW_STEPS.map((step, i) => {
        const done = i < currentIndex;
        const current = i === currentIndex;
        const Icon = STEP_ICONS[i] ?? ClipboardCheck;
        return (
          <div
            key={step.key}
            className={`workflow-step ${done ? 'workflow-step--done' : ''} ${current ? 'workflow-step--current' : ''}`}
            role="listitem"
            aria-current={current ? 'step' : undefined}
          >
            {i > 0 && <span className="workflow-step__line" />}
            <span className="workflow-step__dot">
              {done ? <Check size={15} /> : current ? <Icon size={15} /> : <Icon size={14} />}
            </span>
            <span className="workflow-step__label">{step.label}</span>
            {current && <span className="workflow-step__index">{faDigits(String(i + 1))}</span>}
            {step.desc && <span className="workflow-step__desc">{step.desc}</span>}
          </div>
        );
      })}
    </div>
  );
}
