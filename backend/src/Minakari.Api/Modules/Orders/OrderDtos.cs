using Minakari.Api.Domain;

namespace Minakari.Api.Modules.Orders;

// ------------------------------------------------------------------
// مدل‌های ورودی و خروجی API — نام‌های مشخص طبق بخش ۱۴.۳ سند.
// شناسهٔ عددی دیتابیس هرگز در پاسخ برنمی‌گردد؛ فقط public_id (بخش ۱۵.۷).
// ------------------------------------------------------------------

public class CreateOrderRequest
{
    public OrderType Type { get; set; }
    public OrderPriority Priority { get; set; } = OrderPriority.Normal;
    public string Title { get; set; } = null!;
    public string? Description { get; set; }
    public string? Purpose { get; set; }
    /// <summary>نام مشتری — برای سفارش مشتری الزامی است.</summary>
    public string? CustomerName { get; set; }
    /// <summary>شمارهٔ مشتری — برای سفارش مشتری الزامی است.</summary>
    public string? CustomerPhone { get; set; }
    public string? ProductTitle { get; set; }
    /// <summary>نوع محصول: انگشتر، گردن‌آویز، گوشواره، دستبند، ساعت، ست کامل و…</summary>
    public string? ProductType { get; set; }
    public string? ProductDescription { get; set; }
    public string? Karat { get; set; }
    public string? SizeNote { get; set; }
    /// <summary>وزن اولیه برآوردی (بخش ۵.۲).</summary>
    public decimal? InitialWeight { get; set; }
    public string? InitialWeightUnit { get; set; }
    /// <summary>موعد تحویل به‌صورت ISO-8601 UTC یا null.</summary>
    public DateTime? DueDateUtc { get; set; }
    /// <summary>public_id شعبهٔ ثبت‌کننده؛ پیش‌فرض شعبهٔ کاربر جاری.</summary>
    public string? OriginatingLocationPublicId { get; set; }
}

public class OrderListResponse
{
    public string PublicId { get; set; } = null!;
    public string OrderNumber { get; set; } = null!;
    public string Title { get; set; } = null!;
    public OrderType Type { get; set; }
    public OrderPriority Priority { get; set; }
    public string Status { get; set; } = null!;
    public string? CustomerName { get; set; }
    public string OriginatingLocationName { get; set; } = null!;
    public string? WorkshopLocationName { get; set; }
    public DateTime? DueDateUtc { get; set; }
    public DateTime CreatedAtUtc { get; set; }
    public DateTime UpdatedAtUtc { get; set; }
}

public class OrderDetailsResponse
{
    public string PublicId { get; set; } = null!;
    public string OrderNumber { get; set; } = null!;
    public string Title { get; set; } = null!;
    public string? Description { get; set; }
    public OrderType Type { get; set; }
    public OrderPriority Priority { get; set; }
    public string Status { get; set; } = null!;
    public string? Purpose { get; set; }
    public string? CustomerName { get; set; }
    /// <summary>شمارهٔ مشتری فقط در صورت مجاز بودن کاربر برگردانده می‌شود (بخش ۱۷).</summary>
    public string? CustomerPhone { get; set; }
    public string OriginatingLocationName { get; set; } = null!;
    public string? WorkshopLocationName { get; set; }
    public string CreatedByName { get; set; } = null!;
    public DateTime? DueDateUtc { get; set; }
    public DateTime? ShippedAtUtc { get; set; }
    public DateTime? ReceivedAtUtc { get; set; }
    public DateTime? CompletedAtUtc { get; set; }
    public string? RejectReason { get; set; }
    public string? CancelReason { get; set; }
    public OrderProductDto? Product { get; set; }
    public List<MeasurementDto> Measurements { get; set; } = [];
    public List<DesignVersionDto> DesignVersions { get; set; } = [];
    public List<OrderEventDto> Events { get; set; } = [];
    public List<TicketDto> Tickets { get; set; } = [];
    public List<MessageDto> Messages { get; set; } = [];
    public List<ChangeRequestDto> ChangeRequests { get; set; } = [];
}

public class OrderProductDto
{
    public string PublicId { get; set; } = null!;
    public string Title { get; set; } = null!;
    public string? ProductType { get; set; }
    public string? Description { get; set; }
    public string? Karat { get; set; }
    public string? SizeNote { get; set; }
}

