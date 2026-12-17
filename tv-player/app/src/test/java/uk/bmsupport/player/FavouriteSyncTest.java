package uk.bmsupport.player;

import static org.junit.Assert.*;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.annotation.Config;

@RunWith(RobolectricTestRunner.class)
@Config(sdk = 34)
public class FavouriteSyncTest {
    private JSONObject favourite(String kind, String id, String name) throws Exception {
        return new JSONObject().put("kind", kind).put("id", id).put("name", name);
    }

    @Test public void reinstallRestoresTheAccountCopyIntoEmptyLocalStorage() throws Exception {
        JSONArray remote = new JSONArray().put(favourite("series", "s1", "Saved series"));
        FavouriteSync.Result result = FavouriteSync.reconcile(remote, new JSONArray(), true, true, false, null);
        assertEquals("Saved series", result.items.getJSONObject(0).getString("name"));
        assertFalse(result.push);
    }

    @Test public void firstRestoreAlsoKeepsLocalOfflineAdditionsWithoutDuplicates() throws Exception {
        JSONArray remote = new JSONArray().put(favourite("series", "s1", "Remote"));
        JSONArray local = new JSONArray().put(favourite("series", "s1", "Old local copy")).put(favourite("film", "f1", "Offline film"));
        FavouriteSync.Result result = FavouriteSync.reconcile(remote, local, true, true, false, null);
        assertEquals(2, result.items.length());
        assertEquals("Remote", result.items.getJSONObject(0).getString("name"));
        assertEquals("Offline film", result.items.getJSONObject(1).getString("name"));
        assertTrue(result.push);
    }

    @Test public void slowReplyCannotOverwriteAFavouriteChangedWhileItWasTravelling() throws Exception {
        JSONArray remote = new JSONArray().put(favourite("series", "old", "Saved"));
        JSONArray before = new JSONArray().put(favourite("series", "old", "Saved"));
        JSONArray local = new JSONArray().put(favourite("series", "old", "Saved")).put(favourite("series", "new", "Just added"));
        FavouriteSync.Result result = FavouriteSync.reconcile(remote, local, true, false, true, before);
        assertEquals(2, result.items.length());
        assertEquals("Just added", result.items.getJSONObject(1).getString("name"));
        assertTrue(result.push);
    }

    @Test public void aLocalRemovalDuringTheRequestIsAlsoPushed() throws Exception {
        JSONArray before = new JSONArray().put(favourite("film", "f1", "Film"));
        FavouriteSync.Result result = FavouriteSync.reconcile(new JSONArray().put(favourite("film", "f1", "Film")), new JSONArray(), true, false, true, before);
        assertEquals(0, result.items.length());
        assertTrue(result.push);
    }

    @Test public void aFavouriteAddedWhileAReinstallIsStillRestoringKeepsTheWholeAccountCopy() throws Exception {
        JSONArray remote = new JSONArray().put(favourite("series", "s1", "Saved one")).put(favourite("film", "f1", "Saved two"));
        JSONArray local = new JSONArray().put(favourite("live", "9", "Just added"));
        FavouriteSync.Result result = FavouriteSync.reconcile(remote, local, true, true, true, new JSONArray());
        assertEquals(3, result.items.length());
        assertEquals("Saved one", result.items.getJSONObject(0).getString("name"));
        assertEquals("Just added", result.items.getJSONObject(2).getString("name"));
        assertTrue(result.push);
    }

    @Test public void noSavedAccountCopyKeepsLocalFavourites() throws Exception {
        JSONArray local = new JSONArray().put(favourite("live", "1", "Channel"));
        FavouriteSync.Result result = FavouriteSync.reconcile(new JSONArray(), local, false, true, false, null);
        assertEquals(local.toString(), result.items.toString());
        assertTrue(result.push);
        assertFalse(FavouriteSync.reconcile(new JSONArray(), new JSONArray(), false, true, false, null).push);
    }

    @Test public void restoreMarkersArePrivateAndSeparateForEachLogin() {
        SharedPreferences prefs = Robolectric.buildActivity(MainActivity.class).get().getSharedPreferences("test", Context.MODE_PRIVATE);
        assertTrue(FavouriteSync.firstSync(prefs, "ViewerOne"));
        prefs.edit().putBoolean(FavouriteSync.marker("ViewerOne"), true).apply();
        assertFalse(FavouriteSync.firstSync(prefs, "ViewerOne"));
        assertTrue(FavouriteSync.firstSync(prefs, "ViewerTwo"));
        assertFalse(FavouriteSync.marker("ViewerOne").contains("ViewerOne"));
    }
}
