using Microsoft.EntityFrameworkCore;

namespace Minakari.Api.Domain;

// =====================================================================
// موجودیت‌های اصلی — طبق بخش ۱۴ سند معماری.
// قراردادها (بخش ۱۵): کلید اصلی id (BIGINT UNSIGNED)، شناسهٔ عمومی public_id
// (CHAR(26) ULID)، کلید خارجی {entity}_id، زمان‌ها UTC.
// =====================================================================

public class Organization
{
    public long Id { get; set; }
    public string PublicId { get; set; } = null!;
    public string Name { get; set; } = null!;
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
    public ICollection<Location> Locations { get; set; } = new List<Location>();
}

public class Location
{
    public long Id { get; set; }
    public string PublicId { get; set; } = null!;
    public long OrganizationId { get; set; }
    public Organization Organization { get; set; } = null!;
    public string Name { get; set; } = null!;
    /// <summary>STORE یا WORKSHOP.</summary>
    public string Kind { get; set; } = null!;
    public string? Code { get; set; }
    public string? Phone { get; set; }
    public string? Address { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}

public class User
{
    public long Id { get; set; }
    public string PublicId { get; set; } = null!;
    public string FullName { get; set; } = null!;
    /// <summary>نرمال‌شده به 09xxxxxxxxx؛ یکتا.</summary>
    public string MobileNumber { get; set; } = null!;
    public string PasswordHash { get; set; } = null!;
    public bool IsCentralAdmin { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
    public ICollection<UserMembership> Memberships { get; set; } = new List<UserMembership>();
}

/// <summary>اتصال کاربر به شعبه و دسترسی عملیاتی او (بخش ۴.۱).</summary>
public class UserMembership
{
    public long UserId { get; set; }
    public User User { get; set; } = null!;
    public long LocationId { get; set; }
    public Location Location { get; set; } = null!;
    /// <summary>STORE یا WORKSHOP.</summary>
    public MembershipRole Role { get; set; }
    public bool IsBranchManager { get; set; }
    /// <summary>تنظیم دقیق آن جزو تصمیم‌های اجرایی است (بخش ۲۱.۳).</summary>
    public bool CanApproveDesign { get; set; } = true;
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}

public class Customer
{
    public long Id { get; set; }
    public string PublicId { get; set; } = null!;
    public string FullName { get; set; } = null!;
    /// <summary>نرمال‌شده؛ مبنای تطبیق شمارهٔ مشتری در ربات (بخش ۱۱.۱).</summary>
    public string MobileNumber { get; set; } = null!;
    public string? Note { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}

public class Order
{
    public long Id { get; set; }
    public string PublicId { get; set; } = null!;
    /// <summary>شمارهٔ خوانای سفارش مانند ORD-1405-000123؛ با تراکنش و شمارندهٔ امن تولید می‌شود (بخش ۱۵.۳).</summary>
    public string OrderNumber { get; set; } = null!;
    public long OrganizationId { get; set; }
    public Organization Organization { get; set; } = null!;
    /// <summary>شعبهٔ ثبت‌کننده؛ تحویل سفارش به همین شعبه انجام می‌شود.</summary>
    public long OriginatingLocationId { get; set; }
    public Location OriginatingLocation { get; set; } = null!;
    public long? WorkshopLocationId { get; set; }
    public Location? WorkshopLocation { get; set; }
    public long CreatedByUserId { get; set; }
    public User CreatedByUser { get; set; } = null!;
    public long? CustomerId { get; set; }
    public Customer? Customer { get; set; }
    public OrderType Type { get; set; }
    public OrderPriority Priority { get; set; } = OrderPriority.Normal;
    public OrderStatus Status { get; set; }
    public string? Purpose { get; set; }
    public string Title { get; set; } = null!;
    public string? Description { get; set; }
    public DateTime? DueDateUtc { get; set; }
    public string? RejectReason { get; set; }
    public string? CancelReason { get; set; }
    public DateTime? SubmittedAtUtc { get; set; }
    public DateTime? ShippedAtUtc { get; set; }
    public DateTime? ReceivedAtUtc { get; set; }
    public DateTime? CompletedAtUtc { get; set; }
    public DateTime? ArchivedAtUtc { get; set; }
    public long? WorkflowVersionId { get; set; }
    public WorkflowVersion? WorkflowVersion { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }

