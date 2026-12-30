package uk.bmsupport.player;

import org.json.JSONArray;
import org.json.JSONObject;

/**
 * After Android closed BM Player while something was on the picture, the next opening offers to
 * carry on with it. The item comes from Recently watched, which never holds adult channels, adult
 * media or catch up, so none of those is ever offered.
 */
final class CarryOn {
    private CarryOn() {}

    /** Index in Recently watched of what was playing when the app closed, or -1 when there is nothing to offer. */
    static int pick(JSONArray recent, long since, boolean preview, String kind, String title) {
        if (recent == null || since <= 0 || preview || kind == null || title == null || title.trim().isEmpty() || "catchup".equals(kind)) return -1;
        for (int i = 0; i < recent.length(); i++) {
            JSONObject o = recent.optJSONObject(i);
            if (o != null && kind.equals(o.optString("kind")) && title.equals(o.optString("name"))) return i;
        }
        return -1;
    }
}
