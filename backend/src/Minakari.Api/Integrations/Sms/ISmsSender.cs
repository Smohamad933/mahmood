using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace Minakari.Api.Integrations.Sms;

public record SmsSendResult(bool Success, string? Error, string? ProviderRequestId);

/// <summary>
/// ماژول مستقل پنل پیامکی (بخش ۱۰.۳ سند) تا تعویض پنل بدون تغییر منطق سامانه ممکن باشد.
/// کلیدهای محرمانهٔ پنل در کد، UI یا لاگ قرار نمی‌گیرند.
/// </summary>
public interface ISmsSender
{
    Task<SmsSendResult> SendAsync(string phone, string text, string idempotencyKey, CancellationToken ct = default);
}

/// <summary>پنل پیامکی هنوز انتخاب نشده؛ این پیاده‌سازی هیچ ارسالی انجام نمی‌دهد.</summary>
public class NullSmsSender : ISmsSender
{
    public Task<SmsSendResult> SendAsync(string phone, string text, string idempotencyKey, CancellationToken ct = default) =>
        Task.FromResult(new SmsSendResult(false, "SMS_PROVIDER_NOT_CONFIGURED", null));
}

public static class SmsSenderFactory
{
    public static ISmsSender Create(IServiceProvider sp)
    {
        var configuration = sp.GetRequiredService<IConfiguration>();
        var provider = configuration["Sms:Provider"];
        // ارائه‌دهندهٔ واقعی پس از انتخاب پنل (بخش ۲۱.۲) در اینجا بر اساس تنظیمات ثبت می‌شود.
        return provider switch
        {
            "None" or null or "" => new NullSmsSender(),
            _ => new NullSmsSender()
        };
    }
}
