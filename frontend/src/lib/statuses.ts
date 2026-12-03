import type { OrderStatus } from './types';

// =====================================================================
// وضعیت‌ها — کلید ثابت انگلیسی (بخش ۷)، عنوان و رنگ فقط برای نمایش.
// =====================================================================

export interface StatusMeta {
  label: string;
  /** رنگ متن */
  fg: string;
  /** رنگ توپُر نشان (سبک رفرنس rushl) */
  solidBg: string;
  /** رنگ پس‌زمینهٔ پیل */
  bg: string;
  /** رنگ خط */
  line: string;
  /** آیکون lucide */
  icon: string;
}

export const STATUS_META: Record<OrderStatus, StatusMeta> = {
  AWAITING_WORKSHOP_REVIEW: { label: 'منتظر بررسی کارگاه', solidBg: '#3b6bc4', fg: '#3b6bc4', bg: '#e8eef9', line: '#c6d7f0', icon: 'Search' },
  WAITING_FOR_STORE_INFO: { label: 'منتظر اطلاعات تکمیلی مغازه', solidBg: '#a16207', fg: '#a16207', bg: '#fdf3d9', line: '#ecd6a7', icon: 'MessageCircleQuestion' },
  DESIGN_IN_PROGRESS: { label: 'در حال طراحی', solidBg: '#0e7490', fg: '#0e7490', bg: '#e0f2f7', line: '#bfe3ec', icon: 'PenTool' },
  AWAITING_STORE_DESIGN_APPROVAL: { label: 'منتظر تأیید طرح شعبه', solidBg: '#6d5bd0', fg: '#6d5bd0', bg: '#ecebf9', line: '#d4d0f0', icon: 'Stamp' },
  DESIGN_REVISION_REQUESTED: { label: 'طرح برای اصلاح برگشته', solidBg: '#c2410c', fg: '#c2410c', bg: '#fdeee0', line: '#f1cfaf', icon: 'Undo2' },
  IN_PRODUCTION: { label: 'در حال ساخت', solidBg: '#be4a72', fg: '#be4a72', bg: '#f9e7ee', line: '#f0c9d9', icon: 'Hammer' },
  READY_TO_SHIP: { label: 'آمادهٔ ارسال', solidBg: '#157a53', fg: '#157a53', bg: '#e2f4eb', line: '#bce4d2', icon: 'PackageCheck' },
  SHIPPED: { label: 'ارسال‌شده', solidBg: '#2f6fc0', fg: '#2f6fc0', bg: '#e7eff9', line: '#c5d8ef', icon: 'Truck' },
  RECEIVED: { label: 'دریافت‌شده توسط شعبه', solidBg: '#15803d', fg: '#15803d', bg: '#e4f2e7', line: '#b9dcc1', icon: 'PackageOpen' },
  COMPLETED: { label: 'تکمیل و آرشیو', solidBg: '#475569', fg: '#475569', bg: '#eef1f5', line: '#d3dae2', icon: 'Archive' },
  REJECTED: { label: 'ردشده', solidBg: '#c0392f', fg: '#c0392f', bg: '#fdeae8', line: '#f2c5c0', icon: 'XCircle' },
  CANCELLED: { label: 'لغوشده', solidBg: '#64748b', fg: '#64748b', bg: '#eef1f4', line: '#d5dae1', icon: 'Ban' },
};

/** مراحل گردش کار برای نمایش گام‌به‌گام (بخش ۶ سند) */
export interface WorkflowStep {
  key: string;
  label: string;
  desc?: string;
}

export const WORKFLOW_STEPS: WorkflowStep[] = [
  { key: 'CREATED', label: 'ثبت سفارش', desc: 'توسط شعبهٔ مغازه' },
  { key: 'WORKSHOP_REVIEW', label: 'بررسی و پذیرش', desc: 'توسط کارگاه' },
  { key: 'DESIGN', label: 'طراحی', desc: 'توسط کارگاه' },
  { key: 'DESIGN_APPROVAL', label: 'تأیید طرح', desc: 'توسط شعبهٔ ثبت‌کننده' },
  { key: 'PRODUCTION', label: 'ساخت', desc: 'پس از تأیید طرح' },
  { key: 'READY', label: 'آمادهٔ ارسال' },
  { key: 'SHIPPED', label: 'ارسال', desc: 'به شعبهٔ ثبت‌کننده' },
  { key: 'RECEIVED', label: 'تأیید دریافت' },
  { key: 'COMPLETED', label: 'تکمیل و آرشیو' },
];

/** نگاشت وضعیت به شمارهٔ گام گردش کار */
export const STATUS_STEP: Record<OrderStatus, number> = {
  AWAITING_WORKSHOP_REVIEW: 1,
  WAITING_FOR_STORE_INFO: 1,
  DESIGN_IN_PROGRESS: 2,
  AWAITING_STORE_DESIGN_APPROVAL: 3,
  DESIGN_REVISION_REQUESTED: 3,
  IN_PRODUCTION: 4,
  READY_TO_SHIP: 5,
  SHIPPED: 6,
  RECEIVED: 7,
  COMPLETED: 8,
  REJECTED: -1,
  CANCELLED: -1,
};

export const TYPE_LABEL: Record<string, string> = {
  CUSTOMER: 'سفارش مشتری',
  STORE: 'سفارش مغازه',
};

export const PRIORITY_LABEL: Record<string, string> = {
  URGENT: 'فوری',
  NORMAL: 'غیرفوری',
};

export const EVENT_LABEL: Record<string, string> = {
  ORDER_CREATED: 'سفارش ثبت شد',
  WORKSHOP_ACCEPTED: 'کارگاه سفارش را پذیرفت',
  STORE_INFO_REQUESTED: 'درخواست اطلاعات تکمیلی از مغازه',
  STORE_INFO_PROVIDED: 'اطلاعات تکمیلی توسط مغازه ثبت شد',
  ORDER_REJECTED: 'سفارش توسط کارگاه رد شد',
  ORDER_CANCELLED: 'سفارش لغو شد',
  DESIGN_SUBMITTED: 'طرح برای تأیید ارسال شد',
  DESIGN_APPROVED: 'طرح تأیید شد',
  DESIGN_REVISION_REQUESTED: 'درخواست اصلاح طرح ثبت شد',
  DESIGN_APPROVAL_ESCALATED: 'تأیید معوق به مدیر ارجاع شد',
  PRODUCTION_STARTED: 'ساخت آغاز شد',
  READY_TO_SHIP: 'محصول آمادهٔ ارسال شد',
  SHIPPED: 'سفارش ارسال شد',
  RECEIPT_CONFIRMED: 'دریافت در شعبه تأیید شد',
  ORDER_COMPLETED: 'سفارش تکمیل و آرشیو شد',
  MEASUREMENT_RECORDED: 'اندازه‌گیری وزن ثبت شد',
  CUSTOMER_IMAGE_REQUEST: 'درخواست تصویر مشتری ثبت شد',
};