    public OrderProduct? Product { get; set; }
    public ICollection<DesignVersion> DesignVersions { get; set; } = new List<DesignVersion>();
    public ICollection<OrderMeasurement> Measurements { get; set; } = new List<OrderMeasurement>();
    public ICollection<OrderEvent> Events { get; set; } = new List<OrderEvent>();
    public ICollection<Ticket> Tickets { get; set; } = new List<Ticket>();
    public ICollection<Message> Messages { get; set; } = new List<Message>();
    public ICollection<ChangeRequest> ChangeRequests { get; set; } = new List<ChangeRequest>();
    public ICollection<Notification> Notifications { get; set; } = new List<Notification>();
}

/// <summary>محصول سفارش؛ هر سفارش در فاز اول دقیقاً یک محصول دارد (رابطهٔ یک‌به‌یک).</summary>
public class OrderProduct
{
    public long Id { get; set; }
    public string PublicId { get; set; } = null!;
    public long OrderId { get; set; }
    public Order Order { get; set; } = null!;
    public string Title { get; set; } = null!;
    /// <summary>نوع محصول: انگشتر، گردن‌آویز، گوشواره، دستبند، ساعت، ست کامل و…</summary>
    public string? ProductType { get; set; }
    public string? Description { get; set; }
    public string? Karat { get; set; }
    public string? StoneNote { get; set; }
    public string? SizeNote { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}

/// <summary>وزن اولیه و نهایی؛ هر اندازه‌گیری رکورد مستقل است و قبلی بازنویسی نمی‌شود (بخش ۵.۲).</summary>
public class OrderMeasurement
{
    public long Id { get; set; }
    public string PublicId { get; set; } = null!;
    public long OrderId { get; set; }
    public Order Order { get; set; } = null!;
    public MeasurementKind Kind { get; set; }
    public decimal Value { get; set; }
    public string Unit { get; set; } = "GRAM";
    public string? Note { get; set; }
    public long RecordedByUserId { get; set; }
    public User RecordedByUser { get; set; } = null!;
    public DateTime RecordedAtUtc { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class DesignVersion
{
    public long Id { get; set; }
    public string PublicId { get; set; } = null!;
    public long OrderId { get; set; }
    public Order Order { get; set; } = null!;
    public int VersionNo { get; set; }
    public string? Note { get; set; }
    public long SubmittedByUserId { get; set; }
    public User SubmittedByUser { get; set; } = null!;
    public DateTime SubmittedAtUtc { get; set; }
    public DateTime CreatedAt { get; set; }
    public ICollection<DesignApproval> Approvals { get; set; } = new List<DesignApproval>();
    public ICollection<Attachment> Attachments { get; set; } = new List<Attachment>();
}

/// <summary>تأیید یا درخواست اصلاح طرح؛ تصمیم‌گیرنده و زمان ذخیره می‌شوند (بخش ۶.۲).</summary>
public class DesignApproval
{
    public long Id { get; set; }
    public string PublicId { get; set; } = null!;
    public long DesignVersionId { get; set; }
    public DesignVersion DesignVersion { get; set; } = null!;
    public long OrderId { get; set; }
    public Order Order { get; set; } = null!;
    public DesignApprovalAction Action { get; set; }
    public string? Comment { get; set; }
    public long DecidedByUserId { get; set; }
    public User DecidedByUser { get; set; } = null!;
    public DateTime DecidedAtUtc { get; set; }
    public DateTime CreatedAt { get; set; }
}

/// <summary>ارجاع یک‌بارهٔ تأیید معوق پس از ۲۴ ساعت؛ جلوی ثبت تکراری با کلید یکتا گرفته می‌شود (بخش ۶.۳).</summary>
public class DesignApprovalEscalation
{
    public long Id { get; set; }
    public string PublicId { get; set; } = null!;
    public long OrderId { get; set; }
    public Order Order { get; set; } = null!;
    public long DesignVersionId { get; set; }
    public DesignVersion DesignVersion { get; set; } = null!;
    public DateTime DeadlineUtc { get; set; }
    public DateTime EscalatedAtUtc { get; set; }
    public long EscalatedToUserId { get; set; }
    public User EscalatedToUser { get; set; } = null!;
    public DateTime CreatedAt { get; set; }
}

/// <summary>رویدادهای تغییر مرحله و تاریخچه؛ سابقهٔ قبلی هرگز حذف نمی‌شود (بخش ۲ و ۷).</summary>
public class OrderEvent
{
    public long Id { get; set; }
    public string PublicId { get; set; } = null!;
    public long OrderId { get; set; }
    public Order Order { get; set; } = null!;
    public string EventKey { get; set; } = null!;
    public string? FromStatus { get; set; }
    public string? ToStatus { get; set; }
    public string? PayloadJson { get; set; }
    public long? ActorUserId { get; set; }
    public User? ActorUser { get; set; }
    public DateTime OccurredAtUtc { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class Ticket
{
    public long Id { get; set; }
    public string PublicId { get; set; } = null!;
    public long OrderId { get; set; }
    public Order Order { get; set; } = null!;
    public string Subject { get; set; } = null!;
    /// <summary>توضیحات تیکت؛ ویس ضبط‌شده به‌صورت Message با TicketId پیوست می‌شود.</summary>
    public string? Description { get; set; }
    public string? RelatedStatus { get; set; }
    public TicketStatus Status { get; set; } = TicketStatus.Open;
    public long CreatedByUserId { get; set; }
    public User CreatedByUser { get; set; } = null!;
    /// <summary>STORE یا WORKSHOP؛ طرف پاسخ‌گو.</summary>
    public MembershipRole AssigneeSide { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
    public ICollection<Message> Messages { get; set; } = new List<Message>();
}

public class Message
{
    public long Id { get; set; }
    public string PublicId { get; set; } = null!;
    public long OrderId { get; set; }
    public Order Order { get; set; } = null!;
    public long? TicketId { get; set; }
    public Ticket? Ticket { get; set; }
    public long AuthorUserId { get; set; }
    public User AuthorUser { get; set; } = null!;
    public MessageKind Kind { get; set; }
    public string? Body { get; set; }
    /// <summary>طول ویس بر حسب ثانیه.</summary>
    public int? DurationSeconds { get; set; }
    public string? RelatedStatus { get; set; }
    public DateTime CreatedAt { get; set; }
    public ICollection<Attachment> Attachments { get; set; } = new List<Attachment>();
}

/// <summary>فایل پیوست در فضای خصوصی خارج از ریشهٔ وب (بخش ۱۳ و ۱۹).</summary>
public class Attachment
{
    public long Id { get; set; }
    public string PublicId { get; set; } = null!;
    public long OrderId { get; set; }
    public Order Order { get; set; } = null!;
    public long? MessageId { get; set; }
    public Message? Message { get; set; }
    public long? DesignVersionId { get; set; }
    public DesignVersion? DesignVersion { get; set; }
    public string FileName { get; set; } = null!;
    public string ContentType { get; set; } = null!;
    public long SizeBytes { get; set; }
    /// <summary>مسیر خصوصی؛ هرگز کامل در پاسخ عمومی برنمی‌گردد.</summary>
    public string StoragePath { get; set; } = null!;
    public string? ChecksumSha256 { get; set; }
    public long UploadedByUserId { get; set; }
    public DateTime CreatedAt { get; set; }
}

/// <summary>درخواست رسمی تغییر مشخصات؛ تغییر مهم هرگز فقط در چت نمی‌ماند (بخش ۹).</summary>
public class ChangeRequest
{
    public long Id { get; set; }
    public string PublicId { get; set; } = null!;
    public long OrderId { get; set; }
    public Order Order { get; set; } = null!;
    public long RequestedByUserId { get; set; }
    public User RequestedByUser { get; set; } = null!;
    public string FieldKey { get; set; } = null!;
    public string? OldValue { get; set; }
    public string NewValue { get; set; } = null!;
    public string? Reason { get; set; }
    public ChangeRequestStatus Status { get; set; } = ChangeRequestStatus.Pending;
    public long? DecidedByUserId { get; set; }
    public DateTime? DecidedAtUtc { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}

public class BotIdentityLink
{
    public long Id { get; set; }
    public string PublicId { get; set; } = null!;
    public long CustomerId { get; set; }
    public Customer Customer { get; set; } = null!;
    public BotPlatform Platform { get; set; }
    /// <summary>شناسهٔ کاربر در پلتفرم به شکل رشته؛ هرگز کلید اصلی جدول‌های داخلی نیست (بخش ۱۵.۵).</summary>
    public string ExternalUserId { get; set; } = null!;
    public long? VerifiedByUserId { get; set; }
    public User? VerifiedByUser { get; set; }
    public string? VerifyReason { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime LinkedAtUtc { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}

/// <summary>کد تأیید یک‌بارمصرف با اعتبار محدود و کنترل تلاش ناموفق (بخش ۱۱.۱).</summary>
public class BotVerificationRequest
{
    public long Id { get; set; }
    public string PublicId { get; set; } = null!;
    public BotPlatform Platform { get; set; }
    public string ExternalUserId { get; set; } = null!;
    /// <summary>هش کد؛ کد خام هرگز ذخیره نمی‌شود.</summary>
    public string CodeHash { get; set; } = null!;
    public string? OrderPublicId { get; set; }
    public DateTime ExpiresAtUtc { get; set; }
    public DateTime? ConsumedAtUtc { get; set; }
    public int FailedAttempts { get; set; }
    public DateTime CreatedAt { get; set; }
}

/// <summary>درخواست تصویر مشتری؛ فقط تصویر تأییدشده از ربات ارسال می‌شود (بخش ۱۱.۲).</summary>
public class CustomerImageRequest
{
    public long Id { get; set; }
    public string PublicId { get; set; } = null!;
    public long OrderId { get; set; }
    public Order Order { get; set; } = null!;
    public DateTime RequestedAtUtc { get; set; }
    public ImageRequestStatus Status { get; set; } = ImageRequestStatus.Pending;
    public long? ReviewedByUserId { get; set; }
    public DateTime? ReviewedAtUtc { get; set; }
    public DateTime CreatedAt { get; set; }
}

/// <summary>صف پایدار اعلان و پیامک؛ شناسهٔ یکتای ارسال جلوی تکرار را می‌گیرد (بخش ۱۰ و ۱۸).</summary>
public class Notification
{
    public long Id { get; set; }
    public string PublicId { get; set; } = null!;
    public long? OrderId { get; set; }
    public Order? Order { get; set; }
    public long? RecipientUserId { get; set; }
    public User? RecipientUser { get; set; }
    public string? RecipientPhone { get; set; }
    public NotificationChannel Channel { get; set; }
    public string EventKey { get; set; } = null!;
    public string Title { get; set; } = null!;
    public string? Body { get; set; }
    public string IdempotencyKey { get; set; } = null!;
    public NotificationStatus Status { get; set; } = NotificationStatus.Queued;
    public int Attempts { get; set; }
    public string? LastError { get; set; }
    public string? ProviderRequestId { get; set; }
    public DateTime AvailableAtUtc { get; set; }
    public DateTime? SentAtUtc { get; set; }
    public DateTime? ReadAtUtc { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}

/// <summary>سابقهٔ اقدام‌های مدیریتی و حساس؛ فقط افزودنی (append-only).</summary>
public class AuditLog
{
    public long Id { get; set; }
    public long? ActorUserId { get; set; }
    public User? ActorUser { get; set; }
    public string ActionKey { get; set; } = null!;
    public string EntityType { get; set; } = null!;
    public string? EntityPublicId { get; set; }
    public string? DetailJson { get; set; }
    public string? IpAddress { get; set; }
    public DateTime OccurredAtUtc { get; set; }
}

/// <summary>نسخهٔ گردش کار سفارش (بخش ۱۴.۱).</summary>
public class WorkflowVersion
{
    public long Id { get; set; }
    public string PublicId { get; set; } = null!;
    public int VersionNo { get; set; }
    public string DefinitionJson { get; set; } = null!;
    public bool IsActive { get; set; }
    public long? CreatedByUserId { get; set; }
    public DateTime CreatedAt { get; set; }
}
