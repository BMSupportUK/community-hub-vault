package uk.bmsupport.player;

import android.graphics.Color;
import android.graphics.drawable.ColorDrawable;
import android.graphics.drawable.Drawable;
import android.view.View;
import android.view.ViewGroup;
import android.widget.ImageView;
import java.lang.reflect.Field;
import java.lang.reflect.Method;
import java.util.ArrayList;
import java.util.List;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.annotation.Config;
import static org.junit.Assert.*;

/** The series page draws its picture behind everything; no panel above it may be painted solid. */
@RunWith(RobolectricTestRunner.class)
@Config(sdk = 34, qualifiers = "w960dp-h540dp-mdpi")
public class SeriesBackdropPageTest {
    @Test public void nothingSolidCoversTheSeriesPicture() throws Exception {
        MainActivity activity = Robolectric.buildActivity(MainActivity.class).get();
        Field prefs = MainActivity.class.getDeclaredField("prefs"); prefs.setAccessible(true);
        prefs.set(activity, activity.getSharedPreferences("bmplayer", 0));
        MainActivity.Item show = new MainActivity.Item("series", "series-backdrop", "Test series", "", "10");
        Method open = MainActivity.class.getDeclaredMethod("seriesPage", MainActivity.Item.class, org.json.JSONObject.class); open.setAccessible(true);
        open.invoke(activity, show, new org.json.JSONObject("{}"));
        ViewGroup content = activity.findViewById(android.R.id.content);
        ViewGroup frame = (ViewGroup) content.getChildAt(0);
        assertTrue("The picture is the bottom layer of the series page", frame.getChildAt(0) instanceof ImageView);
        assertEquals("The picture is drawn at full strength, like films", 1f, frame.getChildAt(0).getAlpha(), 0f);
        // Layer 1 is the readable fade; everything from layer 2 up is page content laid over the picture.
        for (int i = 2; i < frame.getChildCount(); i++) assertNoSolidPanel(frame.getChildAt(i));

        List<MainActivity.Item> episodes = new ArrayList<>();
        MainActivity.Item episode = new MainActivity.Item("episode", "e1", "E1. Pilot", "mp4", "10");
        episode.epNum = "1"; episode.epTitle = "Pilot"; episodes.add(episode);
        Method row = MainActivity.class.getDeclaredMethod("seasonRow", MainActivity.Item.class, int.class, List.class); row.setAccessible(true);
        View season = (View) row.invoke(activity, show, 1, episodes);
        assertFalse("A season row must not paint over the series picture", solid(season.getBackground()));
    }

    @Test public void thePictureIsChosenOnceSoItNeverChangesSize() throws Exception {
        MainActivity activity = Robolectric.buildActivity(MainActivity.class).get();
        Field prefs = MainActivity.class.getDeclaredField("prefs"); prefs.setAccessible(true);
        prefs.set(activity, activity.getSharedPreferences("bmplayer", 0));
        String poster = "http://pictures.test/poster.jpg", wide = "http://pictures.test/wide.jpg", broken = "http://pictures.test/broken.jpg";
        android.graphics.Bitmap posterPicture = android.graphics.Bitmap.createBitmap(20, 30, android.graphics.Bitmap.Config.RGB_565);
        android.graphics.Bitmap widePicture = android.graphics.Bitmap.createBitmap(32, 18, android.graphics.Bitmap.Config.RGB_565);
        Field cacheField = MainActivity.class.getDeclaredField("posterCache"); cacheField.setAccessible(true);
        @SuppressWarnings("unchecked") android.util.LruCache<String, android.graphics.Bitmap> cache = (android.util.LruCache<String, android.graphics.Bitmap>) cacheField.get(activity);
        cache.put(poster, posterPicture); cache.put(wide, widePicture);
        Field failedField = MainActivity.class.getDeclaredField("posterFailed"); failedField.setAccessible(true);
        @SuppressWarnings("unchecked") java.util.Map<String, Long> failed = (java.util.Map<String, Long>) failedField.get(activity);
        failed.put(broken, System.currentTimeMillis());
        MainActivity.Item show = new MainActivity.Item("series", "series-once", "Test series", "", "10");
        show.poster = poster;
        Method open = MainActivity.class.getDeclaredMethod("seriesPage", MainActivity.Item.class, org.json.JSONObject.class); open.setAccessible(true);
        open.invoke(activity, show, new org.json.JSONObject("{\"info\":{\"backdrop_path\":[\"" + wide + "\"]}}"));
        ViewGroup frame = (ViewGroup) ((ViewGroup) activity.findViewById(android.R.id.content)).getChildAt(0);
        ImageView picture = (ImageView) frame.getChildAt(0);
        assertSame("The page opens on the wide picture, never the upright poster first", widePicture, ((android.graphics.drawable.BitmapDrawable) picture.getDrawable()).getBitmap());
        Method artwork = MainActivity.class.getDeclaredMethod("seriesArtwork", ImageView.class, MainActivity.Item.class, String.class, String.class); artwork.setAccessible(true);
        artwork.invoke(activity, picture, show, wide, "");
        assertSame("The wide picture goes straight on", widePicture, ((android.graphics.drawable.BitmapDrawable) picture.getDrawable()).getBitmap());
        ImageView none = new ImageView(activity);
        artwork.invoke(activity, none, show, "", "");
        assertSame("No wide picture: the poster is used", posterPicture, ((android.graphics.drawable.BitmapDrawable) none.getDrawable()).getBitmap());
        ImageView fallback = new ImageView(activity);
        artwork.invoke(activity, fallback, show, broken, "");
        assertSame("A broken wide picture falls back to the poster", posterPicture, ((android.graphics.drawable.BitmapDrawable) fallback.getDrawable()).getBitmap());
    }

