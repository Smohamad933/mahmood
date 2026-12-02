using Minakari.Api.Domain;

namespace Minakari.Api.Modules.Orders;

/// <summary>
/// نقشهٔ گذارهای مجاز وضعیت سفارش (بخش ۶ و ۷ سند).
/// ساخت فقط پس از تأیید طرح آغاز می‌شود؛ گذارهای خارج از این نقشه مجاز نیستند
/// و تغییر وضعیت هرگز با ویرایش مستقیم فیلد انجام نمی‌شود.
/// </summary>
public static class OrderStatusFlow
{
    private static readonly Dictionary<OrderStatus, OrderStatus[]> _transitions = new()
    {
        [OrderStatus.AwaitingWorkshopReview] =
            [OrderStatus.WaitingForStoreInfo, OrderStatus.DesignInProgress, OrderStatus.Rejected, OrderStatus.Cancelled],
        [OrderStatus.WaitingForStoreInfo] =
            [OrderStatus.AwaitingWorkshopReview, OrderStatus.Cancelled],
        [OrderStatus.DesignInProgress] =
            [OrderStatus.AwaitingStoreDesignApproval, OrderStatus.Cancelled],
        [OrderStatus.AwaitingStoreDesignApproval] =
            [OrderStatus.InProduction, OrderStatus.DesignRevisionRequested, OrderStatus.Cancelled],
        [OrderStatus.DesignRevisionRequested] =
            [OrderStatus.AwaitingStoreDesignApproval, OrderStatus.Cancelled],
        [OrderStatus.InProduction] =
            [OrderStatus.ReadyToShip, OrderStatus.Cancelled],
        [OrderStatus.ReadyToShip] =
            [OrderStatus.Shipped, OrderStatus.Cancelled],
        [OrderStatus.Shipped] =
            [OrderStatus.Received],
        [OrderStatus.Received] =
            [OrderStatus.Completed],
        [OrderStatus.Completed] = [],
        [OrderStatus.Rejected] = [],
        [OrderStatus.Cancelled] = []
    };

    public static bool CanTransition(OrderStatus from, OrderStatus to) =>
        _transitions.TryGetValue(from, out var allowed) && allowed.Contains(to);

    public static IReadOnlyList<OrderStatus> AllowedNext(OrderStatus from) =>
        _transitions.TryGetValue(from, out var allowed) ? allowed : [];
}

/// <summary>کلیدهای رویدادهای گردش کار؛ در order_events ذخیره می‌شوند و ثابت می‌مانند.</summary>
public static class OrderEventKeys
{
    public const string OrderCreated = "ORDER_CREATED";
    public const string WorkshopAccepted = "WORKSHOP_ACCEPTED";
    public const string StoreInfoRequested = "STORE_INFO_REQUESTED";
    public const string StoreInfoProvided = "STORE_INFO_PROVIDED";
    public const string OrderRejected = "ORDER_REJECTED";
    public const string OrderCancelled = "ORDER_CANCELLED";
    public const string DesignSubmitted = "DESIGN_SUBMITTED";
    public const string DesignApproved = "DESIGN_APPROVED";
    public const string DesignRevisionRequested = "DESIGN_REVISION_REQUESTED";
    public const string DesignApprovalEscalated = "DESIGN_APPROVAL_ESCALATED";
    public const string ProductionStarted = "PRODUCTION_STARTED";
    public const string ReadyToShip = "READY_TO_SHIP";
    public const string Shipped = "SHIPPED";
    public const string ReceiptConfirmed = "RECEIPT_CONFIRMED";
    public const string Completed = "ORDER_COMPLETED";
    public const string MeasurementRecorded = "MEASUREMENT_RECORDED";
}

/// <summary>کلیدهای یکتای اعلان‌ها — مبنای idempotency_key برای جلوگیری از ارسال تکراری (بخش ۱۸).</summary>
public static class NotificationEventKeys
{
    public const string OrderCreatedNotifyWorkshop = "ORDER_CREATED_NOTIFY_WORKSHOP";
    public const string DesignSubmittedNotifyStore = "DESIGN_SUBMITTED_NOTIFY_STORE";
    public const string DesignApprovalEscalatedToManager = "DESIGN_APPROVAL_ESCALATED_TO_MANAGER";
    public const string DesignRevisionNotifyWorkshop = "DESIGN_REVISION_NOTIFY_WORKSHOP";
    public const string ReceiptConfirmedNotifyWorkshop = "RECEIPT_CONFIRMED_NOTIFY_WORKSHOP";
    public const string CustomerOrderReadySms = "CUSTOMER_ORDER_READY_SMS";
}
