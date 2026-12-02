using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Minakari.Api.Domain;
using Minakari.Api.Infrastructure;

namespace Minakari.Api.Controllers;

public record LoginRequest(string Mobile, string Password);

public record MembershipResponse(long LocationId, string Role, bool IsBranchManager);
public record LoginResponse(string Token, string UserPublicId, string FullName, bool IsCentralAdmin,
    List<MembershipResponse> Memberships);

/// <summary>
/// ورود با شمارهٔ موبایل و رمز عبور (بخش ۴.۳).
/// در پیاده‌سازی کامل: JWT با عمر محدود، رمز هش‌شدهٔ BCrypt و کنترل تلاش ناموفق.
/// </summary>
[ApiController]
[Route("api/v1/auth")]
public class AuthController(AppDbContext db, IConfiguration configuration) : ControllerBase
{
    [HttpPost("login")]
    public async Task<ActionResult<LoginResponse>> Login(LoginRequest request, CancellationToken ct)
    {
        var mobile = PhoneNormalizer.Normalize(request.Mobile);
        var user = await db.Users.Include(u => u.Memberships)
            .FirstOrDefaultAsync(u => u.MobileNumber == mobile && u.IsActive, ct);

        if (user is null || !BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash))
            return Unauthorized(new { error = "شمارهٔ موبایل یا رمز عبور نادرست است." });

        var token = IssueScaffoldToken(user, ct);

        return Ok(new LoginResponse(
            Token: token,
            UserPublicId: user.PublicId,
            FullName: user.FullName,
            IsCentralAdmin: user.IsCentralAdmin,
            Memberships: user.Memberships
                .Where(m => m.IsActive)
                .Select(m => new MembershipResponse(m.LocationId, m.Role.ToString(), m.IsBranchManager))
                .ToList()));
    }

    private string IssueScaffoldToken(User user, CancellationToken ct)
    {
        // TODO(پیاده‌سازی کامل): جایگزینی با JWT امضاشده و عمر محدود.
        var stamp = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
        var signature = BCrypt.Net.BCrypt.HashPassword($"{user.PublicId}:{stamp}:minakari");
        return $"{user.PublicId}.{stamp}.{Convert.ToHexString(System.Security.Cryptography.SHA256.HashData(System.Text.Encoding.UTF8.GetBytes(signature)))[..32]}";
    }
}
