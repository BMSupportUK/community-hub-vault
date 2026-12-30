package uk.bmsupport.player;

import android.view.View;
import android.view.ViewGroup;
import android.widget.BaseAdapter;
import android.widget.FrameLayout;
import android.widget.ProgressBar;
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
        Method name = MainActivity.class.getDeclaredMethod("posterName", MainActivity.Item.class); name.setAccessible(true);
        Method sub = MainActivity.class.getDeclaredMethod("posterSubtitle", MainActivity.Item.class); sub.setAccessible(true);
        Method watchKey = MainActivity.class.getDeclaredMethod("watchKey", String.class, String.class); watchKey.setAccessible(true);
        Field prefsField = MainActivity.class.getDeclaredField("prefs"); prefsField.setAccessible(true);
        android.content.SharedPreferences sp = activity.getSharedPreferences("bmplayer", 0);
        prefsField.set(activity, sp);
        assertEquals("Film", name.invoke(activity, item));
        assertEquals("2026", sub.invoke(activity, item));
        String key = (String) watchKey.invoke(activity, "film", "1");
        android.content.SharedPreferences.Editor ed = sp.edit();
        WatchProgress.store(sp, ed, key, 620L, 1000L);
        ed.apply();
        assertEquals("2026 · 62%", sub.invoke(activity, item));
        ed = sp.edit();
        WatchProgress.store(sp, ed, key, 950L, 1000L);
        ed.apply();
        assertEquals("2026 · ✓ Watched", sub.invoke(activity, item));
        MainActivity.Item series = new MainActivity.Item("series", "2", "Series", "", "10");
        series.year = "2025";
        assertEquals("Series", name.invoke(activity, series));
        assertEquals("2025", sub.invoke(activity, series));
        series.year = "";
        assertEquals("", sub.invoke(activity, series));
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
        assertEquals("Picture, bottom progress bar and compact score badge", 3, art.getChildCount());
        assertSame(art, ratingRow.getParent());
        FrameLayout.LayoutParams scorePlace = (FrameLayout.LayoutParams) ratingRow.getLayoutParams();
        assertEquals(android.view.Gravity.TOP | android.view.Gravity.RIGHT, scorePlace.gravity);
        ProgressBar bar = (ProgressBar) ((Object[]) film.getTag())[2];
        assertSame(art, bar.getParent());
        assertEquals(android.view.Gravity.BOTTOM, ((FrameLayout.LayoutParams) bar.getLayoutParams()).gravity);
        assertEquals(View.GONE, bar.getVisibility());
        TextView title = (TextView) ((Object[]) film.getTag())[1];
        TextView subtitle = (TextView) ((Object[]) film.getTag())[5];
        assertSame(film, title.getParent());
        assertSame(film, subtitle.getParent());
        assertEquals(androidx.core.widget.TextViewCompat.AUTO_SIZE_TEXT_TYPE_UNIFORM,
                androidx.core.widget.TextViewCompat.getAutoSizeTextType(subtitle));
        assertNull("Year and watched status shrinks to fit instead of clipping", subtitle.getEllipsize());
        assertEquals(android.text.TextUtils.TruncateAt.END, title.getEllipsize());
        assertFalse(title.isSelected());
        assertEquals(1, title.getMaxLines());
        assertEquals(android.view.Gravity.CENTER_HORIZONTAL, title.getGravity() & android.view.Gravity.RELATIVE_HORIZONTAL_GRAVITY_MASK);
        assertEquals("Art, single-line title and year/status subtitle sit in the card", 3, ((ViewGroup) film).getChildCount());
        Method marquee = MainActivity.class.getDeclaredMethod("setTitleMarquee", TextView.class, boolean.class);
        marquee.setAccessible(true);
        marquee.invoke(null, title, true);
        assertEquals(android.text.TextUtils.TruncateAt.MARQUEE, title.getEllipsize());
        assertTrue(title.isSelected());
        assertEquals(android.view.Gravity.START, title.getGravity() & android.view.Gravity.RELATIVE_HORIZONTAL_GRAVITY_MASK);
        marquee.invoke(null, title, false);
        assertEquals(android.text.TextUtils.TruncateAt.END, title.getEllipsize());
        assertFalse(title.isSelected());
        assertEquals(android.view.Gravity.CENTER_HORIZONTAL, title.getGravity() & android.view.Gravity.RELATIVE_HORIZONTAL_GRAVITY_MASK);
        View series = adapter.getView(1, null, new FrameLayout(activity));
        assertEquals(View.VISIBLE, ((TextView) ((Object[]) series.getTag())[3]).getVisibility());
        View other = adapter.getView(2, film, new FrameLayout(activity));
        assertEquals(View.GONE, ((TextView) ((Object[]) other.getTag())[3]).getVisibility());
        View reused = adapter.getView(1, other, new FrameLayout(activity));
        assertEquals(View.VISIBLE, ((TextView) ((Object[]) reused.getTag())[3]).getVisibility());

        // Watched progress updates both the bottom poster bar and the year/status subtitle.
        Method watchKey = MainActivity.class.getDeclaredMethod("watchKey", String.class, String.class);
        watchKey.setAccessible(true);
        android.content.SharedPreferences sp = activity.getSharedPreferences("bmplayer", 0);
        String key = (String) watchKey.invoke(activity, "film", "1");
        items.get(0).year = "2025";
        android.content.SharedPreferences.Editor ed = sp.edit();
        WatchProgress.store(sp, ed, key, 620L, 1000L);
        ed.apply();
        View watching = adapter.getView(0, film, new FrameLayout(activity));
        ProgressBar watchingBar = (ProgressBar) ((Object[]) watching.getTag())[2];
        TextView watchingSub = (TextView) ((Object[]) watching.getTag())[5];
        assertEquals(View.VISIBLE, watchingBar.getVisibility());
        assertEquals(62, watchingBar.getProgress());
        assertEquals("2025 · 62%", watchingSub.getText().toString());
        ed = sp.edit();
        WatchProgress.store(sp, ed, key, 950L, 1000L);
        ed.apply();
        View watched = adapter.getView(0, watching, new FrameLayout(activity));
        assertEquals(100, ((ProgressBar) ((Object[]) watched.getTag())[2]).getProgress());
        assertEquals("2025 · ✓ Watched", ((TextView) ((Object[]) watched.getTag())[5]).getText().toString());
    }
}