public class MeasurementDto
{
    public string PublicId { get; set; } = null!;
    public MeasurementKind Kind { get; set; }
    public decimal Value { get; set; }
    public string Unit { get; set; } = null!;
    public string? Note { get; set; }
    public string RecordedByName { get; set; } = null!;
    public DateTime RecordedAtUtc { get; set; }
}

public class DesignVersionDto
{
    public string PublicId { get; set; } = null!;
    public int VersionNo { get; set; }
    public string? Note { get; set; }
    public string SubmittedByName { get; set; } = null!;
    public DateTime SubmittedAtUtc { get; set; }
    /// <summary>مهلت تأیید = ارسال + ۲۴ ساعت دقیق (بخش ۶.۳).</summary>
    public DateTime ApprovalDeadlineUtc { get; set; }
    public List<DesignApprovalDto> Approvals { get; set; } = [];
    public List<AttachmentDto> Attachments { get; set; } = [];
}

public class DesignApprovalDto
{
    public string PublicId { get; set; } = null!;
    public DesignApprovalAction Action { get; set; }
    public string? Comment { get; set; }
    public string DecidedByName { get; set; } = null!;
    public DateTime DecidedAtUtc { get; set; }
}

public class AttachmentDto
{
    public string PublicId { get; set; } = null!;
    public string FileName { get; set; } = null!;
    public string ContentType { get; set; } = null!;
    public long SizeBytes { get; set; }
    public string DownloadUrl { get; set; } = null!;
}

public class OrderEventDto
{
    public string PublicId { get; set; } = null!;
    public string EventKey { get; set; } = null!;
    public string? FromStatus { get; set; }
    public string? ToStatus { get; set; }
    public string? PayloadJson { get; set; }
    public string? ActorName { get; set; }
    public DateTime OccurredAtUtc { get; set; }
}

public class TicketDto
{
    public string PublicId { get; set; } = null!;
    public string Subject { get; set; } = null!;
    public string? RelatedStatus { get; set; }
    public TicketStatus Status { get; set; }
    public MembershipRole AssigneeSide { get; set; }
    public string CreatedByName { get; set; } = null!;
    public DateTime CreatedAtUtc { get; set; }
}

public class MessageDto
{
    public string PublicId { get; set; } = null!;
    public string? TicketPublicId { get; set; }
    public string AuthorName { get; set; } = null!;
    public string AuthorPublicId { get; set; } = null!;
    public MessageKind Kind { get; set; }
    public string? Body { get; set; }
    public int? DurationSeconds { get; set; }
    public string? RelatedStatus { get; set; }
    public List<AttachmentDto> Attachments { get; set; } = [];
    public DateTime CreatedAtUtc { get; set; }
}

public class ChangeRequestDto
{
    public string PublicId { get; set; } = null!;
    public string FieldKey { get; set; } = null!;
    public string? OldValue { get; set; }
    public string NewValue { get; set; } = null!;
    public string? Reason { get; set; }
    public ChangeRequestStatus Status { get; set; }
    public string RequestedByName { get; set; } = null!;
    public string? DecidedByName { get; set; }
    public DateTime CreatedAtUtc { get; set; }
}

// ------------------------------------------------------------------
// درخواست‌های عملیات گردش کار
// ------------------------------------------------------------------

public class DesignSubmitRequest
{
    public string? Note { get; set; }
    public List<AttachmentInput> Attachments { get; set; } = [];
}

public class DesignDecisionRequest
{
    public string? Comment { get; set; }
}

public class RejectOrderRequest
{
    public string Reason { get; set; } = null!;
}

public class ShipOrderRequest
{
    public string? ShippingNote { get; set; }
}

public class AddMeasurementRequest
{
    public MeasurementKind Kind { get; set; }
    public decimal Value { get; set; }
    public string Unit { get; set; } = "GRAM";
    public string? Note { get; set; }
}

public class AttachmentInput
{
    public string FileName { get; set; } = null!;
    public string ContentType { get; set; } = null!;
    public long SizeBytes { get; set; }
    /// <summary>محتوای فایل به‌صورت multipart در پیاده‌سازی کامل دریافت می‌شود؛ این DTO اسکلت است.</summary>
    public string StoragePath { get; set; } = null!;
}
