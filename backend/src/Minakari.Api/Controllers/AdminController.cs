using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Minakari.Api.Domain;
using Minakari.Api.Infrastructure;
using Minakari.Api.Modules.Orders;

namespace Minakari.Api.Controllers;

public record CreateUserRequest(string FullName, string Mobile, string Password, bool IsCentralAdmin = false);
public record CreateLocationRequest(string Name, string Kind, string? Code, string? Phone, string? Address);
public record AssignMembershipRequest(string UserPublicId, string LocationPublicId, string Role, bool IsBranchManager);

/// <summary>
/// پنل مدیریت — فقط مدیر مرکزی (بخش ۴.۳).
/// اقدام‌های حساس در audit_logs ثبت می‌شوند.
/// </summary>
[ApiController]
[Route("api/v1/admin")]
public class AdminController(AppDbContext db, CurrentUserProvider currentUserProvider) : ControllerBase
{
    private async Task<CurrentUser> RequireAdminAsync(CancellationToken ct)
    {
        var user = await currentUserProvider.RequireAsync(ct);
        if (!user.IsCentralAdmin)
            throw new OrderAccessDeniedException("admin");
        return user;
    }

    [HttpGet("users")]
    public async Task<IActionResult> Users(CancellationToken ct)
    {
        await RequireAdminAsync(ct);
        var users = await db.Users.Include(u => u.Memberships).ThenInclude(m => m.Location)
            .AsNoTracking().OrderBy(u => u.Id).ToListAsync(ct);
        return Ok(users.Select(u => new
        {
            u.PublicId,
            u.FullName,
            mobileMasked = MaskPhone(u.MobileNumber),
            u.IsCentralAdmin,
            u.IsActive,
            memberships = u.Memberships.Select(m => new
            {
                locationName = m.Location.Name,
                role = m.Role.ToString(),
                m.IsBranchManager
            })
        }));
    }

    [HttpPost("users")]
    public async Task<IActionResult> CreateUser(CreateUserRequest request, CancellationToken ct)
    {
        var admin = await RequireAdminAsync(ct);
        var mobile = PhoneNormalizer.Normalize(request.Mobile);
        if (!PhoneNormalizer.IsValidIranMobile(mobile))
            return BadRequest(new { error = "شمارهٔ موبایل معتبر نیست." });

        var exists = await db.Users.AnyAsync(u => u.MobileNumber == mobile, ct);
        if (exists) return Conflict(new { error = "این شمارهٔ موبایل قبلاً ثبت شده است." });

        var now = DateTime.UtcNow;
        var user = new User
        {
            PublicId = UlidGenerator.NewId(now),
            FullName = request.FullName,
            MobileNumber = mobile,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password), // هش امن؛ هرگز متن ساده
            IsCentralAdmin = request.IsCentralAdmin,
            IsActive = true,
            CreatedAt = now,
            UpdatedAt = now
        };
        db.Users.Add(user);
        db.AuditLogs.Add(new AuditLog
        {
            ActorUserId = admin.UserId,
            ActionKey = "USER_CREATED",
            EntityType = "User",
            EntityPublicId = user.PublicId,
            OccurredAtUtc = now
        });
        await db.SaveChangesAsync(ct);
        return Ok(new { publicId = user.PublicId });
    }

    [HttpGet("locations")]
    public async Task<IActionResult> Locations(CancellationToken ct)
    {
        await RequireAdminAsync(ct);
        var locations = await db.Locations.AsNoTracking().OrderBy(l => l.Id).ToListAsync(ct);
        return Ok(locations.Select(l => new
        {
            l.PublicId, l.Name, l.Kind, l.Code, l.Phone, l.Address, l.IsActive
        }));
    }

    [HttpPost("memberships")]
    public async Task<IActionResult> AssignMembership(AssignMembershipRequest request, CancellationToken ct)
    {
        var admin = await RequireAdminAsync(ct);
        var user = await db.Users.FirstOrDefaultAsync(u => u.PublicId == request.UserPublicId, ct);
        if (user is null) return BadRequest(new { error = "کاربر یافت نشد." });
        var location = await db.Locations.FirstOrDefaultAsync(l => l.PublicId == request.LocationPublicId, ct);
        if (location is null) return BadRequest(new { error = "شعبه یافت نشد." });

        var role = Enum.TryParse<MembershipRole>(request.Role, ignoreCase: true, out var r)
            ? r : MembershipRole.Store;

        var now = DateTime.UtcNow;
        var existing = await db.UserMemberships.FindAsync([user.Id, location.Id], ct);
        if (existing is null)
        {
            db.UserMemberships.Add(new UserMembership
            {
                UserId = user.Id,
                LocationId = location.Id,
                Role = role,
                IsBranchManager = request.IsBranchManager,
                IsActive = true,
                CreatedAt = now,
                UpdatedAt = now
            });
        }
        else
        {
            existing.Role = role;
            existing.IsBranchManager = request.IsBranchManager;
            existing.IsActive = true;
            existing.UpdatedAt = now;
        }

        db.AuditLogs.Add(new AuditLog
        {
            ActorUserId = admin.UserId,
            ActionKey = "MEMBERSHIP_ASSIGNED",
            EntityType = "User",
            EntityPublicId = user.PublicId,
            DetailJson = System.Text.Json.JsonSerializer.Serialize(new { location = location.Name, role = role.ToString() }),
            OccurredAtUtc = now
        });
        await db.SaveChangesAsync(ct);
        return NoContent();
    }

    [HttpGet("audit-log")]
    public async Task<IActionResult> AuditLog(CancellationToken ct)
    {
        await RequireAdminAsync(ct);
        var logs = await db.AuditLogs
            .Include(a => a.ActorUser)
            .AsNoTracking()
            .OrderByDescending(a => a.OccurredAtUtc)
            .Take(200)
            .ToListAsync(ct);
        return Ok(logs.Select(a => new
        {
            a.ActionKey,
            a.EntityType,
            a.EntityPublicId,
            a.DetailJson,
            actorName = a.ActorUser?.FullName,
            a.IpAddress,
            a.OccurredAtUtc
        }));
    }

    /// <summary>شمارهٔ موبایل در پنل مدیریت ماسک می‌شود؛ نمای کامل فقط با نیاز مشخص.</summary>
    private static string MaskPhone(string phone) =>
        phone.Length >= 11 ? $"{phone[..4]}***{phone[7..]}" : "***";
}
