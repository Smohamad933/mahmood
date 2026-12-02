using System.Text.Json;
using Microsoft.Extensions.Logging;

namespace Minakari.Api.Integrations.Calendar;

/// <summary>
/// مرجع زمان سامانه (بخش ۸ سند):
/// - مبنای همهٔ زمان‌های ذخیره‌شده UTC است؛
/// - API تقویم/زمان بیرونی برای همگام‌سازی و پایش اختلاف ساعت سرور استفاده می‌شود؛
/// - اگر API موقتاً در دسترس نبود، عملیات با ساعت همگام‌شدهٔ سرور ادامه می‌یابد
///   و وضعیت اختلال (Degraded) ثبت می‌شود — قطعی API هرگز ثبت سفارش یا تأیید را متوقف نمی‌کند.
/// ارائه‌دهندهٔ نهایی هنوز انتخاب نشده است (بخش ۲۱.۱).
/// </summary>
public interface ICalendarTimeProvider
{
    /// <summary>زمان UTC جاری: ساعت سرور + آخرین انحراف ثبت‌شده از مرجع بیرونی.</summary>
    DateTime NowUtc { get; }

    /// <summary>true یعنی API بیرونی در دسترس نیست و سامانه در حالت کاهش‌یافته کار می‌کند.</summary>
    bool IsDegraded { get; }

    /// <summary>آخرین اختلاف اندازه‌گیری‌شدهٔ مرجع بیرونی با ساعت سرور؛ قابل پایش و گزارش (بخش ۸).</summary>
    TimeSpan LastKnownDrift { get; }

    Task SyncAsync(CancellationToken ct = default);
}

public class CalendarTimeProvider(IConfiguration configuration, ILogger<CalendarTimeProvider> logger) : ICalendarTimeProvider
{
    private readonly HttpClient _http = new()
    {
        Timeout = TimeSpan.FromSeconds(5)
    };

    private readonly string? _baseUrl = configuration["CalendarTime:ProviderBaseUrl"];
    private readonly string? _apiKey = configuration["CalendarTime:ApiKey"];

    public DateTime NowUtc { get; private set; } = DateTime.UtcNow;
    public bool IsDegraded { get; private set; } = true;
    public TimeSpan LastKnownDrift { get; private set; } = TimeSpan.Zero;

    public async Task SyncAsync(CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(_baseUrl))
        {
            // ارائه‌دهنده انتخاب نشده: ساعت همگام‌شدهٔ سرور مبنای عملیات است.
            IsDegraded = true;
            NowUtc = DateTime.UtcNow;
            return;
        }

        try
        {
            using var request = new HttpRequestMessage(HttpMethod.Get, $"{_baseUrl.TrimEnd('/')}/time");
            if (!string.IsNullOrEmpty(_apiKey))
                request.Headers.Add("X-Api-Key", _apiKey);

            var response = await _http.SendAsync(request, ct);
            response.EnsureSuccessStatusCode();

            var json = await JsonDocument.ParseAsync(await response.Content.ReadAsStreamAsync(ct), cancellationToken: ct);
            var referenceUtc = DateTime.Parse(json.RootElement.GetProperty("utcTime").GetString()!,
                styles: System.Globalization.DateTimeStyles.AssumeUniversal |
                        System.Globalization.DateTimeStyles.AdjustToUniversal);

            var serverUtc = DateTime.UtcNow;
            LastKnownDrift = referenceUtc - serverUtc;

            var maxDriftSeconds = configuration.GetValue("CalendarTime:ServerClockMaxDriftSeconds", 120);
            // اگر انحراف ساعت سرور بیش از حد مجاز است، خروجی مرجع بیرونی اعمال می‌شود.
            NowUtc = Math.Abs(LastKnownDrift.TotalSeconds) > maxDriftSeconds ? referenceUtc : serverUtc;
            IsDegraded = false;

            logger.LogInformation("همگام‌سازی زمان موفق؛ انحراف ساعت سرور از مرجع: {DriftSeconds}s",
                LastKnownDrift.TotalSeconds);
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException or JsonException)
        {
            // وضعیت اختلال ثبت می‌شود ولی سامانه با ساعت سرور ادامه می‌دهد.
            IsDegraded = true;
            NowUtc = DateTime.UtcNow;
            logger.LogWarning("API مرجع زمان در دسترس نیست؛ سامانه با ساعت سرور ادامه می‌دهد: {Message}", ex.Message);
        }
    }
}
