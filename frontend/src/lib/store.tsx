import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type {
  AppNotification, AppState, DemoUser, Order, OrderEvent, OrderStatus,
} from './types';
import { SEED_VERSION, buildInitialState } from './mockData';
import { normalizePhone } from './fa';
import { toast } from './toast';

// =====================================================================
// وضعیت اپلیکیشن — در نسخهٔ نمایشی با localStorage پایدار می‌شود.
// در پیاده‌سازی کامل این لایه جای خود را به فراخوانی API (بخش ۱۷ سند) می‌دهد.
// =====================================================================

const STORAGE_KEY = 'minakari-state-v1';

function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppState;
      if (parsed.seedVersion === SEED_VERSION && Array.isArray(parsed.orders)) {
        return parsed;
      }
    }
  } catch {
    // دادهٔ خراب → بازتولید
  }
  return buildInitialState();
}

let eventId = 0;
let notifId = 0;

function mkEvent(
  key: string, actorId: string | null, fromStatus?: OrderStatus,
  toStatus?: OrderStatus, payload?: Record<string, unknown>,
): OrderEvent {
  eventId += 1;
  return {
    id: `ev${Date.now()}-${eventId}`,
    publicId: `01JEV${String(Date.now())}${String(eventId).padStart(4, '0')}`.slice(0, 26),
    key, actorId, fromStatus, toStatus, payload, at: new Date().toISOString(),
  };
}

function patchOrder(state: AppState, publicId: string, patch: (o: Order) => Order): AppState {
  return {
    ...state,
    orders: state.orders.map((o) =>
      o.publicId === publicId
        ? { ...patch(o), updatedAt: new Date().toISOString() }
        : o),
  };
}

export interface CreateOrderInput {
  type: 'CUSTOMER' | 'STORE';
  priority: 'URGENT' | 'NORMAL';
  title: string;
  description?: string;
  purpose?: string;
  customerName?: string;
  customerPhone?: string;
  productTitle: string;
  productType?: string;
  productDescription?: string;
  karat?: string;
  sizeNote?: string;
  initialWeight?: number;
  dueDate?: string;
  /** عکس طرح پیشنهادی (دمو: dataURL یا مسیر عمومی) */
  proposedImage?: string;
  /** ویس توضیحات ضبط‌شده روی سفارش */
  proposedVoice?: { audioUrl: string; durationSeconds: number };
}

export interface StoreActions {
  login: (userId: string) => void;
  logout: () => void;
  /** به‌روزرسانی حساب کاربری جاری: نام کاربری، هش رمز یا عکس پروفایل */
  updateAccount: (userId: string, patch: { username?: string; passwordHash?: string; avatarUrl?: string | null }) => void;
  /** حذف کامل دادهٔ نمونه برای شروع واقعی — کاربران واقعی و اپراتور حفظ می‌شوند */
  clearDemoData: () => void;
  /** ساخت حساب کاربری جدید (توسط مدیر) — هش رمز پیش‌محاسبه‌شده دریافت می‌کند */
  createAccount: (input: { name: string; username: string; passwordHash: string; role: 'ADMIN' | 'STORE' | 'WORKSHOP'; branchId: string; phone?: string; jobTitle?: string }) => DemoUser;
  resetDemo: () => void;
  createOrder: (input: CreateOrderInput) => Order;
  acceptOrder: (publicId: string) => void;
  requestInfo: (publicId: string, note?: string) => void;
  provideInfo: (publicId: string) => void;
  rejectOrder: (publicId: string, reason: string) => void;
  cancelOrder: (publicId: string, reason: string) => void;
  submitDesign: (publicId: string, imageUrl: string, note?: string) => void;
  approveDesign: (publicId: string, comment?: string) => void;
  requestRevision: (publicId: string, comment?: string) => void;
  markReady: (publicId: string) => void;
  shipOrder: (publicId: string, note?: string) => void;
  confirmReceipt: (publicId: string) => void;
  completeOrder: (publicId: string) => void;
  addMeasurement: (publicId: string, kind: 'INITIAL' | 'FINAL', value: number, unit?: string, note?: string) => void;
  postMessage: (publicId: string, message: Partial<Order['messages'][number]> & { kind: Order['messages'][number]['kind'] }) => void;
  createTicket: (
    publicId: string,
    subject: string,
    assigneeSide: 'STORE' | 'WORKSHOP',
    relatedStatus?: OrderStatus,
    description?: string,
    voice?: { audioUrl: string; durationSeconds: number },
  ) => void;
  closeTicket: (orderPublicId: string, ticketId: string) => void;
  markAllNotificationsRead: () => void;
  markNotificationRead: (id: string) => void;
}

