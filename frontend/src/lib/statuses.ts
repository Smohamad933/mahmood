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
  AWAITING_WORKSHOP_REVIEW: { label: 'منتظر بررسی کارگاه', solidBg: '#3e6fc4', fg: '#3e6fc4', bg: '#e8eef9', line: '#c6d7f0', icon: 'Search' },
  WAITING_FOR_STORE_INFO: { label: 'منتظر اطلاعات تکمیلی مغازه', solidBg: '#c07a1c', fg: '#a16410', bg: '#faf0da', line: '#ecd6a7', icon: 'MessageCircleQuestion' },
  DESIGN_IN_PROGRESS: { label: 'در حال طراحی', solidBg: '#2e9eb5', fg: '#17606f', bg: '#e4f2f5', line: '#c3e2e8', icon: 'PenTool' },
  AWAITING_STORE_DESIGN_APPROVAL: { label: 'منتظر تأیید طرح شعبه', solidBg: '#4459a8', fg: '#3a4c93', bg: '#e9ecf7', line: '#c9d1ec', icon: 'Stamp' },
  DESIGN_REVISION_REQUESTED: { label: 'طرح برای اصلاح برگشته', solidBg: '#c25e00', fg: '#a35207', bg: '#fdeee0', line: '#f1cfaf', icon: 'Undo2' },
  IN_PRODUCTION: { label: 'در حال ساخت', solidBg: '#9c6a4e', fg: '#855539', bg: '#f4eae2', line: '#e4cec0', icon: 'Hammer' },
  READY_TO_SHIP: { label: 'آمادهٔ ارسال', solidBg: '#1f8a63', fg: '#1f8a63', bg: '#e3f2eb', line: '#b7ddcd', icon: 'PackageCheck' },
  SHIPPED: { label: 'ارسال‌شده', solidBg: '#2e77b0', fg: '#2e77b0', bg: '#e7f0f8', line: '#c2d9ee', icon: 'Truck' },
  RECEIVED: { label: 'دریافت‌شده توسط شعبه', solidBg: '#2e9e52', fg: '#1e7d42', bg: '#e4f2e7', line: '#b9dcc1', icon: 'PackageOpen' },
  COMPLETED: { label: 'تکمیل و آرشیو', solidBg: '#1b2440', fg: '#1b2440', bg: '#e5e8ef', line: '#c6ccd8', icon: 'Archive' },
  REJECTED: { label: 'ردشده', solidBg: '#c24239', fg: '#c24239', bg: '#fae7e5', line: '#ecc7c3', icon: 'XCircle' },
  CANCELLED: { label: 'لغوشده', solidBg: '#6f7480', fg: '#5d6270', bg: '#eceef1', line: '#d3d6dc', icon: 'Ban' },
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
