using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Minakari.Api.Infrastructure;
using Minakari.Api.Integrations.Bale;
using Minakari.Api.Integrations.Calendar;
using Minakari.Api.Integrations.Sms;
using Minakari.Api.Integrations.Telegram;
using Minakari.Api.Modules.DesignApproval;
using Minakari.Api.Modules.Messaging;
using Minakari.Api.Modules.Notifications;
using Minakari.Api.Modules.Orders;

var builder = WebApplication.CreateBuilder(args);

// ---------------------------------------------------------------------
// پایگاه‌داده (MySQL) — نام جدول‌ها و ستون‌ها به snake_case نگاشت می‌شوند
// تا با db/schema.sql و قراردادهای بخش ۱۵.۶ سند هم‌خوان باشد.
// ---------------------------------------------------------------------
builder.Services.AddDbContext<AppDbContext>(options =>
{
    var connectionString = builder.Configuration.GetConnectionString("Default")
        ?? throw new InvalidOperationException("ConnectionStrings:Default تنظیم نشده است.");
    options.UseMySql(
            connectionString,
            new MySqlServerVersion(new Version(8, 0, 36)),
            mySql => mySql.EnableRetryOnFailure(maxRetryCount: 5))
        .UseSnakeCaseNamingConvention();
});

// ---------------------------------------------------------------------
// ماژول‌ها
// ---------------------------------------------------------------------
builder.Services.AddScoped<OrderService>();
builder.Services.AddScoped<ChatService>();
builder.Services.AddScoped<NotificationService>();
builder.Services.AddScoped<OrderNumberGenerator>();
builder.Services.AddHttpContextAccessor();
builder.Services.AddScoped<CurrentUserProvider>();

// ---------------------------------------------------------------------
// یکپارچه‌سازی‌های بیرونی — هر کدام ماژول مستقل تا تعویض ارائه‌دهنده آسان باشد
// ---------------------------------------------------------------------
builder.Services.AddSingleton<ICalendarTimeProvider, CalendarTimeProvider>();
builder.Services.AddSingleton<ISmsSender>(sp => SmsSenderFactory.Create(sp));
builder.Services.AddSingleton<TelegramBotService>();
builder.Services.AddSingleton<BaleBotService>();

// ---------------------------------------------------------------------
// پردازشگرهای پس‌زمینه — مستقل از باز بودن مرورگر کاربران (بخش ۱۸)
// ---------------------------------------------------------------------
builder.Services.AddHostedService<DesignApprovalEscalationWorker>();
builder.Services.AddHostedService<NotificationDispatchWorker>();

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseAuthorization();
app.MapControllers();

// ثبت رویداد راه‌اندازی برای پایش وضعیت اتصال سرویس‌های بیرونی
app.Logger.LogInformation("Minakari API started. SmsEnabled={SmsEnabled}",
    app.Configuration.GetValue<bool>("Sms:Enabled"));

app.Run();
