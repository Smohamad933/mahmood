# راهنمای کامل پروژه — برای ایجنت/توسعه‌دهندهٔ بعدی

> این سند «قرارداد پروژه» است. هر تغییری در این مخزن باید با همین قرارداد سازگار باشد.
> آخرین به‌روزرسانی: نسخهٔ ۱٫۱٫۰ — ۱۴۰۵/۰۹/۱۱ (۲۰۲۶-۱۲-۰۲)

---

## ۱. شناسنامهٔ پروژه

| مورد | مقدار |
|---|---|
| نام | سامانهٔ مدیریت سفارش **گالری طلا و جواهر میناکاری** |
| هدف | یکپارچه‌سازی سفارش میان شعبه‌های مغازه و کارگاه: ثبت → طراحی → تأیید طرح → ساخت → ارسال → تحویل در همان شعبهٔ ثبت‌کننده |
| نسخهٔ فعلی | `1.1.0` (ثابت `APP_VERSION` در `frontend/src/lib/root.ts`؛ در README هم هست) |
| زبان/جهت | فارسی، راست‌چین (RTL)، تاریخ‌ها شمسی (Jalali) |
| مخزن | `Smohamad933/mahmood` — شاخهٔ کاری `arena/9a026619-mahmood` |
| ZIP سورس | `https://github.com/Smohamad933/mahmood/archive/refs/heads/arena/9a026619-mahmood.zip` |
| حجم هدف | ~۱۵۰ سفارش در ماه؛ تک‌مجموعه در فاز ۱، آمادهٔ توسعه به چند مجموعه |
| مستند مادر | `docs/ARCHITECTURE.md` (سند معماری v1.3، ۷۵۶ خط) + `README.md` (انتشار) + `docs/WORK-LOG.md` (تاریخچهٔ ۲۳ مرحله) |

## ۲. از کجا شروع کن (چک‌لیست ایجنت جدید)

1. این سند را کامل بخوان (۱۰ دقیقه).
2. `docs/ARCHITECTURE.md` را مرور کن — قراردادهای بخش ۱۶ (نام‌گذاری) و ۱۹ (امنیت) الزامی‌اند.
3. `git log --oneline -20` بزن؛ آخرین کامیت‌ها = آخرین درخواست‌های کاربر.
4. فرانت: `cd frontend && npm install && npm run dev` → `localhost:5173`.
5. تغییرات را فقط روی همین شاخه بده؛ شرط تحویل همیشه: `npm run build` بدون خطا و برای بک‌اند `dotnet publish backend/src/Minakari.Api/Minakari.Api.csproj -c Release` بدون خطا.

## ۳. ساختار پوشه‌ها (قید ثابت — بدون هماهنگی تغییر نده)

```
backend/
  Minakari.sln
  src/Minakari.Api/
    Minakari.Api.csproj      # ASP.NET Core 8 Web API (net8.0)
    Program.cs               # Host + DI + میان‌افزار یکسان‌سازی مسیر IIS
    appsettings.json         # ConnectionStrings / Files / Telegram / Sms / Bale / CalendarTime
    Domain/                  # Enums.cs، Entities.cs
    Infrastructure/          # AppDbContext (snake_case)، UlidGenerator، PhoneNormalizer، CurrentUserProvider
    Modules/                 # Orders / Notifications / Messaging / DesignApproval (سرویس‌ها + سیاست دسترسی)
    Integrations/            # Telegram (فقط با V2Ray محلی) / Bale / Sms / Calendar
    Controllers/             # Auth / Orders / Messages / Admin / Bots — همه [Route("api/v1/...")]
frontend/
  src/
    main.tsx                 # بوت + اعمال فونت از systemConfig قبل از render
    App.tsx                  # HashRouter؛ روت‌های /login، /install، /، /orders، /orders/new، /orders/:publicId، /admin، /system، /account
    components/              # AppShell (سایدبار+هدر+ناوبری موبایل+اعلان‌ها)، ui.tsx (Avatar/EmptyState/...)، WorkflowStepper، ActionOrderCard، ErrorBoundary
    pages/                   # Login / Install / Dashboard / Orders / OrderCreate (ویزارد ۴ گام) / OrderDetail / Admin / SystemSettings / Account
    lib/
      root.ts                # APP_VERSION، ROOT_USERNAME، هش رمز اپراتور، sha256Hex، FONT_OPTIONS، registerCustomFont، applyFontSetting
      systemConfig.ts        # پیکربندی سامانه در localStorage: فونت، تلگرام+V2Ray، SMS، دیتابیس، install
      store.tsx              # Context store + اکشن‌ها (login/logout/updateAccount/createAccount/clearDemoData/چرخهٔ سفارش)
      types.ts mockData.ts   # تایپ‌ها + seed (SEED_VERSION ۱۱ — ۱۵ سفارش نمونه، ۶ کاربر)
      statuses.ts            # STATUS_META (۱۲ وضعیت) + WORKFLOW_STEPS (۹ گام) + STATUS_STEP
      fa.ts jalali.ts        # اعداد فارسی، نرمال‌سازی موبایل، تاریخ شمسی
      weight.ts              # سوت: SOOT_GRAMS = 0.04608
      api.ts                 # API_BASE_URL='/api/v1' + apiFetch
      toast.tsx              # سیستم toast (فایل .tsx — JSX در .ts مجاز نیست!)
  db/schema.sql              # اسکیمای MySQL کامل (در ریشهٔ مخزن)
```

