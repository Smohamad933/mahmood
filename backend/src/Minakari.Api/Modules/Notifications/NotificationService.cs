using Microsoft.EntityFrameworkCore;
using Minakari.Api.Domain;
using Minakari.Api.Infrastructure;

namespace Minakari.Api.Modules.Notifications;

/// <summary>
/// صف پایدار اعلان‌ها (بخش ۱۰ و ۱۸ سند):
/// هر اعلان پیش از ارسال در جدول notifications ذخیره می‌شود و
/// با idempotency_key یکتا جلوی ارسال تکراری گرفته می‌شود.
/// </summary>
public class NotificationService(AppDbContext db)
{
    public async Task EnqueueAsync(
        long? orderId,
        long? recipientUserId,
        NotificationChannel channel,
        string eventKey,
        string title,
        string? body,
        string idempotencyKey,
        DateTime now,
        string? recipientPhone = null,
        CancellationToken ct = default)
    {
        var exists = await db.Notifications
            .AnyAsync(n => n.IdempotencyKey == idempotencyKey, ct);
        if (exists) return; // اجرای مجدد پردازشگر اعلان تکراری نمی‌سازد

        db.Notifications.Add(new Notification
        {
            PublicId = UlidGenerator.NewId(now),
            OrderId = orderId,
            RecipientUserId = recipientUserId,
            RecipientPhone = recipientPhone,
            Channel = channel,
            EventKey = eventKey,
            Title = title,
            Body = body,
            IdempotencyKey = idempotencyKey,
            Status = NotificationStatus.Queued,
            AvailableAtUtc = now,
            CreatedAt = now,
            UpdatedAt = now
        });
    }
}
