using Minakari.Api.Domain;

namespace Minakari.Api.Modules.Orders;

// ------------------------------------------------------------------
// کنترل دسترسی در سمت سرور (اصل ۶ سند: پنهان‌کردن در UI کافی نیست).
// ------------------------------------------------------------------

/// <summary>کاربر جاری پس از احراز هویت؛ اسکلت، در پیاده‌سازی کامل از JWT ساخته می‌شود.</summary>
public class CurrentUser
{
    public long UserId { get; set; }
    public string PublicId { get; set; } = null!;
    public string FullName { get; set; } = null!;
    public bool IsCentralAdmin { get; set; }
    public List<MembershipInfo> Memberships { get; set; } = [];

    public bool IsStoreAt(long locationId) =>
        Memberships.Any(m => m.LocationId == locationId && m.Role == MembershipRole.Store);

    public bool IsWorkshopAt(long locationId) =>
        Memberships.Any(m => m.LocationId == locationId && m.Role == MembershipRole.Workshop);

    public bool IsBranchManagerAt(long locationId) =>
        Memberships.Any(m => m.LocationId == locationId && m.IsBranchManager);
}

public class MembershipInfo
{
    public long LocationId { get; set; }
    public MembershipRole Role { get; set; }
    public bool IsBranchManager { get; set; }
    public bool CanApproveDesign { get; set; }
}

public static class AccessPolicy
{
    /// <summary>فیلتر سفارش‌های قابل مشاهده بر اساس نقش و شعبه (بخش ۴.۳).</summary>
    public static IQueryable<Order> ScopeOrders(AppDbContext db, CurrentUser user)
    {
        var query = db.Orders.AsQueryable();

        if (user.IsCentralAdmin)
            return query;

        var storeLocationIds = user.Memberships
            .Where(m => m.Role == MembershipRole.Store)
            .Select(m => m.LocationId).ToList();
        var workshopLocationIds = user.Memberships
            .Where(m => m.Role == MembershipRole.Workshop)
            .Select(m => m.LocationId).ToList();

        query = query.Where(o =>
            (storeLocationIds.Count > 0 && storeLocationIds.Contains(o.OriginatingLocationId)) ||
            (workshopLocationIds.Count > 0 && o.WorkshopLocationId != null &&
             workshopLocationIds.Contains(o.WorkshopLocationId.Value)));

        return query;
    }

    public static bool CanView(CurrentUser user, Order order)
    {
        if (user.IsCentralAdmin) return true;
        if (user.IsStoreAt(order.OriginatingLocationId)) return true;
        if (order.WorkshopLocationId != null && user.IsWorkshopAt(order.WorkshopLocationId.Value)) return true;
        return false;
    }

    /// <summary>تأیید طراحی فقط توسط کارمند مجاز همان شعبهٔ ثبت‌کننده (بخش ۶.۲).</summary>
    public static bool CanDecideDesignApproval(CurrentUser user, Order order)
    {
        if (user.IsCentralAdmin) return true;
        return user.IsStoreAt(order.OriginatingLocationId) &&
               user.Memberships.Where(m => m.LocationId == order.OriginatingLocationId &&
                                           m.Role == MembershipRole.Store)
                               .Any(m => m.CanApproveDesign);
    }

    /// <summary>دریافت سفارش فقط توسط همان شعبه‌ای تأیید می‌شود که سفارش را ثبت کرده است (بخش ۶.۴).</summary>
    public static bool CanConfirmReceipt(CurrentUser user, Order order) =>
        user.IsCentralAdmin || user.IsStoreAt(order.OriginatingLocationId);

    /// <summary>گیرندهٔ ارجاع تأیید معوق: مدیر شعبهٔ ثبت‌کننده، در نبود او مدیر مرکزی (بخش ۶.۳).</summary>
    public static User? ResolveEscalationManager(AppDbContext db, Order order)
    {
        var branchManager = db.UserMemberships
            .Where(m => m.LocationId == order.OriginatingLocationId &&
                        m.Role == MembershipRole.Store &&
                        m.IsBranchManager && m.IsActive)
            .Select(m => m.User)
            .FirstOrDefault();

        if (branchManager != null) return branchManager;

        return db.Users.FirstOrDefault(u => u.IsCentralAdmin && u.IsActive);
    }
}
