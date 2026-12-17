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
        Method open = MainActivity.class.getDeclaredMethod("showSeries", MainActivity.Item.class); open.setAccessible(true);
        open.invoke(activity, show);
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
