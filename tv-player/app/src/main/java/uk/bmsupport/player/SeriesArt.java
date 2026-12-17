package uk.bmsupport.player;

import org.json.JSONArray;
import org.json.JSONObject;

/** Which wide picture a series page shows, remembered per series so the page can open with it already on screen. */
final class SeriesArt {
    static final int REMEMBERED = 300;
    /** How long details fetched while a series was highlighted may be reused when its page opens. */
    static final long READY_MS = 10 * 60_000L;
    private SeriesArt() {}

    /** The provider's wide picture from a get_series_info reply, or "" when it has none. */
    static String wide(JSONObject response) {
        JSONObject info = response == null ? null : response.optJSONObject("info");
        return listed(info);
    }

    /** The wide picture carried by a row of the provider's own series list (an array, or one address), or "". */
    static String listed(JSONObject row) {
        if (row == null) return "";
        JSONArray many = row.optJSONArray("backdrop_path");
        if (many != null) {
            for (int i = 0; i < many.length(); i++) { String one = many.optString(i, "").trim(); if (one.startsWith("http")) return one; }
            return "";
        }
        String one = row.optString("backdrop_path", "").trim();
        return one.startsWith("http") ? one : "";
    }

    static String recall(String saved, String id) {
        try { return new JSONObject(saved == null || saved.isEmpty() ? "{}" : saved).optString(id, ""); }
        catch (Exception e) { return ""; }
    }

    /** Saved list with this series' picture added (or dropped when it has none), oldest forgotten beyond the cap. */
    static String remember(String saved, String id, String wide) {
        try {
            JSONObject all = new JSONObject(saved == null || saved.isEmpty() ? "{}" : saved);
            all.remove(id);
            if (wide != null && wide.startsWith("http")) all.put(id, wide);
            JSONArray names = all.names();
            for (int i = 0; names != null && all.length() > REMEMBERED && i < names.length(); i++) all.remove(names.getString(i));
            return all.toString();
        } catch (Exception e) { return "{}"; }
    }

    static boolean fresh(long fetchedAt, long now) { return now >= fetchedAt && now - fetchedAt < READY_MS; }
}