## ۴. نقش‌های کاربری و دسترسی‌ها

Union نقش‌ها در `types.ts`: `RootRole = 'STORE' | 'WORKSHOP' | 'ADMIN' | 'ROOT'`

| نقش | کلید DB | چه می‌بیند | چه می‌کند |
|---|---|---|---|
| **اپراتور سامانه (مخفی)** | `ROOT` | همه‌چیز + کنسول `/system` | نصب، اتصال DB، فونت، تلگرام/V2Ray، SMS، «منطقهٔ خطر»، ایجاد حساب مدیر اصلی؛ در هیچ فهرست UI نیست (فیلتر `role!=='ROOT'` در منوی کاربر و AdminPage) |
| **مدیر مرکزی** | `ADMIN` (`isAdmin:true`) | همهٔ سفارش‌ها | حساب‌ها/شعبه‌ها (`/admin`، کارت «ایجاد حساب کاربری جدید»)، پنل مدیریت |
| **مدیر شعبه** | `STORE` + `isBranchManager` | فقط سفارش‌های شعبهٔ خودش (`originBranchId`) | ثبت سفارش، تأیید/اصلاح طرح، تکمیل اطلاعات، دریافت و بستن پرونده |
| **کارمند شعبه** | `STORE` | فقط سفارش‌های شعبهٔ خودش | مثل مدیر شعبه (مدیریت شعبه‌ها را نمی‌بیند) |
| **کارگاه** | `WORKSHOP` | سفارش‌های کارگاه خودش (`workshopId`) | پذیرش/رد سفارش، درخواست اطلاعات، ارسال طرح، اعلام آمادگی، ثبت وزن‌ها |

کارگاه و استادکار **یک کاربر واحد** است (علی رضایی `u-ali`) — کاربر جدا برای استادکار وجود ندارد.

**دید داده سمت کلاینت** در `store.tsx` و `visibleOrders` پیاده شده؛ معادل سروری: `Modules/Orders/AccessPolicy.cs`. دسترسی واقعی همیشه سمت سرور کنترل می‌شود (پنهان‌کردن UI کافی نیست).

## ۵. گردش کار سفارش (۹ گام — ۱۲ وضعیت)

گام‌ها (`WORKFLOW_STEPS`): ثبت سفارش → بررسی و پذیرش (کارگاه) → طراحی (کارگاه) → تأیید طرح (شعبهٔ ثبت‌کننده) → ساخت → آمادهٔ ارسال → ارسال → تأیید دریافت → تکمیل و آرشیو.

وضعیت‌ها (کلیدهای انگلیسی — هرگز فارسی‌شان را در DB/UI-logic به‌کار نبر؛ برچسب فارسی فقط در `STATUS_META`):
`AWAITING_WORKSHOP_REVIEW` → `WAITING_FOR_STORE_INFO` (برگشتی) → `DESIGN_IN_PROGRESS` → `AWAITING_STORE_DESIGN_APPROVAL` → `DESIGN_REVISION_REQUESTED` (برگشتی) → `IN_PRODUCTION` → `READY_TO_SHIP` → `SHIPPED` → `RECEIVED` → `COMPLETED` + پایانه‌ای‌ها: `REJECTED` (رد کارگاه)، `CANCELLED`.

