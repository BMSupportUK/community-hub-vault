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
        // The heart reads after the rating, and nothing overlays the poster picture any more.
        ViewGroup ratingRow = (ViewGroup) filmHeart.getParent();
        int heartIndex = -1;
        int ratingIndex = -1;
        for (int i = 0; i < ratingRow.getChildCount(); i++) {
            View child = ratingRow.getChildAt(i);
            if (child == filmHeart) heartIndex = i;
            else if (child instanceof TextView && ((TextView) child).getText().toString().startsWith("BM")) ratingIndex = i;
        }
        assertTrue("the rating sits before the heart", ratingIndex >= 0 && heartIndex > ratingIndex);
        assertEquals(1, ((ViewGroup) ((ViewGroup) film).getChildAt(0)).getChildCount());
        View series = adapter.getView(1, null, new FrameLayout(activity));
        assertEquals(View.VISIBLE, ((TextView) ((Object[]) series.getTag())[3]).getVisibility());
        View other = adapter.getView(2, film, new FrameLayout(activity));
        assertEquals(View.GONE, ((TextView) ((Object[]) other.getTag())[3]).getVisibility());
        View reused = adapter.getView(1, other, new FrameLayout(activity));
        assertEquals(View.VISIBLE, ((TextView) ((Object[]) reused.getTag())[3]).getVisibility());
    }
}
