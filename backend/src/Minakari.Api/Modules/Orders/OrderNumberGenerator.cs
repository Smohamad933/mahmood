using System.Globalization;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using Minakari.Api.Infrastructure;

namespace Minakari.Api.Modules.Orders;

/// <summary>
/// تولید شمارهٔ خوانای سفارش با تراکنش و شمارندهٔ امن (بخش ۱۵.۳).
/// فرمت نهایی شامل کد شعبه یا سال است — تصمیم نهایی بخش ۲۱.۵؛ فعلاً ORD-1405-000123.
/// </summary>
public class OrderNumberGenerator(AppDbContext db)
{
    private static readonly PersianCalendar Persian = new();

    public async Task<string> GenerateNextAsync(CancellationToken ct = default)
    {
        var nowUtc = DateTime.UtcNow;
        var jalaliYear = Persian.GetYear(nowUtc);
        var yearKey = jalaliYear.ToString("D4", CultureInfo.InvariantCulture);

        await using var tx = await db.Database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable, ct);

        var seq = await db.OrderNumberSequences
            .FromSqlInterpolated($@"SELECT year_key AS YearKey, last_number AS LastNumber,
                                          updated_at AS UpdatedAt
                                   FROM order_number_sequences
                                   WHERE year_key = {yearKey}
                                   FOR UPDATE")
            .FirstOrDefaultAsync(ct);

        if (seq is null)
        {
            seq = new OrderNumberSequence { YearKey = yearKey, LastNumber = 0, UpdatedAt = nowUtc };
            db.OrderNumberSequences.Add(seq);
        }

        seq.LastNumber++;
        seq.UpdatedAt = nowUtc;
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);

        return $"ORD-{yearKey}-{seq.LastNumber:D6}";
    }
}
