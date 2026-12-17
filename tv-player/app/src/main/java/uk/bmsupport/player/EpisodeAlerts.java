package uk.bmsupport.player;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

/** Detects newly appearing episodes in favourite series without alerting for the initial catalogue. */
final class EpisodeAlerts {
    static final int MAX_SERIES_PER_CHECK = 12;
    static final long CHECK_INTERVAL_MS = 30 * 60 * 1000L;
    private static final int MAX_EPISODES_PER_SERIES = 5000;

    private EpisodeAlerts() {}

    static final class Episode {
        final String key, season, number, title;

        Episode(String key, String season, String number, String title) {
            this.key = key;
            this.season = season;
            this.number = number;
            this.title = title;
        }

        String label() {
            StringBuilder text = new StringBuilder();
            if (!number.isEmpty()) {
                if (!season.isEmpty()) text.append("Season ").append(season).append(" · ");
                text.append("Episode ").append(number);
            }
            if (text.length() == 0) text.append(title.isEmpty() ? "New episode" : title);
            else if (!title.isEmpty() && !title.matches("(?i)(episode\\s*)?" + java.util.regex.Pattern.quote(number))) text.append(" — ").append(title);
            return text.toString();
        }
    }

    static final class Comparison {
        final String state;
        final boolean save, baseline;
        final List<Episode> added;

        Comparison(String state, boolean save, boolean baseline, List<Episode> added) {
            this.state = state;
            this.save = save;
            this.baseline = baseline;
            this.added = added;
        }
    }

    static final class Batch {
        final List<JSONObject> items;
        final int nextOffset;

        Batch(List<JSONObject> items, int nextOffset) {
            this.items = items;
            this.nextOffset = nextOffset;
        }
    }

    private static String clean(String value) {
        return value == null ? "" : value.trim().replaceAll("\\s+", " ");
    }

    private static String slotPart(String value) {
        String part = clean(value);
        if (part.matches("0*[0-9]+")) return part.replaceFirst("^0+(?!$)", "");
        if (part.matches("0*[0-9]+\\.0+")) return part.replaceFirst("^0+(?!$)", "").replaceFirst("\\.0+$", "");
        return part.toLowerCase(Locale.UK);
    }

    private static String text(JSONObject object, String key) {
        return clean(object == null ? "" : object.optString(key, ""));
    }

    /** Season + episode number is stable even if the provider later changes an episode id or title. */
    static List<Episode> episodes(JSONObject response) {
        Map<String, Episode> found = new LinkedHashMap<>();
        JSONObject seasons = response == null ? null : response.optJSONObject("episodes");
        if (seasons == null) return new ArrayList<>();
        java.util.Iterator<String> keys = seasons.keys();
        while (keys.hasNext() && found.size() < MAX_EPISODES_PER_SERIES) {
            String season = clean(keys.next());
            JSONArray rows = seasons.optJSONArray(season);
            if (rows == null) continue;
            for (int i = 0; i < rows.length() && found.size() < MAX_EPISODES_PER_SERIES; i++) {
                JSONObject row = rows.optJSONObject(i);
                if (row == null) continue;
                String number = text(row, "episode_num");
                String title = text(row, "title");
                String id = text(row, "id");
                String key;
                if (!season.isEmpty() && !number.isEmpty()) key = "slot:" + slotPart(season) + ":" + slotPart(number);
                else if (!id.isEmpty()) key = "id:" + id;
                else if (!title.isEmpty()) key = "title:" + slotPart(season) + ":" + title.toLowerCase(Locale.UK);
                else continue;
                if (!found.containsKey(key)) found.put(key, new Episode(key, slotPart(season), slotPart(number), title));
            }
        }
        return new ArrayList<>(found.values());
    }

    private static Set<String> previousSeen(String state) {
        if (state == null) return null;
        try {
            JSONArray rows = new JSONObject(state).getJSONArray("seen");
            Set<String> seen = new LinkedHashSet<>();
            for (int i = 0; i < rows.length(); i++) {
                String key = clean(rows.optString(i, ""));
                if (!key.isEmpty()) seen.add(key);
            }
            return seen;
        } catch (Exception ignored) {
            return null;
        }
    }

    private static String state(Set<String> seen) {
        try { return new JSONObject().put("seen", new JSONArray(seen)).toString(); }
        catch (Exception impossible) { return "{\"seen\":[]}"; }
    }

    static Comparison compare(String previous, JSONObject response) {
        List<Episode> current = episodes(response);
        Set<String> before = previousSeen(previous);
        if (before == null) {
            // No baseline is established until the provider returns a usable, non-empty catalogue.
            if (current.isEmpty()) return new Comparison(previous, false, false, new ArrayList<>());
            Set<String> initial = new LinkedHashSet<>();
            for (Episode episode : current) initial.add(episode.key);
            return new Comparison(state(initial), true, true, new ArrayList<>());
        }
        // An empty provider reply can be temporary. Keep the baseline so restored episodes are not announced again.
        if (current.isEmpty() && !before.isEmpty()) return new Comparison(previous, false, false, new ArrayList<>());
        List<Episode> added = new ArrayList<>();
        Set<String> next = new LinkedHashSet<>(before);
        for (Episode episode : current) {
            if (next.add(episode.key)) added.add(episode);
        }
        String state = state(next);
        return new Comparison(state, !state.equals(previous), false, added);
    }

    /** Only genuine favourite series, in bounded rotating batches so large favourite lists do not burst provider requests. */
    static Batch batch(JSONArray favourites, int offset) {
        List<JSONObject> series = new ArrayList<>();
        if (favourites != null) {
            for (int i = 0; i < favourites.length() && series.size() < 500; i++) {
                JSONObject item = favourites.optJSONObject(i);
                if (item == null || !"series".equals(item.optString("kind"))) continue;
                String id = item.optString("id", "");
                if (id.matches("[A-Za-z0-9._-]{1,80}")) series.add(item);
            }
        }
        if (series.isEmpty()) return new Batch(new ArrayList<>(), 0);
        int start = Math.floorMod(offset, series.size());
        int count = Math.min(MAX_SERIES_PER_CHECK, series.size() - start);
        List<JSONObject> items = new ArrayList<>(count);
        for (int i = 0; i < count; i++) items.add(series.get(start + i));
        return new Batch(items, (start + count) % series.size());
    }

    static String heading(int count) {
        return count == 1 ? "New episode" : count + " new episodes";
    }

    /** Do not expose the provider login in preference names or mix episode baselines between logins. */
    static String scope(String login) {
        try {
            byte[] digest = java.security.MessageDigest.getInstance("SHA-256")
                    .digest(clean(login).toLowerCase(Locale.UK).getBytes(java.nio.charset.StandardCharsets.UTF_8));
            StringBuilder hex = new StringBuilder();
            for (byte b : digest) hex.append(String.format(Locale.UK, "%02x", b & 0xff));
            return hex.toString();
        } catch (Exception ignored) {
            throw new IllegalStateException("SHA-256 unavailable");
        }
    }

    static String summary(String seriesName, List<Episode> added) {
        List<String> lines = new ArrayList<>();
        lines.add(clean(seriesName));
        int shown = Math.min(3, added.size());
        for (int i = 0; i < shown; i++) lines.add(added.get(i).label());
        if (added.size() > shown) lines.add("+ " + (added.size() - shown) + " more");
        return String.join("\n", lines);
    }
}
