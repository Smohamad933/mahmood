using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Minakari.Api.Domain;
using Minakari.Api.Infrastructure;
using Minakari.Api.Integrations.Calendar;

namespace Minakari.Api.Modules.Orders;

/// <summary>
/// منطق گردش کار سفارش (بخش ۶ سند). هر عملیات:
/// ۱) دسترسی کاربر را در سرور بررسی می‌کند؛
/// ۲) گذار وضعیت را با نقشهٔ مجاز کنترل می‌کند؛
/// ۳) رویداد و اعلان را با کلید یکتا ثبت می‌کند.
/// </summary>
public class OrderService(
    AppDbContext db,
    ICalendarTimeProvider clock,
    NotificationService notifications,
    OrderNumberGenerator orderNumbers)
{
    private const int DesignApprovalDeadlineHours = 24;

    // ---------------- خواندن ----------------

    public async Task<List<Order>> ListAsync(CurrentUser user, CancellationToken ct = default)
    {
        var query = AccessPolicy.ScopeOrders(db, user);
        // اولویت نمایش (بخش ۶.۵): فوری → موعد نزدیک‌تر → انتظار بیشتر
        return await query
            .Include(o => o.Customer)
            .Include(o => o.OriginatingLocation)
            .Include(o => o.WorkshopLocation)
            .OrderByDescending(o => o.Priority == OrderPriority.Urgent)
            .ThenBy(o => o.DueDateUtc ?? DateTime.MaxValue)
            .ThenBy(o => o.UpdatedAt)
            .AsNoTracking()
            .ToListAsync(ct);
    }

    public async Task<Order> GetAsync(CurrentUser user, string orderPublicId, CancellationToken ct = default)
    {
        var order = await db.Orders
            .Include(o => o.Customer)
            .Include(o => o.OriginatingLocation)
            .Include(o => o.WorkshopLocation)
            .Include(o => o.CreatedByUser)
            .Include(o => o.Product)
            .Include(o => o.Measurements).ThenInclude(m => m.RecordedByUser)
            .Include(o => o.DesignVersions).ThenInclude(v => v.SubmittedByUser)
            .Include(o => o.DesignVersions).ThenInclude(v => v.Approvals).ThenInclude(a => a.DecidedByUser)
            .Include(o => o.DesignVersions).ThenInclude(v => v.Attachments)
            .Include(o => o.Events).ThenInclude(e => e.ActorUser)
            .Include(o => o.Tickets).ThenInclude(t => t.CreatedByUser)
            .Include(o => o.Messages).ThenInclude(m => m.AuthorUser)
            .Include(o => o.Messages).ThenInclude(m => m.Attachments)
            .Include(o => o.ChangeRequests).ThenInclude(c => c.RequestedByUser)
            .FirstOrDefaultAsync(o => o.PublicId == orderPublicId, ct)
            ?? throw new OrderNotFoundException(orderPublicId);

        if (!AccessPolicy.CanView(user, order))
            throw new OrderAccessDeniedException(orderPublicId);

        return order;
    }

    // ---------------- ثبت سفارش ----------------

    public async Task<Order> CreateAsync(CurrentUser user, CreateOrderRequest request, CancellationToken ct = default)
    {
        var now = clock.NowUtc;

        Location origin;
        if (string.IsNullOrWhiteSpace(request.OriginatingLocationPublicId))
        {
            var defaultStore = user.Memberships.FirstOrDefault(m => m.Role == MembershipRole.Store)
                ?? throw new InvalidOperationException("کاربر جاری عضو هیچ شعبهٔ مغازه‌ای نیست.");
            origin = await db.Locations.FindAsync([defaultStore.LocationId], ct)
                ?? throw new InvalidOperationException("شعبهٔ یافت نشد.");
        }
        else
        {
            origin = await db.Locations.FirstOrDefaultAsync(
                    l => l.PublicId == request.OriginatingLocationPublicId && l.Kind == "STORE", ct)
                ?? throw new InvalidOperationException("شعبهٔ ثبت‌کننده نامعتبر است.");

            // کارمند مغازه فقط برای شعبهٔ خودش سفارش ثبت می‌کند
            if (!user.IsCentralAdmin && !user.IsStoreAt(origin.Id))
                throw new OrderAccessDeniedException(origin.PublicId);
        }

        var workshop = await db.Locations
            .FirstOrDefaultAsync(l => l.Kind == "WORKSHOP" && l.IsActive, ct)
            ?? throw new InvalidOperationException("کارگاه فعالی تعریف نشده است.");

        Customer? customer = null;
        if (request.Type == OrderType.Customer)
        {
            if (string.IsNullOrWhiteSpace(request.CustomerName))
                throw new InvalidOperationException("نام مشتری برای سفارش مشتری الزامی است.");
            var phone = PhoneNormalizer.Normalize(request.CustomerPhone);
            if (!PhoneNormalizer.IsValidIranMobile(phone))
                throw new InvalidOperationException("شمارهٔ موبایل مشتری معتبر نیست.");

            customer = await db.Customers.FirstOrDefaultAsync(c => c.MobileNumber == phone, ct);
            if (customer is null)
            {
                customer = new Customer
                {
                    PublicId = UlidGenerator.NewId(now),
                    FullName = request.CustomerName.Trim(),
                    MobileNumber = phone,
                    CreatedAt = now,
                    UpdatedAt = now
                };
                db.Customers.Add(customer);
            }
        }

        var order = new Order
        {
            PublicId = UlidGenerator.NewId(now),
            OrderNumber = await orderNumbers.GenerateNextAsync(ct),
            OrganizationId = origin.OrganizationId,
            OriginatingLocationId = origin.Id,
            WorkshopLocationId = workshop.Id,
            CreatedByUserId = user.UserId,
            CustomerId = customer?.Id,
            Type = request.Type,
            Priority = request.Priority,
            Status = OrderStatus.AwaitingWorkshopReview,
            Purpose = request.Purpose,
            Title = request.Title.Trim(),
            Description = request.Description,
            DueDateUtc = request.DueDateUtc,
            SubmittedAtUtc = now,
            WorkflowVersionId = await db.WorkflowVersions.Where(v => v.IsActive)
                .Select(v => (long?)v.Id).FirstOrDefaultAsync(ct),
            CreatedAt = now,
            UpdatedAt = now
        };
        db.Orders.Add(order);

        db.OrderProducts.Add(new OrderProduct
        {
            PublicId = UlidGenerator.NewId(now),
            OrderId = order.Id,
            Title = (request.ProductTitle ?? request.Title).Trim(),
            ProductType = request.ProductType,
            Description = request.ProductDescription,
            Karat = request.Karat,
            SizeNote = request.SizeNote,
            CreatedAt = now,
            UpdatedAt = now
        });

        if (request.InitialWeight is > 0)
        {
            db.OrderMeasurements.Add(new OrderMeasurement
            {
                PublicId = UlidGenerator.NewId(now),
                OrderId = order.Id,
                Kind = MeasurementKind.Initial,
                Value = request.InitialWeight.Value,
                Unit = request.InitialWeightUnit ?? "GRAM",
                RecordedByUserId = user.UserId,
                RecordedAtUtc = now,
                CreatedAt = now
            });
        }

        await db.SaveChangesAsync(ct);

        AddEvent(order, OrderEventKeys.OrderCreated, null, OrderStatusKeys.AwaitingWorkshopReview,
            user.UserId, now, JsonSerializer.Serialize(new { order.OrderNumber, type = request.Type.ToString() }));

        // اعلان به کارگاه: سفارش جدید ثبت شده است (بخش ۱۰.۱ — گیرنده بر اساس مسئولیت)
        await notifications.EnqueueAsync(
            orderId: order.Id,
            recipientUserId: await ResolveWorkshopRecipientAsync(workshop.Id, ct),
            channel: NotificationChannel.InApp,
            eventKey: NotificationEventKeys.OrderCreatedNotifyWorkshop,
            title: "سفارش جدید ثبت شد",
            body: $"سفارش {order.OrderNumber} از {origin.Name} برای بررسی کارگاه ثبت شد.",
            idempotencyKey: $"order-created:{order.PublicId}",
            now: now, ct: ct);

        await db.SaveChangesAsync(ct);
        return order;
    }

    // ---------------- بررسی و پذیرش کارگاه ----------------

    public Task<Order> AcceptAsync(CurrentUser user, string orderPublicId, CancellationToken ct = default) =>
        TransitionAsync(user, orderPublicId, OrderStatus.DesignInProgress,
            OrderEventKeys.WorkshopAccepted, actorRole: MembershipRole.Workshop, ct: ct);

    public Task<Order> RequestStoreInfoAsync(CurrentUser user, string orderPublicId, CancellationToken ct = default) =>
        TransitionAsync(user, orderPublicId, OrderStatus.WaitingForStoreInfo,
            OrderEventKeys.StoreInfoRequested, actorRole: MembershipRole.Workshop, ct: ct);

    public Task<Order> ProvideInfoAsync(CurrentUser user, string orderPublicId, CancellationToken ct = default) =>
        TransitionAsync(user, orderPublicId, OrderStatus.AwaitingWorkshopReview,
            OrderEventKeys.StoreInfoProvided, actorRole: MembershipRole.Store, ct: ct);

    public async Task<Order> RejectAsync(CurrentUser user, string orderPublicId, string reason, CancellationToken ct = default)
    {
        var (order, now) = await LoadForTransitionAsync(user, orderPublicId, OrderStatus.AwaitingWorkshopReview, ct);
        if (!user.IsWorkshopAt(order.WorkshopLocationId!.Value) && !user.IsCentralAdmin)
            throw new OrderAccessDeniedException(orderPublicId);
        if (string.IsNullOrWhiteSpace(reason))
            throw new InvalidOperationException("رد سفارش باید دلیل داشته باشد.");

        SetStatus(order, OrderStatus.Rejected, now);
        order.RejectReason = reason.Trim();
        AddEvent(order, OrderEventKeys.OrderRejected, OrderStatusKeys.AwaitingWorkshopReview,
            OrderStatusKeys.Rejected, user.UserId, now, JsonSerializer.Serialize(new { reason }));

        await db.SaveChangesAsync(ct);
        return order;
    }

    // ---------------- طراحی و تأیید ----------------

    public async Task<Order> SubmitDesignAsync(CurrentUser user, string orderPublicId, DesignSubmitRequest request, CancellationToken ct = default)
    {
        var order = await GetAsync(user, orderPublicId, ct);
        var now = clock.NowUtc;
        if (!user.IsWorkshopAt(order.WorkshopLocationId!.Value) && !user.IsCentralAdmin)
            throw new OrderAccessDeniedException(orderPublicId);
        if (order.Status is not (OrderStatus.DesignInProgress or OrderStatus.DesignRevisionRequested))
            throw new InvalidTransitionException(OrderStatusKeys.ToKey(order.Status));

        var nextVersionNo = order.DesignVersions.Count == 0
            ? 1
            : order.DesignVersions.Max(v => v.VersionNo) + 1;

        var version = new DesignVersion
        {
            PublicId = UlidGenerator.NewId(now),
            OrderId = order.Id,
            VersionNo = nextVersionNo,
            Note = request.Note,
            SubmittedByUserId = user.UserId,
            SubmittedAtUtc = now,
            CreatedAt = now
        };
        db.DesignVersions.Add(version);
        await db.SaveChangesAsync(ct);

        foreach (var input in request.Attachments)
        {
            db.Attachments.Add(new Attachment
            {
                PublicId = UlidGenerator.NewId(now),
                OrderId = order.Id,
                DesignVersionId = version.Id,
                FileName = input.FileName,
                ContentType = input.ContentType,
                SizeBytes = input.SizeBytes,
                StoragePath = input.StoragePath,
                UploadedByUserId = user.UserId,
                CreatedAt = now
            });
        }

        var fromStatus = OrderStatusKeys.ToKey(order.Status);
        SetStatus(order, OrderStatus.AwaitingStoreDesignApproval, now);

        AddEvent(order, OrderEventKeys.DesignSubmitted, fromStatus,
            OrderStatusKeys.AwaitingStoreDesignApproval, user.UserId, now,
            JsonSerializer.Serialize(new { versionNo = version.VersionNo }));

        // مهلت ۲۴ ساعت دقیق از زمان ارسال (بخش ۶.۳ و ۸)
        await notifications.EnqueueAsync(
            orderId: order.Id,
            recipientUserId: await ResolveStoreApproverAsync(order, ct),
            channel: NotificationChannel.InApp,
            eventKey: NotificationEventKeys.DesignSubmittedNotifyStore,
            title: "طرح جدید در انتظار تأیید",
            body: $"طرح نسخهٔ {version.VersionNo} سفارش {order.OrderNumber} برای تأیید ارسال شد. مهلت پاسخ ۲۴ ساعت.",
            idempotencyKey: $"design-submitted:{order.PublicId}:{version.VersionNo}",
            now: now, ct: ct);

        await db.SaveChangesAsync(ct);
        return order;
    }

    public async Task<Order> ApproveDesignAsync(CurrentUser user, string orderPublicId, string? comment, CancellationToken ct = default)
    {
        var order = await GetAsync(user, orderPublicId, ct);
        var now = clock.NowUtc;

        if (!AccessPolicy.CanDecideDesignApproval(user, order))
            throw new OrderAccessDeniedException(orderPublicId);
        if (order.Status != OrderStatus.AwaitingStoreDesignApproval)
            throw new InvalidTransitionException(OrderStatusKeys.ToKey(order.Status));

        var latestVersion = order.DesignVersions.MaxBy(v => v.VersionNo)!;
        db.DesignApprovals.Add(new DesignApproval
        {
            PublicId = UlidGenerator.NewId(now),
            DesignVersionId = latestVersion.Id,
            OrderId = order.Id,
            Action = DesignApprovalAction.Approved,
            Comment = comment,
            DecidedByUserId = user.UserId,
            DecidedAtUtc = now,
            CreatedAt = now
        });

        // نسخهٔ تأییدشده، تأییدکننده و زمان ذخیره می‌شوند؛ ساخت آغاز می‌شود (بخش ۶.۲)
        SetStatus(order, OrderStatus.InProduction, now);

        AddEvent(order, OrderEventKeys.DesignApproved, OrderStatusKeys.AwaitingStoreDesignApproval,
            OrderStatusKeys.InProduction, user.UserId, now,
            JsonSerializer.Serialize(new { versionNo = latestVersion.VersionNo, comment }));

        await notifications.EnqueueAsync(
            orderId: order.Id,
            recipientUserId: await ResolveWorkshopRecipientAsync(order.WorkshopLocationId!.Value, ct),
            channel: NotificationChannel.InApp,
            eventKey: NotificationEventKeys.DesignRevisionNotifyWorkshop,
            title: "طرح تأیید شد",
            body: $"طرح سفارش {order.OrderNumber} تأیید شد؛ ساخت می‌تواند آغاز شود.",
            idempotencyKey: $"design-approved:{order.PublicId}:{latestVersion.VersionNo}",
            now: now, ct: ct);

        await db.SaveChangesAsync(ct);
        return order;
    }

    public async Task<Order> RequestDesignRevisionAsync(CurrentUser user, string orderPublicId, string? comment, CancellationToken ct = default)
    {
        var order = await GetAsync(user, orderPublicId, ct);
        var now = clock.NowUtc;

        if (!AccessPolicy.CanDecideDesignApproval(user, order))
            throw new OrderAccessDeniedException(orderPublicId);
        if (order.Status != OrderStatus.AwaitingStoreDesignApproval)
            throw new InvalidTransitionException(OrderStatusKeys.ToKey(order.Status));

        var latestVersion = order.DesignVersions.MaxBy(v => v.VersionNo)!;
        db.DesignApprovals.Add(new DesignApproval
        {
            PublicId = UlidGenerator.NewId(now),
            DesignVersionId = latestVersion.Id,
            OrderId = order.Id,
            Action = DesignApprovalAction.RevisionRequested,
            Comment = comment,
            DecidedByUserId = user.UserId,
            DecidedAtUtc = now,
            CreatedAt = now
        });

        SetStatus(order, OrderStatus.DesignRevisionRequested, now);

        AddEvent(order, OrderEventKeys.DesignRevisionRequested, OrderStatusKeys.AwaitingStoreDesignApproval,
            OrderStatusKeys.DesignRevisionRequested, user.UserId, now,
            JsonSerializer.Serialize(new { versionNo = latestVersion.VersionNo, comment }));

        await notifications.EnqueueAsync(
            orderId: order.Id,
            recipientUserId: await ResolveWorkshopRecipientAsync(order.WorkshopLocationId!.Value, ct),
            channel: NotificationChannel.InApp,
            eventKey: NotificationEventKeys.DesignRevisionNotifyWorkshop,
            title: "درخواست اصلاح طرح",
            body: $"طرح سفارش {order.OrderNumber} برای اصلاح برگشت داده شد. با ارسال نسخهٔ جدید، مهلت ۲۴ ساعت تازه آغاز می‌شود.",
            idempotencyKey: $"design-revision:{order.PublicId}:{latestVersion.VersionNo}",
            now: now, ct: ct);

        await db.SaveChangesAsync(ct);
        return order;
    }

    // ---------------- ساخت، ارسال و دریافت ----------------

    public Task<Order> MarkReadyToShipAsync(CurrentUser user, string orderPublicId, CancellationToken ct = default) =>
        TransitionAsync(user, orderPublicId, OrderStatus.ReadyToShip,
            OrderEventKeys.ReadyToShip, actorRole: MembershipRole.Workshop, ct: ct);

    public async Task<Order> ShipAsync(CurrentUser user, string orderPublicId, string? note, CancellationToken ct = default)
    {
        var (order, now) = await LoadForTransitionAsync(user, orderPublicId, OrderStatus.ReadyToShip, ct);
        if (!user.IsWorkshopAt(order.WorkshopLocationId!.Value) && !user.IsCentralAdmin)
            throw new OrderAccessDeniedException(orderPublicId);

        order.ShippedAtUtc = now;
        SetStatus(order, OrderStatus.Shipped, now);
        AddEvent(order, OrderEventKeys.Shipped, OrderStatusKeys.ReadyToShip, OrderStatusKeys.Shipped,
            user.UserId, now, note is null ? null : JsonSerializer.Serialize(new { note }));

        await db.SaveChangesAsync(ct);
        return order;
    }

    /// <summary>دریافت فقط توسط همان شعبهٔ ثبت‌کننده تأیید می‌شود (بخش ۶.۴).</summary>
    public async Task<Order> ConfirmReceiptAsync(CurrentUser user, string orderPublicId, CancellationToken ct = default)
    {
        var (order, now) = await LoadForTransitionAsync(user, orderPublicId, OrderStatus.Shipped, ct);
        if (!AccessPolicy.CanConfirmReceipt(user, order))
            throw new OrderAccessDeniedException(orderPublicId);

        order.ReceivedAtUtc = now;
        SetStatus(order, OrderStatus.Received, now);
        AddEvent(order, OrderEventKeys.ReceiptConfirmed, OrderStatusKeys.Shipped, OrderStatusKeys.Received,
            user.UserId, now);

        await notifications.EnqueueAsync(
            orderId: order.Id,
            recipientUserId: await ResolveWorkshopRecipientAsync(order.WorkshopLocationId!.Value, ct),
            channel: NotificationChannel.InApp,
            eventKey: NotificationEventKeys.ReceiptConfirmedNotifyWorkshop,
            title: "دریافت سفارش تأیید شد",
            body: $"دریافت سفارش {order.OrderNumber} در شعبهٔ ثبت‌کننده تأیید شد.",
            idempotencyKey: $"receipt-confirmed:{order.PublicId}",
            now: now, ct: ct);

        await db.SaveChangesAsync(ct);
        return order;
    }

    public async Task<Order> CompleteAsync(CurrentUser user, string orderPublicId, CancellationToken ct = default)
    {
        var (order, now) = await LoadForTransitionAsync(user, orderPublicId, OrderStatus.Received, ct);
        if (!AccessPolicy.CanConfirmReceipt(user, order))
            throw new OrderAccessDeniedException(orderPublicId);

        order.CompletedAtUtc = now;
        order.ArchivedAtUtc = now;
        SetStatus(order, OrderStatus.Completed, now);
        AddEvent(order, OrderEventKeys.Completed, OrderStatusKeys.Received, OrderStatusKeys.Completed,
            user.UserId, now);

        // پیامک مشتری فقط پس از تأیید دریافت در شعبه و فقط برای سفارش مشتری (بخش ۱۰.۲)
        if (order.Type == OrderType.Customer && order.Customer is not null)
        {
            await notifications.EnqueueAsync(
                orderId: order.Id,
                recipientUserId: null,
                recipientPhone: order.Customer.MobileNumber,
                channel: NotificationChannel.Sms,
                eventKey: NotificationEventKeys.CustomerOrderReadySms,
                title: "پیامک مشتری — آمادگی تحویل",
                body: "سفارش شما آماده تحویل است. برای دریافت به شعبهٔ ثبت سفارش مراجعه کنید.",
                idempotencyKey: $"customer-ready-sms:{order.PublicId}",
                now: now, ct: ct);
        }

        await db.SaveChangesAsync(ct);
        return order;
    }

    public async Task<Order> CancelAsync(CurrentUser user, string orderPublicId, string reason, CancellationToken ct = default)
    {
        var order = await GetAsync(user, orderPublicId, ct);
        var now = clock.NowUtc;
        if (!user.IsCentralAdmin && !user.IsStoreAt(order.OriginatingLocationId))
            throw new OrderAccessDeniedException(orderPublicId);
        if (order.Status is OrderStatus.Completed or OrderStatus.Rejected or OrderStatus.Cancelled)
            throw new InvalidTransitionException(OrderStatusKeys.ToKey(order.Status));
        if (string.IsNullOrWhiteSpace(reason))
            throw new InvalidOperationException("لغو سفارش باید دلیل داشته باشد.");

        var from = OrderStatusKeys.ToKey(order.Status);
        SetStatus(order, OrderStatus.Cancelled, now);
        order.CancelReason = reason.Trim();
        AddEvent(order, OrderEventKeys.OrderCancelled, from, OrderStatusKeys.Cancelled, user.UserId, now,
            JsonSerializer.Serialize(new { reason }));

        await db.SaveChangesAsync(ct);
        return order;
    }

    // ---------------- اندازه‌گیری‌ها ----------------

    public async Task<Order> AddMeasurementAsync(CurrentUser user, string orderPublicId, AddMeasurementRequest request, CancellationToken ct = default)
    {
        var order = await GetAsync(user, orderPublicId, ct);
        var now = clock.NowUtc;
        if (!AccessPolicy.CanView(user, order))
            throw new OrderAccessDeniedException(orderPublicId);
        if (request.Value <= 0)
            throw new InvalidOperationException("مقدار اندازه‌گیری باید بزرگ‌تر از صفر باشد.");

        db.OrderMeasurements.Add(new OrderMeasurement
        {
            PublicId = UlidGenerator.NewId(now),
            OrderId = order.Id,
            Kind = request.Kind,
            Value = request.Value,
            Unit = string.IsNullOrWhiteSpace(request.Unit) ? "GRAM" : request.Unit,
            Note = request.Note,
            RecordedByUserId = user.UserId,
            RecordedAtUtc = now,
            CreatedAt = now
        });

        AddEvent(order, OrderEventKeys.MeasurementRecorded, null, null, user.UserId, now,
            JsonSerializer.Serialize(new { kind = request.Kind.ToString(), value = request.Value, unit = request.Unit }));

        await db.SaveChangesAsync(ct);
        return order;
    }

    // ---------------- ابزارهای داخلی ----------------

    private async Task<(Order Order, DateTime Now)> LoadForTransitionAsync(
        CurrentUser user, string orderPublicId, OrderStatus expected, CancellationToken ct)
    {
        var order = await GetAsync(user, orderPublicId, ct);
        if (order.Status != expected)
            throw new InvalidTransitionException(OrderStatusKeys.ToKey(order.Status));
        return (order, clock.NowUtc);
    }

    private async Task<Order> TransitionAsync(
        CurrentUser user, string orderPublicId, OrderStatus to, string eventKey,
        MembershipRole actorRole, CancellationToken ct)
    {
        var order = await GetAsync(user, orderPublicId, ct);
        var now = clock.NowUtc;

        if (actorRole == MembershipRole.Workshop &&
            !user.IsWorkshopAt(order.WorkshopLocationId ?? -1) && !user.IsCentralAdmin)
            throw new OrderAccessDeniedException(orderPublicId);
        if (actorRole == MembershipRole.Store &&
            !user.IsStoreAt(order.OriginatingLocationId) && !user.IsCentralAdmin)
            throw new OrderAccessDeniedException(orderPublicId);

        var from = order.Status;
        if (!OrderStatusFlow.CanTransition(from, to))
            throw new InvalidTransitionException(OrderStatusKeys.ToKey(from));

        SetStatus(order, to, now);
        AddEvent(order, eventKey, OrderStatusKeys.ToKey(from), OrderStatusKeys.ToKey(to), user.UserId, now);

        await db.SaveChangesAsync(ct);
        return order;
    }

    private void SetStatus(Order order, OrderStatus status, DateTime now)
    {
        order.Status = status;
        order.UpdatedAt = now;
    }

    private void AddEvent(Order order, string eventKey, string? from, string? to,
        long? actorUserId, DateTime occurredAtUtc, string? payloadJson = null)
    {
        db.OrderEvents.Add(new OrderEvent
        {
            PublicId = UlidGenerator.NewId(occurredAtUtc),
            OrderId = order.Id,
            EventKey = eventKey,
            FromStatus = from,
            ToStatus = to,
            PayloadJson = payloadJson,
            ActorUserId = actorUserId,
            OccurredAtUtc = occurredAtUtc,
            CreatedAt = occurredAtUtc
        });
    }

    private async Task<long?> ResolveWorkshopRecipientAsync(long workshopLocationId, CancellationToken ct)
    {
        return await db.UserMemberships
            .Where(m => m.LocationId == workshopLocationId && m.IsActive)
            .OrderBy(m => m.UserId)
            .Select(m => (long?)m.UserId)
            .FirstOrDefaultAsync(ct);
    }

    /// <summary>کاربر مجاز شعبهٔ ثبت‌کننده برای دریافت اعلان تأیید طرح (بخش ۱۰.۱).</summary>
    private async Task<long?> ResolveStoreApproverAsync(Order order, CancellationToken ct)
    {
        var approver = await db.UserMemberships
            .Where(m => m.LocationId == order.OriginatingLocationId &&
                        m.Role == MembershipRole.Store && m.IsActive &&
                        (m.CanApproveDesign || m.IsBranchManager))
            .OrderByDescending(m => m.IsBranchManager)
            .Select(m => (long?)m.UserId)
            .FirstOrDefaultAsync(ct);
        return approver;
    }
}

// ------------------------------------------------------------------
// استثناهای ماژول سفارش
// ------------------------------------------------------------------

public class OrderNotFoundException(string publicId)
    : Exception($"سفارش با شناسهٔ عمومی {publicId} یافت نشد.");

public class OrderAccessDeniedException(string publicId)
    : Exception($"دسترسی به سفارش {publicId} مجاز نیست.");

public class InvalidTransitionException(string currentStatus)
    : Exception($"گذار وضعیت از {currentStatus} برای این عملیات مجاز نیست.");