    @Test public void theWholeDescriptionShowsAcrossThePage() throws Exception {
        MainActivity activity = Robolectric.buildActivity(MainActivity.class).get();
        Field prefs = MainActivity.class.getDeclaredField("prefs"); prefs.setAccessible(true);
        prefs.set(activity, activity.getSharedPreferences("bmplayer", 0));
        Method open = MainActivity.class.getDeclaredMethod("seriesPage", MainActivity.Item.class, org.json.JSONObject.class); open.setAccessible(true);
        open.invoke(activity, new MainActivity.Item("series", "series-plot", "Test series", "", "10"), new org.json.JSONObject("{}"));
        ViewGroup frame = (ViewGroup) ((ViewGroup) activity.findViewById(android.R.id.content)).getChildAt(0);
        ViewGroup root = (ViewGroup) ((ViewGroup) frame.getChildAt(2)).getChildAt(0);
        // Order on the page: title, details line, BM rating, cast, description.
        for (int i : new int[]{3, 4}) {
            android.widget.TextView text = (android.widget.TextView) root.getChildAt(i);
            assertEquals("Runs the full width between the page margins", ViewGroup.LayoutParams.MATCH_PARENT, text.getLayoutParams().width);
            assertEquals("Never cut to a few lines", Integer.MAX_VALUE, text.getMaxLines());
            assertNull("Never ends in dots", text.getEllipsize());
        }
        assertTrue("The page keeps a margin left and right", root.getPaddingLeft() > 0 && root.getPaddingRight() > 0);
    }

    @Test public void aKnownWidePictureIsOnThePageTheMomentItOpens() throws Exception {
        MainActivity activity = Robolectric.buildActivity(MainActivity.class).get();
        Field prefsField = MainActivity.class.getDeclaredField("prefs"); prefsField.setAccessible(true);
        android.content.SharedPreferences prefs = activity.getSharedPreferences("bmplayer", 0);
        prefsField.set(activity, prefs);
        String wide = "http://pictures.test/known-wide.jpg";
        android.graphics.Bitmap widePicture = android.graphics.Bitmap.createBitmap(32, 18, android.graphics.Bitmap.Config.RGB_565);
        Field cacheField = MainActivity.class.getDeclaredField("posterCache"); cacheField.setAccessible(true);
        @SuppressWarnings("unchecked") android.util.LruCache<String, android.graphics.Bitmap> cache = (android.util.LruCache<String, android.graphics.Bitmap>) cacheField.get(activity);
        cache.put(wide, widePicture);
        Method remember = MainActivity.class.getDeclaredMethod("rememberSeriesWide", String.class, String.class); remember.setAccessible(true);
        remember.invoke(activity, "series-known", wide);
        MainActivity.Item show = new MainActivity.Item("series", "series-known", "Test series", "", "10");
        show.poster = "http://pictures.test/poster.jpg";
        Method open = MainActivity.class.getDeclaredMethod("seriesPage", MainActivity.Item.class, org.json.JSONObject.class); open.setAccessible(true);
        open.invoke(activity, show, new org.json.JSONObject("{}"));
        ViewGroup frame = (ViewGroup) ((ViewGroup) activity.findViewById(android.R.id.content)).getChildAt(0);
        ImageView picture = (ImageView) frame.getChildAt(0);
        assertNotNull("No dark page first: the remembered wide picture is already showing", picture.getDrawable());
        assertSame(widePicture, ((android.graphics.drawable.BitmapDrawable) picture.getDrawable()).getBitmap());
    }

