package uk.bmsupport.player;

import android.os.Build;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.TextView;
import java.lang.reflect.Field;
import java.lang.reflect.Method;
import java.util.Map;
import org.json.JSONObject;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.annotation.Config;
import org.robolectric.util.ReflectionHelpers;
import static org.junit.Assert.*;

@RunWith(RobolectricTestRunner.class)
@Config(sdk = 34, qualifiers = "w960dp-h540dp-mdpi")
public class MovieDescriptionPageTest {
    @Test public void androidMoviePageRetainsFullDescriptionAndReturnsToPosters() throws Exception {
        checkMoviePage("Google");
    }
    @Test @Config(sdk = 28) public void amazonMoviePageRetainsFullDescriptionAndReturnsToPosters() throws Exception {
        checkMoviePage("Amazon");
    }
    @Test public void emptyPlotUsesTheFullAlternativeDescription() throws Exception {
        JSONObject response = new JSONObject("{\"info\":{\"plot\":\"  \"},\"movie_data\":{\"description\":\"Full fallback description.\"}}");
        assertEquals("Full fallback description.", MovieDescription.fromResponse(response));
        assertEquals("", MovieDescription.fromResponse(new JSONObject("{\"info\":{\"plot\":null}}")));
    }
    private void checkMoviePage(String manufacturer) throws Exception {
        ReflectionHelpers.setStaticField(Build.class, "MANUFACTURER", manufacturer);
        MainActivity activity = Robolectric.buildActivity(MainActivity.class).get();
        Field prefs = MainActivity.class.getDeclaredField("prefs"); prefs.setAccessible(true);
        prefs.set(activity, activity.getSharedPreferences("bmplayer", 0));
        View posters = new View(activity); activity.setContentView(posters);
        StringBuilder text = new StringBuilder();
        for (int i = 0; i < 200; i++) text.append("A complete movie description. ");
        text.append("The final sentence.");
        String description = text.toString();
        JSONObject response = new JSONObject().put("info", new JSONObject().put("plot", description));
        Field cacheField = MainActivity.class.getDeclaredField("heroInfo"); cacheField.setAccessible(true);
        @SuppressWarnings("unchecked") Map<String, JSONObject> cache = (Map<String, JSONObject>) cacheField.get(null);
        String id = "movie-description-" + manufacturer;
        cache.put("film:" + id, response.getJSONObject("info"));
        try {
            MainActivity.Item item = new MainActivity.Item("film", id, "Test movie", "mp4", "10");
            Method show = MainActivity.class.getDeclaredMethod("showFilm", MainActivity.Item.class); show.setAccessible(true);
            show.invoke(activity, item);
            ViewGroup content = activity.findViewById(android.R.id.content);
            TextView plot = findText(content, description);
            assertNotNull("Complete fetched movie description reaches the detail page", plot);
            assertTrue("Full movie text is reachable by remote focus", plot.isFocusable());
            assertEquals("The film details run the full width between the page margins",
                    ViewGroup.LayoutParams.MATCH_PARENT, ((View) plot.getParent().getParent()).getLayoutParams().width);
            assertEquals("The whole film description shows", Integer.MAX_VALUE, plot.getMaxLines());
            Button play = (Button) findText(content, "▶ Play"), favourite = (Button) findText(content, "☆ Add favourite"), vote = (Button) findText(content, "☆ Vote");
            assertNotNull(play); assertNotNull(favourite); assertNotNull(vote);
            android.widget.LinearLayout actions = (android.widget.LinearLayout) play.getParent();
            assertEquals("Film buttons sit side by side", android.widget.LinearLayout.HORIZONTAL, actions.getOrientation());
            assertSame(actions, favourite.getParent()); assertSame(actions, vote.getParent());
            Button back = (Button) findText(content, "← Movies"); assertNotNull(back);
            back.performClick();
            assertSame("Back preserves the original poster selection view", posters, content.getChildAt(0));
        } finally { cache.remove("film:" + id); }
    }
    @Test public void theFilmPageOpensCompleteWithOnePicture() throws Exception {
        MainActivity activity = Robolectric.buildActivity(MainActivity.class).get();
        Field prefs = MainActivity.class.getDeclaredField("prefs"); prefs.setAccessible(true);
        prefs.set(activity, activity.getSharedPreferences("bmplayer", 0));
        View posters = new View(activity); activity.setContentView(posters);
        String poster = "http://pictures.test/film-poster.jpg", wide = "http://pictures.test/film-wide.jpg";
        Field picturesField = MainActivity.class.getDeclaredField("posterCache"); picturesField.setAccessible(true);
        @SuppressWarnings("unchecked") android.util.LruCache<String, android.graphics.Bitmap> pictures = (android.util.LruCache<String, android.graphics.Bitmap>) picturesField.get(activity);
        android.graphics.Bitmap posterPicture = android.graphics.Bitmap.createBitmap(20, 30, android.graphics.Bitmap.Config.RGB_565);
        android.graphics.Bitmap widePicture = android.graphics.Bitmap.createBitmap(32, 18, android.graphics.Bitmap.Config.RGB_565);
        pictures.put(poster, posterPicture);
        Field cacheField = MainActivity.class.getDeclaredField("heroInfo"); cacheField.setAccessible(true);
        @SuppressWarnings("unchecked") Map<String, JSONObject> cache = (Map<String, JSONObject>) cacheField.get(null);
        cache.put("film:film-one-picture", new JSONObject("{\"plot\":\"The story.\",\"backdrop_path\":[\"" + wide + "\"]}"));
        try {
            MainActivity.Item item = new MainActivity.Item("film", "film-one-picture", "Test movie", "mp4", "10");
            item.poster = poster;
            Method show = MainActivity.class.getDeclaredMethod("showFilm", MainActivity.Item.class); show.setAccessible(true);
            ViewGroup content = activity.findViewById(android.R.id.content);
            show.invoke(activity, item);
            assertSame("The poster is in memory but the wide picture is not: the page waits rather than showing the poster first", posters, content.getChildAt(0));
            org.robolectric.shadows.ShadowDialog.getLatestDialog().cancel();
            pictures.put(wide, widePicture);
            show.invoke(activity, item);
            ViewGroup frame = (ViewGroup) content.getChildAt(0);
            assertNotSame(posters, frame);
            android.widget.ImageView picture = (android.widget.ImageView) frame.getChildAt(0);
            assertSame("The page opens on the wide picture", widePicture, ((android.graphics.drawable.BitmapDrawable) picture.getDrawable()).getBitmap());
            assertNotNull("with its description already on", findText(content, "The story."));
        } finally { cache.remove("film:film-one-picture"); }
    }
    private TextView findText(View root, String text) {
        if (root instanceof TextView && text.contentEquals(((TextView) root).getText())) return (TextView) root;
        if (root instanceof ViewGroup) {
            ViewGroup group = (ViewGroup) root;
            for (int i = 0; i < group.getChildCount(); i++) {
                TextView found = findText(group.getChildAt(i), text); if (found != null) return found;
            }
        }
        return null;
    }
}