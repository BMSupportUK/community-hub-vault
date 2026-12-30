package uk.bmsupport.player;

import java.util.Arrays;
import java.util.HashMap;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.RobolectricTestRunner;
import static org.junit.Assert.*;

@RunWith(RobolectricTestRunner.class)
@org.robolectric.annotation.Config(sdk = 34)
public class ContinueWatchingTest {
    private static final long HOUR = 3_600_000L;
    private static JSONObject item(String kind, String id) throws Exception { return new JSONObject().put("kind", kind).put("id", id).put("name", kind + " " + id); }
    private static ContinueWatching.State at(long pos, long dur) { return new ContinueWatching.State(pos, dur, false, -1); }

    @Test public void onlyUnfinishedFilmsAndEpisodesAreOffered() throws Exception {
        JSONArray recent = new JSONArray().put(item("film", "half")).put(item("episode", "started")).put(item("film", "done"))
                .put(item("film", "untouched")).put(item("live", "bbc")).put(item("series", "show")).put(item("catchup", "old")).put(item("film", "watchedBefore"));
        Map<String, ContinueWatching.State> saved = new HashMap<>();
        saved.put("film:half", at(HOUR / 2, HOUR));
        saved.put("episode:started", at(60_000, HOUR));
        saved.put("film:done", at(HOUR * 9 / 10, HOUR));
        saved.put("film:untouched", at(0, HOUR));
        saved.put("live:bbc", at(60_000, HOUR));
        saved.put("series:show", at(60_000, HOUR));
        saved.put("catchup:old", at(60_000, HOUR));
        saved.put("film:watchedBefore", new ContinueWatching.State(60_000, HOUR, true, -1));
        assertEquals(Arrays.asList(0, 1), ContinueWatching.pick(recent, (k, id) -> saved.get(k + ":" + id), o -> true));
    }
    @Test public void adultItemsNeverAppear() throws Exception {
        JSONArray recent = new JSONArray().put(item("film", "adult")).put(item("film", "family"));
        assertEquals(Arrays.asList(1), ContinueWatching.pick(recent, (k, id) -> at(HOUR / 2, HOUR), o -> !"adult".equals(o.optString("id"))));
    }
    @Test public void newestFirstAndNoMoreThanTwelve() throws Exception {
        JSONArray recent = new JSONArray();
        for (int i = 0; i < 20; i++) recent.put(item("film", "f" + i));
        recent.put(item("film", "f0"));
        java.util.List<Integer> picked = ContinueWatching.pick(recent, (k, id) -> at(HOUR / 2, HOUR), o -> true);
        assertEquals(12, picked.size());
        assertEquals(Integer.valueOf(0), picked.get(0));
        assertEquals(Integer.valueOf(11), picked.get(11));
    }
    @Test public void removedItemStaysAwayUntilItIsWatchedAgain() {
        assertFalse(ContinueWatching.qualifies("film", new ContinueWatching.State(HOUR / 2, HOUR, false, HOUR / 2)));
        assertTrue(ContinueWatching.qualifies("film", new ContinueWatching.State(HOUR / 2 + 60_000, HOUR, false, HOUR / 2)));
    }
    @Test public void timeLeftIsPlain() {
        assertEquals("38 min left", ContinueWatching.left(22 * 60_000L, HOUR));
        assertEquals("1 h 12 min left", ContinueWatching.left(0, 72 * 60_000L));
        assertEquals("2 h left", ContinueWatching.left(0, 2 * HOUR));
        assertEquals("Under a minute left", ContinueWatching.left(HOUR - 20_000, HOUR));
    }
}