قواعد مهم: تأیید طرح اجباری قبل از ساخت (مهلت ۲۴ ساعت با کارگر `DesignApprovalEscalationWorker`)، هر سفارش فقط یک محصول، تحویل همان شعبهٔ ثبت‌کننده، وزن‌ها به گرم ذخیره و با سوت ورودی/نمایش (۱ سوت ≈ ۰٫۰۴۶۰۸ گرم، `weight.ts`).

## ۶. قواعد اجباری کدنویسی

1. **دو زبانه بودن**: برچسب‌های UI فارسی؛ کلیدهای DB/API/وضعیت/فیلدها انگلیسی.
2. **شناسه‌ها**: هر موجودیت `public_id` یکتا (ULID-style) دارد؛ در URL و ربات فقط `public_id` — `id` عددی/داخلی هرگز در UI نشان داده نمی‌شود.
3. **CSS = BEM** (بخش ۱۶ سند معماری): `.block__element--modifier`. استایل سراسری فقط در `frontend/src/styles/global.css` (تک‌فایل، با کامنت جداکنندهٔ بخش‌ها).
4. **تست‌ها**: هر عنصر تعاملی `data-testid` و `id` انگلیسی دارد — قرارداد بخش ۱۶.۸؛ الگو: `login-phone`, `order-accept-button`, `system-db-mark`, `install-db-host`, `bottom-nav-menu`…
5. **تاریخ**: همهٔ نمایش‌ها Jalali (`jalali.ts`)؛ ذخیره ISO UTC.
6. **موبایل/شماره**: ورودی موبایل نرمال‌سازی می‌شود (`normalizePhone` در `fa.ts`).
7. **امنیت (بخش ۱۹)**: توکن ربات/کلید پیامک/رمزها هرگز در کد، مخزن یا لاگ نمی‌آیند — فقط متغیر محیطی یا `appsettings.Production.json` خارج از مخزن. رمزها فقط هش (فرانت: SHA-256 با `crypto.subtle`؛ بک‌اند: BCrypt).
8. **آیکون‌ها**: فقط پک `hugeicons-react` (خط ۱٫۵) — lucide ممنوع. الگوی ایمپورت با alias: `import { GemIcon as Gem } from 'hugeicons-react'` تا JSX دست‌نخورده بماند. معادل‌های موجود در git history (کامیت ۵۷۷۷۱۱۷).
9. **ترتیب hooks**: `useMemo` قبل از early-returnها (قانون React).
10. **stringهای تو در تو**: template literal تو در تو داخل JSX prop شکستن tsc — قبلاً به متغیر پیش‌محاسبه‌شده منتقل کن.

## ۷. تم بصری v8 ( BINDING — بازگشت به تم‌های قبلی ممنوع)

- **ممنوع**: تیرهٔ سرمه‌ای کل صفحه (v7)، کرم (v6)، کاشی (v5)، لیوئید-گلاس (v4). کاربر صریحاً رد کرده.
- **v8 slate روشن**: بوم `#F1F5F9`، کارت‌ها سفید، خطوط `#E2E8F0`، متن‌ها `#334155/#0F172A`، برند فیروزه‌ای `#0891B2` (سایهٔ رنگی روی دکمهٔ اصلی)، سایدبار شناور **تیرهٔ سرمه‌ای** (radius 26، margin 14) به‌عنوان کنتراست + ویجت‌های تیرهٔ `.dark-widget`.
- فونت: وزیرمتن پیش‌فرض (باندل‌شده)، شبنم/ساحل CDN، + **فونت دلخواه آپلودی** (FontFace، خانوادهٔ `MinaCustomFont`) از `/system`.
- آیکون‌پک: Huge Icons (هماهنگ با رفرنس Iconly).
- ناوبری موبایل (≤860px): پیل شیشه‌ای روشن پایین صفحه، آیکون‌محور، کپسول سفید برای آیتم فعال، FAB گرادیانی مرکزی (span واقعی `.bottom-nav__fab`)، `left/right` فیزیکی + `env(safe-area-inset-bottom)` + `viewport-fit=cover` در index.html (الزام iOS).
- زنجیرهٔ z-index: ناوبری ۴۴ < backdrop ۴۵ < کشوی منو ۴۶ < اعلان ۹۰ < مودال ۱۰۰ < toast ۲۰۰.
- ریسپانسیو: بلاک‌های media در انتهای global.css؛ قواعد کلیدی ≤860 و ≤560؛ جدول‌ها در موبایل ستون‌حذف‌شده؛ `overflow-x: clip` روی html/body؛ anti-iOS-zoom با font-size 16px تا 860px.

