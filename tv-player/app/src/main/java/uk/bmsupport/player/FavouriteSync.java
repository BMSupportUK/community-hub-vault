package uk.bmsupport.player;

import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONObject;

/** Account favourites survive a reinstall; a slow reply must not overwrite a newer local change. */
final class FavouriteSync {
    private FavouriteSync() {}

    static final class Result {
        final JSONArray items;
        final boolean push;

        Result(JSONArray items, boolean push) {
            this.items = items;
            this.push = push;
        }
    }

    /** The completion marker belongs to one provider login, never to every login used on this device. */
    static String marker(String login) {
        return "fav_synced_" + EpisodeAlerts.scope(login);
    }

    static boolean firstSync(SharedPreferences prefs, String login) {
        return !prefs.getBoolean(marker(login), false);
    }

    /**
     * {@code before} is the local list when the request left. A favourite added or removed while it was
     * travelling is applied on top of the account copy, so a reinstall's first restore is never lost.
     */
    static Result reconcile(JSONArray remote, JSONArray local, boolean stored, boolean firstSync, boolean localChanged, JSONArray before) {
        JSONArray mine = local == null ? new JSONArray() : local;
        if (!stored) return new Result(mine, mine.length() > 0);
        JSONArray theirs = remote == null ? new JSONArray() : remote;
        java.util.Set<String> was = identities(before), now = identities(mine);

        JSONArray merged = new JSONArray();
        java.util.Set<String> seen = new java.util.HashSet<>();
        for (int i = 0; i < theirs.length(); i++) {
            JSONObject item = theirs.optJSONObject(i);
            if (item == null) continue;
            String id = identity(item);
            // Removed on this device while the reply was travelling: it stays removed.
            if (localChanged && was.contains(id) && !now.contains(id)) { seen.add(id); continue; }
            if (seen.add(id)) merged.put(item);
        }
        boolean added = false;
        if (firstSync || localChanged) {
            for (int i = 0; i < mine.length(); i++) {
                JSONObject item = mine.optJSONObject(i);
                if (item == null) continue;
                String id = identity(item);
                // A fresh device keeps its offline additions; later only what was added mid-request.
                if (!firstSync && was.contains(id)) continue;
                if (seen.add(id)) { merged.put(item); added = true; }
            }
        }
        return new Result(merged, localChanged || added);
    }

    private static java.util.Set<String> identities(JSONArray items) {
        java.util.Set<String> out = new java.util.HashSet<>();
        if (items == null) return out;
        for (int i = 0; i < items.length(); i++) {
            JSONObject item = items.optJSONObject(i);
            if (item != null) out.add(identity(item));
        }
        return out;
    }

    private static String identity(JSONObject item) {
        return item.optString("kind") + "|" + item.optString("id");
    }
}
