using System.Text;

namespace GeoAssets.Api.Domain;

/// <summary>
/// Search folding of ADR-0012 / BR-16, used only for matching; stored and shown values never change.
/// Lower-case; أ إ آ → ا; ة → ه; ى → ي; Arabic diacritics and tatweel removed.
/// The TypeScript copy runs the same vectors (shared/fold-cases.json, P-14).
/// </summary>
public static class SearchFold
{
    public static string Fold(string text)
    {
        var sb = new StringBuilder(text.Length);
        foreach (var ch in text.ToLowerInvariant())
        {
            switch (ch)
            {
                case '\u0623' or '\u0625' or '\u0622': sb.Append('\u0627'); break; // أ إ آ → ا
                case '\u0629': sb.Append('\u0647'); break;                           // ة → ه
                case '\u0649': sb.Append('\u064A'); break;                           // ى → ي
                case '\u0640': break;                                                // tatweel
                case >= '\u064B' and <= '\u065F': break;                             // harakat, tanween, shadda, sukun …
                case '\u0670': break;                                                // superscript alef
                default: sb.Append(ch); break;
            }
        }

        return sb.ToString();
    }

    /// <summary>The stored <c>SearchKey</c> of an asset.</summary>
    public static string AssetKey(string number, string name) => Fold(number + " " + name);
}
