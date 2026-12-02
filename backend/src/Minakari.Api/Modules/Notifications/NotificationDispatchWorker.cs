using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Minakari.Api.Domain;
using Minakari.Api.Integrations.Sms;

namespace Minakari.Api.Modules.Notifications;

/// <summary>
/// پردازش صف اعلان‌ها (بخش ۱۸ سند):
/// - اعلان درون‌سامانه‌ای بلافاصله تحویل داده می‌شود؛
/// - پیامک تا اتصال پنل ارسال نمی‌شود و پیام‌های قدیمی پس از فعال‌شدن پنل
///   ناخواسته ارسال نخواهند شد (وضعیت SKIPPED با دلیل SMS_DISABLED)؛
/// - خطاهای موقت با backoff تلاش مجدد می‌شوند؛
/// - هر ارسال با idempotency_key یکتا از تکرار محافظت می‌شود.
/// </summary>
public class NotificationDispatchWorker(
    IServiceScopeFactory scopeFactory,
    IConfiguration configuration,
    ILogger<NotificationDispatchWorker> logger) : BackgroundService
{
    private static readonly TimeSpan Interval = TimeSpan.FromSeconds(15);
    private const int MaxAttempts = 5;
    private const int BatchSize = 20;

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        logger.LogInformation("NotificationDispatchWorker started. SmsEnabled={Enabled}",
            configuration.GetValue<bool>("Sms:Enabled"));

        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                await DispatchOnceAsync(stoppingToken);
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
            {
                break;
            }
            catch (Exception ex)
            {
                logger.LogError(ex, "خطا در پردازش صف اعلان‌ها");
            }

            try { await Task.Delay(Interval, stoppingToken); }
            catch (OperationCanceledException) { break; }
        }
    }

    internal async Task DispatchOnceAsync(CancellationToken ct)
    {
        using var scope = scopeFactory.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var sms = scope.ServiceProvider.GetRequiredService<ISmsSender>();

        var readyAt = DateTime.UtcNow;
        var batch = await db.Notifications
            .Where(n => n.Status == NotificationStatus.Queued && n.AvailableAtUtc <= readyAt)
            .OrderBy(n => n.Id)
            .Take(BatchSize)
            .ToListAsync(ct);

        foreach (var notification in batch)
        {
            switch (notification.Channel)
            {
                case NotificationChannel.InApp:
                    // اعلان درون‌سامانه‌ای همان رکورد صف است؛ ثبت زمان تحویل کافی است
                    notification.Status = NotificationStatus.Sent;
                    notification.SentAtUtc = DateTime.UtcNow;
                    break;

                case NotificationChannel.Sms when !configuration.GetValue<bool>("Sms:Enabled"):
                    // پنل پیامکی هنوز متصل نیست — پیامک فعال نمی‌شود و
                    // پیام‌های قدیمی پس از فعال‌شدن پنل هم ارسال نمی‌شوند (بخش ۱۰.۳)
                    notification.Status = NotificationStatus.Skipped;
                    notification.LastError = "SMS_DISABLED";
                    break;

                case NotificationChannel.Sms when string.IsNullOrEmpty(notification.RecipientPhone):
                    notification.Status = NotificationStatus.Skipped;
                    notification.LastError = "NO_RECIPIENT_PHONE";
                    break;

                case NotificationChannel.Sms:
                    try
                    {
                        var result = await sms.SendAsync(
                            notification.RecipientPhone!, notification.Body ?? notification.Title,
                            notification.IdempotencyKey, ct);

                        notification.Attempts++;
                        notification.ProviderRequestId = result.ProviderRequestId;

                        if (result.Success)
                        {
                            notification.Status = NotificationStatus.Sent;
                            notification.SentAtUtc = DateTime.UtcNow;
                            notification.LastError = null;
                        }
                        else
                        {
                            notification.LastError = result.Error;
                            if (notification.Attempts >= MaxAttempts)
                                notification.Status = NotificationStatus.Failed;
                            else
                                notification.AvailableAtUtc = DateTime.UtcNow.AddSeconds(60 * notification.Attempts);
                        }
                    }
                    catch (Exception ex)
                    {
                        notification.Attempts++;
                        notification.LastError = ex.Message[..Math.Min(ex.Message.Length, 480)];
                        if (notification.Attempts >= MaxAttempts)
                            notification.Status = NotificationStatus.Failed;
                        else
                            notification.AvailableAtUtc = DateTime.UtcNow.AddSeconds(60 * notification.Attempts);
                    }
                    break;
            }
        }

        if (batch.Count > 0)
            await db.SaveChangesAsync(ct);
    }
}