    @Test public void widePicturesAreReadRememberedAndCapped() throws Exception {
        org.json.JSONObject reply = new org.json.JSONObject("{\"info\":{\"backdrop_path\":[\"http://p.test/w.jpg\",\"http://p.test/x.jpg\"]}}");
        assertEquals("http://p.test/w.jpg", SeriesArt.wide(reply));
        assertEquals("", SeriesArt.wide(new org.json.JSONObject("{\"info\":{\"backdrop_path\":[\"\"]}}")));
        assertEquals("", SeriesArt.wide(new org.json.JSONObject("{}")));
        String saved = SeriesArt.remember("", "7", "http://p.test/w.jpg");
        assertEquals("http://p.test/w.jpg", SeriesArt.recall(saved, "7"));
        assertEquals("A series that lost its wide picture is forgotten", "", SeriesArt.recall(SeriesArt.remember(saved, "7", ""), "7"));
        assertEquals("Damaged saved data is ignored", "", SeriesArt.recall("not json", "7"));
        for (int i = 0; i < SeriesArt.REMEMBERED + 20; i++) saved = SeriesArt.remember(saved, "s" + i, "http://p.test/" + i + ".jpg");
        assertEquals(SeriesArt.REMEMBERED, new org.json.JSONObject(saved).length());
        assertEquals("The newest is kept", "http://p.test/" + (SeriesArt.REMEMBERED + 19) + ".jpg", SeriesArt.recall(saved, "s" + (SeriesArt.REMEMBERED + 19)));
        assertTrue(SeriesArt.fresh(1000, 1000 + SeriesArt.READY_MS - 1));
        assertFalse(SeriesArt.fresh(1000, 1000 + SeriesArt.READY_MS));
    }

    @Test public void oneSeasonShowsAndTheSeasonButtonPicksAnother() throws Exception {
        MainActivity activity = Robolectric.buildActivity(MainActivity.class).get();
        Field prefs = MainActivity.class.getDeclaredField("prefs"); prefs.setAccessible(true);
        prefs.set(activity, activity.getSharedPreferences("bmplayer", 0));
        MainActivity.Item show = new MainActivity.Item("series", "series-seasons", "Test series", "", "10");
        Method open = MainActivity.class.getDeclaredMethod("seriesPage", MainActivity.Item.class, org.json.JSONObject.class); open.setAccessible(true);
        open.invoke(activity, show, new org.json.JSONObject("{}"));
        ViewGroup frame = (ViewGroup) ((ViewGroup) activity.findViewById(android.R.id.content)).getChildAt(0);
        ViewGroup root = (ViewGroup) ((ViewGroup) frame.getChildAt(2)).getChildAt(0);
        ViewGroup buttons = (ViewGroup) root.getChildAt(5);
        android.widget.Button pick = (android.widget.Button) buttons.getChildAt(1);
        assertTrue("The Season button sits straight after Add favourite", ((android.widget.Button) buttons.getChildAt(0)).getText().toString().contains("favourite"));
        assertEquals("Hidden until the seasons are known", View.GONE, pick.getVisibility());
        android.widget.LinearLayout box = (android.widget.LinearLayout) root.getChildAt(root.getChildCount() - 1);
        java.util.TreeMap<Integer, List<MainActivity.Item>> seasons = new java.util.TreeMap<>();
        for (int s = 1; s <= 3; s++) {
            List<MainActivity.Item> episodes = new ArrayList<>();
            for (int e = 1; e <= s + 1; e++) { MainActivity.Item ep = new MainActivity.Item("episode", "s" + s + "e" + e, "E" + e, "mp4", "10"); ep.epNum = "" + e; ep.epTitle = "Title"; episodes.add(ep); }
            seasons.put(s, episodes);
        }
        Method bind = MainActivity.class.getDeclaredMethod("bindSeasonPick", MainActivity.Item.class, android.widget.Button.class, android.widget.LinearLayout.class, java.util.SortedMap.class); bind.setAccessible(true);
        bind.invoke(activity, show, pick, box, seasons);
        assertEquals("Only the first season is on the page", 1, box.getChildCount());
        assertEquals("Season 1 ▾", pick.getText().toString());
        assertEquals(View.VISIBLE, pick.getVisibility());
        pick.performClick();
        android.app.AlertDialog dialog = (android.app.AlertDialog) org.robolectric.shadows.ShadowDialog.getLatestDialog();
        assertNotNull("The Season button opens the list of seasons", dialog);
        assertEquals(3, dialog.getListView().getCount());
        assertEquals("Season 3  ·  4 episodes", dialog.getListView().getItemAtPosition(2).toString());
        org.robolectric.Shadows.shadowOf(dialog.getListView()).performItemClick(2);
        assertEquals("Season 3 ▾", pick.getText().toString());
        assertEquals("Still one season on the page", 1, box.getChildCount());
        java.util.TreeMap<Integer, List<MainActivity.Item>> single = new java.util.TreeMap<>(seasons.headMap(2));
        bind.invoke(activity, show, pick, box, single);
        assertEquals("One season: nothing to choose, so no button", View.GONE, pick.getVisibility());
        assertEquals(1, box.getChildCount());
    }

