using Microsoft.EntityFrameworkCore;
using Minakari.Api.Domain;
using Minakari.Api.Infrastructure;
using Minakari.Api.Integrations.Calendar;
using Minakari.Api.Modules.Orders;

namespace Minakari.Api.Modules.Messaging;

/// <summary>
/// گفت‌وگوی اختصاصی هر سفارش و تیکت‌های پیگیری (بخش ۹ سند).
/// پیام‌های مهم حذف یا بازنویسی نمی‌شوند؛ اصلاح با پیام یا رویداد جدید ثبت می‌شود.
/// تغییرهای مهم مشخصات به‌صورت درخواست رسمی ثبت و توسط طرف مجاز تأیید می‌شود.
/// </summary>
public class ChatService(AppDbContext db, ICalendarTimeProvider clock)
{
    public async Task<Message> PostMessageAsync(
        CurrentUser user, string orderPublicId, MessageKind kind,
        string? body, int? durationSeconds, string? ticketPublicId, CancellationToken ct = default)
    {
        var order = await db.Orders.FirstOrDefaultAsync(o => o.PublicId == orderPublicId, ct)
            ?? throw new OrderNotFoundException(orderPublicId);
        if (!AccessPolicy.CanView(user, order))
            throw new OrderAccessDeniedException(orderPublicId);

        long? ticketId = null;
        if (!string.IsNullOrEmpty(ticketPublicId))
        {
            ticketId = await db.Tickets
                .Where(t => t.PublicId == ticketPublicId && t.OrderId == order.Id)
                .Select(t => (long?)t.Id)
                .FirstOrDefaultAsync(ct)
                ?? throw new InvalidOperationException("تیکت موردنظر برای این سفارش یافت نشد.");
        }

        var now = clock.NowUtc;
        var message = new Message
        {
            PublicId = UlidGenerator.NewId(now),
            OrderId = order.Id,
            TicketId = ticketId,
            AuthorUserId = user.UserId,
            Kind = kind,
            Body = body,
            DurationSeconds = durationSeconds,
            RelatedStatus = OrderStatusKeys.ToKey(order.Status),
            CreatedAt = now
        };
        db.Messages.Add(message);
        order.UpdatedAt = now;
        await db.SaveChangesAsync(ct);
        return message;
    }

    public async Task<Ticket> CreateTicketAsync(
        CurrentUser user, string orderPublicId, string subject,
        MembershipRole assigneeSide, string? relatedStatus,
        string? description = null, CancellationToken ct = default)
    {
        var order = await db.Orders.FirstOrDefaultAsync(o => o.PublicId == orderPublicId, ct)
            ?? throw new OrderNotFoundException(orderPublicId);
        if (!AccessPolicy.CanView(user, order))
            throw new OrderAccessDeniedException(orderPublicId);
        if (string.IsNullOrWhiteSpace(subject))
            throw new InvalidOperationException("عنوان تیکت الزامی است.");
        if (string.IsNullOrWhiteSpace(description))
            throw new InvalidOperationException("توضیحات تیکت یا ویس پیوست الزامی است.");

        var now = clock.NowUtc;
        var ticket = new Ticket
        {
            PublicId = UlidGenerator.NewId(now),
            OrderId = order.Id,
            Subject = subject.Trim(),
            Description = description.Trim(),
            AssigneeSide = assigneeSide,
            RelatedStatus = relatedStatus,
            Status = TicketStatus.Open,
            CreatedByUserId = user.UserId,
            CreatedAt = now,
            UpdatedAt = now
        };
        db.Tickets.Add(ticket);
        await db.SaveChangesAsync(ct);
        return ticket;
    }

    public async Task<Ticket> CloseTicketAsync(CurrentUser user, string ticketPublicId, CancellationToken ct = default)
    {
        var ticket = await db.Tickets.FirstOrDefaultAsync(t => t.PublicId == ticketPublicId, ct)
            ?? throw new InvalidOperationException("تیکت یافت نشد.");
        var order = await db.Orders.FirstAsync(o => o.Id == ticket.OrderId, ct);
        if (!AccessPolicy.CanView(user, order))
            throw new OrderAccessDeniedException(order.PublicId);

        ticket.Status = TicketStatus.Closed;
        ticket.UpdatedAt = clock.NowUtc;
        await db.SaveChangesAsync(ct);
        return ticket;
    }

    public async Task<ChangeRequest> CreateChangeRequestAsync(
        CurrentUser user, string orderPublicId, string fieldKey,
        string? oldValue, string newValue, string? reason, CancellationToken ct = default)
    {
        var order = await db.Orders.FirstOrDefaultAsync(o => o.PublicId == orderPublicId, ct)
            ?? throw new OrderNotFoundException(orderPublicId);
        if (!AccessPolicy.CanView(user, order))
            throw new OrderAccessDeniedException(orderPublicId);

        var now = clock.NowUtc;
        var request = new ChangeRequest
        {
            PublicId = UlidGenerator.NewId(now),
            OrderId = order.Id,
            RequestedByUserId = user.UserId,
            FieldKey = fieldKey,
            OldValue = oldValue,
            NewValue = newValue,
            Reason = reason,
            Status = ChangeRequestStatus.Pending,
            CreatedAt = now,
            UpdatedAt = now
        };
        db.ChangeRequests.Add(request);
        await db.SaveChangesAsync(ct);
        return request;
    }
}
