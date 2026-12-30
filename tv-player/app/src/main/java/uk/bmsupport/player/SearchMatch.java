package uk.bmsupport.player;

import java.text.Normalizer;
import java.util.Locale;

/**
 * Search matching shared by every search box: words in any order, accents, punctuation and
 * country tags ignored, best matches first. Desktop search-match.cjs follows the same rules.
 */
final class SearchMatch {
    static final int NONE = -1, EXACT = 0, STARTS = 1, WORDS = 2, CONTAINS = 3;

    /** Lower case, accents removed, anything that is not a letter or digit becomes one space. */
    static String fold(String s) {
        if (s == null) return "";
        String n = Normalizer.normalize(s, Normalizer.Form.NFD).replaceAll("\\p{M}+", "").toLowerCase(Locale.UK);
        return n.replaceAll("[^\\p{L}\\p{N}]+", " ").trim();
    }

    /** NONE when the name does not match; otherwise the lower the better. */
    static int rank(String name, String query) {
        String q = fold(query);
        if (q.isEmpty()) return NONE;
        String full = fold(name), bare = fold(SearchOrder.key(name));
        if (full.isEmpty()) return NONE;
        String joined = full.replace(" ", ""), qJoined = q.replace(" ", "");
        String[] tokens = q.split(" ");
        boolean wordStarts = true;
        for (String t : tokens) {
            if (!full.contains(t) && !joined.contains(t)) {
                // "spiderman" still finds "Spider-Man": the whole query may match with the spaces closed up.
                if (joined.contains(qJoined)) { wordStarts = false; continue; }
                return NONE;
            }
            if (!(" " + full).contains(" " + t)) wordStarts = false;
        }
        if (bare.equals(q) || full.equals(q)) return EXACT;
        if (bare.startsWith(q) || full.startsWith(q)) return STARTS;
        return wordStarts ? WORDS : CONTAINS;
    }
    static boolean matches(String name, String query) { return rank(name, query) != NONE; }
    private SearchMatch() {}
}
