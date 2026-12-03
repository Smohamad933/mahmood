import type {
  AppNotification, AppState, Branch, DemoUser, Order, OrderStatus,
} from './types';

// =====================================================================
// دادهٔ نمایشی (mock) — برای پیش‌نمایش رابط کاربری تا اتصال واقعی به API.
// ساختار داده دقیقاً همان قراردادهای سند است: public_id، کلید وضعیت ثابت،
// شمارهٔ خوانای سفارش، زمان ISO-8601 UTC.
// =====================================================================

export const SEED_VERSION = 11;

/** ساعت‌ها پیش از حالا به‌صورت ISO UTC — دادهٔ دمو همیشه تازه به نظر می‌رسد */
const h = (hours: number) => new Date(Date.now() - hours * 3600_000).toISOString();
const m = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();

export const BRANCHES: Branch[] = [
  { id: 'loc-valiasr', publicId: '01JBRANCHVALIASR000000000X', name: 'گالری ولیعصر', kind: 'STORE', code: 'VLS', address: 'تهران، خیابان ولیعصر، نبش کوچه نیلوفر' },
  { id: 'loc-mirdamad', publicId: '01JBRANCHMIRDAMAD000000000M', name: 'گالری میرداماد', kind: 'STORE', code: 'MRD', address: 'تهران، میدان مهر، مجتمع جواهر، طبقهٔ اول' },
  { id: 'loc-workshop', publicId: '01JBRANCHWORKSHOP000000000W', name: 'کارگاه مرکزی میناکاری', kind: 'WORKSHOP', code: 'WSH', address: 'تهران، جردن، خیابان بنی‌هاشر' },
];

export const USERS: DemoUser[] = [
  { id: 'u-admin', publicId: '01JUSERADMIN000000000000000AA', name: 'محمود رستگار', phone: '09121110000', role: 'ADMIN', branchId: 'loc-valiasr', isAdmin: true, jobTitle: 'مدیر مرکزی مجموعه', hue: 42, username: 'mahmood', passwordHash: '3ac674216f3e15c761ee1a5e255f067953623c8b388b4459e13f978d7c846f4' },
  { id: 'u-sara', publicId: '01JUSERSARA00000000000000000A', name: 'سارا محمدی', phone: '09121234567', role: 'STORE', branchId: 'loc-valiasr', isBranchManager: true, jobTitle: 'مدیر شعبهٔ ولیعصر', hue: 340, username: 'sara', passwordHash: '3ac674216f3e15c761ee1a5e255f067953623c8b388b4459e13f978d7c846f4' },
  { id: 'u-reza', publicId: '01JUSERREZA000000000000000000B', name: 'رضا کریمی', phone: '09193334455', role: 'STORE', branchId: 'loc-valiasr', jobTitle: 'کارمند شعبهٔ ولیعصر', hue: 210, username: 'reza', passwordHash: '3ac674216f3e15c761ee1a5e255f067953623c8b388b4459e13f978d7c846f4' },
  { id: 'u-negar', publicId: '01JUSERNEGAR00000000000000000C', name: 'نگار احمدی', phone: '09125558899', role: 'STORE', branchId: 'loc-mirdamad', isBranchManager: true, jobTitle: 'مدیر شعبهٔ میرداماد', hue: 280, username: 'negar', passwordHash: '3ac674216f3e15c761ee1a5e255f067953623c8b388b4459e13f978d7c846f4' },
  { id: 'u-ali', publicId: '01JUSERALI00000000000000000000E', name: 'علی رضایی', phone: '09351112233', role: 'WORKSHOP', branchId: 'loc-workshop', jobTitle: 'کارگاه میناکاری — طراحی و ساخت', hue: 20, username: 'ali', passwordHash: '3ac674216f3e15c761ee1a5e255f067953623c8b388b4459e13f978d7c846f4' },
  { id: 'u-root', publicId: '01JUSERROOT00000000000000000ZZ', name: 'مدیر ارشد سامانه', phone: 'root-operator', role: 'ROOT', branchId: '', isAdmin: true, jobTitle: 'Root Operator', hue: 200, username: 'Mohusyn' },
];

let seq = 41;
const orderNumber = () => `ORD-1405-${String(seq++).padStart(6, '0')}`;
let ulidSeq = 0;
const ulid = () => {
  ulidSeq += 1;
  return `01JDEMO${String(ulidSeq).padStart(20, '0')}`;
};

let evtSeq = 0;
function evt(
  key: string, at: string, actorId?: string | null,
  fromStatus?: OrderStatus, toStatus?: OrderStatus, payload?: Record<string, unknown>,
): Order['events'][number] {
  evtSeq += 1;
  return { id: `e${evtSeq}`, publicId: ulid(), key, actorId, fromStatus, toStatus, payload, at };
}

let msgSeq = 0;
function msg(
  authorId: string, kind: 'TEXT' | 'VOICE' | 'IMAGE' | 'FILE' | 'SYSTEM', at: string,
  extra?: Partial<Order['messages'][number]>,
): Order['messages'][number] {
  msgSeq += 1;
  return {
    id: `m${msgSeq}`, publicId: ulid(), authorId, kind, createdAt: at,
    relatedStatus: extra?.relatedStatus, ...extra,
  };
}

interface OrderSeed extends Partial<Order> {
  events: Order['events'];
}

function buildOrder(seed: OrderSeed): Order {
  const now = Date.now();
  const createdAt = seed.createdAt ?? h(48);
  return {
    id: seed.orderNumber!.toLowerCase().replace('ord-', 'o'),
    publicId: seed.publicId ?? ulid(),
    orderNumber: seed.orderNumber!,
    type: seed.type ?? 'CUSTOMER',
    priority: seed.priority ?? 'NORMAL',
    status: seed.status!,
    title: seed.title!,
    description: seed.description,
    purpose: seed.purpose,
    customer: seed.customer,
    originBranchId: seed.originBranchId!,
    workshopId: 'loc-workshop',
    createdById: seed.createdById!,
    createdAt,
    updatedAt: seed.updatedAt ?? h(24),
    dueDate: seed.dueDate,
    product: seed.product ?? { title: seed.title! },
    measurements: seed.measurements ?? [],
    messages: seed.messages ?? [],
    tickets: seed.tickets ?? [],
    events: seed.events,
    designs: seed.designs ?? [],
    shippedAt: seed.shippedAt,
    receivedAt: seed.receivedAt,
    completedAt: seed.completedAt,
    archivedAt: seed.archivedAt,
    rejectReason: seed.rejectReason,
    cancelReason: seed.cancelReason,
  } as Order;
}

