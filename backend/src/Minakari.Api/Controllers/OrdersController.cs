using Microsoft.AspNetCore.Mvc;
using Minakari.Api.Infrastructure;
using Minakari.Api.Modules.Messaging;
using Minakari.Api.Modules.Orders;

namespace Minakari.Api.Controllers;

/// <summary>
/// مسیرهای سفارش — طبق بخش ۱۷ سند:
/// شناسهٔ عمومی سفارش (public_id) در مسیرها استفاده می‌شود، نه ID عددی دیتابیس.
/// دسترسی کاربر به هر سفارش در سرور بررسی می‌شود.
/// </summary>
[ApiController]
[Route("api/v1/orders")]
public class OrdersController(OrderService orders, ChatService chat, CurrentUserProvider currentUserProvider) : ControllerBase
{
    private Task<CurrentUser> Me(CancellationToken ct) => currentUserProvider.RequireAsync(ct);

    [HttpGet]
    public async Task<IActionResult> List(CancellationToken ct)
    {
        var user = await Me(ct);
        var result = await orders.ListAsync(user, ct);
        return Ok(result.Select(MapListItem));
    }

    [HttpGet("{orderPublicId}")]
    public async Task<IActionResult> Get(string orderPublicId, CancellationToken ct)
    {
        var user = await Me(ct);
        var order = await orders.GetAsync(user, orderPublicId, ct);
        return Ok(MapDetails(order, user));
    }

    [HttpPost]
    public async Task<IActionResult> Create(CreateOrderRequest request, CancellationToken ct)
    {
        var user = await Me(ct);
        var order = await orders.CreateAsync(user, request, ct);
        return CreatedAtAction(nameof(Get), new { orderPublicId = order.PublicId }, new { publicId = order.PublicId, orderNumber = order.OrderNumber });
    }

    // ---------------- گردش کار ----------------

    [HttpPost("{orderPublicId}/accept")]
    public async Task<IActionResult> Accept(string orderPublicId, CancellationToken ct)
    {
        var user = await Me(ct);
        await orders.AcceptAsync(user, orderPublicId, ct);
        return NoContent();
    }

    [HttpPost("{orderPublicId}/info/request")]
    public async Task<IActionResult> RequestInfo(string orderPublicId, CancellationToken ct)
    {
        var user = await Me(ct);
        await orders.RequestStoreInfoAsync(user, orderPublicId, ct);
        return NoContent();
    }

    [HttpPost("{orderPublicId}/info/provide")]
    public async Task<IActionResult> ProvideInfo(string orderPublicId, CancellationToken ct)
    {
        var user = await Me(ct);
        await orders.ProvideInfoAsync(user, orderPublicId, ct);
        return NoContent();
    }

    [HttpPost("{orderPublicId}/reject")]
    public async Task<IActionResult> Reject(string orderPublicId, RejectOrderRequest request, CancellationToken ct)
    {
        var user = await Me(ct);
        await orders.RejectAsync(user, orderPublicId, request.Reason, ct);
        return NoContent();
    }

    [HttpPost("{orderPublicId}/cancel")]
    public async Task<IActionResult> Cancel(string orderPublicId, RejectOrderRequest request, CancellationToken ct)
    {
        var user = await Me(ct);
        await orders.CancelAsync(user, orderPublicId, request.Reason, ct);
        return NoContent();
    }

    [HttpPost("{orderPublicId}/design/submit")]
    public async Task<IActionResult> SubmitDesign(string orderPublicId, DesignSubmitRequest request, CancellationToken ct)
    {
        var user = await Me(ct);
        var order = await orders.SubmitDesignAsync(user, orderPublicId, request, ct);
        var version = order.DesignVersions.MaxBy(v => v.VersionNo)!;
        return Ok(new { versionPublicId = version.PublicId, versionNo = version.VersionNo });
    }

    [HttpPost("{orderPublicId}/design/approve")]
    public async Task<IActionResult> ApproveDesign(string orderPublicId, DesignDecisionRequest request, CancellationToken ct)
    {
        var user = await Me(ct);
        await orders.ApproveDesignAsync(user, orderPublicId, request.Comment, ct);
        return NoContent();
    }

    [HttpPost("{orderPublicId}/design/request-revision")]
    public async Task<IActionResult> RequestRevision(string orderPublicId, DesignDecisionRequest request, CancellationToken ct)
    {
        var user = await Me(ct);
        await orders.RequestDesignRevisionAsync(user, orderPublicId, request.Comment, ct);
        return NoContent();
    }

    [HttpPost("{orderPublicId}/ready-to-ship")]
    public async Task<IActionResult> ReadyToShip(string orderPublicId, CancellationToken ct)
    {
        var user = await Me(ct);
        await orders.MarkReadyToShipAsync(user, orderPublicId, ct);
        return NoContent();
    }

    [HttpPost("{orderPublicId}/ship")]
    public async Task<IActionResult> Ship(string orderPublicId, ShipOrderRequest request, CancellationToken ct)
    {
        var user = await Me(ct);
        await orders.ShipAsync(user, orderPublicId, request.ShippingNote, ct);
        return NoContent();
    }

    [HttpPost("{orderPublicId}/receipt/confirm")]
    public async Task<IActionResult> ConfirmReceipt(string orderPublicId, CancellationToken ct)
    {
        var user = await Me(ct);
        await orders.ConfirmReceiptAsync(user, orderPublicId, ct);
        return NoContent();
    }

    [HttpPost("{orderPublicId}/complete")]
    public async Task<IActionResult> Complete(string orderPublicId, CancellationToken ct)
    {
        var user = await Me(ct);
        await orders.CompleteAsync(user, orderPublicId, ct);
        return NoContent();
    }

