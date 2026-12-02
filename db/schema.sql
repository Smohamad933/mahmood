-- =====================================================================
-- میناکاری — اسکیمای MySQL
-- طبق سند معماری نسخهٔ ۱.۳ (بخش ۱۴ مدل داده و بخش ۱۵ قرارداد ID)
-- قواعد: id = BIGINT UNSIGNED AUTO_INCREMENT، public_id = CHAR(26) ULID،
--         کلید خارجی = {entity}_id، زمان‌ها UTC (DATETIME(6))، جدول‌ها جمع snake_case
-- =====================================================================

SET NAMES utf8mb4;
SET time_zone = '+00:00';

CREATE DATABASE IF NOT EXISTS minakari
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
USE minakari;

-- ---------------------------------------------------------------------
-- سازمان و شعبه‌ها
-- ---------------------------------------------------------------------

CREATE TABLE organizations (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  public_id   CHAR(26)        NOT NULL,
  name        VARCHAR(120)    NOT NULL,
  created_at  DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at  DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  UNIQUE KEY uq_organizations_public_id (public_id)
) ENGINE=InnoDB;

CREATE TABLE locations (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  public_id       CHAR(26)        NOT NULL,
  organization_id BIGINT UNSIGNED NOT NULL,
  name            VARCHAR(120)    NOT NULL,
  kind            VARCHAR(16)     NOT NULL,             -- STORE / WORKSHOP
  code            VARCHAR(16)     NULL,                 -- کد شعبه در شمارهٔ سفارش (فرمت نهایی: تصمیم بخش ۲۱.۵)
  phone           VARCHAR(32)     NULL,
  address         VARCHAR(255)    NULL,
  is_active       TINYINT(1)      NOT NULL DEFAULT 1,
  created_at      DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at      DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  UNIQUE KEY uq_locations_public_id (public_id),
  KEY ix_locations_organization (organization_id),
  CONSTRAINT fk_locations_organization FOREIGN KEY (organization_id) REFERENCES organizations (id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- کاربران و عضویت
-- ---------------------------------------------------------------------

CREATE TABLE users (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  public_id       CHAR(26)        NOT NULL,
  full_name       VARCHAR(120)    NOT NULL,
  mobile_number   VARCHAR(16)     NOT NULL,             -- نرمال‌شده به 09xxxxxxxxx
  password_hash   VARCHAR(255)    NOT NULL,             -- هش امن؛ هرگز متن ساده
  is_central_admin TINYINT(1)     NOT NULL DEFAULT 0,
  is_active       TINYINT(1)      NOT NULL DEFAULT 1,
  created_at      DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at      DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_public_id (public_id),
  UNIQUE KEY uq_users_mobile (mobile_number)
) ENGINE=InnoDB;

-- نقش عملیاتی در سطح عضویت نگهداری می‌شود: STORE / WORKSHOP
-- مدیر شعبه = STORE با is_branch_manager=1 (نقش سوم ایجاد نمی‌شود)
CREATE TABLE user_memberships (
  user_id            BIGINT UNSIGNED NOT NULL,
  location_id        BIGINT UNSIGNED NOT NULL,
  role               VARCHAR(16)     NOT NULL,
  is_branch_manager  TINYINT(1)      NOT NULL DEFAULT 0,
  can_approve_design TINYINT(1)      NOT NULL DEFAULT 1,
  is_active          TINYINT(1)      NOT NULL DEFAULT 1,
  created_at         DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at         DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (user_id, location_id),
  KEY ix_memberships_location (location_id),
  CONSTRAINT fk_memberships_user FOREIGN KEY (user_id) REFERENCES users (id),
  CONSTRAINT fk_memberships_location FOREIGN KEY (location_id) REFERENCES locations (id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- مشتریان
-- ---------------------------------------------------------------------

CREATE TABLE customers (
  id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  public_id     CHAR(26)        NOT NULL,
  full_name     VARCHAR(120)    NOT NULL,
  mobile_number VARCHAR(16)     NOT NULL,               -- نرمال‌شده؛ مبنای تطبیق ربات
  note          VARCHAR(255)    NULL,
  created_at    DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at    DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  UNIQUE KEY uq_customers_public_id (public_id),
  UNIQUE KEY uq_customers_mobile (mobile_number)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- سفارش‌ها و اجزای پرونده
-- ---------------------------------------------------------------------

CREATE TABLE orders (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  public_id         CHAR(26)        NOT NULL,
  order_number      VARCHAR(24)     NOT NULL,           -- ORD-1405-000123؛ با تراکنش و شمارندهٔ امن
  organization_id   BIGINT UNSIGNED NOT NULL,
  originating_location_id BIGINT UNSIGNED NOT NULL,   -- شعبهٔ ثبت‌کننده (تحویل به همین شعبه)
  workshop_location_id    BIGINT UNSIGNED NULL,       -- کارگاه مسئول
  created_by_user_id      BIGINT UNSIGNED NOT NULL,
  customer_id       BIGINT UNSIGNED NULL,               -- NULL = سفارش مغازه
  type              VARCHAR(16)     NOT NULL,           -- CUSTOMER / STORE
  priority          VARCHAR(16)     NOT NULL DEFAULT 'NORMAL',  -- URGENT / NORMAL
  status            VARCHAR(40)     NOT NULL,           -- کلید ثابت انگلیسی (بخش ۷)
  purpose           VARCHAR(255)    NULL,               -- هدف سفارش مغازه
  title             VARCHAR(160)    NOT NULL,
  description       TEXT            NULL,
  due_date_utc      DATETIME(6)     NULL,               -- موعد تحویل؛ مستقل از فوریت
  reject_reason     VARCHAR(500)    NULL,
  cancel_reason     VARCHAR(500)    NULL,
  submitted_at_utc  DATETIME(6)     NULL,               -- زمان ثبت سفارش
  shipped_at_utc    DATETIME(6)     NULL,
  received_at_utc   DATETIME(6)     NULL,
  completed_at_utc  DATETIME(6)     NULL,
  archived_at_utc   DATETIME(6)     NULL,
  workflow_version_id BIGINT UNSIGNED NULL,
  created_at        DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at        DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  UNIQUE KEY uq_orders_public_id (public_id),
  UNIQUE KEY uq_orders_number (order_number),
  KEY ix_orders_status_priority (status, priority),
  KEY ix_orders_originating (originating_location_id, status),
  KEY ix_orders_workshop (workshop_location_id, status),
  KEY ix_orders_customer (customer_id),
  CONSTRAINT fk_orders_organization FOREIGN KEY (organization_id) REFERENCES organizations (id),
  CONSTRAINT fk_orders_originating FOREIGN KEY (originating_location_id) REFERENCES locations (id),
  CONSTRAINT fk_orders_workshop FOREIGN KEY (workshop_location_id) REFERENCES locations (id),
  CONSTRAINT fk_orders_creator FOREIGN KEY (created_by_user_id) REFERENCES users (id),
  CONSTRAINT fk_orders_customer FOREIGN KEY (customer_id) REFERENCES customers (id)
) ENGINE=InnoDB;

-- محصول سفارش؛ هر سفارش در فاز اول دقیقاً یک محصول (رابطهٔ یک‌به‌یک برای توسعهٔ آسان)
CREATE TABLE order_products (
  id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  public_id     CHAR(26)        NOT NULL,
  order_id      BIGINT UNSIGNED NOT NULL,
  title         VARCHAR(160)    NOT NULL,
  product_type  VARCHAR(40)     NULL,                 -- انگشتر/گردن‌آویز/گوشواره/دستبند/ساعت/ست/…
  description   TEXT            NULL,
  karat         VARCHAR(16)     NULL,                 -- عیار
  stone_note    VARCHAR(160)    NULL,
  size_note     VARCHAR(160)    NULL,
  created_at    DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at    DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  UNIQUE KEY uq_order_products_public_id (public_id),
  UNIQUE KEY uq_order_products_order (order_id),
  CONSTRAINT fk_order_products_order FOREIGN KEY (order_id) REFERENCES orders (id)
) ENGINE=InnoDB;

-- وزن اولیه و نهایی؛ هر اندازه‌گیری رکورد مستقل است و مقدار قبلی بازنویسی نمی‌شود
CREATE TABLE order_measurements (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  public_id       CHAR(26)        NOT NULL,
  order_id        BIGINT UNSIGNED NOT NULL,
  kind            VARCHAR(16)     NOT NULL,             -- INITIAL / FINAL
  value           DECIMAL(10,3)   NOT NULL,
  unit            VARCHAR(16)     NOT NULL DEFAULT 'GRAM',
  note            VARCHAR(255)    NULL,
  recorded_by_user_id BIGINT UNSIGNED NOT NULL,
  recorded_at_utc DATETIME(6)     NOT NULL,
  created_at      DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  UNIQUE KEY uq_order_measurements_public_id (public_id),
  KEY ix_order_measurements_order (order_id, kind),
  CONSTRAINT fk_measurements_order FOREIGN KEY (order_id) REFERENCES orders (id),
  CONSTRAINT fk_measurements_user FOREIGN KEY (recorded_by_user_id) REFERENCES users (id)
) ENGINE=InnoDB;

-- نسخه‌های طرح؛ ارسال هر نسخهٔ جدید، مهلت ۲۴ساعتهٔ تازه آغاز می‌کند
CREATE TABLE design_versions (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  public_id       CHAR(26)        NOT NULL,
  order_id        BIGINT UNSIGNED NOT NULL,
  version_no      INT UNSIGNED    NOT NULL,
  note            VARCHAR(500)    NULL,
  submitted_by_user_id BIGINT UNSIGNED NOT NULL,
  submitted_at_utc DATETIME(6)    NOT NULL,
  created_at      DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  UNIQUE KEY uq_design_versions_public_id (public_id),
  UNIQUE KEY uq_design_versions_order_version (order_id, version_no),
  CONSTRAINT fk_design_versions_order FOREIGN KEY (order_id) REFERENCES orders (id),
  CONSTRAINT fk_design_versions_user FOREIGN KEY (submitted_by_user_id) REFERENCES users (id)
) ENGINE=InnoDB;

-- تأیید یا درخواست اصلاح طرح؛ تأییدکننده و زمان ذخیره می‌شوند
CREATE TABLE design_approvals (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  public_id         CHAR(26)        NOT NULL,
  design_version_id BIGINT UNSIGNED NOT NULL,
  order_id          BIGINT UNSIGNED NOT NULL,
  action            VARCHAR(16)     NOT NULL,           -- APPROVED / REVISION_REQUESTED
  comment           VARCHAR(500)    NULL,
  decided_by_user_id BIGINT UNSIGNED NOT NULL,
  decided_at_utc    DATETIME(6)     NOT NULL,
  created_at        DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  UNIQUE KEY uq_design_approvals_public_id (public_id),
  KEY ix_design_approvals_version (design_version_id),
  CONSTRAINT fk_approvals_version FOREIGN KEY (design_version_id) REFERENCES design_versions (id),
  CONSTRAINT fk_approvals_order FOREIGN KEY (order_id) REFERENCES orders (id),
  CONSTRAINT fk_approvals_user FOREIGN KEY (decided_by_user_id) REFERENCES users (id)
) ENGINE=InnoDB;

-- ارجاع تأیید معوق به مدیر شعبه پس از ۲۴ ساعت؛ فقط یک‌بار ثبت می‌شود
CREATE TABLE design_approval_escalations (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  public_id       CHAR(26)        NOT NULL,
  order_id        BIGINT UNSIGNED NOT NULL,
  design_version_id BIGINT UNSIGNED NOT NULL,
  deadline_utc    DATETIME(6)     NOT NULL,
  escalated_at_utc DATETIME(6)    NOT NULL,
  escalated_to_user_id BIGINT UNSIGNED NOT NULL,        -- مدیر شعبه یا مدیر مرکزی
  created_at      DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  UNIQUE KEY uq_design_escalations_public_id (public_id),
  UNIQUE KEY uq_design_escalations_once (order_id, design_version_id),  -- idempotency
  CONSTRAINT fk_escalations_order FOREIGN KEY (order_id) REFERENCES orders (id),
  CONSTRAINT fk_escalations_version FOREIGN KEY (design_version_id) REFERENCES design_versions (id),
  CONSTRAINT fk_escalations_user FOREIGN KEY (escalated_to_user_id) REFERENCES users (id)
) ENGINE=InnoDB;

-- تاریخچهٔ رویدادها؛ سابقهٔ قبلی هرگز حذف یا ویرایش نمی‌شود
CREATE TABLE order_events (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  public_id       CHAR(26)        NOT NULL,
  order_id        BIGINT UNSIGNED NOT NULL,
  event_key       VARCHAR(40)     NOT NULL,             -- کلید ثابت رویداد؛ مانند ORDER_CREATED
  from_status     VARCHAR(40)     NULL,
  to_status       VARCHAR(40)     NULL,
  payload         JSON            NULL,                 -- دادهٔ کمکی رویداد (مثلاً دلیل)
  actor_user_id   BIGINT UNSIGNED NULL,                 -- NULL = پردازشگر سامانه
  occurred_at_utc DATETIME(6)     NOT NULL,
  created_at      DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  UNIQUE KEY uq_order_events_public_id (public_id),
  KEY ix_order_events_order (order_id, occurred_at_utc),
  CONSTRAINT fk_events_order FOREIGN KEY (order_id) REFERENCES orders (id),
  CONSTRAINT fk_events_actor FOREIGN KEY (actor_user_id) REFERENCES users (id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- گفت‌وگو، تیکت، پیوست و درخواست تغییر
-- ---------------------------------------------------------------------

CREATE TABLE tickets (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  public_id       CHAR(26)        NOT NULL,
  order_id        BIGINT UNSIGNED NOT NULL,
  subject         VARCHAR(160)    NOT NULL,
  description     VARCHAR(500)    NULL,                 -- توضیحات تیکت؛ ویس به‌صورت پیام پیوست تیکت ثبت می‌شود
  related_stage   VARCHAR(40)     NULL,                 -- کلید وضعیت مرتبط
  status          VARCHAR(16)     NOT NULL DEFAULT 'OPEN',  -- OPEN / ANSWERED / CLOSED
  created_by_user_id BIGINT UNSIGNED NOT NULL,
  assignee_side   VARCHAR(16)     NOT NULL,             -- STORE / WORKSHOP
  created_at      DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at      DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  UNIQUE KEY uq_tickets_public_id (public_id),
  KEY ix_tickets_order (order_id, status),
  CONSTRAINT fk_tickets_order FOREIGN KEY (order_id) REFERENCES orders (id),
  CONSTRAINT fk_tickets_user FOREIGN KEY (created_by_user_id) REFERENCES users (id)
) ENGINE=InnoDB;

CREATE TABLE messages (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  public_id       CHAR(26)        NOT NULL,
  order_id        BIGINT UNSIGNED NOT NULL,
  ticket_id       BIGINT UNSIGNED NULL,
  author_user_id  BIGINT UNSIGNED NOT NULL,
  kind            VARCHAR(16)     NOT NULL,             -- TEXT / VOICE / IMAGE / FILE / SYSTEM
  body            TEXT            NULL,                 -- متن پیام یا توضیح پیوست
  duration_seconds INT UNSIGNED   NULL,                 -- طول ویس
  related_status  VARCHAR(40)     NULL,
  created_at      DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  UNIQUE KEY uq_messages_public_id (public_id),
  KEY ix_messages_order (order_id, created_at),
  KEY ix_messages_ticket (ticket_id),
  CONSTRAINT fk_messages_order FOREIGN KEY (order_id) REFERENCES orders (id),
  CONSTRAINT fk_messages_ticket FOREIGN KEY (ticket_id) REFERENCES tickets (id),
  CONSTRAINT fk_messages_author FOREIGN KEY (author_user_id) REFERENCES users (id)
) ENGINE=InnoDB;

-- فایل‌ها در فضای خصوصی خارج از ریشهٔ وب نگهداری می‌شوند (بخش ۱۳)
CREATE TABLE attachments (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  public_id       CHAR(26)        NOT NULL,
  order_id        BIGINT UNSIGNED NOT NULL,
  message_id      BIGINT UNSIGNED NULL,
  design_version_id BIGINT UNSIGNED NULL,
  file_name       VARCHAR(255)    NOT NULL,
  content_type    VARCHAR(120)    NOT NULL,
  size_bytes      BIGINT UNSIGNED NOT NULL,
  storage_path    VARCHAR(500)    NOT NULL,             -- مسیر خصوصی؛ هرگز در پاسخ عمومی کامل نمی‌آید
  checksum_sha256 CHAR(64)        NULL,
  uploaded_by_user_id BIGINT UNSIGNED NOT NULL,
  created_at      DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  UNIQUE KEY uq_attachments_public_id (public_id),
  KEY ix_attachments_order (order_id),
  KEY ix_attachments_message (message_id),
  CONSTRAINT fk_attachments_order FOREIGN KEY (order_id) REFERENCES orders (id),
  CONSTRAINT fk_attachments_message FOREIGN KEY (message_id) REFERENCES messages (id),
  CONSTRAINT fk_attachments_design FOREIGN KEY (design_version_id) REFERENCES design_versions (id),
  CONSTRAINT fk_attachments_user FOREIGN KEY (uploaded_by_user_id) REFERENCES users (id)
) ENGINE=InnoDB;

-- درخواست رسمی تغییر؛ تغییر مهم مشخصات هرگز فقط در چت نمی‌ماند
CREATE TABLE change_requests (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  public_id       CHAR(26)        NOT NULL,
  order_id        BIGINT UNSIGNED NOT NULL,
  requested_by_user_id BIGINT UNSIGNED NOT NULL,
  field_key       VARCHAR(40)     NOT NULL,             -- مانند WEIGHT, SIZE, STONE
  old_value       VARCHAR(255)    NULL,
  new_value       VARCHAR(255)    NOT NULL,
  reason          VARCHAR(500)    NULL,
  status          VARCHAR(16)     NOT NULL DEFAULT 'PENDING',  -- PENDING / APPROVED / REJECTED
  decided_by_user_id BIGINT UNSIGNED NULL,
  decided_at_utc  DATETIME(6)     NULL,
  created_at      DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at      DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  UNIQUE KEY uq_change_requests_public_id (public_id),
  KEY ix_change_requests_order (order_id, status),
  CONSTRAINT fk_change_requests_order FOREIGN KEY (order_id) REFERENCES orders (id),
  CONSTRAINT fk_change_requests_requester FOREIGN KEY (requested_by_user_id) REFERENCES users (id),
  CONSTRAINT fk_change_requests_decider FOREIGN KEY (decided_by_user_id) REFERENCES users (id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- ربات‌ها
-- ---------------------------------------------------------------------

CREATE TABLE bot_identity_links (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  public_id       CHAR(26)        NOT NULL,
  customer_id     BIGINT UNSIGNED NOT NULL,
  platform        VARCHAR(16)     NOT NULL,             -- BALE / TELEGRAM
  external_user_id VARCHAR(64)    NOT NULL,             -- شناسهٔ پلتفرم؛ رشته
  verified_by_user_id BIGINT UNSIGNED NULL,             -- کاربر پشتیبانی در تطبیق دستی
  verify_reason   VARCHAR(255)    NULL,
  is_active       TINYINT(1)      NOT NULL DEFAULT 1,
  linked_at_utc   DATETIME(6)     NOT NULL,
  created_at      DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at      DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  UNIQUE KEY uq_bot_links_public_id (public_id),
  UNIQUE KEY uq_bot_links_platform (platform, external_user_id),
  KEY ix_bot_links_customer (customer_id),
  CONSTRAINT fk_bot_links_customer FOREIGN KEY (customer_id) REFERENCES customers (id),
  CONSTRAINT fk_bot_links_verifier FOREIGN KEY (verified_by_user_id) REFERENCES users (id)
) ENGINE=InnoDB;

-- کد تأیید ربات: یک‌بارمصرف با اعتبار زمانی محدود و کنترل تلاش ناموفق
CREATE TABLE bot_verification_requests (
  id               BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  public_id        CHAR(26)        NOT NULL,
  platform         VARCHAR(16)     NOT NULL,
  external_user_id VARCHAR(64)     NOT NULL,
  code_hash        VARCHAR(255)    NOT NULL,            -- هش کد؛ کد خام ذخیره نمی‌شود
  order_public_id  CHAR(26)        NULL,                -- سفارشِ ادعاشده توسط مشتری
  expires_at_utc   DATETIME(6)     NOT NULL,
  consumed_at_utc  DATETIME(6)     NULL,
  failed_attempts  INT UNSIGNED    NOT NULL DEFAULT 0,
  created_at       DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  UNIQUE KEY uq_bot_verify_public_id (public_id),
  KEY ix_bot_verify_platform (platform, external_user_id, expires_at_utc)
) ENGINE=InnoDB;

-- درخواست تصویر مشتری؛ فقط تصویر تأییدشده از ربات ارسال می‌شود
CREATE TABLE customer_image_requests (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  public_id       CHAR(26)        NOT NULL,
  order_id        BIGINT UNSIGNED NOT NULL,
  requested_at_utc DATETIME(6)    NOT NULL,
  status          VARCHAR(16)     NOT NULL DEFAULT 'PENDING',  -- PENDING / APPROVED / SENT / REJECTED
  reviewed_by_user_id BIGINT UNSIGNED NULL,
  reviewed_at_utc DATETIME(6)     NULL,
  created_at      DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  UNIQUE KEY uq_image_requests_public_id (public_id),
  KEY ix_image_requests_order (order_id, status),
  CONSTRAINT fk_image_requests_order FOREIGN KEY (order_id) REFERENCES orders (id),
  CONSTRAINT fk_image_requests_reviewer FOREIGN KEY (reviewed_by_user_id) REFERENCES users (id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- اعلان‌ها، صف پیامک و سابقهٔ حساس
-- ---------------------------------------------------------------------

-- صف پایدار اعلان؛ پردازشگر پس‌زمینه ارسال می‌کند. idempotency_key جلوی ارسال تکراری را می‌گیرد
CREATE TABLE notifications (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  public_id       CHAR(26)        NOT NULL,
  order_id        BIGINT UNSIGNED NULL,
  recipient_user_id BIGINT UNSIGNED NULL,               -- NULL = شمارهٔ خارجی (مشتری)
  recipient_phone VARCHAR(16)     NULL,
  channel         VARCHAR(16)     NOT NULL,             -- IN_APP / SMS
  event_key       VARCHAR(40)     NOT NULL,
  title           VARCHAR(160)    NOT NULL,
  body            VARCHAR(500)    NULL,
  idempotency_key CHAR(64)        NOT NULL,             -- کلید یکتای ارسال
  status          VARCHAR(16)     NOT NULL DEFAULT 'QUEUED',   -- QUEUED / SENT / FAILED / SKIPPED
  attempts        INT UNSIGNED    NOT NULL DEFAULT 0,
  last_error      VARCHAR(500)    NULL,
  provider_request_id VARCHAR(64) NULL,                 -- شناسهٔ پنل پیامکی
  available_at_utc DATETIME(6)    NOT NULL DEFAULT CURRENT_TIMESTAMP(6),  -- زمان مجاز تلاش بعدی
  sent_at_utc     DATETIME(6)     NULL,
  read_at_utc     DATETIME(6)     NULL,                 -- فقط برای IN_APP
  created_at      DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at      DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  UNIQUE KEY uq_notifications_public_id (public_id),
  UNIQUE KEY uq_notifications_idempotency (idempotency_key),
  KEY ix_notifications_queue (channel, status, available_at_utc),
  KEY ix_notifications_recipient (recipient_user_id, channel, read_at_utc),
  CONSTRAINT fk_notifications_order FOREIGN KEY (order_id) REFERENCES orders (id),
  CONSTRAINT fk_notifications_user FOREIGN KEY (recipient_user_id) REFERENCES users (id)
) ENGINE=InnoDB;

-- سابقهٔ اقدام‌های مدیریتی و حساس؛ append-only
CREATE TABLE audit_logs (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  actor_user_id   BIGINT UNSIGNED NULL,
  action_key      VARCHAR(40)     NOT NULL,             -- مانند USER_CREATED, BOT_LINK_VERIFIED
  entity_type     VARCHAR(40)     NOT NULL,
  entity_public_id CHAR(26)       NULL,
  detail          JSON            NULL,
  ip_address      VARCHAR(45)     NULL,
  occurred_at_utc DATETIME(6)     NOT NULL,
  PRIMARY KEY (id),
  KEY ix_audit_logs_entity (entity_type, entity_public_id),
  KEY ix_audit_logs_actor (actor_user_id, occurred_at_utc),
  CONSTRAINT fk_audit_logs_user FOREIGN KEY (actor_user_id) REFERENCES users (id)
) ENGINE=InnoDB;

-- نسخهٔ گردش کار؛ برای شفافیت سابقه و توسعهٔ آینده
CREATE TABLE workflow_versions (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  public_id       CHAR(26)        NOT NULL,
  version_no      INT UNSIGNED    NOT NULL,
  definition      JSON            NOT NULL,             -- نقشهٔ وضعیت‌ها و گذارهای مجاز
  is_active       TINYINT(1)      NOT NULL DEFAULT 0,
  created_by_user_id BIGINT UNSIGNED NULL,
  created_at      DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  UNIQUE KEY uq_workflow_versions_public_id (public_id),
  UNIQUE KEY uq_workflow_versions_no (version_no)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- شمارندهٔ امن شمارهٔ سفارش (فرمت نهایی: تصمیم بخش ۲۱.۵)
-- ---------------------------------------------------------------------

CREATE TABLE order_number_sequences (
  year_key        CHAR(8)         NOT NULL,             -- مانند 1405
  last_number     INT UNSIGNED    NOT NULL DEFAULT 0,
  updated_at      DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (year_key)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- دادهٔ اولیهٔ حداقلی
-- ---------------------------------------------------------------------

INSERT INTO workflow_versions (public_id, version_no, definition, is_active) VALUES
  ('01JWORKFLOWV1DEFAULT000000', 1,
   '{"statuses":["AWAITING_WORKSHOP_REVIEW","WAITING_FOR_STORE_INFO","DESIGN_IN_PROGRESS","AWAITING_STORE_DESIGN_APPROVAL","DESIGN_REVISION_REQUESTED","IN_PRODUCTION","READY_TO_SHIP","SHIPPED","RECEIVED","COMPLETED","REJECTED","CANCELLED"],"designApprovalDeadlineHours":24}',
   1);