// ---------------------------------------------------------------------
// سفارش‌های نمایشی
// ---------------------------------------------------------------------

export function buildSeedOrders(): Order[] {
  const orders: Order[] = [];

  // ---------------------------------------------------------------
  // ۱) انگشتر میناکاری — فوری، منتظر تأیید شعبه، مهلت گذشته (ارجاع‌شده به مدیر)
  // ---------------------------------------------------------------
  orders.push(buildOrder({
    orderNumber: orderNumber(),
    type: 'CUSTOMER',
    priority: 'URGENT',
    status: 'AWAITING_STORE_DESIGN_APPROVAL',
    title: 'انگشتر میناکاری آبی لاجوردی با پلاک طلایی',
    description: 'مشتری انگشتری میناکاری با زمینهٔ لاجوردی و حاشیهٔ طلایی می‌خواهد برای عروسی خواهرش. روی مینه نقش گل و بوته با دست.',
    customer: { id: 'c1', name: 'پریسا کاویانی', phone: '09121234567' },
    originBranchId: 'loc-valiasr',
    createdById: 'u-sara',
    createdAt: h(30),
    updatedAt: h(2),
    dueDate: new Date(Date.now() + 4 * 86400_000).toISOString(),
    proposedImage: '/img/design-v1.jpg',
    proposedVoice: { audioUrl: '/voice/msg-workshop-1.mp3', durationSeconds: 14 },
    product: {
      title: 'انگشتر میناکاری آبی لاجوردی',
      productType: 'انگشتر',
      description: 'مینهٔ دکمه‌ای به قطر ۱۶ میلی‌متر، حاشیهٔ طلای ۱۸ عیار، نقش گل و بوته',
      karat: '۱۸',
      sizeNote: 'اندازهٔ ۵۴',
      stoneNote: 'بدون نگ',
    },
    measurements: [
      { id: 'w1', publicId: ulid(), kind: 'INITIAL', value: 11.5, unit: 'گرم', byId: 'u-ali', at: h(28), note: 'برآورد اولیه کارگاه' },
    ],
    events: [
      evt('ORDER_CREATED', h(30), 'u-sara', undefined, 'AWAITING_WORKSHOP_REVIEW'),
      evt('WORKSHOP_ACCEPTED', h(28), 'u-ali', 'AWAITING_WORKSHOP_REVIEW', 'DESIGN_IN_PROGRESS'),
      evt('DESIGN_SUBMITTED', h(27), 'u-ali', 'DESIGN_IN_PROGRESS', 'AWAITING_STORE_DESIGN_APPROVAL', { versionNo: 1 }),
      evt('DESIGN_REVISION_REQUESTED', h(26), 'u-sara', 'AWAITING_STORE_DESIGN_APPROVAL', 'DESIGN_REVISION_REQUESTED', { versionNo: 1 }),
      evt('DESIGN_SUBMITTED', h(31), 'u-ali', 'DESIGN_REVISION_REQUESTED', 'AWAITING_STORE_DESIGN_APPROVAL', { versionNo: 2 }),
      evt('DESIGN_APPROVAL_ESCALATED', h(6), null, 'AWAITING_STORE_DESIGN_APPROVAL', 'AWAITING_STORE_DESIGN_APPROVAL', { escalatedTo: 'مدیر شعبهٔ ولیعصر' }),
    ],
    designs: [
      {
        id: 'd1v1', publicId: ulid(), versionNo: 1, imageUrl: '/img/design-v1.jpg',
        submittedById: 'u-ali', submittedAt: h(27), note: 'اسکچ اولیه با دو حالت حاشیه',
        approvals: [{ id: 'ap1', action: 'REVISION_REQUESTED', byId: 'u-sara', at: h(26), comment: 'حاشیهٔ پهن‌تر و پایهٔ کوتاه‌تر باشد لطفاً' }],
      },
      {
        id: 'd1v2', publicId: ulid(), versionNo: 2, imageUrl: '/img/design-v2.jpg',
        submittedById: 'u-ali', submittedAt: h(31), note: 'نسخهٔ دوم بر اساس بازخورد — حاشیهٔ پهن و پایهٔ کوتاه',
        approvals: [],
      },
    ],
    messages: [
      msg('u-sara', 'TEXT', h(30), { body: 'سلام علی‌آقا، سفارش فوریه — عروسی تا پنجشنبهٔ هفتهٔ بعد است. لطفاً هرچه سریع‌تر طراحی کنید 🙏' }),
      msg('u-ali', 'VOICE', h(29), { audioUrl: '/voice/msg-workshop-1.mp3', durationSeconds: 12 }),
      msg('u-ali', 'IMAGE', h(27), { imageUrl: '/img/design-v1.jpg', body: 'اسکچ اولیه را آماده کردم.' }),
      msg('u-sara', 'TEXT', h(26), { body: 'ممنون؛ فقط حاشیه پهن‌تر باشد و پایه کوتاه‌تر.' }),
      msg('u-ali', 'IMAGE', h(31), { imageUrl: '/img/design-v2.jpg', body: 'نسخهٔ دوم، آمادهٔ تأیید.' }),
      msg('u-ali', 'TEXT', h(2), { body: 'مهلت تأیید این سفارش گذشته؟ چون ساخت باید امروز شروع بشه.' }),
    ],
    tickets: [{
      id: 't1', publicId: ulid(), subject: 'تعیین اندازهٔ دقیق انگشتر', assigneeSide: 'STORE',
      relatedStatus: 'AWAITING_STORE_DESIGN_APPROVAL', status: 'OPEN', byId: 'u-ali', createdAt: h(25),
    }],
  }));

  // ---------------------------------------------------------------
  // ۲) گردن‌آویز میناکاری — منتظر تأیید شعبه (۱۶ ساعت از مهلت باقی است)
  // ---------------------------------------------------------------
  orders.push(buildOrder({
    orderNumber: orderNumber(),
    type: 'CUSTOMER',
    status: 'AWAITING_STORE_DESIGN_APPROVAL',
    title: 'گردن‌آویز میناکاری فیروزه‌ای با زنجیر طلایی',
    description: 'گردن‌آویز میناکاری برای هدیهٔ سالگرد ازدواج؛ نقش سرو و گل سرخ.',
    customer: { id: 'c2', name: 'امیر فرهادی', phone: '09125558877' },
    originBranchId: 'loc-mirdamad',
    createdById: 'u-negar',
    createdAt: h(20),
    updatedAt: h(9),
    dueDate: new Date(Date.now() + 6 * 86400_000).toISOString(),
    proposedImage: '/img/design-v2.jpg',
    product: {
      title: 'گردن‌آویز میناکاری فیروزه‌ای',
      productType: 'گردن‌آویز',
      description: 'پلاک مینا با نقش سرو، زنجیر طلای ۱۸ عیار به طول ۴۵ سانتی‌متر',
      karat: '۱۸',
      sizeNote: 'زنجیر ۴۵ سانتی‌متر',
    },
    measurements: [
      { id: 'w2', publicId: ulid(), kind: 'INITIAL', value: 7.2, unit: 'گرم', byId: 'u-ali', at: h(18) },
    ],
    events: [
      evt('ORDER_CREATED', h(20), 'u-negar', undefined, 'AWAITING_WORKSHOP_REVIEW'),
      evt('WORKSHOP_ACCEPTED', h(18), 'u-ali', 'AWAITING_WORKSHOP_REVIEW', 'DESIGN_IN_PROGRESS'),
      evt('DESIGN_SUBMITTED', h(9), 'u-ali', 'DESIGN_IN_PROGRESS', 'AWAITING_STORE_DESIGN_APPROVAL', { versionNo: 1 }),
    ],
    designs: [{
      id: 'd2v1', publicId: ulid(), versionNo: 1, imageUrl: '/img/product-necklace.jpg',
      submittedById: 'u-ali', submittedAt: h(9), note: 'رندر طرح با نقش سرو',
      approvals: [],
    }],
    messages: [
      msg('u-negar', 'TEXT', h(20), { body: 'برای سالگرد ازدواج مشتری است؛ لطفاً نقش سرو و گل سرخ باشد.' }),
      msg('u-ali', 'TEXT', h(9), { body: 'رندر طرح ارسال شد؛ در انتظار تأیید شعبه هستیم.' }),
    ],
  }));

  // ---------------------------------------------------------------
  // ۳) گوشواره میناکاری — فوری، تازه ثبت شده (منتظر بررسی کارگاه)
  // ---------------------------------------------------------------
  orders.push(buildOrder({
    orderNumber: orderNumber(),
    type: 'CUSTOMER',
    priority: 'URGENT',
    status: 'AWAITING_WORKSHOP_REVIEW',
    title: 'گوشوارهٔ میناکاری سفید و فیروزه با آویز مروارید',
    description: 'جفت گوشوارهٔ آویز برای مشتری ثابت شعبه؛ سبک و ظریف.',
    customer: { id: 'c3', name: 'لیلا امیری', phone: '09354448822' },
    originBranchId: 'loc-valiasr',
    createdById: 'u-reza',
    createdAt: h(2),
    updatedAt: h(2),
    dueDate: new Date(Date.now() + 5 * 86400_000).toISOString(),
    product: {
      title: 'گوشوارهٔ میناکاری سفید و فیروزه',
      productType: 'گوشواره',
      description: 'آویز مینا به طول ۳۰ میلی‌متر با مروارید پرورشی کوچک',
      karat: '۱۸',
      sizeNote: 'آویز ۳۰ میلی‌متر',
    },
    measurements: [
      { id: 'w3', publicId: ulid(), kind: 'INITIAL', value: 4.8, unit: 'گرم', byId: 'u-reza', at: h(2), note: 'برآورد مغازه' },
    ],
    events: [
      evt('ORDER_CREATED', h(2), 'u-reza', undefined, 'AWAITING_WORKSHOP_REVIEW'),
    ],
    messages: [
      msg('u-reza', 'TEXT', h(2), { body: 'سلام، این سفارش فوری است؛ مشتری فردا ساعت ۱۱ برای دیدن طرح می‌آید.' }),
    ],
  }));

  // ---------------------------------------------------------------
  // ۴) انگشتر دست‌ساز — در حال ساخت، طرح تأییدشده، تیکت وزن
  // ---------------------------------------------------------------
  orders.push(buildOrder({
    orderNumber: orderNumber(),
    type: 'CUSTOMER',
    status: 'IN_PRODUCTION',
    title: 'انگشتر مردانهٔ میناکاری مشکی با نگین عقیق',
    description: 'حاشیهٔ کنده‌کاری‌شده؛ مینهٔ مشکی با نگین عقیق یمنی در مرکز.',
    customer: { id: 'c4', name: 'حسین تهرانی', phone: '09122223344' },
    originBranchId: 'loc-mirdamad',
    createdById: 'u-negar',
    createdAt: h(96),
    updatedAt: h(5),
    dueDate: new Date(Date.now() + 2 * 86400_000).toISOString(),
    product: {
      title: 'انگشتر مردانهٔ میناکاری مشکی',
      productType: 'انگشتر',
      description: 'قطر مینه ۲۰ میلی‌متر، عقیق یمنی',
      karat: '۱۸',
      sizeNote: 'اندازهٔ ۶۲',
      stoneNote: 'عقیق یمنی',
    },
    measurements: [
      { id: 'w4a', publicId: ulid(), kind: 'INITIAL', value: 14.0, unit: 'گرم', byId: 'u-ali', at: h(90) },
      { id: 'w4b', publicId: ulid(), kind: 'FINAL', value: 13.35, unit: 'گرم', byId: 'u-ali', at: h(5), note: 'وزن پس از پرداخت نهایی' },
    ],
    events: [
      evt('ORDER_CREATED', h(96), 'u-negar', undefined, 'AWAITING_WORKSHOP_REVIEW'),
      evt('WORKSHOP_ACCEPTED', h(92), 'u-ali', 'AWAITING_WORKSHOP_REVIEW', 'DESIGN_IN_PROGRESS'),
      evt('DESIGN_SUBMITTED', h(80), 'u-ali', 'DESIGN_IN_PROGRESS', 'AWAITING_STORE_DESIGN_APPROVAL', { versionNo: 1 }),
      evt('DESIGN_APPROVED', h(78), 'u-negar', 'AWAITING_STORE_DESIGN_APPROVAL', 'IN_PRODUCTION', { versionNo: 1 }),
      evt('MEASUREMENT_RECORDED', h(5), 'u-ali', undefined, undefined, { kind: 'FINAL', value: 13.35 }),
    ],
    designs: [{
      id: 'd4v1', publicId: ulid(), versionNo: 1, imageUrl: '/img/product-ring.jpg',
      submittedById: 'u-ali', submittedAt: h(80), note: 'طرح نهایی با حاشیهٔ کنده‌کاری',
      approvals: [{ id: 'ap4', action: 'APPROVED', byId: 'u-negar', at: h(78), comment: 'عالی است، اجرا کنید' }],
    }],
    messages: [
      msg('u-ali', 'VOICE', h(6), { audioUrl: '/voice/msg-workshop-2.mp3', durationSeconds: 10 }),
      msg('u-negar', 'TEXT', h(5), { body: 'خیلی ممنون، وزن نهایی هم ثبت شد. لطفاً تا فردا عصر آماده شود.' }),
    ],
    tickets: [{
      id: 't4', publicId: ulid(), subject: 'اختلاف وزن اولیه و نهایی', assigneeSide: 'STORE',
      description: 'وزن نهایی ۰٫۶۵ گرم کمتر از برآورد اولیه است. لطفاً با مشتری هماهنگ کنید که محاسبهٔ اجرت بر مبنای وزن نهایی انجام شود.',
      voice: { audioUrl: '/voice/msg-workshop-2.mp3', durationSeconds: 10 },
      relatedStatus: 'IN_PRODUCTION', status: 'ANSWERED', byId: 'u-negar', createdAt: h(10),
    }],
  }));

  // ---------------------------------------------------------------
  // ۵) سفارش مغازه — آمادهٔ ارسال (بدون مشتری)
  // ---------------------------------------------------------------
  orders.push(buildOrder({
    orderNumber: orderNumber(),
    type: 'STORE',
    status: 'READY_TO_SHIP',
    title: 'دستبند میناکاری برای ویترین — طرح گل‌های هفت‌رنگ',
    description: 'شش عدد دستبند میناکاری با طرح‌های متنوع برای ویترین عید.',
    purpose: 'تأمین جنس ویترین — فروش پیش از عید',
    originBranchId: 'loc-valiasr',
    createdById: 'u-sara',
    createdAt: h(120),
    updatedAt: h(8),
    product: {
      title: 'دستبند میناکاری (۶ عدد)',
      productType: 'دستبند',
      description: 'طرح گل‌های هفت‌رنگ، رنگ‌بندی متنوع',
      karat: 'پوشش طلا روی مفرغ',
    },
    events: [
      evt('ORDER_CREATED', h(120), 'u-sara', undefined, 'AWAITING_WORKSHOP_REVIEW'),
      evt('WORKSHOP_ACCEPTED', h(115), 'u-ali', 'AWAITING_WORKSHOP_REVIEW', 'DESIGN_IN_PROGRESS'),
      evt('DESIGN_SUBMITTED', h(100), 'u-ali', 'DESIGN_IN_PROGRESS', 'AWAITING_STORE_DESIGN_APPROVAL', { versionNo: 1 }),
      evt('DESIGN_APPROVED', h(96), 'u-sara', 'AWAITING_STORE_DESIGN_APPROVAL', 'IN_PRODUCTION', { versionNo: 1 }),
      evt('READY_TO_SHIP', h(8), 'u-ali', 'IN_PRODUCTION', 'READY_TO_SHIP'),
    ],
    designs: [{
      id: 'd5v1', publicId: ulid(), versionNo: 1, imageUrl: '/img/product-bracelet.jpg',
      submittedById: 'u-ali', submittedAt: h(100), note: 'نمونهٔ رنگ‌بندی',
      approvals: [{ id: 'ap5', action: 'APPROVED', byId: 'u-sara', at: h(96) }],
    }],
    messages: [
      msg('u-ali', 'TEXT', h(8), { body: 'شش عدد دستبند آماده شد؛ هر وقت پیک بفرستید بسته‌بندی می‌کنیم.' }),
    ],
  }));

  // ---------------------------------------------------------------
  // ۶) گوشوارهٔ آویز — ارسال‌شده (منتظر تأیید دریافت شعبه)
  // ---------------------------------------------------------------
  orders.push(buildOrder({
    orderNumber: orderNumber(),
    type: 'CUSTOMER',
    status: 'SHIPPED',
    title: 'گوشوارهٔ حلقه‌ای میناکاری آبی با قفل فلزی طلایی',
    customer: { id: 'c6', name: 'مریم صالحی', phone: '09197778899' },
    originBranchId: 'loc-valiasr',
    createdById: 'u-reza',
    createdAt: h(150),
    updatedAt: h(5),
    dueDate: h(-20),
    product: { title: 'گوشوارهٔ حلقه‌ای میناکاری آبی',
      productType: 'گوشواره', karat: '۱۸', sizeNote: 'قطر ۲۵ میلی‌متر' },
    measurements: [
      { id: 'w6a', publicId: ulid(), kind: 'INITIAL', value: 5.4, unit: 'گرم', byId: 'u-ali', at: h(140) },
      { id: 'w6b', publicId: ulid(), kind: 'FINAL', value: 5.25, unit: 'گرم', byId: 'u-ali', at: h(12) },
    ],
    shippedAt: h(5),
    events: [
      evt('ORDER_CREATED', h(150), 'u-reza', undefined, 'AWAITING_WORKSHOP_REVIEW'),
      evt('WORKSHOP_ACCEPTED', h(146), 'u-ali', 'AWAITING_WORKSHOP_REVIEW', 'DESIGN_IN_PROGRESS'),
      evt('DESIGN_SUBMITTED', h(135), 'u-ali', 'DESIGN_IN_PROGRESS', 'AWAITING_STORE_DESIGN_APPROVAL', { versionNo: 1 }),
      evt('DESIGN_APPROVED', h(132), 'u-reza', 'AWAITING_STORE_DESIGN_APPROVAL', 'IN_PRODUCTION', { versionNo: 1 }),
      evt('READY_TO_SHIP', h(12), 'u-ali', 'IN_PRODUCTION', 'READY_TO_SHIP'),
      evt('SHIPPED', h(5), 'u-ali', 'READY_TO_SHIP', 'SHIPPED'),
    ],
    designs: [{
      id: 'd6v1', publicId: ulid(), versionNo: 1, imageUrl: '/img/product-earrings.jpg',
      submittedById: 'u-ali', submittedAt: h(135),
      approvals: [{ id: 'ap6', action: 'APPROVED', byId: 'u-reza', at: h(132) }],
    }],
    messages: [
      msg('u-ali', 'TEXT', h(5), { body: 'بسته با پیک سپیدار ارسال شد؛ کد رهگیری در برگهٔ ارسال ثبت است.' }),
    ],
  }));

  // ---------------------------------------------------------------
  // ۷) گردن‌آویز — تکمیل و آرشیو
  // ---------------------------------------------------------------
  orders.push(buildOrder({
    orderNumber: orderNumber(),
    type: 'CUSTOMER',
    status: 'COMPLETED',
    title: 'گردن‌آویز میناکاری سبز با نقش بته‌جقه',
    customer: { id: 'c7', name: 'شهاب نیک‌منش', phone: '09123334455' },
    originBranchId: 'loc-mirdamad',
    createdById: 'u-negar',
    createdAt: h(220),
    updatedAt: h(72),
    product: { title: 'گردن‌آویز میناکاری سبز',
      productType: 'گردن‌آویز', karat: '۱۸' },
    measurements: [
      { id: 'w7a', publicId: ulid(), kind: 'INITIAL', value: 6.0, unit: 'گرم', byId: 'u-ali', at: h(200) },
      { id: 'w7b', publicId: ulid(), kind: 'FINAL', value: 6.15, unit: 'گرم', byId: 'u-ali', at: h(90) },
    ],
    completedAt: h(72),
    archivedAt: h(72),
    events: [
      evt('ORDER_CREATED', h(220), 'u-negar', undefined, 'AWAITING_WORKSHOP_REVIEW'),
      evt('WORKSHOP_ACCEPTED', h(210), 'u-ali', 'AWAITING_WORKSHOP_REVIEW', 'DESIGN_IN_PROGRESS'),
      evt('DESIGN_SUBMITTED', h(180), 'u-ali', 'DESIGN_IN_PROGRESS', 'AWAITING_STORE_DESIGN_APPROVAL', { versionNo: 1 }),
      evt('DESIGN_APPROVED', h(170), 'u-negar', 'AWAITING_STORE_DESIGN_APPROVAL', 'IN_PRODUCTION', { versionNo: 1 }),
      evt('READY_TO_SHIP', h(100), 'u-ali', 'IN_PRODUCTION', 'READY_TO_SHIP'),
      evt('SHIPPED', h(90), 'u-ali', 'READY_TO_SHIP', 'SHIPPED'),
      evt('RECEIPT_CONFIRMED', h(76), 'u-negar', 'SHIPPED', 'RECEIVED'),
      evt('ORDER_COMPLETED', h(72), 'u-negar', 'RECEIVED', 'COMPLETED'),
    ],
    designs: [{
      id: 'd7v1', publicId: ulid(), versionNo: 1, imageUrl: '/img/product-necklace.jpg',
      submittedById: 'u-ali', submittedAt: h(180),
      approvals: [{ id: 'ap7', action: 'APPROVED', byId: 'u-negar', at: h(170) }],
    }],
    messages: [
      msg('u-negar', 'TEXT', h(76), { body: 'دریافت شد؛ مشتری خیلی خوشش آمد. ممنون از تیم کارگاه 🌟' }),
    ],
  }));

  // ---------------------------------------------------------------
  // ۸) انگشتر — طرح برای اصلاح برگشته
  // ---------------------------------------------------------------
  orders.push(buildOrder({
    orderNumber: orderNumber(),
    type: 'CUSTOMER',
    status: 'DESIGN_REVISION_REQUESTED',
    title: 'انگشتر میناکاری دو رنگ (سفید و لاجوردی)',
    description: 'طرح دو رنگ؛ مشتری بین سفید و لاجوردی مردد است.',
    customer: { id: 'c8', name: 'نرگس عزیزی', phone: '0912xxxxxx'.replace('xxxxxx', '999000') },
    originBranchId: 'loc-valiasr',
    createdById: 'u-sara',
    createdAt: h(60),
    updatedAt: h(6),
    dueDate: new Date(Date.now() + 7 * 86400_000).toISOString(),
    product: { title: 'انگشتر میناکاری دو رنگ',
      productType: 'انگشتر', karat: '۱۸', sizeNote: 'اندازهٔ ۵۰' },
    measurements: [{ id: 'w8', publicId: ulid(), kind: 'INITIAL', value: 9.0, unit: 'گرم', byId: 'u-reza', at: h(58) }],
    events: [
      evt('ORDER_CREATED', h(60), 'u-sara', undefined, 'AWAITING_WORKSHOP_REVIEW'),
      evt('WORKSHOP_ACCEPTED', h(55), 'u-ali', 'AWAITING_WORKSHOP_REVIEW', 'DESIGN_IN_PROGRESS'),
      evt('DESIGN_SUBMITTED', h(40), 'u-ali', 'DESIGN_IN_PROGRESS', 'AWAITING_STORE_DESIGN_APPROVAL', { versionNo: 1 }),
      evt('DESIGN_REVISION_REQUESTED', h(6), 'u-sara', 'AWAITING_STORE_DESIGN_APPROVAL', 'DESIGN_REVISION_REQUESTED', { versionNo: 1 }),
    ],
    designs: [{
      id: 'd8v1', publicId: ulid(), versionNo: 1, imageUrl: '/img/design-v1.jpg',
      submittedById: 'u-ali', submittedAt: h(40), note: 'حالت لاجوردی',
      approvals: [{ id: 'ap8', action: 'REVISION_REQUESTED', byId: 'u-sara', at: h(6), comment: 'یک حالت سفید هم رندر شود تا به مشتری نشان بدهیم' }],
    }],
    messages: [
      msg('u-sara', 'TEXT', h(6), { body: 'لطفاً یک رندر هم با مینهٔ سفید بفرستید؛ مشتری هنوز بین دو رنگ مردد است.' }),
    ],
    tickets: [{
      id: 't8', publicId: ulid(), subject: 'تغییر رنگ مینه — نیاز به تأیید مجدد مشتری', assigneeSide: 'WORKSHOP',
      description: 'مشتری هنوز بین لاجوردی و سفید مردد است. تا زمانی که جواب قطعی نیامده، رندر سفید را آماده کنید.',
      relatedStatus: 'DESIGN_REVISION_REQUESTED', status: 'OPEN', byId: 'u-sara', createdAt: h(6),
    }],
  }));

  // ---------------------------------------------------------------
  // ۹) سفارش مغازه — منتظر اطلاعات تکمیلی مغازه
  // ---------------------------------------------------------------
  orders.push(buildOrder({
    orderNumber: orderNumber(),
    type: 'STORE',
    status: 'WAITING_FOR_STORE_INFO',
    title: 'ست کادوی همکاران — ۱۰ عدد پلاک میناکاری کوچک',
    purpose: 'کادوی هیئت‌مدیره و همکاران',
    originBranchId: 'loc-mirdamad',
    createdById: 'u-negar',
    createdAt: h(50),
    updatedAt: h(30),
    product: { title: 'پلاک میناکاری کوچک (۱۰ عدد)',
      productType: 'پلاک و تابلو', description: 'نقش و رنگ‌بندی مطابق نمونهٔ تصویری' },
    events: [
      evt('ORDER_CREATED', h(50), 'u-negar', undefined, 'AWAITING_WORKSHOP_REVIEW'),
      evt('STORE_INFO_REQUESTED', h(32), 'u-ali', 'AWAITING_WORKSHOP_REVIEW', 'WAITING_FOR_STORE_INFO', { note: 'تصویر نمونه و ابعاد دقیق پلاک‌ها لازم است' }),
    ],
    messages: [
      msg('u-ali', 'TEXT', h(32), { body: 'لطفاً تصویر نمونه‌ای که مشتری دیده و ابعاد دقیق پلاک‌ها را بفرستید.' }),
    ],
  }));

  // ---------------------------------------------------------------
  // ۱۰) انگشتر — دریافت‌شده (منتظر تکمیل و آرشیو)
  // ---------------------------------------------------------------
  orders.push(buildOrder({
    orderNumber: orderNumber(),
    type: 'CUSTOMER',
    status: 'RECEIVED',
    title: 'انگشتر میناکاری نارنجی کویر با نگین فیروزه',
    customer: { id: 'c10', name: 'کاوه شریفی', phone: '09155556677' },
    originBranchId: 'loc-valiasr',
    createdById: 'u-reza',
    createdAt: h(170),
    updatedAt: h(3),
    product: { title: 'انگشتر میناکاری نارنجی کویر',
      productType: 'انگشتر', karat: '۱۸' },
    measurements: [
      { id: 'w10a', publicId: ulid(), kind: 'INITIAL', value: 10.0, unit: 'گرم', byId: 'u-ali', at: h(160) },
      { id: 'w10b', publicId: ulid(), kind: 'FINAL', value: 10.4, unit: 'گرم', byId: 'u-ali', at: h(20) },
    ],
    receivedAt: h(3),
    events: [
      evt('ORDER_CREATED', h(170), 'u-reza', undefined, 'AWAITING_WORKSHOP_REVIEW'),
      evt('WORKSHOP_ACCEPTED', h(165), 'u-ali', 'AWAITING_WORKSHOP_REVIEW', 'DESIGN_IN_PROGRESS'),
      evt('DESIGN_SUBMITTED', h(150), 'u-ali', 'DESIGN_IN_PROGRESS', 'AWAITING_STORE_DESIGN_APPROVAL', { versionNo: 1 }),
      evt('DESIGN_APPROVED', h(148), 'u-reza', 'AWAITING_STORE_DESIGN_APPROVAL', 'IN_PRODUCTION', { versionNo: 1 }),
      evt('READY_TO_SHIP', h(30), 'u-ali', 'IN_PRODUCTION', 'READY_TO_SHIP'),
      evt('SHIPPED', h(26), 'u-ali', 'READY_TO_SHIP', 'SHIPPED'),
      evt('RECEIPT_CONFIRMED', h(3), 'u-reza', 'SHIPPED', 'RECEIVED'),
    ],
    designs: [{
      id: 'd10v1', publicId: ulid(), versionNo: 1, imageUrl: '/img/product-ring.jpg',
      submittedById: 'u-ali', submittedAt: h(150),
      approvals: [{ id: 'ap10', action: 'APPROVED', byId: 'u-reza', at: h(148) }],
    }],
    messages: [
      msg('u-reza', 'TEXT', h(3), { body: 'بسته سالم رسید و با مشتری هماهنگ شد؛ فردا ساعت ۱۷ تحویل می‌گیرد.' }),
    ],
  }));

  // ---------------------------------------------------------------
  // ۱۱) سفارش ردشده توسط کارگاه — با دلیل
  // ---------------------------------------------------------------
  orders.push(buildOrder({
    orderNumber: orderNumber(),
    type: 'CUSTOMER',
    status: 'REJECTED',
    title: 'سرویس کامل میناکاری چهار تکه با مهلت ده‌روزه',
    description: 'ست کامل گردن، دستبند، گوشواره و انگشتر با یک تم رنگی.',
    customer: { id: 'c11', name: 'شیما روشن', phone: '09177778811' },
    originBranchId: 'loc-mirdamad',
    createdById: 'u-negar',
    createdAt: h(140),
    updatedAt: h(120),
    proposedVoice: { audioUrl: '/voice/msg-workshop-2.mp3', durationSeconds: 21 },
    product: { title: 'سرویس کامل میناکاری چهار تکه', productType: 'ست کامل' },
    rejectReason: 'ظرفیت کارگاه برای سرویس چهار تکه در مهلت ده روز تکمیل است؛ پیشنهاد می‌شود مهلت به سه هفته تغییر کند.',
    events: [
      evt('ORDER_CREATED', h(140), 'u-negar', undefined, 'AWAITING_WORKSHOP_REVIEW'),
      evt('ORDER_REJECTED', h(120), 'u-ali', 'AWAITING_WORKSHOP_REVIEW', 'REJECTED'),
    ],
    messages: [
      msg('u-ali', 'TEXT', h(120), { body: 'متأسفانه در این مهلت نمی‌توانیم سرویس کامل بسازیم. با افزایش مهلت در خدمتیم.' }),
    ],
  }));

  // ---------------------------------------------------------------
  // ۱۲) سفارش لغوشده توسط مغازه
  // ---------------------------------------------------------------
  orders.push(buildOrder({
    orderNumber: orderNumber(),
    type: 'CUSTOMER',
    status: 'CANCELLED',
    title: 'دستبند میناکاری مردانه با مینهٔ سرمه‌ای',
    customer: { id: 'c12', name: 'آرش بهرامی', phone: '09128887766' },
    originBranchId: 'loc-valiasr',
    createdById: 'u-reza',
    createdAt: h(200),
    updatedAt: h(150),
    product: { title: 'دستبند میناکاری مردانه', productType: 'دستبند' },
    cancelReason: 'مشتری از سفارش منصرف شد؛ قبل از آغاز طراحی لغو شد.',
    events: [
      evt('ORDER_CREATED', h(200), 'u-reza', undefined, 'AWAITING_WORKSHOP_REVIEW'),
      evt('ORDER_CANCELLED', h(150), 'u-reza', 'AWAITING_WORKSHOP_REVIEW', 'CANCELLED'),
    ],
  }));

  // ---------------------------------------------------------------
  // ۱۳) گردن‌آویز — در حال طراحی
  // ---------------------------------------------------------------
  orders.push(buildOrder({
    orderNumber: orderNumber(),
    type: 'CUSTOMER',
    status: 'DESIGN_IN_PROGRESS',
    title: 'گردن‌آویز میناکاری لاجوردی با حاشیهٔ مینا سفید',
    customer: { id: 'c13', name: 'مهسا گلستانی', phone: '09332224466' },
    originBranchId: 'loc-mirdamad',
    createdById: 'u-negar',
    createdAt: h(26),
    updatedAt: h(20),
    dueDate: new Date(Date.now() + 8 * 86400_000).toISOString(),
    product: { title: 'گردن‌آویز میناکاری لاجوردی',
      productType: 'گردن‌آویز', karat: '۱۸' },
    measurements: [{ id: 'w13', publicId: ulid(), kind: 'INITIAL', value: 6.8, unit: 'گرم', byId: 'u-ali', at: h(21) }],
    events: [
      evt('ORDER_CREATED', h(26), 'u-negar', undefined, 'AWAITING_WORKSHOP_REVIEW'),
      evt('WORKSHOP_ACCEPTED', h(21), 'u-ali', 'AWAITING_WORKSHOP_REVIEW', 'DESIGN_IN_PROGRESS'),
    ],
    messages: [
      msg('u-ali', 'TEXT', h(20), { body: 'پذیرش شد؛ طرح را تا فردا صبح می‌فرستم.' }),
    ],
  }));

  // ---------------------------------------------------------------
  // ۱۴) سفارش مغازه فوری — در حال ساخت
  // ---------------------------------------------------------------
  orders.push(buildOrder({
    orderNumber: orderNumber(),
    type: 'STORE',
    priority: 'URGENT',
    status: 'IN_PRODUCTION',
    title: 'جنس ویترین فروش آخر فصل — آویزهای کوچک میناکاری',
    purpose: 'تأمین جنس ویترین — کمپین آخر فصل',
    originBranchId: 'loc-valiasr',
    createdById: 'u-sara',
    createdAt: h(70),
    updatedAt: h(12),
    dueDate: new Date(Date.now() + 1 * 86400_000).toISOString(),
    product: { title: 'آویز کوچک میناکاری (۱۲ عدد)',
      productType: 'گردن‌آویز', description: 'رنگ‌بندی گرم؛ ابعاد ۲۰ تا ۲۵ میلی‌متر' },
    measurements: [{ id: 'w14', publicId: ulid(), kind: 'INITIAL', value: 30.0, unit: 'گرم', byId: 'u-ali', at: h(60) }],
    events: [
      evt('ORDER_CREATED', h(70), 'u-sara', undefined, 'AWAITING_WORKSHOP_REVIEW'),
      evt('WORKSHOP_ACCEPTED', h(66), 'u-ali', 'AWAITING_WORKSHOP_REVIEW', 'DESIGN_IN_PROGRESS'),
      evt('DESIGN_SUBMITTED', h(55), 'u-ali', 'DESIGN_IN_PROGRESS', 'AWAITING_STORE_DESIGN_APPROVAL', { versionNo: 1 }),
      evt('DESIGN_APPROVED', h(52), 'u-sara', 'AWAITING_STORE_DESIGN_APPROVAL', 'IN_PRODUCTION', { versionNo: 1 }),
    ],
    designs: [{
      id: 'd14v1', publicId: ulid(), versionNo: 1, imageUrl: '/img/product-earrings.jpg',
      submittedById: 'u-ali', submittedAt: h(55),
      approvals: [{ id: 'ap14', action: 'APPROVED', byId: 'u-sara', at: h(52) }],
    }],
    messages: [
      msg('u-sara', 'TEXT', h(12), { body: 'فردا کمپین شروع می‌شود؛ لطفاً اوضاع را جدی بگیریم ⏰' }),
    ],
  }));

  // ---------------------------------------------------------------
  // ۱۵) ساعت میناکاری — تازه ثبت شده (تنوع محصول: ساعت)
  // ---------------------------------------------------------------
  orders.push(buildOrder({
    orderNumber: orderNumber(),
    type: 'CUSTOMER',
    status: 'AWAITING_WORKSHOP_REVIEW',
    title: 'ساعت میناکاری با صفحهٔ لاجوردی و نقش گل‌های طلایی',
    description: 'صفحهٔ ساعت میناکاری دست‌ساز با بند چرم طبیعی؛ هدیه برای پدر مشتری.',
    customer: { id: 'c15', name: 'فرزاد مقدم', phone: '09124445566' },
    originBranchId: 'loc-mirdamad',
    createdById: 'u-negar',
    createdAt: h(4),
    updatedAt: h(4),
    dueDate: new Date(Date.now() + 9 * 86400_000).toISOString(),
    proposedImage: '/img/product-watch.jpg',
    product: {
      title: 'ساعت میناکاری صفحهٔ لاجوردی',
      description: 'قطر صفحه ۴۰ میلی‌متر، مکانیزم کوارتز، بند چرم',
      productType: 'ساعت میناکاری',
      karat: '۱۸',
      sizeNote: 'صفحهٔ ۴۰ میلی‌متر',
    },
    measurements: [
      { id: 'w15', publicId: ulid(), kind: 'INITIAL', value: 18.5, unit: 'گرم', byId: 'u-negar', at: h(4), note: 'برآورد مغازه' },
    ],
    events: [
      evt('ORDER_CREATED', h(4), 'u-negar', undefined, 'AWAITING_WORKSHOP_REVIEW'),
    ],
    messages: [
      msg('u-negar', 'IMAGE', h(4), { imageUrl: '/img/product-watch.jpg', body: 'نمونهٔ مشابهی که مشتری دید؛ صفحه لاجوردی با نقش گل.' }),
      msg('u-negar', 'TEXT', h(3), { body: 'ممنون؛ فقط لطفاً بند چرم قهوه‌ای تیره باشد.' }),
    ],
  }));

  return orders;
}

