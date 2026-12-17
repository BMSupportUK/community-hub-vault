package uk.bmsupport.player;

import static org.junit.Assert.*;

import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.annotation.Config;

@RunWith(RobolectricTestRunner.class)
@Config(sdk = 34)
public class EpisodeAlertsTest {
    private JSONObject response(String season, JSONObject... episodes) throws Exception {
        return new JSONObject().put("episodes", new JSONObject().put(season, new JSONArray(episodes)));
    }

    private JSONObject episode(String id, String number, String title) throws Exception {
        return new JSONObject().put("id", id).put("episode_num", number).put("title", title);
    }

    @Test public void firstReadIsAQuietBaseline() throws Exception {
        EpisodeAlerts.Comparison result = EpisodeAlerts.compare(null, response("1", episode("a", "1", "Pilot")));
        assertTrue(result.baseline);
        assertTrue(result.save);
        assertTrue(result.added.isEmpty());
        assertEquals(0, EpisodeAlerts.compare(result.state, response("1", episode("a", "1", "Pilot"))).added.size());
    }

    @Test public void emptyFirstReplyDoesNotCreateABacklog() throws Exception {
        EpisodeAlerts.Comparison empty = EpisodeAlerts.compare(null, new JSONObject().put("episodes", new JSONObject()));
        assertFalse(empty.save);
        assertFalse(empty.baseline);
        EpisodeAlerts.Comparison restored = EpisodeAlerts.compare(empty.state, response("1", episode("a", "1", "Pilot")));
        assertTrue(restored.baseline);
        assertTrue(restored.added.isEmpty());
    }

    @Test public void onlyNewSeasonEpisodeSlotsAlertOnce() throws Exception {
        EpisodeAlerts.Comparison first = EpisodeAlerts.compare(null, response("1", episode("a", "1", "Pilot")));
        EpisodeAlerts.Comparison second = EpisodeAlerts.compare(first.state, response("1", episode("a", "1", "Pilot"), episode("b", "2", "Next")));
        assertEquals(1, second.added.size());
        assertEquals("Season 1 · Episode 2 — Next", second.added.get(0).label());
        assertEquals(0, EpisodeAlerts.compare(second.state, response("1", episode("a", "1", "Pilot"), episode("b", "2", "Next"))).added.size());
    }

    @Test public void titleOrProviderIdChangesAreNotNewEpisodes() throws Exception {
        EpisodeAlerts.Comparison first = EpisodeAlerts.compare(null, response("01", episode("old", "01", "Old title")));
        EpisodeAlerts.Comparison next = EpisodeAlerts.compare(first.state, response("1", episode("replacement", "1", "Renamed title")));
        assertFalse(next.baseline);
        assertTrue(next.added.isEmpty());
    }

    @Test public void severalNewEpisodesAreGroupedAndSummarised() throws Exception {
        EpisodeAlerts.Comparison first = EpisodeAlerts.compare(null, response("2", episode("a", "1", "One")));
        EpisodeAlerts.Comparison next = EpisodeAlerts.compare(first.state, response("2", episode("a", "1", "One"), episode("b", "2", "Two"), episode("c", "3", "Three"), episode("d", "4", "Four"), episode("e", "5", "Five")));
        assertEquals(4, next.added.size());
        assertEquals("4 new episodes", EpisodeAlerts.heading(next.added.size()));
        String summary = EpisodeAlerts.summary("Example", next.added);
        assertTrue(summary.contains("Example"));
        assertTrue(summary.contains("+ 1 more"));
    }

    @Test public void temporaryEmptyReplyKeepsTheBaseline() throws Exception {
        EpisodeAlerts.Comparison first = EpisodeAlerts.compare(null, response("1", episode("a", "1", "Pilot")));
        EpisodeAlerts.Comparison empty = EpisodeAlerts.compare(first.state, new JSONObject().put("episodes", new JSONObject()));
        assertFalse(empty.save);
        assertTrue(empty.added.isEmpty());
        EpisodeAlerts.Comparison restored = EpisodeAlerts.compare(empty.state, response("1", episode("a", "1", "Pilot"), episode("b", "2", "Two")));
        assertEquals(1, restored.added.size());
    }

