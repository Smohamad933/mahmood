// =====================================================================
// مدل دادهٔ فرانت‌اند — هم‌تراز با موجودیت‌های بخش ۱۴ سند معماری.
// کلید وضعیت‌ها ثابت و انگلیسی است؛ عنوان فارسی فقط در UI (بخش ۱۵.۴).
// =====================================================================

export type Role = 'STORE' | 'WORKSHOP';
export type RootRole = Role | 'ADMIN' | 'ROOT';
export type BranchKind = 'STORE' | 'WORKSHOP';
export type OrderType = 'CUSTOMER' | 'STORE';
export type OrderPriority = 'URGENT' | 'NORMAL';

export type OrderStatus =
  | 'AWAITING_WORKSHOP_REVIEW'
  | 'WAITING_FOR_STORE_INFO'
  | 'DESIGN_IN_PROGRESS'
  | 'AWAITING_STORE_DESIGN_APPROVAL'
  | 'DESIGN_REVISION_REQUESTED'
  | 'IN_PRODUCTION'
  | 'READY_TO_SHIP'
  | 'SHIPPED'
  | 'RECEIVED'
  | 'COMPLETED'
  | 'REJECTED'
  | 'CANCELLED';

export interface Branch {
  id: string;
  publicId: string;
  name: string;
  kind: BranchKind;
  code: string;
  address?: string;
}

export interface DemoUser {
  id: string;
  publicId: string;
  name: string;
  phone: string;
  role: Role | 'ADMIN' | 'ROOT';
  branchId: string;
  isBranchManager?: boolean;
  isAdmin?: boolean;
  jobTitle: string;
  /** رنگ آواتار */
  hue: number;
  /** نام کاربری برای ورود (به‌جای شمارهٔ موبایل) */
  username?: string;
  /** هش SHA-256 رمز عبور — هرگز متن خام ذخیره نمی‌شود */
  passwordHash?: string;
  /** عکس پروفایل اختیاری (dataURL) */
  avatarUrl?: string;
  /** آیا کاربر قبلاً وارد شده است (برای راهنمای اولین ورود) */
  everLoggedIn?: boolean;
}

export interface CustomerInfo {
  id: string;
  name: string;
  phone: string;
}

export interface ProductSpec {
  title: string;
  /** نوع محصول: انگشتر، گردن‌آویز، گوشواره، دستبند، ساعت میناکاری، ست کامل، پلاک و… */
  productType?: string;
  description?: string;
  karat?: string;
  sizeNote?: string;
  stoneNote?: string;
}

export type MessageKind = 'TEXT' | 'VOICE' | 'IMAGE' | 'FILE' | 'SYSTEM';

export interface ChatMessage {
  id: string;
  publicId: string;
  authorId: string;
  kind: MessageKind;
  body?: string;
  audioUrl?: string;
  durationSeconds?: number;
  imageUrl?: string;
  fileName?: string;
  fileSize?: number;
  ticketId?: string;
  relatedStatus?: OrderStatus;
  createdAt: string;
}

export interface DesignApproval {
  id: string;
  action: 'APPROVED' | 'REVISION_REQUESTED';
  comment?: string;
  byId: string;
  at: string;
}

export interface DesignVersion {
  id: string;
  publicId: string;
  versionNo: number;
  note?: string;
  imageUrl?: string;
  submittedById: string;
  submittedAt: string;
  approvals: DesignApproval[];
}

export interface Measurement {
  id: string;
  publicId: string;
  kind: 'INITIAL' | 'FINAL';
  value: number;
  unit: string;
  note?: string;
  byId: string;
  at: string;
}

export interface OrderEvent {
  id: string;
  publicId: string;
  key: string;
  fromStatus?: OrderStatus;
  toStatus?: OrderStatus;
  payload?: Record<string, unknown>;
  actorId?: string | null;
  at: string;
}

export interface Ticket {
  id: string;
  publicId: string;
  subject: string;
  /** توضیحات تیکت (متن پیگیری) */
  description?: string;
  /** ویس ضبط‌شده روی تیکت */
  voice?: { audioUrl: string; durationSeconds: number };
  assigneeSide: Role;
  relatedStatus?: OrderStatus;
  status: 'OPEN' | 'ANSWERED' | 'CLOSED';
  byId: string;
  createdAt: string;
}

export interface Order {
  id: string;
  publicId: string;
  orderNumber: string;
  type: OrderType;
  priority: OrderPriority;
  status: OrderStatus;
  title: string;
  description?: string;
  purpose?: string;
  customer?: CustomerInfo;
  /** عکس طرح پیشنهادی مشتری/شعبه هنگام ثبت سفارش (دمو: dataURL یا مسیر عمومی) */
  proposedImage?: string;
  /** ویس توضیحات ثبت‌شده روی سفارش */
  proposedVoice?: { audioUrl: string; durationSeconds: number };
  originBranchId: string;
  workshopId: string;
  createdById: string;
  createdAt: string;
  updatedAt: string;
  dueDate?: string;
  product: ProductSpec;
  measurements: Measurement[];
  messages: ChatMessage[];
  tickets: Ticket[];
  events: OrderEvent[];
  designs: DesignVersion[];
  shippedAt?: string;
  receivedAt?: string;
  completedAt?: string;
  archivedAt?: string;
  rejectReason?: string;
  cancelReason?: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  orderPublicId?: string;
  orderNumber?: string;
  eventKey: string;
  title: string;
  body?: string;
  createdAt: string;
  read: boolean;
}

export interface AppState {
  seedVersion: number;
  branches: Branch[];
  users: DemoUser[];
  orders: Order[];
  notifications: AppNotification[];
  currentUserId: string | null;
}