## ۸. دیتابیس و پیکربندی سرور (قید کاربر — دقیقاً رعایت شود)

| مورد | مقدار |
|---|---|
| MySQL | `localhost:5678`، دیتابیس `gallery_mahmood` |
| رشتهٔ اتصال | `ConnectionStrings:Default` در `backend/src/Minakari.Api/appsettings.json` (`Server=localhost;Port=5678;Database=gallery_mahmood;...`) |
| فایل‌ها | خصوصی خارج از ریشهٔ وب: `Files:PrivateStoragePath = t:\storage\files` |
| میزبانی IIS | فرانت روی ریشهٔ `/`، بک‌اند روی ساب‌اپلیکیشن `/api` |
| آدرس API فرانت | نسبی `/api/v1` (`API_BASE_URL` در `lib/api.ts`) |
| نکتهٔ IIS | IIS پیشوند `/api` را حذف می‌کند و درخواست با `/v1/...` می‌رسد؛ میان‌افزار در `Program.cs` آن را به `/api/v1/...` بازنویسی می‌کند تا `[Route("api/v1/...")]` کنترلرها در هر دو حالت درست کار کنند |
| نام‌گذاری DB | جدول/ستون snake_case (`EFCore.NamingConventions`)؛ هم‌خوان با `db/schema.sql` |
| اسکیما | `db/schema.sql` — همهٔ جدول‌ها `public_id` دارند؛ FKها کامل |

پیش‌فرض‌های فرانت (`systemConfig.ts` و صفحهٔ `/install`) هم با همین مقادیر پر می‌شوند.

## ۹. State و کلیدهای localStorage (نسخهٔ فرانت‌اند مستقل)

| کلید | محتوا |
|---|---|
| `minakari-state-v1` | کل AppState: `users (DemoUser[])`, `branches`, `orders (Order[] کامل با events/messages/attachments)`, `notifications`, `currentUserId`, `seedVersion` — با `SEED_VERSION` migration می‌شود (نسخهٔ ناهم‌خوان → بازseed) |
| `minakari-system-config` | SystemConfig: `fontId`, `fontCustom`, `telegram{...v2rayConfig}`, `sms{...}`, `database{...}`, `install{completed,completedAt,adminUsername}` |
| — | بوت: `main.tsx` فونت را از systemConfig اعمال می‌کند (`applyFontSetting`) |

`DemoUser`: `id, publicId, name, phone, role, branchId, isBranchManager?, isAdmin?, jobTitle, hue, username?, passwordHash?, avatarUrl?, everLoggedIn?`.

اکشن‌های استور (`store.tsx`): `login, logout, updateAccount(userId,{username,passwordHash,avatarUrl}), createAccount({name,username,passwordHash,role,branchId,phone?,jobTitle?}), clearDemoData (حذف کاربران نمونهٔ ثابت u-admin/u-sara/u-reza/u-negar/u-ali + همهٔ سفارش‌ها؛ حفظ ROOT و حساب‌های واقعی), createOrder, acceptOrder, requestInfo, provideInfo, rejectOrder, cancelOrder, submitDesign, approveDesign, requestRevision, markReady, shipOrder, confirmReceipt, completeOrder, addMeasurement, postMessage, createTicket, closeTicket, markAllNotificationsRead, markNotificationRead, resetDemo`.

## ۱۰. حساب مخفی اپراتور سامانه (محرمانه)

- وجودش فقط در کد است: `frontend/src/lib/root.ts` — ثابت `ROOT_USERNAME` و هش SHA-256 `ROOT_PASSWORD_SHA256` (شروع: `cb9f119…8360`). در `mockData.ts` کاربر `u-root` با `username` همان ثابت.
- ورود: در فیلد «نام کاربری یا شمارهٔ موبایل» صفحهٔ ورود → ناوبری خودکار به `/system`.
- **قید مطلق**: رمز خامِ این حساب هرگز در هیچ فایل، لاگ، پیام یا مستند نوشته نمی‌شود — فقط هش در کد. در هیچ فهرست UI نمایش داده نمی‌شود. اگر کاربر رمز جدید خواست: فقط هش جدید در root.ts جایگزین می‌شود.
- قابلیت‌ها فقط از `/system`: فونت (شامل آپلود)، تلگرام+V2Ray (چسباندن کانفیگ کامل، استخراج SOCKS، قالب آماده)، SMS، دیتابیس، احراز حساب مدیر، منطقهٔ خطر، بازنشانی دادهٔ محلی.

