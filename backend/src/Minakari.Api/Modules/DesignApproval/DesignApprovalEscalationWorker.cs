using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Minakari.Api.Domain;
using Minakari.Api.Infrastructure;
using Minakari.Api.Integrations.Calendar;
using Minakari.Api.Modules.Notifications;
using Minakari.Api.Modules.Orders;

namespace Minakari.Api.Modules.DesignApproval;

/// <summary>
/// بررسی مهلت ۲۴ساعتهٔ تأیید طراحی و ارجاع یک‌باره به مدیر شعبه (بخش ۶.۳ سند).
/// قواعد کلیدی:
/// - مهلت = زمان ارسال طرح + ۲۴ ساعت واقعی و پیوسته (بدون درنظرگرفتن ساعات کاری)؛
/// - تأیید خودکار انجام نمی‌شود؛ فقط ارجاع ثبت می‌شود؛
/// - کلید یکتای (سفارش، نسخهٔ طرح) جلوی ثبت و ارسال تکراری را می‌گیرد؛
/// - با ارسال نسخهٔ جدید، مهلت از زمان ارسال نسخهٔ جدید محاسبه می‌شود.
/// </summary>
public class DesignApprovalEscalationWorker(
    IServiceScopeFactory scopeFactory,
    ICalendarTimeProvider clock,
    ILogger<DesignApprovalEscalationWorker> logger) : BackgroundService
{
    private static readonly TimeSpan Deadline = TimeSpan.FromHours(24);
    private static readonly TimeSpan Interval = TimeSpan.FromSeconds(60);

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        logger.LogInformation("DesignApprovalEscalationWorker started");

        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                await ScanOnceAsync(stoppingToken);
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
            {
                break;
            }
            catch (Exception ex)
            {
                logger.LogError(ex, "خطا در بررسی مهلت تأیید طراحی");
            }

            try { await Task.Delay(Interval, stoppingToken); }
            catch (OperationCanceledException) { break; }
        }
    }

    internal async Task ScanOnceAsync(CancellationToken ct)
    {
        using var scope = scopeFactory.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var notifications = scope.ServiceProvider.GetRequiredService<NotificationService>();
        var now = clock.NowUtc;

        // سفارش‌های در انتظار تأیید شعبه که مهلتشان گذشته است
        var pending = await db.Orders
            .Where(o => o.Status == OrderStatus.AwaitingStoreDesignApproval)
            .Include(o => o.DesignVersions)
            .ToListAsync(ct);

        foreach (var order in pending)
        {
            var latestVersion = order.DesignVersions.MaxBy(v => v.VersionNo);
            if (latestVersion is null) continue;

            var deadline = latestVersion.SubmittedAtUtc.Add(Deadline);
            if (now < deadline) continue;

            // Idempotency: کلید یکتا (order_id, design_version_id)
            var alreadyEscalated = await db.DesignApprovalEscalations
                .AnyAsync(e => e.OrderId == order.Id && e.DesignVersionId == latestVersion.Id, ct);
            if (alreadyEscalated) continue;

            var manager = AccessPolicy.ResolveEscalationManager(db, order);
            if (manager is null)
            {
                logger.LogWarning("برای سفارش {OrderNumber} نه مدیر شعبه و نه مدیر مرکزی یافت نشد", order.OrderNumber);
                continue;
            }

            var escalation = new DesignApprovalEscalation
            {
                PublicId = UlidGenerator.NewId(now),
                OrderId = order.Id,
                DesignVersionId = latestVersion.Id,
                DeadlineUtc = deadline,
                EscalatedAtUtc = now,
                EscalatedToUserId = manager.Id,
                CreatedAt = now
            };
            db.DesignApprovalEscalations.Add(escalation);

            db.OrderEvents.Add(new OrderEvent
            {
                PublicId = UlidGenerator.NewId(now),
                OrderId = order.Id,
                EventKey = OrderEventKeys.DesignApprovalEscalated,
                FromStatus = OrderStatusKeys.AwaitingStoreDesignApproval,
                ToStatus = OrderStatusKeys.AwaitingStoreDesignApproval,
                PayloadJson = JsonSerializer.Serialize(new
                {
                    escalatedTo = manager.FullName,
                    deadlineUtc = deadline
                }),
                ActorUserId = null, // پردازشگر سامانه
                OccurredAtUtc = now,
                CreatedAt = now
            });

            // اعلان درون‌سامانه‌ای به مدیر
            await notifications.EnqueueAsync(
                orderId: order.Id,
                recipientUserId: manager.Id,
                channel: NotificationChannel.InApp,
                eventKey: NotificationEventKeys.DesignApprovalEscalatedToManager,
                title: "تأیید معوق به شما ارجاع شد",
                body: $"تأیید طرح سفارش {order.OrderNumber} بیش از ۲۴ ساعت معوق مانده است. تأیید خودکار انجام نمی‌شود.",
                idempotencyKey: $"design-escalated:{order.PublicId}:{latestVersion.VersionNo}",
                now: now, ct: ct);

            // پیامک مدیر پس از فعال‌شدن پنل پیامکی (بخش ۶.۳ و ۱۰.۳) — در صف می‌ماند
            await notifications.EnqueueAsync(
                orderId: order.Id,
                recipientUserId: manager.Id,
                recipientPhone: manager.MobileNumber,
                channel: NotificationChannel.Sms,
                eventKey: NotificationEventKeys.DesignApprovalEscalatedToManager,
                title: "پیامک ارجاع تأیید معوق",
                body: $"تأیید طرح سفارش {order.OrderNumber} معوق است. لطفاً در سامانه بررسی کنید.",
                idempotencyKey: $"design-escalated-sms:{order.PublicId}:{latestVersion.VersionNo}",
                now: now, ct: ct);

            await db.SaveChangesAsync(ct);
            logger.LogInformation("تأیید معوق سفارش {OrderNumber} به {Manager} ارجاع شد",
                order.OrderNumber, manager.FullName);
        }
    }
}
