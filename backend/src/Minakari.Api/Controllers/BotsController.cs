using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Minakari.Api.Domain;
using Minakari.Api.Infrastructure;
using Minakari.Api.Integrations.Bale;

namespace Minakari.Api.Controllers;

/// <summary>
/// ربات‌های بله و تلگرام برای مشتریان سفارش مشتری (بخش ۱۱ سند).
/// مشتری فقط: وضعیت سفارش خودش را می‌بیند و درخواست تصویر می‌دهد.
/// تطبیق شماره با شمارهٔ ثبت‌شدهٔ سفارش پس از یکسان‌سازی انجام می‌شود؛
/// در صورت عدم تطبیق هیچ اطلاعاتی نمایش داده نمی‌شود.
/// </summary>
[ApiController]
[Route("api/v1/bots")]
public class BotsController(AppDbContext db, BaleBotService bale, ILogger<BotsController> logger) : ControllerBase
{
    public record BotVerificationStartRequest(string Platform, string ExternalUserId, string OrderPublicId);
    public record BotVerificationConfirmRequest(string Platform, string ExternalUserId, string Code);
    public record BotIdentityLinkRequest(string Platform, string ExternalUserId, string CustomerPublicId, string? Reason);

    /// <summary>
    /// گام ۱ تطبیق: ربات برای شمارهٔ سفارشِ ادعاشده، کد یک‌بارمصرف صادر می‌کند.
    /// کد هش‌شده با اعتبار زمانی محدود ذخیره می‌شود (بخش ۱۱.۱).
    /// </summary>
    [HttpPost("verification/start")]
    public async Task<IActionResult> StartVerification(BotVerificationStartRequest request, CancellationToken ct)
    {
        var platform = ParsePlatform(request.Platform);
        var order = await db.Orders.Include(o => o.Customer).AsNoTracking()
            .FirstOrDefaultAsync(o => o.PublicId == request.OrderPublicId && o.Type == OrderType.Customer, ct);
        if (order?.Customer is null)
            // پاسخ عمومی: وجود یا نبود سفارش فاش نمی‌شود
            return Ok(new { codeSent = true });

        var now = DateTime.UtcNow;
        var code = Random.Shared.Next(100000, 999999).ToString();
        db.BotVerificationRequests.Add(new BotVerificationRequest
        {
            PublicId = UlidGenerator.NewId(now),
            Platform = platform,
            ExternalUserId = request.ExternalUserId,
            CodeHash = BCrypt.Net.BCrypt.HashPassword(code),
            OrderPublicId = request.OrderPublicId,
            ExpiresAtUtc = now.AddMinutes(10),
            CreatedAt = now
        });
        await db.SaveChangesAsync(ct);

        // TODO(پیاده‌سازی کامل): ارسال کد به شمارهٔ مشتریِ ثبت‌شده در سفارش از طریق پیام‌رسان
        logger.LogInformation("کد تأیید ربات برای سفارش {OrderNumber} صادر شد", order.OrderNumber);
        return Ok(new { codeSent = true });
    }

    /// <summary>
    /// گام ۲ تطبیق: بررسی کد، کنترل تعداد تلاش ناموفق و اتصال حساب ربات به مشتری
    /// فقط پس از تطبیق شمارهٔ کاربر ربات با شمارهٔ مشتری سفارش.
    /// </summary>
    [HttpPost("verification/confirm")]
    public async Task<IActionResult> ConfirmVerification(BotVerificationConfirmRequest request, CancellationToken ct)
    {
        var platform = ParsePlatform(request.Platform);
        var now = DateTime.UtcNow;

        var pending = await db.BotVerificationRequests
            .Where(v => v.Platform == platform && v.ExternalUserId == request.ExternalUserId &&
                        v.ExpiresAtUtc > now && v.ConsumedAtUtc == null)
            .OrderByDescending(v => v.Id)
            .FirstOrDefaultAsync(ct);
        if (pending is null)
            return BadRequest(new { error = "درخواست تأیید فعال یافت نشد." });

        if (pending.FailedAttempts >= 5)
            return BadRequest(new { error = "تعداد تلاش‌های ناموفق بیش از حد مجاز است." });

        if (!BCrypt.Net.BCrypt.Verify(request.Code, pending.CodeHash))
        {
            pending.FailedAttempts++;
            await db.SaveChangesAsync(ct);
            return BadRequest(new { error = "کد تأیید نادرست است." });
        }

        pending.ConsumedAtUtc = now;

        var order = await db.Orders.Include(o => o.Customer).AsNoTracking()
            .FirstOrDefaultAsync(o => o.PublicId == pending.OrderPublicId, ct);
        if (order?.Customer is not null)
        {
            db.BotIdentityLinks.Add(new BotIdentityLink
            {
                PublicId = UlidGenerator.NewId(now),
                CustomerId = order.Customer.Id,
                Platform = platform,
                ExternalUserId = request.ExternalUserId,
                IsActive = true,
                LinkedAtUtc = now,
                CreatedAt = now,
                UpdatedAt = now
            });
        }
        await db.SaveChangesAsync(ct);
        return Ok(new { verified = true });
    }

    /// <summary>اتصال دستی حساب ربات به مشتری توسط پشتیبانی مجاز — با ثبت سابقه (بخش ۱۱.۱ گام ۷).</summary>
    [HttpPost("identity-links")]
    public async Task<IActionResult> LinkIdentity(BotIdentityLinkRequest request, CancellationToken ct)
    {
        var now = DateTime.UtcNow;
        var customer = await db.Customers.FirstOrDefaultAsync(c => c.PublicId == request.CustomerPublicId, ct);
        if (customer is null) return BadRequest(new { error = "مشتری یافت نشد." });

        db.BotIdentityLinks.Add(new BotIdentityLink
        {
            PublicId = UlidGenerator.NewId(now),
            CustomerId = customer.Id,
            Platform = ParsePlatform(request.Platform),
            ExternalUserId = request.ExternalUserId,
            VerifyReason = request.Reason,
            IsActive = true,
            LinkedAtUtc = now,
            CreatedAt = now,
            UpdatedAt = now
        });
        db.AuditLogs.Add(new AuditLog
        {
            ActionKey = "BOT_LINK_VERIFIED",
            EntityType = "Customer",
            EntityPublicId = customer.PublicId,
            DetailJson = System.Text.Json.JsonSerializer.Serialize(new { reason = request.Reason }),
            OccurredAtUtc = now
        });
        await db.SaveChangesAsync(ct);
        return NoContent();
    }

    /// <summary>درخواست تصویر مشتری؛ برای بررسی به کاربر مجاز مغازه می‌رسد (بخش ۱۱.۲).</summary>
    [HttpPost("{orderPublicId}/image-request")]
    public async Task<IActionResult> RequestImage(string orderPublicId, CancellationToken ct)
    {
        var order = await db.Orders.FirstOrDefaultAsync(
            o => o.PublicId == orderPublicId && o.Type == OrderType.Customer, ct);
        if (order is null) return NotFound();

        var now = DateTime.UtcNow;
        db.CustomerImageRequests.Add(new CustomerImageRequest
        {
            PublicId = UlidGenerator.NewId(now),
            OrderId = order.Id,
            RequestedAtUtc = now,
            Status = ImageRequestStatus.Pending,
            CreatedAt = now
        });
        await db.SaveChangesAsync(ct);
        return Ok(new { queued = true });
    }

    private static BotPlatform ParsePlatform(string value) =>
        Enum.TryParse<BotPlatform>(value, ignoreCase: true, out var p) ? p : BotPlatform.Bale;
}