// ---------------------------------------------------------------------
// اعلان‌های نمایشی
// ---------------------------------------------------------------------

export function buildSeedNotifications(orders: Order[]): AppNotification[] {
  const n: AppNotification[] = [];
  let i = 0;
  const add = (
    userId: string, order: Order | undefined, eventKey: string,
    title: string, body: string, at: string, read = false,
  ) => {
    i += 1;
    n.push({
      id: `n${i}`, userId,
      orderPublicId: order?.publicId, orderNumber: order?.orderNumber,
      eventKey, title, body, createdAt: at, read,
    });
  };

  const o1 = orders[0], o2 = orders[1], o3 = orders[2], o4 = orders[3],
    o6 = orders[5], o8 = orders[7], o15 = orders[14];

  // o1: ارجاع تأیید معوق به مدیر شعبهٔ ولیعصر
  add('u-sara', o1, 'DESIGN_APPROVAL_ESCALATED', 'تأیید معوق به شما ارجاع شد',
    'تأیید طرح سفارش انگشتر میناکاری بیش از ۲۴ ساعت معوق مانده است؛ تأیید خودکار انجام نمی‌شود.', h(6));
  // o2: طرح جدید در انتظار تأیید میرداماد
  add('u-negar', o2, 'DESIGN_SUBMITTED_NOTIFY_STORE', 'طرح جدید در انتظار تأیید',
    'طرح گردن‌آویز میناکاری برای تأیید ارسال شد. مهلت پاسخ ۲۴ ساعت.', h(9));
  // o3: سفارش جدید برای کارگاه
  add('u-ali', o3, 'ORDER_CREATED_NOTIFY_WORKSHOP', 'سفارش جدید ثبت شد',
    'سفارش گوشوارهٔ میناکاری از گالری ولیعصر برای بررسی کارگاه ثبت شد.', h(2));
  // o4: تیکت پاسخ‌داده‌شده
  add('u-negar', o4, 'ORDER_EVENT', 'تغییر در سفارش در حال ساخت',
    'وزن نهایی انگشتر مردانه ثبت شد؛ اختلاف با وزن اولیه را بررسی کنید.', h(5));
  // o6: ارسال به شعبهٔ ولیعصر
  add('u-sara', o6, 'ORDER_EVENT', 'سفارشی به شعبهٔ شما ارسال شد',
    'گوشوارهٔ حلقه‌ای میناکاری از کارگاه ارسال شد؛ پس از دریافت، تأیید کنید.', h(5));
  // o8: درخواست اصلاح به کارگاه
  add('u-ali', o8, 'DESIGN_REVISION_NOTIFY_WORKSHOP', 'درخواست اصلاح طرح',
    'طرح انگشتر دو رنگ برای اصلاح برگشت داده شد.', h(6));
  // مدیریتی: خلاصهٔ ارجاع برای مدیر مرکزی
  add('u-admin', o1, 'DESIGN_APPROVAL_ESCALATED', 'گزارش ارجاع تأیید معوق',
    'یک تأیید طراحی پس از ۲۴ ساعت به مدیر شعبهٔ ولیعصر ارجاع شد.', h(6));
  // o15: سفارش ساعت جدید برای کارگاه
  add('u-ali', o15, 'ORDER_CREATED_NOTIFY_WORKSHOP', 'سفارش جدید ثبت شد',
    'سفارش ساعت میناکاری از گالری میرداماد برای بررسی کارگاه ثبت شد.', h(4));

  return n;
}

export function buildInitialState(): AppState {
  const orders = buildSeedOrders();
  return {
    seedVersion: SEED_VERSION,
    branches: BRANCHES,
    users: USERS,
    orders,
    notifications: buildSeedNotifications(orders),
    currentUserId: null,
  };
}
