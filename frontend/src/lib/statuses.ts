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
  AWAITING_WORKSHOP_REVIEW: { label: 'منتظر بررسی کارگاه', solidBg: '#00529c', fg: '#00529c', bg: '#e4eef7', line: '#bcd6ec', icon: 'Search' },
  WAITING_FOR_STORE_INFO: { label: 'منتظر اطلاعات تکمیلی مغازه', solidBg: '#b9791b', fg: '#9a6212', bg: '#faf0da', line: '#ecd6a7', icon: 'MessageCircleQuestion' },
  DESIGN_IN_PROGRESS: { label: 'در حال طراحی', solidBg: '#2b9aac', fg: '#146473', bg: '#e3f2f4', line: '#bfe0e5', icon: 'PenTool' },
  AWAITING_STORE_DESIGN_APPROVAL: { label: 'منتظر تأیید طرح شعبه', solidBg: '#2f4d8a', fg: '#2f4d8a', bg: '#e6eaf4', line: '#c3cde6', icon: 'Stamp' },
  DESIGN_REVISION_REQUESTED: { label: 'طرح برای اصلاح برگشته', solidBg: '#c25e00', fg: '#a35207', bg: '#fdeee0', line: '#f1cfaf', icon: 'Undo2' },
  IN_PRODUCTION: { label: 'در حال ساخت', solidBg: '#8a5a2b', fg: '#7a4d24', bg: '#f6ebdd', line: '#e4c9a8', icon: 'Hammer' },
  READY_TO_SHIP: { label: 'آمادهٔ ارسال', solidBg: '#0e8273', fg: '#0e8273', bg: '#e0f1ee', line: '#b3dbd4', icon: 'PackageCheck' },
  SHIPPED: { label: 'ارسال‌شده', solidBg: '#3b82c4', fg: '#2a5f8f', bg: '#e5eef7', line: '#bed4e6', icon: 'Truck' },
  RECEIVED: { label: 'دریافت‌شده توسط شعبه', solidBg: '#2e9e52', fg: '#1e7d42', bg: '#e4f2e7', line: '#b9dcc1', icon: 'PackageOpen' },
  COMPLETED: { label: 'تکمیل و آرشیو', solidBg: '#1e3448', fg: '#1e3448', bg: '#e4e9ec', line: '#c5d0d6', icon: 'Archive' },
  REJECTED: { label: 'ردشده', solidBg: '#a82d25', fg: '#a82d25', bg: '#fae4e2', line: '#ecbcb8', icon: 'XCircle' },
  CANCELLED: { label: 'لغوشده', solidBg: '#6f6a61', fg: '#6b6257', bg: '#efece6', line: '#d6cfc2', icon: 'Ban' },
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
