package uk.bmsupport.player;

import android.view.View;
import android.view.ViewGroup;
import android.widget.BaseAdapter;
import android.widget.FrameLayout;
import android.widget.TextView;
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

@RunWith(RobolectricTestRunner.class)
@Config(sdk = 34, application = PlayerApplication.class)
public class PosterFavouriteTest {
    @Test public void compactScoreKeepsVoteCountsInsideDetails() throws Exception {
        MainActivity activity = Robolectric.buildActivity(MainActivity.class).get();
        MainActivity.Item item = new MainActivity.Item("film", "1", "Film (2026)", "mp4", "10");
        Field ratings = MainActivity.class.getDeclaredField("bmRatings"); ratings.setAccessible(true);
        ((java.util.Map<String, org.json.JSONObject>) ratings.get(activity)).put("film:Film (2026)", new org.json.JSONObject("{\"average\":4.2,\"count\":28}"));
        Method score = MainActivity.class.getDeclaredMethod("posterScore", MainActivity.Item.class); score.setAccessible(true);
        Method details = MainActivity.class.getDeclaredMethod("ratingText", MainActivity.Item.class); details.setAccessible(true);
        assertEquals("★ 4.2", score.invoke(activity, item));
        assertEquals("BM ★ 4.2 · 28 votes", details.invoke(activity, item));
        Method title = MainActivity.class.getDeclaredMethod("posterTitle", MainActivity.Item.class); title.setAccessible(true);
        assertEquals("Film\n2026", title.invoke(activity, item));
        item.name = "Series"; item.year = "2025";
        assertEquals("Series\n2025", title.invoke(activity, item));
        item.year = "";
        assertEquals("Series", title.invoke(activity, item));
    }

    @Test public void favouriteFilmsAndSeriesShowAHeartAndRecycledCardsClearIt() throws Exception {
        MainActivity activity = Robolectric.buildActivity(MainActivity.class).get();
        Field prefs = MainActivity.class.getDeclaredField("prefs"); prefs.setAccessible(true);
        prefs.set(activity, activity.getSharedPreferences("bmplayer", 0));
        activity.getSharedPreferences("bmplayer", 0).edit().putString("fav",
                "[{\"kind\":\"film\",\"id\":\"1\"},{\"kind\":\"series\",\"id\":\"2\"}]").apply();
        List<MainActivity.Item> items = new ArrayList<>();
        items.add(new MainActivity.Item("film", "1", "Favourite film", "mkv", "10"));
        items.add(new MainActivity.Item("series", "2", "Favourite series", "", "10"));
        items.add(new MainActivity.Item("film", "3", "Other film", "mkv", "10"));
        Method method = MainActivity.class.getDeclaredMethod("posterAdapter", List.class); method.setAccessible(true);
        BaseAdapter adapter = (BaseAdapter) method.invoke(activity, items);
        View film = adapter.getView(0, null, new FrameLayout(activity));
        TextView filmHeart = (TextView) ((Object[]) film.getTag())[3];
        assertEquals(View.VISIBLE, filmHeart.getVisibility());
        assertEquals("♥", filmHeart.getText().toString());
        assertEquals("Favourite", filmHeart.getContentDescription().toString());
        // The heart still reads after the score, now in the top-right picture badge.
        ViewGroup ratingRow = (ViewGroup) filmHeart.getParent();
        int heartIndex = -1;
        int ratingIndex = -1;
        for (int i = 0; i < ratingRow.getChildCount(); i++) {
            View child = ratingRow.getChildAt(i);
            if (child == filmHeart) heartIndex = i;
            else if (child instanceof TextView && ((TextView) child).getText().toString().startsWith("☆")) ratingIndex = i;
        }
        assertTrue("the rating sits before the heart", ratingIndex >= 0 && heartIndex > ratingIndex);
        FrameLayout art = (FrameLayout) ((ViewGroup) film).getChildAt(0);
        assertEquals("Picture, title/year and compact score badge", 3, art.getChildCount());
        assertSame(art, ratingRow.getParent());
        FrameLayout.LayoutParams scorePlace = (FrameLayout.LayoutParams) ratingRow.getLayoutParams();
        assertEquals(android.view.Gravity.TOP | android.view.Gravity.RIGHT, scorePlace.gravity);
        TextView title = (TextView) ((Object[]) film.getTag())[1];
        assertSame(art, title.getParent());
        assertEquals(android.view.Gravity.BOTTOM, ((FrameLayout.LayoutParams) title.getLayoutParams()).gravity);
        assertEquals("Only art and watched progress remain in the card", 2, ((ViewGroup) film).getChildCount());
        View series = adapter.getView(1, null, new FrameLayout(activity));
        assertEquals(View.VISIBLE, ((TextView) ((Object[]) series.getTag())[3]).getVisibility());
        View other = adapter.getView(2, film, new FrameLayout(activity));
        assertEquals(View.GONE, ((TextView) ((Object[]) other.getTag())[3]).getVisibility());
        View reused = adapter.getView(1, other, new FrameLayout(activity));
        assertEquals(View.VISIBLE, ((TextView) ((Object[]) reused.getTag())[3]).getVisibility());
    }
}
