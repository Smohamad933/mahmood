using Microsoft.EntityFrameworkCore;
using Minakari.Api.Domain;
using Minakari.Api.Modules.Orders;

namespace Minakari.Api.Infrastructure;

/// <summary>
/// اسکلت احراز هویت: در پیاده‌سازی کامل، کاربر از توکن JWT استخراج می‌شود و
/// رمزهای عبور هش‌شده با BCrypt بررسی می‌شوند (بخش ۴.۳ و ۱۹ سند).
/// </summary>
public class CurrentUserProvider(AppDbContext db, IHttpContextAccessor http)
{
    public async Task<CurrentUser?> ResolveAsync(CancellationToken ct = default)
    {
        var request = http.HttpContext?.Request;
        var userPublicId = request?.Headers["X-User-Public-Id"].ToString();
        if (string.IsNullOrEmpty(userPublicId)) return null;

        var user = await db.Users
            .Include(u => u.Memberships)
            .AsNoTracking()
            .FirstOrDefaultAsync(u => u.PublicId == userPublicId && u.IsActive, ct);
        if (user is null) return null;

        return new CurrentUser
        {
            UserId = user.Id,
            PublicId = user.PublicId,
            FullName = user.FullName,
            IsCentralAdmin = user.IsCentralAdmin,
            Memberships = user.Memberships
                .Where(m => m.IsActive)
                .Select(m => new MembershipInfo
                {
                    LocationId = m.LocationId,
                    Role = m.Role,
                    IsBranchManager = m.IsBranchManager,
                    CanApproveDesign = m.CanApproveDesign
                })
                .ToList()
        };
    }

    public async Task<CurrentUser> RequireAsync(CancellationToken ct = default) =>
        await ResolveAsync(ct) ?? throw new UnauthorizedAccessException("احراز هویت لازم است.");
}
