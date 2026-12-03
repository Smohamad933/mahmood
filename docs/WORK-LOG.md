# شرح کامل کار — گزارش پیاده‌سازی

> این سند شرح تمام کارهای انجام‌شده روی این مخزن است؛ برای هر بخش، محل فایل‌ها و نگاشت آن به سند معماری (`docs/ARCHITECTURE.md`) آمده است.

## ۱. خلاصه

این مخزن از یک `README.md` خالی شروع شد و در چند مرحلهٔ پیاپی به وضعیت فعلی رسید:

| مرحله | خروجی |
|---|---|
| ۱ | سند معماری نسخهٔ ۱.۳ فارسی در `docs/ARCHITECTURE.md` |
| ۲ | اسکیمای کامل MySQL در `db/schema.sql` طبق قراردادهای بخش ۱۴ و ۱۵ |
| ۳ | اسکلت بک‌اند ASP.NET Core (معماری یکپارچهٔ ماژولار) در `backend/` |
| ۴ | فرانت‌اند React + TypeScript راست‌چین با سیستم طراحی «زری» در `frontend/` |
| ۵ | ویس‌های واقعی فارسی برای چت نمایشی (دو گویندهٔ جدا برای مغازه و کارگاه) |
| ۶ | اصلاحات کاربر: تنوع محصول، تیکت با موضوع/توضیحات/ویس، ادغام کارگاه و استادکار |
| ۷ | ارتقای رابط کاربری بر اساس ۵ رفرنس تأییدشده (Celoxis، Coursie، rushl، PMO، ویجت‌های تیره) |
| ۸ | بازطراحی صف کار و «نیازهای اقدام شما» به‌شکل کارت‌های کرم تأییدشده |

## ۲. ساختار مخزن — فایل به فایل

