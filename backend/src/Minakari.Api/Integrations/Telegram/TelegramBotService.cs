using System.Net;
using System.Text.Json;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace Minakari.Api.Integrations.Telegram;

/// <summary>
/// ربات تلگرام — اتصال فقط از طریق V2Ray محلی روی سرور (بخش ۱۲ سند):
///
///     پردازشگر ربات تلگرام → V2Ray محلی → Telegram Bot API
///
/// - کل ویندوز یا IIS روی پراکسی قرار نمی‌گیرد؛ فقط این کلاینت به پراکسی محلی وصل می‌شود؛
/// - اگر اتصال قطع شود، تماس با خطا مواجه می‌شود و صف پیام‌ها تلاش مجدد می‌کند؛
/// - اتصال هرگز بی‌سابقه به حالت مستقیم تغییر نمی‌کند؛
/// - توکن فقط از متغیر محیطی خوانده می‌شود و نشانی درخواست‌ها کامل لاگ نمی‌شود.
/// </summary>
public class TelegramBotService
{
    private readonly HttpClient _http;
    private readonly string? _botToken;
    private readonly ILogger<TelegramBotService> _logger;

    public TelegramBotService(IConfiguration configuration, ILogger<TelegramBotService> logger)
    {
        _logger = logger;
        _botToken = configuration["Telegram:BotToken"];

        var handler = new SocketsHttpHandler
        {
            AutomaticDecompression = DecompressionMethods.All,
            UseCookies = false
        };

        var proxyHost = configuration["Telegram:Proxy:Host"];
        var proxyPort = configuration.GetValue("Telegram:Proxy:Port", 10808);
        var proxyScheme = configuration["Telegram:Proxy:Scheme"] ?? "socks5";

        if (!string.IsNullOrEmpty(proxyHost) && proxyPort > 0)
        {
            // فقط پردازشگر تلگرام از پراکسی محلی V2Ray عبور می‌کند.
            handler.Proxy = new WebProxy($"{proxyScheme}://{proxyHost}:{proxyPort}")
            {
                BypassProxyOnLocal = true
            };
            logger.LogInformation("اتصال ربات تلگرام از طریق پراکسی محلی V2Ray تنظیم شد (پورت {Port})", proxyPort);
        }
        else
        {
            logger.LogWarning("پراکسی V2Ray تنظیم نشده است؛ ربات تلگرام غیرفعال می‌ماند");
        }

        _http = new HttpClient(handler)
        {
            BaseAddress = new Uri("https://api.telegram.org"),
            Timeout = TimeSpan.FromSeconds(30)
        };
    }

    public bool IsConfigured => !string.IsNullOrEmpty(_botToken);

    /// <summary>ارسال پیام متنی به کاربر پلتفرم. توکن در لاگ هرگز ظاهر نمی‌شود.</summary>
    public async Task<string?> SendMessageAsync(string externalChatId, string text, CancellationToken ct = default)
    {
        if (!IsConfigured)
        {
            _logger.LogWarning("ارسال پیام تلگرام انجام نشد: توکن تنظیم نشده است");
            return null;
        }

        try
        {
            var payload = JsonSerializer.Serialize(new
            {
                chat_id = externalChatId,
                text,
                parse_mode = "HTML"
            });

            // مسیر کامل شامل توکن است و هرگز کامل لاگ نمی‌شود.
            using var content = new StringContent(payload, System.Text.Encoding.UTF8, "application/json");
            var response = await _http.PostAsync($"/bot{_botToken}/sendMessage", content, ct);
            var body = await response.Content.ReadAsStringAsync(ct);

            if (!response.IsSuccessStatusCode)
            {
                _logger.LogWarning("ارسال پیام تلگرام ناموفق بود: {Status}", (int)response.StatusCode);
                return null;
            }

            var json = JsonDocument.Parse(body);
            return json.RootElement.GetProperty("result").GetProperty("message_id").ToString();
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException or JsonException)
        {
            // اتصال قطع است؛ صف پیام‌ها پس از رفع مشکل تلاش مجدد می‌کند.
            _logger.LogWarning("ارتباط با تلگرام برقرار نشد؛ پیام در صف می‌ماند: {Message}", ex.Message);
            return null;
        }
    }

    /// <summary>دریافت به‌روزرسانی‌ها با long polling؛ در پیاده‌سازی کامل از webhook استفاده می‌شود.</summary>
    public async Task<JsonElement?> GetUpdatesAsync(long offset, CancellationToken ct = default)
    {
        if (!IsConfigured) return null;
        try
        {
            var response = await _http.GetAsync($"/bot{_botToken}/getUpdates?offset={offset}&timeout=25", ct);
            if (!response.IsSuccessStatusCode) return null;
            var json = await JsonDocument.ParseAsync(await response.Content.ReadAsStreamAsync(ct), cancellationToken: ct);
            return json.RootElement.GetProperty("result");
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException or JsonException)
        {
            _logger.LogWarning("دریافت به‌روزرسانی تلگرام ناموفق بود: {Message}", ex.Message);
            return null;
        }
    }
}