interface StoreContextValue {
  state: AppState;
  currentUser: DemoUser | null;
  actions: StoreActions;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(loadState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // حافظهٔ مرورگر پر است؛ ادامه با وضعیت درون حافظه
    }
  }, [state]);

  const currentUser = useMemo(
    () => state.users.find((u) => u.id === state.currentUserId) ?? null,
    [state.users, state.currentUserId],
  );

  // ---------------- اعلان ----------------

  const notify = useCallback((s: AppState, userIds: string[], order: Order, eventKey: string, title: string, body: string): AppNotification[] => {
    const now = new Date().toISOString();
    return userIds
      .filter((uid) => uid !== s.currentUserId)
      .map((uid) => {
        notifId += 1;
        return {
          id: `n${Date.now()}-${notifId}`,
          userId: uid,
          orderPublicId: order.publicId,
          orderNumber: order.orderNumber,
          eventKey, title, body, createdAt: now, read: false,
        };
      });
  }, []);

  const storeUserIds = useCallback((s: AppState, order: Order) =>
    s.users.filter((u) => u.role === 'STORE' && u.branchId === order.originBranchId).map((u) => u.id), []);

  const workshopUserIds = useCallback((s: AppState, order: Order) =>
    s.users.filter((u) => u.role === 'WORKSHOP' && u.branchId === order.workshopId).map((u) => u.id), []);

  // ---------------- اکشن‌ها ----------------

  const actions: StoreActions = useMemo(() => ({
    login: (userId) => setState((s) => ({
      ...s,
      currentUserId: userId,
      users: s.users.map((u) => (u.id === userId && !u.everLoggedIn ? { ...u, everLoggedIn: true } : u)),
    })),
    logout: () => setState((s) => ({ ...s, currentUserId: null })),
    clearDemoData: () => {
      setState((s) => {
        const seededIds = new Set(['u-admin', 'u-sara', 'u-reza', 'u-negar', 'u-ali']);
        const keptUsers = s.users.filter((u) => !seededIds.has(u.id));
        const currentStillThere = keptUsers.some((u) => u.id === s.currentUserId);
        return {
          ...s,
          users: keptUsers,
          orders: [],
          notifications: [],
          currentUserId: currentStillThere ? s.currentUserId : (keptUsers.some((u) => u.id === 'u-root') ? 'u-root' : null),
        };
      });
    },
    updateAccount: (userId, patch) => {
      setState((s) => ({
        ...s,
        users: s.users.map((u) => {
          if (u.id !== userId) return u;
          const next = { ...u };
          if (patch.username !== undefined) next.username = patch.username.trim();
          if (patch.passwordHash !== undefined) next.passwordHash = patch.passwordHash;
          if (patch.avatarUrl !== undefined) next.avatarUrl = patch.avatarUrl ?? undefined;
          return next;
        }),
      }));
    },
    createAccount: (input) => {
      let created!: DemoUser;
      setState((s) => {
        created = {
          id: `u-${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`,
          publicId: `01JNEWUSER${String(Date.now()).padStart(18, '0')}`.slice(0, 26),
          name: input.name.trim(),
          phone: input.phone?.trim() ?? '',
          role: input.role,
          branchId: input.branchId,
          isAdmin: input.role === 'ADMIN',
          isBranchManager: false,
          jobTitle: input.jobTitle?.trim() ?? (input.role === 'ADMIN' ? 'مدیر' : input.role === 'WORKSHOP' ? 'کارگاه' : 'کارمند شعبه'),
          hue: Math.floor(Math.random() * 360),
          username: input.username.trim(),
          passwordHash: input.passwordHash,
        };
        return { ...s, users: [...s.users, created] };
      });
      return created;
    },
    resetDemo: () => {
      localStorage.removeItem(STORAGE_KEY);
      setState(buildInitialState());
      toast('دادهٔ نمایشی بازنشانی شد', 'info');
    },

    createOrder: (input) => {
      let created!: Order;
      setState((s) => {
        const user = s.users.find((u) => u.id === s.currentUserId)!;
        const now = new Date().toISOString();
        const year = new Intl.DateTimeFormat('en-u-ca-persian', { year: 'numeric', timeZone: 'Asia/Tehran' })
          .format(new Date()).replace(/\D/g, '');
        const maxSeq = s.orders.reduce((acc, o) => {
          const num = Number(o.orderNumber.split('-')[2]);
          return Number.isFinite(num) ? Math.max(acc, num) : acc;
        }, 40) + 1;
        const seqNum = year === '1405' ? maxSeq : 1;

        const customer = input.type === 'CUSTOMER'
          ? {
              id: `c-${normalizePhone(input.customerPhone ?? '')}`,
              name: input.customerName!.trim(),
              phone: normalizePhone(input.customerPhone ?? ''),
            }
          : undefined;

        created = {
          id: `o-${now}-${seqNum}`,
          publicId: `01JNEWORDER${String(Date.now()).padStart(20, '0')}`.slice(0, 26),
          orderNumber: `ORD-${year || '1405'}-${String(seqNum).padStart(6, '0')}`,
          type: input.type,
          priority: input.priority,
          status: 'AWAITING_WORKSHOP_REVIEW',
          title: input.title.trim(),
          description: input.description,
          purpose: input.purpose,
          proposedImage: input.proposedImage,
          proposedVoice: input.proposedVoice,
          customer,
          originBranchId: user.branchId,
          workshopId: 'loc-workshop',
          createdById: user.id,
          createdAt: now,
          updatedAt: now,
          dueDate: input.dueDate,
          product: {
            title: input.productTitle.trim(),
            productType: input.productType,
            description: input.productDescription,
            karat: input.karat,
            sizeNote: input.sizeNote,
          },
          measurements: input.initialWeight && input.initialWeight > 0 ? [{
            id: `w-${Date.now()}`,
            publicId: `01JNEWMEAS${String(Date.now()).slice(-20)}`,
            kind: 'INITIAL',
            value: input.initialWeight,
            unit: 'گرم',
            byId: user.id,
            at: now,
          }] : [],
          messages: [],
          tickets: [],
          events: [mkEvent('ORDER_CREATED', user.id, undefined, 'AWAITING_WORKSHOP_REVIEW')],
          designs: [],
        };

        const notifs = notify(s, workshopUserIds(s, created), created,
          'ORDER_CREATED_NOTIFY_WORKSHOP', 'سفارش جدید ثبت شد',
          `سفارش «${created.title}» از ${s.branches.find((b) => b.id === created.originBranchId)?.name} برای بررسی کارگاه ثبت شد.`);

        return { ...s, orders: [...s.orders, created], notifications: [...s.notifications, ...notifs] };
      });
      return created;
    },

    acceptOrder: (publicId) => setState((s) => {
      const order = s.orders.find((o) => o.publicId === publicId)!;
      const notifs = notify(s, storeUserIds(s, order), order,
        'ORDER_EVENT', 'سفارش پذیرفته شد', `کارگاه سفارش «${order.orderNumber}» را پذیرفت و طراحی آغاز می‌شود.`);
      return {
        ...patchOrder(s, publicId, (o) => ({
          ...o,
          status: 'DESIGN_IN_PROGRESS',
          events: [...o.events, mkEvent('WORKSHOP_ACCEPTED', s.currentUserId, 'AWAITING_WORKSHOP_REVIEW', 'DESIGN_IN_PROGRESS')],
          messages: [...o.messages, {
            id: `m-sys-${Date.now()}`,
            publicId: `01JSYSTEM${String(Date.now())}`.padEnd(26, '0'),
            authorId: 'system',
            kind: 'SYSTEM' as const,
            createdAt: new Date().toISOString(),
            relatedStatus: 'DESIGN_IN_PROGRESS' as const,
          }],
        })),
        notifications: [...s.notifications, ...notifs],
      };
    }),

    requestInfo: (publicId, note) => setState((s) => {
      const order = s.orders.find((o) => o.publicId === publicId)!;
      const notifs = notify(s, storeUserIds(s, order), order,
        'ORDER_EVENT', 'درخواست اطلاعات تکمیلی', `کارگاه برای سفارش «${order.orderNumber}» اطلاعات تکمیلی خواسته است${note ? `: ${note}` : ''}.`);
      return {
        ...patchOrder(s, publicId, (o) => ({
          ...o,
          status: 'WAITING_FOR_STORE_INFO',
          events: [...o.events, mkEvent('STORE_INFO_REQUESTED', s.currentUserId, 'AWAITING_WORKSHOP_REVIEW', 'WAITING_FOR_STORE_INFO', note ? { note } : undefined)],
        })),
        notifications: [...s.notifications, ...notifs],
      };
    }),

    provideInfo: (publicId) => setState((s) => {
      const order = s.orders.find((o) => o.publicId === publicId)!;
      const notifs = notify(s, workshopUserIds(s, order), order,
        'ORDER_EVENT', 'اطلاعات تکمیلی ثبت شد', `مغازه اطلاعات تکمیلی سفارش «${order.orderNumber}» را ثبت کرد؛ بررسی دوباره کارگاه لازم است.`);
      return {
        ...patchOrder(s, publicId, (o) => ({
          ...o,
          status: 'AWAITING_WORKSHOP_REVIEW',
          events: [...o.events, mkEvent('STORE_INFO_PROVIDED', s.currentUserId, 'WAITING_FOR_STORE_INFO', 'AWAITING_WORKSHOP_REVIEW')],
        })),
        notifications: [...s.notifications, ...notifs],
      };
    }),

    rejectOrder: (publicId, reason) => setState((s) => {
      const order = s.orders.find((o) => o.publicId === publicId)!;
      const notifs = notify(s, storeUserIds(s, order), order,
        'ORDER_REJECTED', 'سفارش رد شد', `سفارش «${order.orderNumber}» توسط کارگاه رد شد. دلیل: ${reason}`);
      return {
        ...patchOrder(s, publicId, (o) => ({
          ...o,
          status: 'REJECTED',
          rejectReason: reason,
          events: [...o.events, mkEvent('ORDER_REJECTED', s.currentUserId, 'AWAITING_WORKSHOP_REVIEW', 'REJECTED', { reason })],
        })),
        notifications: [...s.notifications, ...notifs],
      };
    }),

    cancelOrder: (publicId, reason) => setState((s) => {
      const order = s.orders.find((o) => o.publicId === publicId)!;
      const notifs = notify(s, workshopUserIds(s, order), order,
        'ORDER_CANCELLED', 'سفارش لغو شد', `سفارش «${order.orderNumber}» لغو شد. دلیل: ${reason}`);
      return {
        ...patchOrder(s, publicId, (o) => ({
          ...o,
          status: 'CANCELLED',
          cancelReason: reason,
          events: [...o.events, mkEvent('ORDER_CANCELLED', s.currentUserId, o.status, 'CANCELLED', { reason })],
        })),
        notifications: [...s.notifications, ...notifs],
      };
    }),

    submitDesign: (publicId, imageUrl, note) => setState((s) => {
      const order = s.orders.find((o) => o.publicId === publicId)!;
      const user = s.users.find((u) => u.id === s.currentUserId)!;
      const versionNo = order.designs.reduce((max, d) => Math.max(max, d.versionNo), 0) + 1;
      const notifs = notify(s, storeUserIds(s, order), order,
        'DESIGN_SUBMITTED_NOTIFY_STORE', 'طرح جدید در انتظار تأیید',
        `طرح نسخهٔ ${versionNo} سفارش «${order.orderNumber}» برای تأیید ارسال شد. مهلت پاسخ ۲۴ ساعت.`);
      return {
        ...patchOrder(s, publicId, (o) => ({
          ...o,
          status: 'AWAITING_STORE_DESIGN_APPROVAL',
          designs: [...o.designs, {
            id: `d-${Date.now()}`,
            publicId: `01JDESIGN${String(Date.now())}`.padEnd(26, '0'),
            versionNo,
            note,
            imageUrl,
            submittedById: user.id,
            submittedAt: new Date().toISOString(),
            approvals: [],
          }],
          events: [...o.events, mkEvent('DESIGN_SUBMITTED', user.id, o.status, 'AWAITING_STORE_DESIGN_APPROVAL', { versionNo })],
        })),
        notifications: [...s.notifications, ...notifs],
      };
    }),

    approveDesign: (publicId, comment) => setState((s) => {
      const order = s.orders.find((o) => o.publicId === publicId)!;
      const user = s.users.find((u) => u.id === s.currentUserId)!;
      const latest = [...order.designs].sort((a, b) => b.versionNo - a.versionNo)[0];
      const notifs = notify(s, workshopUserIds(s, order), order,
        'ORDER_EVENT', 'طرح تأیید شد', `طرح سفارش «${order.orderNumber}» تأیید شد؛ ساخت می‌تواند آغاز شود.`);
      return {
        ...patchOrder(s, publicId, (o) => ({
          ...o,
          status: 'IN_PRODUCTION',
          designs: o.designs.map((d) => d.id === latest.id ? {
            ...d,
            approvals: [...d.approvals, {
              id: `ap-${Date.now()}`, action: 'APPROVED' as const,
              comment, byId: user.id, at: new Date().toISOString(),
            }],
          } : d),
          events: [...o.events, mkEvent('DESIGN_APPROVED', user.id, 'AWAITING_STORE_DESIGN_APPROVAL', 'IN_PRODUCTION', { versionNo: latest.versionNo })],
        })),
        notifications: [...s.notifications, ...notifs],
      };
    }),

    requestRevision: (publicId, comment) => setState((s) => {
      const order = s.orders.find((o) => o.publicId === publicId)!;
      const user = s.users.find((u) => u.id === s.currentUserId)!;
      const latest = [...order.designs].sort((a, b) => b.versionNo - a.versionNo)[0];
      const notifs = notify(s, workshopUserIds(s, order), order,
        'DESIGN_REVISION_NOTIFY_WORKSHOP', 'درخواست اصلاح طرح',
        `طرح سفارش «${order.orderNumber}» برای اصلاح برگشت داده شد${comment ? `: ${comment}` : ''}`);
      return {
        ...patchOrder(s, publicId, (o) => ({
          ...o,
          status: 'DESIGN_REVISION_REQUESTED',
          designs: o.designs.map((d) => d.id === latest.id ? {
            ...d,
            approvals: [...d.approvals, {
              id: `ap-${Date.now()}`, action: 'REVISION_REQUESTED' as const,
              comment, byId: user.id, at: new Date().toISOString(),
            }],
          } : d),
          events: [...o.events, mkEvent('DESIGN_REVISION_REQUESTED', user.id, 'AWAITING_STORE_DESIGN_APPROVAL', 'DESIGN_REVISION_REQUESTED', { versionNo: latest.versionNo })],
        })),
        notifications: [...s.notifications, ...notifs],
      };
    }),

    markReady: (publicId) => setState((s) => {
      const order = s.orders.find((o) => o.publicId === publicId)!;
      const notifs = notify(s, storeUserIds(s, order), order,
        'ORDER_EVENT', 'محصول آمادهٔ ارسال', `محصول سفارش «${order.orderNumber}» آمادهٔ ارسال است.`);
      return {
        ...patchOrder(s, publicId, (o) => ({
          ...o,
          status: 'READY_TO_SHIP',
          events: [...o.events, mkEvent('READY_TO_SHIP', s.currentUserId, 'IN_PRODUCTION', 'READY_TO_SHIP')],
        })),
        notifications: [...s.notifications, ...notifs],
      };
    }),

    shipOrder: (publicId, note) => setState((s) => {
      const order = s.orders.find((o) => o.publicId === publicId)!;
      const notifs = notify(s, storeUserIds(s, order), order,
        'ORDER_EVENT', 'سفارش ارسال شد', `سفارش «${order.orderNumber}» به شعبهٔ ثبت‌کننده ارسال شد${note ? ` — ${note}` : ''}. لطفاً پس از دریافت تأیید کنید.`);
      return {
        ...patchOrder(s, publicId, (o) => ({
          ...o,
          status: 'SHIPPED',
          shippedAt: new Date().toISOString(),
          events: [...o.events, mkEvent('SHIPPED', s.currentUserId, 'READY_TO_SHIP', 'SHIPPED', note ? { note } : undefined)],
        })),
        notifications: [...s.notifications, ...notifs],
      };
    }),

    confirmReceipt: (publicId) => setState((s) => {
      const order = s.orders.find((o) => o.publicId === publicId)!;
      const notifs = notify(s, workshopUserIds(s, order), order,
        'ORDER_EVENT', 'دریافت تأیید شد', `دریافت سفارش «${order.orderNumber}» در شعبهٔ ثبت‌کننده تأیید شد.`);
      return {
        ...patchOrder(s, publicId, (o) => ({
          ...o,
          status: 'RECEIVED',
          receivedAt: new Date().toISOString(),
          events: [...o.events, mkEvent('RECEIPT_CONFIRMED', s.currentUserId, 'SHIPPED', 'RECEIVED')],
        })),
        notifications: [...s.notifications, ...notifs],
      };
    }),

    completeOrder: (publicId) => setState((s) => {
      const order = s.orders.find((o) => o.publicId === publicId)!;
      const extra: AppNotification[] = order.type === 'CUSTOMER' && order.customer
        ? [{
            id: `n-cust-${Date.now()}`,
            userId: 'u-sms-customer',
            orderPublicId: order.publicId,
            orderNumber: order.orderNumber,
            eventKey: 'CUSTOMER_ORDER_READY_SMS',
            title: 'پیامک مشتری در صف ارسال',
            body: `پس از تکمیل کار، پیامک آمادگی تحویل به شمارهٔ ${order.customer.phone} در صف پیامک قرار گرفت.`,
            createdAt: new Date().toISOString(),
            read: true,
          }]
        : [];
      return {
        ...patchOrder(s, publicId, (o) => ({
          ...o,
          status: 'COMPLETED',
          completedAt: new Date().toISOString(),
          archivedAt: new Date().toISOString(),
          events: [...o.events, mkEvent('ORDER_COMPLETED', s.currentUserId, 'RECEIVED', 'COMPLETED')],
        })),
        notifications: [...s.notifications, ...extra],
      };
    }),

    addMeasurement: (publicId, kind, value, unit = 'گرم', note) => setState((s) => {
      const user = s.users.find((u) => u.id === s.currentUserId)!;
      return patchOrder(s, publicId, (o) => ({
        ...o,
        measurements: [...o.measurements, {
          id: `w-${Date.now()}`,
          publicId: `01JMEAS${String(Date.now()).slice(-20)}`,
          kind, value, unit, note, byId: user.id, at: new Date().toISOString(),
        }],
        events: [...o.events, mkEvent('MEASUREMENT_RECORDED', user.id, undefined, undefined, { kind, value, unit })],
      }));
    }),

    postMessage: (publicId, message) => setState((s) => {
      const user = s.users.find((u) => u.id === s.currentUserId)!;
      return patchOrder(s, publicId, (o) => ({
        ...o,
        messages: [...o.messages, {
          id: `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          publicId: `01JMSG${String(Date.now())}`.padEnd(26, '0'),
          authorId: user.id,
          createdAt: new Date().toISOString(),
          relatedStatus: o.status,
          ...message,
        }],
      }));
    }),

    createTicket: (publicId, subject, assigneeSide, relatedStatus, description, voice) => setState((s) => {
      const user = s.users.find((u) => u.id === s.currentUserId)!;
      return patchOrder(s, publicId, (o) => ({
        ...o,
        tickets: [...o.tickets, {
          id: `t-${Date.now()}`,
          publicId: `01JTICKET${String(Date.now())}`.padEnd(26, '0'),
          subject: subject.trim(),
          description: description?.trim() || undefined,
          voice,
          assigneeSide,
          relatedStatus,
          status: 'OPEN',
          byId: user.id,
          createdAt: new Date().toISOString(),
        }],
      }));
    }),

    closeTicket: (orderPublicId, ticketId) => setState((s) =>
      patchOrder(s, orderPublicId, (o) => ({
        ...o,
        tickets: o.tickets.map((t) => t.id === ticketId ? { ...t, status: 'CLOSED' as const } : t),
      }))),

    markAllNotificationsRead: () => setState((s) => ({
      ...s,
      notifications: s.notifications.map((n) =>
        n.userId === s.currentUserId ? { ...n, read: true } : n),
    })),

    markNotificationRead: (id) => setState((s) => ({
      ...s,
      notifications: s.notifications.map((n) => n.id === id ? { ...n, read: true } : n),
    })),
  }), [notify, storeUserIds, workshopUserIds]);

  return (
    <StoreContext.Provider value={{ state, currentUser, actions }}>
      {children}
    </StoreContext.Provider>
  );
}

// =====================================================================
// هوک‌های کمکی
// =====================================================================

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore باید داخل StoreProvider استفاده شود');
  return ctx;
}

/** سفارش‌های قابل مشاهده برای کاربر جاری — بر اساس بخش ۴.۳ سند */
export function visibleOrders(state: AppState, user: DemoUser | null): Order[] {
  if (!user) return [];
  if (user.isAdmin) return state.orders;
  if (user.role === 'WORKSHOP') {
    return state.orders.filter((o) => o.workshopId === user.branchId);
  }
  return state.orders.filter((o) => o.originBranchId === user.branchId);
}

/** ترتیب صف کار (بخش ۶.۵): فوری → موعد نزدیک‌تر → انتظار بیشتر */
export function queueSort(orders: Order[]): Order[] {
  return [...orders].sort((a, b) => {
    const urgentDiff = (a.priority === 'URGENT' ? 0 : 1) - (b.priority === 'URGENT' ? 0 : 1);
    if (urgentDiff !== 0) return urgentDiff;
    const aDue = a.dueDate ? Date.parse(a.dueDate) : Infinity;
    const bDue = b.dueDate ? Date.parse(b.dueDate) : Infinity;
    if (aDue !== bDue) return aDue - bDue;
    return Date.parse(a.createdAt) - Date.parse(b.createdAt);
  });
}

export function userById(state: AppState, id?: string | null): DemoUser | undefined {
  return state.users.find((u) => u.id === id);
}

export function branchById(state: AppState, id: string) {
  return state.branches.find((b) => b.id === id);
}
