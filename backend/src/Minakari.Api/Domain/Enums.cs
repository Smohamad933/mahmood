namespace Minakari.Api.Domain;

/// <summary>کلیدهای وضعیت ثابت و انگلیسی (بخش ۷ سند)؛ عنوان فارسی فقط در UI.</summary>
public enum OrderStatus
{
    AwaitingWorkshopReview = 0,
    WaitingForStoreInfo = 1,
    DesignInProgress = 2,
    AwaitingStoreDesignApproval = 3,
    DesignRevisionRequested = 4,
    InProduction = 5,
    ReadyToShip = 6,
    Shipped = 7,
    Received = 8,
    Completed = 9,
    Rejected = 10,
    Cancelled = 11
}

public static class OrderStatusKeys
{
    public const string AwaitingWorkshopReview = "AWAITING_WORKSHOP_REVIEW";
    public const string WaitingForStoreInfo = "WAITING_FOR_STORE_INFO";
    public const string DesignInProgress = "DESIGN_IN_PROGRESS";
    public const string AwaitingStoreDesignApproval = "AWAITING_STORE_DESIGN_APPROVAL";
    public const string DesignRevisionRequested = "DESIGN_REVISION_REQUESTED";
    public const string InProduction = "IN_PRODUCTION";
    public const string ReadyToShip = "READY_TO_SHIP";
    public const string Shipped = "SHIPPED";
    public const string Received = "RECEIVED";
    public const string Completed = "COMPLETED";
    public const string Rejected = "REJECTED";
    public const string Cancelled = "CANCELLED";

    public static string ToKey(OrderStatus status) => status switch
    {
        OrderStatus.AwaitingWorkshopReview => AwaitingWorkshopReview,
        OrderStatus.WaitingForStoreInfo => WaitingForStoreInfo,
        OrderStatus.DesignInProgress => DesignInProgress,
        OrderStatus.AwaitingStoreDesignApproval => AwaitingStoreDesignApproval,
        OrderStatus.DesignRevisionRequested => DesignRevisionRequested,
        OrderStatus.InProduction => InProduction,
        OrderStatus.ReadyToShip => ReadyToShip,
        OrderStatus.Shipped => Shipped,
        OrderStatus.Received => Received,
        OrderStatus.Completed => Completed,
        OrderStatus.Rejected => Rejected,
        OrderStatus.Cancelled => Cancelled,
        _ => throw new ArgumentOutOfRangeException(nameof(status))
    };
}

public enum OrderType { Customer = 0, Store = 1 }

public enum OrderPriority { Normal = 0, Urgent = 1 }

/// <summary>نقش‌های عملیاتی فقط دو موردند؛ مدیر شعبه = کاربر STORE با دسترسی مدیریتی شعبه (بخش ۴.۲).</summary>
public enum MembershipRole { Store = 0, Workshop = 1 }

public enum DesignApprovalAction { Approved = 0, RevisionRequested = 1 }

public enum MeasurementKind { Initial = 0, Final = 1 }

public enum MessageKind { Text = 0, Voice = 1, Image = 2, File = 3, System = 4 }

public enum TicketStatus { Open = 0, Answered = 1, Closed = 2 }

public enum NotificationChannel { InApp = 0, Sms = 1 }

public enum NotificationStatus { Queued = 0, Sent = 1, Failed = 2, Skipped = 3 }

public enum BotPlatform { Bale = 0, Telegram = 1 }

public enum ChangeRequestStatus { Pending = 0, Approved = 1, Rejected = 2 }

public enum ImageRequestStatus { Pending = 0, Approved = 1, Sent = 2, Rejected = 3 }
