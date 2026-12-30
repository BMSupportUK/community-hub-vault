package uk.bmsupport.player;

import java.util.ArrayList;
import java.util.List;
import org.json.JSONArray;

/** The last few searches on this device, offered as one-press buttons. Nothing is remembered while the adult section is unlocked. */
final class RecentSearches {
    static final String PREF = "recent_searches";
    static final int MAX = 8, MIN_LENGTH = 3, MAX_LENGTH = 60;

    static List<String> list(String json) {
        List<String> out = new ArrayList<>();
        try {
            JSONArray a = new JSONArray(json == null || json.isEmpty() ? "[]" : json);
            for (int i = 0; i < a.length() && out.size() < MAX; i++) { String s = a.optString(i, "").trim(); if (!s.isEmpty()) out.add(s); }
        } catch (Exception ignored) {}
        return out;
    }
    /** The saved list with this search put first; unchanged when the search is too short or the adult section is unlocked. */
    static String add(String json, String term, boolean adultUnlocked) {
        String t = term == null ? "" : term.trim().replaceAll("\\s+", " ");
        List<String> old = list(json);
        if (adultUnlocked || t.length() < MIN_LENGTH) return new JSONArray(old).toString();
        if (t.length() > MAX_LENGTH) t = t.substring(0, MAX_LENGTH);
        List<String> out = new ArrayList<>();
        out.add(t);
        for (String s : old) if (!s.equalsIgnoreCase(t) && out.size() < MAX) out.add(s);
        return new JSONArray(out).toString();
    }
    private RecentSearches() {}
}
