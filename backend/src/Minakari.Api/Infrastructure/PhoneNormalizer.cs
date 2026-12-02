using System.Globalization;
using System.Text;

namespace Minakari.Api.Infrastructure;

/// <summary>
/// یکسان‌سازی شمارهٔ موبایل پیش از مقایسه (بخش ۱۱.۱ سند):
/// ارقام فارسی و عربی به لاتین، حذف جداکننده‌ها و تبدیل +۹۸/۰۰۹۸ به قالب 09xxxxxxxxx.
/// </summary>
public static class PhoneNormalizer
{
    public static string Normalize(string? input)
    {
        if (string.IsNullOrWhiteSpace(input)) return string.Empty;

        var sb = new StringBuilder(input.Length);
        foreach (var ch in input.Trim())
        {
            var category = char.GetUnicodeCategory(ch);
            if (category == UnicodeCategory.DecimalDigitNumber)
                sb.Append(char.GetNumericValue(ch).ToString("0", CultureInfo.InvariantCulture));
            else if (ch is '+' or '-' or '(' or ')' or ' ' or '.' or '_' or '\u200c' or '\u200f')
                continue;
        }

        var digits = sb.ToString();
        if (digits.StartsWith("0098", StringComparison.Ordinal))
            digits = "0" + digits[4..];
        else if (digits.StartsWith("98", StringComparison.Ordinal) && digits.Length == 12)
            digits = "0" + digits[2..];
        else if (digits.StartsWith("9", StringComparison.Ordinal) && digits.Length == 10)
            digits = "0" + digits;

        return digits;
    }

    public static bool IsValidIranMobile(string normalized) =>
        normalized.Length == 11 && normalized.StartsWith("09", StringComparison.Ordinal);
}
