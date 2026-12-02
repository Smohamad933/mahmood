using System.Text.Json;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace Minakari.Api.Integrations.Bale;

/// <summary>
/// ربات بله — اتصال مستقیم (بدون V2Ray؛ طبق بخش ۱۲ سند V2Ray فقط برای تلگرام است).
/// API بله با Bot API سازگار است و توکن فقط از متغیر محیطی خوانده می‌شود.
/// </summary>
public class BaleBotService(IConfiguration configuration, ILogger<BaleBotService> logger)
{
    private readonly string? _botToken = configuration["Bale:BotToken"];
    private readonly HttpClient _http = new()
    {
        BaseAddress = new Uri(configuration["Bale:ApiBaseUrl"] ?? "https://tapi.bale.ai"),
        Timeout = TimeSpan.FromSeconds(30)
    };

    public bool IsConfigured => !string.IsNullOrEmpty(_botToken);

    public async Task<string?> SendMessageAsync(string externalChatId, string text, CancellationToken ct = default)
    {
        if (!IsConfigured)
        {
            logger.LogWarning("ارسال پیام بله انجام نشد: توکن تنظیم نشده است");
            return null;
        }

        try
        {
            var payload = JsonSerializer.Serialize(new { chat_id = externalChatId, text });
            using var content = new StringContent(payload, System.Text.Encoding.UTF8, "application/json");
            var response = await _http.PostAsync($"/bot{_botToken}/sendMessage", content, ct);
            if (!response.IsSuccessStatusCode)
            {
                logger.LogWarning("ارسال پیام بله ناموفق بود: {Status}", (int)response.StatusCode);
                return null;
            }
            var json = await JsonDocument.ParseAsync(await response.Content.ReadAsStreamAsync(ct), cancellationToken: ct);
            return json.RootElement.GetProperty("result").GetProperty("message_id").ToString();
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException or JsonException)
        {
            logger.LogWarning("ارتباط با بله برقرار نشد؛ پیام در صف می‌ماند: {Message}", ex.Message);
            return null;
        }
    }
}