    @Test public void theSeriesListAlreadyNamesTheWidePictureAndThePageOpensWithIt() throws Exception {
        assertEquals("http://p.test/a.jpg", SeriesArt.listed(new org.json.JSONObject("{\"backdrop_path\":[\"\",\"http://p.test/a.jpg\"]}")));
        assertEquals("http://p.test/b.jpg", SeriesArt.listed(new org.json.JSONObject("{\"backdrop_path\":\"http://p.test/b.jpg\"}")));
        assertEquals("", SeriesArt.listed(new org.json.JSONObject("{\"backdrop_path\":[]}")));
        assertEquals("", SeriesArt.listed(new org.json.JSONObject("{\"cover\":\"http://p.test/c.jpg\"}")));
        MainActivity activity = Robolectric.buildActivity(MainActivity.class).get();
        Field prefs = MainActivity.class.getDeclaredField("prefs"); prefs.setAccessible(true);
        prefs.set(activity, activity.getSharedPreferences("bmplayer", 0));
        Method from = MainActivity.class.getDeclaredMethod("itemFrom", String.class, org.json.JSONObject.class, String.class, int.class); from.setAccessible(true);
        MainActivity.Item show = (MainActivity.Item) from.invoke(activity, "series",
                new org.json.JSONObject("{\"series_id\":41,\"name\":\"Listed\",\"cover\":\"http://p.test/cover.jpg\",\"backdrop_path\":[\"http://p.test/listed-wide.jpg\"]}"), "10", 0);
        assertEquals("http://p.test/listed-wide.jpg", show.wide);
        assertEquals("A copy shown in another category keeps it", show.wide, show.copyAs("11").wide);
        MainActivity.Item film = (MainActivity.Item) from.invoke(activity, "film", new org.json.JSONObject("{\"stream_id\":5,\"name\":\"Film\",\"backdrop_path\":[\"http://p.test/x.jpg\"]}"), "10", 0);
        assertEquals("Films are unchanged", "", film.wide);
        android.graphics.Bitmap widePicture = android.graphics.Bitmap.createBitmap(32, 18, android.graphics.Bitmap.Config.RGB_565);
        Field cacheField = MainActivity.class.getDeclaredField("posterCache"); cacheField.setAccessible(true);
        @SuppressWarnings("unchecked") android.util.LruCache<String, android.graphics.Bitmap> cache = (android.util.LruCache<String, android.graphics.Bitmap>) cacheField.get(activity);
        cache.put(show.wide, widePicture);
        Method open = MainActivity.class.getDeclaredMethod("seriesPage", MainActivity.Item.class, org.json.JSONObject.class); open.setAccessible(true);
        open.invoke(activity, show, new org.json.JSONObject("{}"));
        ViewGroup frame = (ViewGroup) ((ViewGroup) activity.findViewById(android.R.id.content)).getChildAt(0);
        ImageView picture = (ImageView) frame.getChildAt(0);
        assertSame("The page opens with the listed wide picture on screen", widePicture, ((android.graphics.drawable.BitmapDrawable) picture.getDrawable()).getBitmap());
    }

