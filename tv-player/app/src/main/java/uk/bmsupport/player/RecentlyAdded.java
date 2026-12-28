package uk.bmsupport.player;

import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONObject;

/** Pinned virtual categories for newly added films and genuinely new series. */
final class RecentlyAdded {
    static final String ID = "__bm_recently_added__";
    static final String LABEL = "Recently Added";
    static final int LIMIT = 50;

    private RecentlyAdded() {}

    static List<MainActivity.Item> films(List<MainActivity.Item> items) {
        List<MainActivity.Item> out = new ArrayList<>();
        for (MainActivity.Item it : items) if (it.added > 0) out.add(it);
        return newestFirst(out);
    }

    /** Only IDs first seen by the website qualify; the provider's last_modified never enters this decision. */
    static List<MainActivity.Item> series(List<MainActivity.Item> items, Map<String, Long> firstSeen) {
        List<MainActivity.Item> out = new ArrayList<>();
        for (MainActivity.Item it : items) {
            Long added = firstSeen.get(it.id);
            if (added == null || added <= 0) continue;
            MainActivity.Item copy = it.copyAs(it.category);
            copy.added = added;
            out.add(copy);
        }
        return newestFirst(out);
    }

    private static List<MainActivity.Item> newestFirst(List<MainActivity.Item> items) {
        Comparator<MainActivity.Item> order = (a, b) -> {
            int byDate = Long.compare(b.added, a.added);
            return byDate != 0 ? byDate : a.name.compareToIgnoreCase(b.name);
        };
        Collections.sort(items, order);
        return new ArrayList<>(items.subList(0, Math.min(LIMIT, items.size())));
    }

    static Map<String, Long> parseSeries(String body) throws Exception {
        JSONArray rows = new JSONObject(body).optJSONArray("items");
        Map<String, Long> out = new HashMap<>();
        if (rows == null) return out;
        for (int i = 0; i < rows.length(); i++) {
            JSONObject row = rows.optJSONObject(i);
            if (row == null) continue;
            String id = row.optString("id", "").trim();
            long added = row.optLong("added", 0);
            if (id.matches("\\d{1,20}") && added > 0) out.put(id, added);
        }
        return out;
    }
}