```text
mahmood/
├── README.md                     # راهنمای اصلی: اجرا، کاربران نمایشی، قراردادها
├── docs/
│   ├── ARCHITECTURE.md           # سند معماری و نیازها (نسخهٔ ۱.۳، عیناً تأییدشده)
│   └── WORK-LOG.md               # همین سند — شرح کامل کار
├── db/
│   └── schema.sql                # DDL کامل MySQL؛ اجرای مستقیم روی سرور
└── backend/
    ├── Minakari.sln              # راه‌حل ویژوال استودیو
    └── src/Minakari.Api/
        ├── Minakari.Api.csproj   # net8.0 + Pomelo + NamingConventions + BCrypt + Swashbuckle
        ├── Program.cs            # ثبت DI: DbContext، ماژول‌ها، یکپارچه‌سازی‌ها، دو HostedService
        ├── appsettings.json      # پیکربندی بدون هیچ رمز/توکن (فقط از متغیر محیطی)
        ├── Domain/
        │   ├── Enums.cs          # کلیدهای ثابت وضعیت‌ها (OrderStatusKeys) + همهٔ enumها
        │   └── Entities.cs       # ۲۳ موجودیت هم‌تراز با جدول‌های schema.sql
        ├── Infrastructure/
        │   ├── AppDbContext.cs   # DbContext + ایندکس یکتای ارجاع و idempotency اعلان
        │   ├── UlidGenerator.cs  # ULID ۲۶نویسه‌ای برای public_id (بخش ۱۵.۲)
        │   ├── PhoneNormalizer.cs# یکسان‌سازی شماره (ارقام فارسی/عربی → 09xxxxxxxxx؛ بخش ۱۱.۱)
        │   └── CurrentUserProvider.cs # اسکلت احراز هویت (در کامل‌سازی → JWT)
        ├── Modules/
        │   ├── Orders/
        │   │   ├── OrderStatusFlow.cs    # نقشهٔ گذارهای مجاز + کلیدهای رویداد و اعلان
        │   │   ├── OrderDtos.cs          # CreateOrderRequest، OrderDetailsResponse و…
        │   │   ├── AccessPolicy.cs       # فیلتر دسترسی بر نقش/شعبه (بخش ۴.۳) + مدیر ارجاع
        │   │   ├── OrderNumberGenerator.cs # شمارهٔ خوانا با تراکنش Serializable و FOR UPDATE
        │   │   └── OrderService.cs       # تمام عملیات گردش کار (ثبت تا آرشیو)
        │   ├── Messaging/ChatService.cs  # پیام، تیکت (موضوع+توضیحات+ویس)، درخواست تغییر
        │   ├── Notifications/
        │   │   ├── NotificationService.cs      # صف پایدار با idempotency_key یکتا
        │   │   └── NotificationDispatchWorker.cs # ارسال InApp/SMS با backoff و SKIPPED امن
        │   └── DesignApproval/DesignApprovalEscalationWorker.cs # ارجاع ۲۴ساعتهٔ یک‌بارمصرف
        ├── Integrations/
        │   ├── Calendar/CalendarTimeProvider.cs # ساعت همگام‌شده + حالت کاهش‌یافتهٔ قطعی API
        │   ├── Sms/ISmsSender.cs         # ماژول قابل‌تعویض پنل پیامکی (فعلاً Null)
        │   ├── Telegram/TelegramBotService.cs   # اتصال فقط از V2Ray محلی (بخش ۱۲)
        │   └── Bale/BaleBotService.cs           # اتصال مستقیم
        └── Controllers/
            ├── AuthController.cs        # ورود موبایل+رمز (BCrypt) — اسکلت JWT
            ├── OrdersController.cs      # مسیرهای بخش ۱۷ با public_id
            ├── MessagesController.cs    # پیام‌ها و تیکت‌ها
            ├── AdminController.cs       # کاربران/شعبه‌ها/عضویت/audit-log + ماسک شماره
            └── BotsController.cs        # تأیید دو مرحله‌ای ربات + لینک دستی + درخواست تصویر

└── frontend/
    ├── package.json / vite.config.ts / tsconfig.json
    ├── index.html                    # rtl، فونت وزیرمتن، آیکون gem
    ├── public/
    │   ├── img/                      # ۷ تصویر واقعی محصول/طرح میناکاری (تولیدشده)
    │   └── voice/                    # ۲ ویس واقعی فارسی (گویندهٔ مغازه و کارگاه)
    └── src/
        ├── main.tsx / App.tsx        # Provider + HashRouter + مسیرها + RequireAuth
        ├── styles/global.css         # سیستم طراحی «زری» + لایه‌های v2/v3 رفرنس‌محور
        ├── lib/
        │   ├── types.ts              # مدل TS هم‌تراز با موجودیت‌ها
        │   ├── statuses.ts           # برچسب/رنگ/آیکون و رنگ توپُر وضعیت‌ها + گام‌های گردش کار
        │   ├── jalali.ts             # تقویم شمسی، زمان نسبی، شمارش معکوس فارسی
        │   ├── fa.ts                 # ارقام فارسی، وزن، نرمال‌سازی شماره موبایل
        │   ├── mockData.ts           # ۱۵ سفارش دمو در همهٔ وضعیت‌ها + اعلان‌ها
        │   ├── store.tsx             # وضعیت کل اپ + ۱۸ اکشن گردش کار + نقش‌ها و صف کار
        │   ├── toast.tsx             # اعلان لحظه‌ای
        ├── components/
        │   ├── ui.tsx                # نشان‌ها، آواتار، مودال، لایت‌باکس، JalaliPicker،
        │   │                         #   VoicePlayer، PillProgress، CountdownRing، EmptyState
        │   ├── AppShell.tsx          # سایدبار شناور روشن + هدر + کشوی اعلان‌ها + منوی کاربر
        │   ├── WorkflowStepper.tsx   # تایم‌لاین افقی ۹مرحله‌ای به‌سبک PMO
        │   └── ActionOrderCard.tsx   # کارت اقدام/صف کار کرم (مکاپ نهایی)
        └── pages/
            ├── LoginPage.tsx         # ورود + انتخاب کاربر نمایشی + پنل معرفی
            ├── DashboardPage.tsx     # آمار متحرک، نیازهای اقدام، صف کار، ویجت تیرهٔ تمرکز،
            │                         #   نمودار هفتگی، ردیف‌های فعالیت
            ├── OrdersPage.tsx        # دو نمای صف کار (کارت کرم) و جدول + فیلترها + آرشیو
            ├── OrderCreatePage.tsx   # ویزارد ۳مرحله‌ای ثبت سفارش با نوع محصول و موعد شمسی
            ├── OrderDetailPage.tsx   # پروندهٔ سفارش: استپر، اقدام‌ها، طرح و تأیید، چت ویس‌دار،
            │                         #   تیکت (موضوع+توضیحات+ویس)، وزن‌ها، تاریخچه
            └── AdminPage.tsx         # پنل مدیر مرکزی: کاربران/شعبه‌ها/skeletonAudit/وضعیت سرویس‌ها
```

## ۳. نگاشت نیازهای سند معماری به پیاده‌سازی

