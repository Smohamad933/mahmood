using Microsoft.EntityFrameworkCore;
using Minakari.Api.Domain;

namespace Minakari.Api.Infrastructure;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<Organization> Organizations => Set<Organization>();
    public DbSet<Location> Locations => Set<Location>();
    public DbSet<User> Users => Set<User>();
    public DbSet<UserMembership> UserMemberships => Set<UserMembership>();
    public DbSet<Customer> Customers => Set<Customer>();
    public DbSet<Order> Orders => Set<Order>();
    public DbSet<OrderProduct> OrderProducts => Set<OrderProduct>();
    public DbSet<OrderMeasurement> OrderMeasurements => Set<OrderMeasurement>();
    public DbSet<DesignVersion> DesignVersions => Set<DesignVersion>();
    public DbSet<DesignApproval> DesignApprovals => Set<DesignApproval>();
    public DbSet<DesignApprovalEscalation> DesignApprovalEscalations => Set<DesignApprovalEscalation>();
    public DbSet<OrderEvent> OrderEvents => Set<OrderEvent>();
    public DbSet<Ticket> Tickets => Set<Ticket>();
    public DbSet<Message> Messages => Set<Message>();
    public DbSet<Attachment> Attachments => Set<Attachment>();
    public DbSet<ChangeRequest> ChangeRequests => Set<ChangeRequest>();
    public DbSet<BotIdentityLink> BotIdentityLinks => Set<BotIdentityLink>();
    public DbSet<BotVerificationRequest> BotVerificationRequests => Set<BotVerificationRequest>();
    public DbSet<CustomerImageRequest> CustomerImageRequests => Set<CustomerImageRequest>();
    public DbSet<Notification> Notifications => Set<Notification>();
    public DbSet<AuditLog> AuditLogs => Set<AuditLog>();
    public DbSet<WorkflowVersion> WorkflowVersions => Set<WorkflowVersion>();
    public DbSet<OrderNumberSequence> OrderNumberSequences => Set<OrderNumberSequence>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // محدودیت یکتای ارجاع یک‌بارِ ارجاع تأیید معوق (بخش ۶.۳):
        // برای هر (سفارش، نسخهٔ طرح) فقط یک رکورد ارجاع ثبت می‌شود.
        modelBuilder.Entity<DesignApprovalEscalation>()
            .HasIndex(e => new { e.OrderId, e.DesignVersionId })
            .IsUnique();

        // جلوی ارسال تکراری اعلان‌ها (بخش ۱۰.۳ و ۱۸)
        modelBuilder.Entity<Notification>()
            .HasIndex(e => e.IdempotencyKey)
            .IsUnique();
    }
}

/// <summary>شمارندهٔ امن شمارهٔ خوانای سفارش؛ به‌روزرسانی آن فقط با تراکنش انجام می‌شود (بخش ۱۵.۳).</summary>
public class OrderNumberSequence
{
    public string YearKey { get; set; } = null!;
    public int LastNumber { get; set; }
    public DateTime UpdatedAt { get; set; }
}
