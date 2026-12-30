package uk.bmsupport.player;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Home-screen Continue Watching row: films and episodes started but not finished, newest first.
 * Built from Recently watched, so adult items and catch up (which that list never holds) can never appear.
 */
final class ContinueWatching {
    static final int MAX = 12;
    /** Saved progress for one film or episode. hiddenAt is the position at which the customer removed it from the row, or -1. */
    static final class State {
        final long position, duration, hiddenAt; final boolean watched;
        State(long position, long duration, boolean watched, long hiddenAt) { this.position = position; this.duration = duration; this.watched = watched; this.hiddenAt = hiddenAt; }
    }
    interface Reader { State read(String kind, String id); }
    interface Allowed { boolean test(JSONObject item); }

    static boolean qualifies(String kind, State s) {
        if (!WatchProgress.eligible(kind) || s == null) return false;
        if (s.watched || WatchProgress.finished(s.position, s.duration)) return false;
        if (!WatchProgress.resumable(s.position, s.duration)) return false;
        // Removed from the row: stays away until it is watched some more.
        return s.hiddenAt != s.position;
    }

    /** Indexes into Recently watched (already newest first) of the items to show. */
    static List<Integer> pick(JSONArray recent, Reader reader, Allowed allowed) {
        List<Integer> out = new ArrayList<>();
        Set<String> seen = new HashSet<>();
        if (recent == null) return out;
        for (int i = 0; i < recent.length() && out.size() < MAX; i++) {
            JSONObject o = recent.optJSONObject(i);
            if (o == null) continue;
            String kind = o.optString("kind"), id = o.optString("id");
            if (id.isEmpty() || !seen.add(kind + ":" + id)) continue;
            if (!qualifies(kind, reader.read(kind, id))) continue;
            if (!allowed.test(o)) continue;
            out.add(i);
        }
        return out;
    }

    static String left(long position, long duration) {
        long mins = Math.max(0, duration - position) / 60000;
        if (mins < 1) return "Under a minute left";
        if (mins < 60) return mins + " min left";
        long h = mins / 60, m = mins % 60;
        return h + " h" + (m == 0 ? "" : " " + m + " min") + " left";
    }
    private ContinueWatching() {}
}