    @Test public void theSeriesPageOpensCompleteWithPictureAndDetailsTogether() throws Exception {
        MainActivity activity = Robolectric.buildActivity(MainActivity.class).get();
        Field prefs = MainActivity.class.getDeclaredField("prefs"); prefs.setAccessible(true);
        prefs.set(activity, activity.getSharedPreferences("bmplayer", 0));
        View before = new View(activity);
        activity.setContentView(before);
        String wide = "http://pictures.test/together-wide.jpg";
        MainActivity.Item show = new MainActivity.Item("series", "series-together", "Test series", "", "10");
        show.wide = wide;
        org.json.JSONObject details = new org.json.JSONObject("{\"info\":{\"plot\":\"The whole story.\",\"cast\":\"A, B\",\"genre\":\"Drama\"},"
                + "\"episodes\":{\"1\":[{\"id\":\"e1\",\"episode_num\":1,\"title\":\"Pilot\",\"container_extension\":\"mp4\"}]}}");
        Field readyField = MainActivity.class.getDeclaredField("seriesReady"); readyField.setAccessible(true);
        @SuppressWarnings("unchecked") android.util.LruCache<String, Object[]> ready = (android.util.LruCache<String, Object[]>) readyField.get(activity);
        ready.put(show.id, new Object[]{details, System.currentTimeMillis()});
        Method open = MainActivity.class.getDeclaredMethod("showSeries", MainActivity.Item.class); open.setAccessible(true);

        // Details are in but the picture is not: the list stays up, nothing half-built is shown.
        open.invoke(activity, show);
        ViewGroup content = activity.findViewById(android.R.id.content);
        assertSame("The page is not shown until its picture is ready too", before, content.getChildAt(0));
        assertNotNull("The list is held under an Opening note meanwhile", org.robolectric.shadows.ShadowDialog.getLatestDialog());
        org.robolectric.shadows.ShadowDialog.getLatestDialog().cancel();

        // Both ready (a series that was highlighted): the finished page appears in one go.
        android.graphics.Bitmap widePicture = android.graphics.Bitmap.createBitmap(32, 18, android.graphics.Bitmap.Config.RGB_565);
        Field cacheField = MainActivity.class.getDeclaredField("posterCache"); cacheField.setAccessible(true);
        @SuppressWarnings("unchecked") android.util.LruCache<String, android.graphics.Bitmap> cache = (android.util.LruCache<String, android.graphics.Bitmap>) cacheField.get(activity);
        cache.put(wide, widePicture);
        open.invoke(activity, show);
        ViewGroup frame = (ViewGroup) content.getChildAt(0);
        assertNotSame(before, frame);
        assertSame("Picture on", widePicture, ((android.graphics.drawable.BitmapDrawable) ((ImageView) frame.getChildAt(0)).getDrawable()).getBitmap());
        ViewGroup root = (ViewGroup) ((ViewGroup) frame.getChildAt(2)).getChildAt(0);
        assertEquals("Description on", "The whole story.", ((android.widget.TextView) root.getChildAt(4)).getText().toString());
        assertEquals("Cast on", "Cast: A, B", ((android.widget.TextView) root.getChildAt(3)).getText().toString());
        assertEquals("Episodes on", 1, ((ViewGroup) root.getChildAt(root.getChildCount() - 1)).getChildCount());
    }

    /** Full-width containers must be see-through; small cards and buttons keep their own backgrounds. */
    private void assertNoSolidPanel(View view) {
        if (!(view instanceof ViewGroup)) return;
        ViewGroup group = (ViewGroup) view;
        ViewGroup.LayoutParams lp = group.getLayoutParams();
        boolean fullWidth = lp == null || lp.width == ViewGroup.LayoutParams.MATCH_PARENT;
        if (fullWidth) assertFalse("A full-width panel covers the series picture: " + group, solid(group.getBackground()));
        for (int i = 0; i < group.getChildCount(); i++) assertNoSolidPanel(group.getChildAt(i));
    }

    private boolean solid(Drawable background) {
        return background instanceof ColorDrawable && Color.alpha(((ColorDrawable) background).getColor()) == 255;
    }
}
