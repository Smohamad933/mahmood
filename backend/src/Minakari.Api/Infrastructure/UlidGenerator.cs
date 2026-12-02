using System.Security.Cryptography;

namespace Minakari.Api.Infrastructure;

/// <summary>
/// تولید ULID ۲۶ نویسه‌ای برای شناسهٔ عمومی رکوردها (بخش ۱۵.۲):
/// ۴۸ بیت زمان به میلی‌ثانیه + ۸۰ بیت تصادفی، با الفبای Crockford Base32.
/// </summary>
public static class UlidGenerator
{
    private const string Alphabet = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

    public static string NewId(DateTime? timestampUtc = null)
    {
        var timestamp = (timestampUtc ?? DateTime.UtcNow).ToUniversalTime()
            .Subtract(DateTime.UnixEpoch).TotalMilliseconds;
        var ts = (ulong)Math.Max(0, (long)timestamp);

        Span<byte> random = stackalloc byte[10];
        RandomNumberGenerator.Fill(random);

        Span<char> chars = stackalloc char[26];
        var tsBits = (ts << 16) | (ulong)((random[0] << 8) | random[1]) >> 0;

        // 80 بیت تصادفی + 48 بیت زمان = 128 بیت = 26 نویسهٔ 5 بیتی
        Span<byte> bytes = stackalloc byte[16];
        bytes[0] = (byte)(ts >> 40);
        bytes[1] = (byte)(ts >> 32);
        bytes[2] = (byte)(ts >> 24);
        bytes[3] = (byte)(ts >> 16);
        bytes[4] = (byte)(ts >> 8);
        bytes[5] = (byte)ts;
        random.CopyTo(bytes[6..]);

        // رمزگذاری 5 بیت به 5 بیت
        ulong hi = BitConverter.ToUInt64(bytes.Slice(0, 8));
        ulong lo = BitConverter.ToUInt64(bytes.Slice(8, 8));
        for (var i = 25; i >= 13; i--)
        {
            chars[i] = Alphabet[(int)(lo & 0x1F)];
            lo >>= 5;
        }
        for (var i = 12; i >= 0; i--)
        {
            chars[i] = Alphabet[(int)(hi & 0x1F)];
            hi >>= 5;
        }
        return new string(chars);
    }
}