| نیازمندی سند | محل پیاده‌سازی |
|---|---|
| دو نقش مغازه/کارگاه + مدیر مرکزی + مدیر شعبه (۴.۲، ۴.۳) | `AccessPolicy.cs` (بک)، `store.tsx → visibleOrders` و `MembershipRole` (فرانت) |
| تحویل فقط به شعبهٔ ثبت‌کننده (اصل ۱) | `orders.originating_location_id` و قفل `ConfirmReceipt` روی همان شعبه |
| یک محصول در هر سفارش (بخش ۵) | جدول `order_products` با `UNIQUE(order_id)` و `OrderProduct` یک‌به‌یک |
| انواع محصول (انگشتر، گردن‌آویز، ساعت و…) | `order_products.product_type`، `OrderProduct.ProductType`، فیلد «نوع محصول» در ویزارد و چیپ‌ها |
| طراحی اجباری و ساخت پس از تأیید (۶.۲) | نقشهٔ گذارها در `OrderStatusFlow` — گذار مستقیم به `IN_PRODUCTION` از هر وضعیت دیگری ناممکن است |
| ارجاع ۲۴ساعتهٔ یک‌بارمصرف (۶.۳) | `DesignApprovalEscalationWorker` + `UNIQUE(order_id, design_version_id)` در `design_approval_escalations` |
| تأیید خودکار ممنوع (۶.۳) | ورکر فقط ارجاع/اعلان می‌سازد؛ گذار وضعیت ندارد |
| تیکت مستقل با موضوع/توضیحات/ویس (بخش ۹) | `tickets.description`، ویس به‌صورت Message متصل به تیکت؛ UI کامل در `TicketsTab` |
| صف پیامک و جلوگیری از تکرار (۱۰.۳، ۱۸) | `notifications.idempotency_key UNIQUE` + `SKIPPED/SMS_DISABLED` تا اتصال پنل |
| تطبیق شمارهٔ ربات (۱۱.۱) | `PhoneNormalizer` + کد یک‌بارمصرف هش‌شده با انقضا و سقف تلاش در `BotsController` |
| تلگرام فقط از V2Ray (۱۲) | `TelegramBotService` با `WebProxy` محلی و لاگ بدون توکن |
| UTC در پایگاه، شمسی در UI (بخش ۸) | همهٔ ستون‌های زمان `DATETIME(6)` با مقدار UTC؛ نمایش با `Intl` و `fa-IR-u-ca-persian` |
| قرارداد ID (بخش ۱۵) | `id BIGINT` داخلی، `public_id CHAR(26) ULID`، `order_number` با شمارندهٔ تراکنشی |
| ID/CSS/testid در UI (بخش ۱۶) | کلاس‌های BEM (`need-card__title`)، `id`های ثابت فرم‌ها، `data-testid` روی کنترل‌های کلیدی |
| مسیرهای API با public_id (بخش ۱۷) | `OrdersController` و بقیهٔ کنترلرها |

## ۴. تجربهٔ کاربری — تصمیم‌های طراحی

- **هویت بصری:** پالت عاج/طلایی با فونت وزیرمتن؛ سیستم طراحی «زری» با لایه‌های v2 (رفرنس‌های داشبوردی) و v3 (کارت‌های اقدام).
- **کارت اقدام کرم (`ActionOrderCard`):** طبق مکاپ نهایی — پرکنندهٔ یکدست کرم گرم، قاب `#f1e3bd`، سایهٔ ثابت طلایی، عنوان بولد + `ORD-… — زمان` + پیل‌های وضعیت/فوریت + حلقهٔ شمارش یا دایرهٔ آیکون وضعیت + فلش.
- **نشان‌های وضعیت توپُر:** ۱۲ رنگ ثابت با دایرهٔ تیرهٔ آیکون (رفرنس rushl)؛ رنگ‌ها در `statuses.ts → STATUS_META.solidBg`.
- **تایم‌لاین گردش کار:** گره‌های ۳۸px آیکون‌دار؛ گرهٔ فعلی توپُر مشکی با چیپ شمارهٔ مرحله (رفرنس PMO).
- **ویجت‌های تیره:** «قدیمی‌ترین انتظار تأیید» در داشبورد و «مهلت تأیید طراحی» در پرونده با عدد درشت `hh:mm` و نوار کپسولی پیشرفت بین زمان ارسال و پایان مهلت (رفرنس کارت پرواز).
- **سایدبار روشن شناور** با کارت تیرهٔ برند در پایین (رفرنس Celoxis/Coursie).
- **دموی زنده:** ۱۵ سفارش در تمام وضعیت‌ها (فوری معوق، ارسال‌شده، در ساخت با وزن نهایی، رد/لغو با دلیل، آرشیو)، اعلان‌ها، ویس واقعی و تصاویر واقعی محصول؛ داده در `localStorage` با `SEED_VERSION` نسخه‌گذاری شده تا پس از تغییر ساختار بازنشانی شود.

## ۵. کیفیت و بررسی‌های انجام‌شده

- `tsc --noEmit` بدون خطا؛ `vite build` موفق (خروجی نهایی ~۴۶۳KB جاوااسکریپت + ~۶۱KB CSS).
- سرور توسعه روی `0.0.0.0:5173` با `allowedHosts: true` برای پیش‌نمایش زنده؛ مسیرهای `img/*` و `voice/*` با 200 سرو می‌شوند.
- اصلاح عمدی خطاهای شناخته‌شده در مسیر توسعه: نامگذاری آیکون‌ها، JSX در فایل `.ts`، قوانین هوک‌ها (useMemo بعد از early-return)، و ناسازگاری امضای `createTicket`.

## ۶. کارهای باقی‌مانده تا نسخهٔ قابل‌استقرار

1. JWT واقعی و ورود چندمرحله‌ای؛ ثبت AuditLog روی همهٔ اکشن‌های حساس.
2. بارگذاری واقعی فایل/ویس (multipart) در `Attachment` با ذخیرهٔ خصوصی.
3. اتصال فرانت به API (لایهٔ `store.tsx` همین حالا آمادهٔ جایگزینی با fetch است).
4. پیاده‌سازی کامل ربات‌ها روی صف اعلان + تطبیق نهایی شماره در API بله.
5. تست‌های خودکار: واحد برای `OrderStatusFlow`، `PhoneNormalizer` و `OrderNumberGenerator`؛ E2E با `data-testid`ها.