## ۱۱. بیلد، اجرا، انتشار (شرط تحویل)

```bash
# فرانت — باید بدون خطا باشد:
cd frontend && npm run build        # = tsc && vite build → خروجی frontend/dist/

# بک‌اند — باید بدون خطای کامپایل باشد:
dotnet publish backend/src/Minakari.Api/Minakari.Api.csproj -c Release

# اجرای محلی بک‌اند:
dotnet run --project backend/src/Minakari.Api   # http://localhost:5000
```

- توسعهٔ فرانت: `npm run dev` (پورت ۵۱۷۳، host 0.0.0.0)؛ پراکسی `/api` → `localhost:5000`.
- انتشار IIS: خروجی `dist` در ریشهٔ سایت؛ خروجی publish بک‌اند در ساب‌اپ `/api` (ASP.NET Core Module).
- محیط سندباکس agent: SDK دات‌نت و MySQL نصب نیست — بک‌اند فقط ایستا قابل بازبینی است؛ publish را کاربر روی سرور می‌زند.

## ۱۲. وضعیت فعلی و کارهای باز (TODO)

انجام‌شده (تا ۱٫۱٫۰): اسکلت معماری، اسکیمای DB، بک‌اند ماژولار کامل (کد، بدون اجرا)، فرانت‌اند کامل دمو، تم v8، Huge Icons، ریسپانسیو ممیزی‌شده، ورود فاینال (یوزر/پس هش‌شده)، `/account` (یوزر/پس/عکس)، ایجاد حساب در پنل ادمین، `/install` سه‌گامی، کنسول `/system` کامل، ErrorBoundary، منطقهٔ خطر.

**باز است:**
1. اتصال store فرانت به API واقعی (`lib/api.ts` آماده است؛ store فعلی localStorage) — جانشینی تدریجی با همان قرارداد مسیرها.
2. اجرا/publish واقعی بک‌اند روی سرور و تست میان‌افزار `/v1` با IIS.
3. کارگرهای اعلان: انتخاب پنل پیامک (فعلاً `Sms:Enabled=false`) و ارائه‌دهندهٔ تقویم (`CalendarTime:ProviderBaseUrl` خالی).
4. توکن ربات تلگرام/بله فقط با متغیر محیطی؛ V2Ray روی سرور نصب شود (کونفیگ کارگاه در `/system` قابل دانلود است).
5. تغییر رمزهای نمونهٔ seed (همه `1234`) توسط مدیر واقعی از `/account`.
6. تست E2E روی data-testidها (قرارداد §16.8 آماده است).
7. مهاجرت `SmsSenderFactory`/`CalendarTimeProvider` وقتی سرویس انتخاب شد.

## ۱۳. دام‌های شناخته‌شده (دوباره تکرار نکن)

- `lucide-react` حذف شده — آیکون فقط از `hugeicons-react` (لیست معادل‌ها در کامیت `5777117`).
- JSX در فایل `.ts` خطای tsc → toast و کامپوننت‌ها حتماً `.tsx`.
- `useMemo` بعد از early-return → خطای قانون hooks.
- ویرایش‌های موازی `edit_file` روی **یک فایل** → یک ویرایش بی‌صدا گم می‌شود؛ ترتیبی برو و بعد از هر ویرایش ساختاری sed/grep کن.
- تم‌های v4/v5/v6/v7 رد شده‌اند — نساز دوباره.
- template literal تو در تو در prop → TS1005.
- `CreateOrderInput` در `store.tsx` تعریف شده نه `types.ts`.
- در سافاری: `inset-inline` برای موقعیت fixed ناوبری مشکل‌ساز بود → فیزیکی (`left/right`)؛ padding روی `svg` برای FAB هم → عنصر واقعی.
- `data URL` فونت/عکس بزرگ در localStorage → سقف ۵MB فونت، ۲MB عکس.

## ۱۴. سبک پاسخ به کاربر

- فارسی، خلاصه، بدون اصطلاح فنی انبوه؛ کامیت + پوش به همان شاخه؛ پس از هر تحویل، لینک ZIP را راستی‌آزمایی کن (HTTP 200 + وجود فایل تغییر اخیر داخل zip).
- درخواست UI بدون اسکرین‌شات → ممیزی ایستای CSS/ساختار، حدس‌زنی ممنوع؛ با اسکرین‌شات → فقط همان قسمت.
