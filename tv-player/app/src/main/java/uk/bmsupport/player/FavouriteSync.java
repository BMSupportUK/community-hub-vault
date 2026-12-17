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

    static Result reconcile(JSONArray remote, JSONArray local, boolean stored, boolean firstSync, boolean localChanged) {
        JSONArray mine = local == null ? new JSONArray() : local;
        // A favourite added or removed while the request was travelling is newer than that reply.
        if (localChanged) return new Result(mine, true);
        if (!stored) return new Result(mine, mine.length() > 0);
        JSONArray theirs = remote == null ? new JSONArray() : remote;
        if (!firstSync) return new Result(theirs, false);

        // A fresh/reinstalled device starts with the account copy. Any offline local additions are retained too.
        JSONArray merged = new JSONArray();
        java.util.Set<String> seen = new java.util.HashSet<>();
        for (int i = 0; i < theirs.length(); i++) {
            JSONObject item = theirs.optJSONObject(i);
            if (item != null && seen.add(identity(item))) merged.put(item);
        }
        boolean added = false;
        for (int i = 0; i < mine.length(); i++) {
            JSONObject item = mine.optJSONObject(i);
            if (item != null && seen.add(identity(item))) { merged.put(item); added = true; }
        }
        return new Result(merged, added);
    }

    private static String identity(JSONObject item) {
        return item.optString("kind") + "|" + item.optString("id");
    }
}
