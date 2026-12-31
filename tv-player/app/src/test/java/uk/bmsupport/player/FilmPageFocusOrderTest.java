package uk.bmsupport.player;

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
import static org.junit.Assert.*;

/** Moving down the film page must reach Play before the favourite or vote pills. */
@RunWith(RobolectricTestRunner.class)
@Config(sdk = 34, qualifiers = "w960dp-h540dp-mdpi")
public class FilmPageFocusOrderTest {

    @Test public void movingDownTheFilmPageLandsOnPlayFirst() throws Exception {
        MainActivity activity = Robolectric.buildActivity(MainActivity.class).setup().get();
        Field prefs = MainActivity.class.getDeclaredField("prefs"); prefs.setAccessible(true);
        prefs.set(activity, activity.getSharedPreferences("bmplayer", 0));
        View posters = new View(activity); activity.setContentView(posters);
        JSONObject info = new JSONObject("{\"plot\":\"A long description.\",\"rating\":\"4.2\",\"releasedate\":\"2024-01-01\"}");
        Field cacheField = MainActivity.class.getDeclaredField("heroInfo"); cacheField.setAccessible(true);
        @SuppressWarnings("unchecked") Map<String, JSONObject> cache = (Map<String, JSONObject>) cacheField.get(null);
        cache.put("film:focus-order", info);
        try {
            MainActivity.Item item = new MainActivity.Item("film", "focus-order", "Focus movie", "mp4", "10");
            Method show = MainActivity.class.getDeclaredMethod("showFilm", MainActivity.Item.class); show.setAccessible(true);
            show.invoke(activity, item);
            ViewGroup content = activity.findViewById(android.R.id.content);
            content.measure(View.MeasureSpec.makeMeasureSpec(1920, View.MeasureSpec.EXACTLY),
                    View.MeasureSpec.makeMeasureSpec(1080, View.MeasureSpec.EXACTLY));
            content.layout(0, 0, 1920, 1080);

            TextView plot = findText(content, "A long description.");
            Button back = (Button) findText(content, "\u2190 Movies");
            Button play = (Button) findText(content, "\u25b6 Play");
            Button favourite = (Button) findText(content, "\u2606 Add favourite");
            Button vote = (Button) findText(content, "\u2606 Vote");
            assertNotNull("description", plot); assertNotNull("back pill", back);
            assertNotNull("play", play); assertNotNull("favourite", favourite); assertNotNull("vote", vote);

            assertSame("The back pill steps down onto the description", plot, back.focusSearch(View.FOCUS_DOWN));
            assertSame("Moving down from the description highlights Play first", play, plot.focusSearch(View.FOCUS_DOWN));
            assertSame("Play steps back up to the description", plot, play.focusSearch(View.FOCUS_UP));
            assertNotSame("Vote is never the first stop when moving down", vote, plot.focusSearch(View.FOCUS_DOWN));
        } finally { cache.remove("film:focus-order"); }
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