    [HttpPost("{orderPublicId}/measurements")]
    public async Task<IActionResult> AddMeasurement(string orderPublicId, AddMeasurementRequest request, CancellationToken ct)
    {
        var user = await Me(ct);
        await orders.AddMeasurementAsync(user, orderPublicId, request, ct);
        return NoContent();
    }

    [HttpGet("{orderPublicId}/history")]
    public async Task<IActionResult> History(string orderPublicId, CancellationToken ct)
    {
        var user = await Me(ct);
        var order = await orders.GetAsync(user, orderPublicId, ct);
        return Ok(order.Events
            .OrderBy(e => e.OccurredAtUtc)
            .Select(e => new
            {
                e.PublicId,
                e.EventKey,
                e.FromStatus,
                e.ToStatus,
                e.PayloadJson,
                actorName = e.ActorUser?.FullName,
                occurredAtUtc = e.OccurredAtUtc
            }));
    }

    // ---------------- نگاشت پاسخ ----------------

    private static object MapListItem(Order o) => new
    {
        o.PublicId,
        o.OrderNumber,
        o.Title,
        type = o.Type.ToString(),
        priority = o.Priority.ToString(),
        status = OrderStatusKeys.ToKey(o.Status),
        customerName = o.Customer?.FullName,
        originatingLocationName = o.OriginatingLocation.Name,
        workshopLocationName = o.WorkshopLocation?.Name,
        o.DueDateUtc,
        createdAtUtc = o.CreatedAt,
        updatedAtUtc = o.UpdatedAt
    };

    private static object MapDetails(Order o, CurrentUser user) => new
    {
        o.PublicId,
        o.OrderNumber,
        o.Title,
        o.Description,
        type = o.Type.ToString(),
        priority = o.Priority.ToString(),
        status = OrderStatusKeys.ToKey(o.Status),
        o.Purpose,
        customerName = o.Customer?.FullName,
        // شمارهٔ مشتری فقط در صورت مجاز بودن کاربر برگردانده می‌شود (بخش ۱۷)
        customerPhone = CanSeeCustomerPhone(user, o) ? o.Customer?.MobileNumber : null,
        originatingLocationName = o.OriginatingLocation.Name,
        workshopLocationName = o.WorkshopLocation?.Name,
        createdByName = o.CreatedByUser.FullName,
        o.DueDateUtc,
        o.ShippedAtUtc,
        o.ReceivedAtUtc,
        o.CompletedAtUtc,
        o.RejectReason,
        o.CancelReason,
        product = o.Product is null ? null : new
        {
            o.Product.PublicId, o.Product.Title, o.Product.ProductType, o.Product.Description, o.Product.Karat, o.Product.SizeNote
        },
        measurements = o.Measurements.Select(m => new
        {
            m.PublicId, kind = m.Kind.ToString(), m.Value, m.Unit, m.Note,
            recordedByName = m.RecordedByUser.FullName,
            recordedAtUtc = m.RecordedAtUtc
        }),
        designVersions = o.DesignVersions.OrderBy(v => v.VersionNo).Select(v => new
        {
            v.PublicId, v.VersionNo, v.Note,
            submittedByName = v.SubmittedByUser.FullName,
            submittedAtUtc = v.SubmittedAtUtc,
            approvalDeadlineUtc = v.SubmittedAtUtc.AddHours(24),
            approvals = v.Approvals.Select(a => new
            {
                a.PublicId, action = a.Action.ToString(), a.Comment,
                decidedByName = a.DecidedByUser.FullName, decidedAtUtc = a.DecidedAtUtc
            }),
            attachments = v.Attachments.Select(MapAttachment)
        }),
        events = o.Events.OrderBy(e => e.OccurredAtUtc).Select(e => new
        {
            e.PublicId, e.EventKey, e.FromStatus, e.ToStatus, e.PayloadJson,
            actorName = e.ActorUser?.FullName, occurredAtUtc = e.OccurredAtUtc
        }),
        tickets = o.Tickets.Select(t => new
        {
            t.PublicId, t.Subject, t.RelatedStatus, status = t.Status.ToString(),
            assigneeSide = t.AssigneeSide.ToString(),
            createdByName = t.CreatedByUser.FullName, createdAtUtc = t.CreatedAt
        }),
        messages = o.Messages.OrderBy(m => m.CreatedAt).Select(m => new
        {
            m.PublicId, m.AuthorUser.PublicId, authorName = m.AuthorUser.FullName,
            kind = m.Kind.ToString(), m.Body, m.DurationSeconds, m.RelatedStatus,
            attachments = m.Attachments.Select(MapAttachment),
            createdAtUtc = m.CreatedAt
        }),
        changeRequests = o.ChangeRequests.Select(c => new
        {
            c.PublicId, c.FieldKey, c.OldValue, c.NewValue, c.Reason,
            status = c.Status.ToString(),
            requestedByName = c.RequestedByUser.FullName,
            createdAtUtc = c.CreatedAt
        })
    };

    private static bool CanSeeCustomerPhone(CurrentUser user, Order order) =>
        user.IsCentralAdmin || user.IsStoreAt(order.OriginatingLocationId);

    private static object MapAttachment(Attachment a) => new
    {
        a.PublicId,
        a.FileName,
        a.ContentType,
        a.SizeBytes,
        // مسیر خصوصی برنمی‌گردد؛ فقط مسیر دانلود امن
        downloadUrl = $"/api/v1/files/{a.PublicId}"
    };
}