    @Test public void missingNumbersFallBackToProviderIds() throws Exception {
        JSONObject one = episode("stable-one", "", "Special");
        EpisodeAlerts.Comparison first = EpisodeAlerts.compare(null, response("0", one));
        EpisodeAlerts.Comparison next = EpisodeAlerts.compare(first.state, response("0", one, episode("stable-two", "", "Another special")));
        assertEquals(1, next.added.size());
        assertEquals("Another special", next.added.get(0).label());
    }

    @Test public void favouriteBatchesRotateAndIgnoreOtherMedia() throws Exception {
        JSONArray favourites = new JSONArray();
        for (int i = 0; i < 15; i++) favourites.put(new JSONObject().put("kind", "series").put("id", "s" + i).put("name", "Series " + i));
        favourites.put(new JSONObject().put("kind", "film").put("id", "film"));
        EpisodeAlerts.Batch first = EpisodeAlerts.batch(favourites, 0);
        EpisodeAlerts.Batch second = EpisodeAlerts.batch(favourites, first.nextOffset);
        assertEquals(EpisodeAlerts.MAX_SERIES_PER_CHECK, first.items.size());
        assertEquals(3, second.items.size());
        assertEquals("s12", second.items.get(0).optString("id"));
        assertEquals(0, second.nextOffset);
    }

    @Test public void androidDialogWaitsForMenusAndDoesNotRepeat() throws Exception {
        MainActivity activity = org.robolectric.Robolectric.buildActivity(MainActivity.class).get();
        android.content.SharedPreferences preferences = activity.getSharedPreferences("episode-dialog", 0);
        preferences.edit().clear().commit();
        java.lang.reflect.Field prefs = MainActivity.class.getDeclaredField("prefs");
        prefs.setAccessible(true); prefs.set(activity, preferences);
        java.lang.reflect.Field resumed = MainActivity.class.getDeclaredField("mainResumed");
        resumed.setAccessible(true); resumed.set(activity, false);
        java.lang.reflect.Field unlocked = MainActivity.class.getDeclaredField("unlocked");
        unlocked.setAccessible(true); unlocked.set(null, true);
        PlayerApplication.pinPassed = true;
        MainActivity.Item show = new MainActivity.Item("series", "show1", "Example", "", "Drama");
        preferences.edit().putString("fav", new JSONArray().put(show.toJson()).toString()).commit();
        java.lang.reflect.Method record = MainActivity.class.getDeclaredMethod("recordFavouriteSeries", MainActivity.Item.class, JSONObject.class);
        record.setAccessible(true);
        java.lang.reflect.Method showNext = MainActivity.class.getDeclaredMethod("showNextEpisodeAlert");
        showNext.setAccessible(true);
        java.lang.reflect.Field dialogField = MainActivity.class.getDeclaredField("episodeAlertDialog");
        dialogField.setAccessible(true);
        java.lang.reflect.Field currentScreen = MainActivity.class.getDeclaredField("screen");
        currentScreen.setAccessible(true);
        try {
            record.invoke(activity, show, response("1", episode("a", "1", "Pilot")));
            org.robolectric.Shadows.shadowOf(android.os.Looper.getMainLooper()).idle();
            assertNull(dialogField.get(activity));
            record.invoke(activity, show, response("1", episode("a", "1", "Pilot"), episode("b", "2", "Next")));
            org.robolectric.Shadows.shadowOf(android.os.Looper.getMainLooper()).idle();
            assertNull("Playback keeps the alert queued", dialogField.get(activity));
            resumed.set(activity, true);
            currentScreen.set(activity, "multi");
            showNext.invoke(activity);
            assertNull("Multi-screen pictures are never covered", dialogField.get(activity));
            currentScreen.set(activity, "home");
            showNext.invoke(activity);
            android.app.AlertDialog dialog = (android.app.AlertDialog) dialogField.get(activity);
            assertNotNull(dialog); assertTrue(dialog.isShowing());
            dialog.dismiss();
            record.invoke(activity, show, response("1", episode("a", "1", "Pilot"), episode("b", "2", "Next")));
            org.robolectric.Shadows.shadowOf(android.os.Looper.getMainLooper()).idle();
            assertNull("The same episode never alerts twice", dialogField.get(activity));
        } finally {
            unlocked.set(null, false);
            PlayerApplication.pinPassed = false;
        }
    }
}
