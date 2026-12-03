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
  AWAITING_WORKSHOP_REVIEW: { label: 'منتظر بررسی کارگاه', solidBg: '#6c9bf0', fg: '#0f172a', bg: '#6c9bf0', line: '#6c9bf0', icon: 'Search' },
  WAITING_FOR_STORE_INFO: { label: 'منتظر اطلاعات تکمیلی مغازه', solidBg: '#e9b45c', fg: '#0f172a', bg: '#e9b45c', line: '#e9b45c', icon: 'MessageCircleQuestion' },
  DESIGN_IN_PROGRESS: { label: 'در حال طراحی', solidBg: '#45c4d8', fg: '#0f172a', bg: '#45c4d8', line: '#45c4d8', icon: 'PenTool' },
  AWAITING_STORE_DESIGN_APPROVAL: { label: 'منتظر تأیید طرح شعبه', solidBg: '#9d8df1', fg: '#0f172a', bg: '#9d8df1', line: '#9d8df1', icon: 'Stamp' },
  DESIGN_REVISION_REQUESTED: { label: 'طرح برای اصلاح برگشته', solidBg: '#e8796e', fg: '#0f172a', bg: '#e8796e', line: '#e8796e', icon: 'Undo2' },
  IN_PRODUCTION: { label: 'در حال ساخت', solidBg: '#e07a9a', fg: '#0f172a', bg: '#e07a9a', line: '#e07a9a', icon: 'Hammer' },
  READY_TO_SHIP: { label: 'آمادهٔ ارسال', solidBg: '#3ecf8e', fg: '#0f172a', bg: '#3ecf8e', line: '#3ecf8e', icon: 'PackageCheck' },
  SHIPPED: { label: 'ارسال‌شده', solidBg: '#4aa3f0', fg: '#0f172a', bg: '#4aa3f0', line: '#4aa3f0', icon: 'Truck' },
  RECEIVED: { label: 'دریافت‌شده توسط شعبه', solidBg: '#34d399', fg: '#0f172a', bg: '#34d399', line: '#34d399', icon: 'PackageOpen' },
  COMPLETED: { label: 'تکمیل و آرشیو', solidBg: '#94a3b8', fg: '#0f172a', bg: '#94a3b8', line: '#94a3b8', icon: 'Archive' },
  REJECTED: { label: 'ردشده', solidBg: '#e0574c', fg: '#0f172a', bg: '#e0574c', line: '#e0574c', icon: 'XCircle' },
  CANCELLED: { label: 'لغوشده', solidBg: '#8b96a9', fg: '#0f172a', bg: '#8b96a9', line: '#8b96a9', icon: 'Ban' },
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
