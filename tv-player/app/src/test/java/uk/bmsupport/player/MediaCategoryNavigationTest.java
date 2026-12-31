package uk.bmsupport.player;

import android.app.Activity;
import android.os.Looper;
import android.view.KeyEvent;
import android.view.View;
import android.view.ViewGroup;
import android.widget.ArrayAdapter;
import android.widget.GridView;
import android.widget.ListView;
import android.widget.TextView;
import java.lang.reflect.Field;
import java.lang.reflect.Method;
import java.util.ArrayList;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.TimeUnit;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.annotation.Config;
import static org.junit.Assert.*;
import static org.robolectric.Shadows.shadowOf;

@RunWith(RobolectricTestRunner.class)
@Config(sdk = 34, qualifiers = "w960dp-h540dp-mdpi", application = PlayerApplication.class)
public class MediaCategoryNavigationTest {
    @Test public void leftFocusesVisibleCategoriesAtEveryPosterRowEdgeButStillMovesAcrossPosters() {
        Activity activity = Robolectric.buildActivity(Activity.class).setup().get();
        GridView grid = new GridView(activity); grid.setNumColumns(4);
        ArrayList<String> names = new ArrayList<>(); for (int i = 0; i < 80; i++) names.add("Title " + i);
        grid.setAdapter(new ArrayAdapter<>(activity, android.R.layout.simple_list_item_1, names));
        activity.setContentView(grid);
        grid.measure(View.MeasureSpec.makeMeasureSpec(960, View.MeasureSpec.EXACTLY), View.MeasureSpec.makeMeasureSpec(540, View.MeasureSpec.EXACTLY));
        grid.layout(0, 0, 960, 540);
        int[] focuses = {0}; MediaCategoryNavigation.bind(grid, () -> focuses[0]++);
        for (int row = 0; row < 20; row++) {
            grid.setSelection(row * 4);
            grid.layout(0, 0, 960, 540);
            assertTrue(MediaCategoryNavigation.handle(grid, KeyEvent.KEYCODE_DPAD_LEFT,
                    new KeyEvent(KeyEvent.ACTION_DOWN, KeyEvent.KEYCODE_DPAD_LEFT), () -> focuses[0]++));
            assertEquals(row + 1, focuses[0]); assertEquals(row * 4, grid.getSelectedItemPosition());
            grid.setSelection(row * 4 + 1);
            grid.layout(0, 0, 960, 540);
            assertFalse(MediaCategoryNavigation.handle(grid, KeyEvent.KEYCODE_DPAD_LEFT,
                    new KeyEvent(KeyEvent.ACTION_DOWN, KeyEvent.KEYCODE_DPAD_LEFT), () -> focuses[0]++));
            assertEquals(row + 1, focuses[0]);
        }
    }

    private Object field(MainActivity activity, String name) throws Exception {
        Field f = MainActivity.class.getDeclaredField(name); f.setAccessible(true); return f.get(activity);
    }
    private GridView grid(View v) {
        if (v instanceof GridView) return (GridView) v;
        if (v instanceof ViewGroup) for (int i = 0; i < ((ViewGroup) v).getChildCount(); i++) {
            GridView result = grid(((ViewGroup) v).getChildAt(i)); if (result != null) return result;
        }
        return null;
    }
    private ListView list(View v) {
        if (v instanceof ListView) return (ListView) v;
        if (v instanceof ViewGroup) for (int i = 0; i < ((ViewGroup) v).getChildCount(); i++) {
            ListView result = list(((ViewGroup) v).getChildAt(i)); if (result != null) return result;
        }
        return null;
    }
    private boolean hasText(View v, String wanted) {
        if (v instanceof TextView && wanted.contentEquals(((TextView) v).getText())) return true;
        if (v instanceof ViewGroup) for (int i = 0; i < ((ViewGroup) v).getChildCount(); i++) {
            if (hasText(((ViewGroup) v).getChildAt(i), wanted)) return true;
        }
        return false;
    }
    private boolean hasDescription(View v, String wanted) {
        if (wanted.equals(v.getContentDescription())) return true;
        if (v instanceof ViewGroup) for (int i = 0; i < ((ViewGroup) v).getChildCount(); i++) {
            if (hasDescription(((ViewGroup) v).getChildAt(i), wanted)) return true;
        }
        return false;
    }

    @Test public void filmsAndSeriesKeepCategorySidebarVisibleWithoutTopCategoryButton() throws Exception {
        for (String kind : new String[]{"film", "series"}) {
            org.robolectric.android.controller.ActivityController<MainActivity> controller = Robolectric.buildActivity(MainActivity.class);
            MainActivity activity = controller.get();
            Field prefs = MainActivity.class.getDeclaredField("prefs"); prefs.setAccessible(true);
            prefs.set(activity, activity.getSharedPreferences("bmplayer", 0));
            Method write = MainActivity.class.getDeclaredMethod("writeCache", String.class, String.class, String.class); write.setAccessible(true);
            write.invoke(activity, kind, kind.equals("film") ? "get_vod_categories" : "get_series_categories",
                    "[{\"category_id\":\"10\",\"category_name\":\"Drama\"}]");
            write.invoke(activity, kind, kind.equals("film") ? "get_vod_streams" : "get_series",
                    "[{\"stream_id\":1,\"series_id\":1,\"name\":\"Title\",\"category_id\":\"10\"}]");
            Method browse = MainActivity.class.getDeclaredMethod("browse", String.class); browse.setAccessible(true); browse.invoke(activity, kind);
            controller.visible();
            ExecutorService queue = (ExecutorService) field(activity, "plIo");
            queue.submit(() -> {}).get(10, TimeUnit.SECONDS);
            shadowOf(Looper.getMainLooper()).idle();
            View decor = activity.getWindow().getDecorView();
            decor.measure(View.MeasureSpec.makeMeasureSpec(960, View.MeasureSpec.EXACTLY), View.MeasureSpec.makeMeasureSpec(540, View.MeasureSpec.EXACTLY));
            decor.layout(0, 0, 960, 540);

            GridView posters = grid(decor); assertNotNull(posters);
            ListView categories = list(decor); assertNotNull("categories must be in the visible screen, not a detached drawer", categories);
            assertNull("Movies and Series must not create a sliding category drawer", field(activity, "drawerPanel"));
            assertFalse("the top Category button is removed", hasText(decor, "▦ Category"));
            assertEquals(View.VISIBLE, categories.getVisibility());
            assertEquals("Recently Added is pinned beside the provider category", 2, categories.getCount());

            categories.performItemClick(null, 1, 1);
            shadowOf(Looper.getMainLooper()).idle();
            assertEquals(1, posters.getCount()); assertEquals(0, posters.getSelectedItemPosition());
            assertTrue("choosing a category returns to its posters", posters.hasFocus());
            assertEquals("the category sidebar remains visible after selection", View.VISIBLE, categories.getVisibility());

            // Search and Sort share the category-heading row, so no separate section-title row
            // pushes the poster grid down the screen.
            ViewGroup posterColumn = (ViewGroup) posters.getParent();
            View header = posterColumn.getChildAt(0);
            assertTrue("category name and Search share one row", hasText(header, "Drama · 1 titles"));
            assertTrue("Search sits in that row", hasText(header, "🔍 Search"));
            assertTrue("Sort sits in that row", hasDescription(header, "Sort"));
            assertSame("posters stay in the column below that header", posterColumn, posters.getParent());
            assertEquals("No second top inset in poster column", 0, posterColumn.getPaddingTop());
            int[] headerPos = new int[2], gridPos = new int[2];
            header.getLocationInWindow(headerPos); posters.getLocationInWindow(gridPos);
            assertTrue("Header right at top: " + headerPos[1], headerPos[1] <= 12);
            assertEquals("Grid follows the controls immediately", headerPos[1] + header.getHeight(), gridPos[1]);
            assertTrue("Padding space below Search/Sort controls: " + header.getPaddingBottom(), header.getPaddingBottom() >= 8);
            assertTrue("Padding space above the posters: " + posters.getPaddingTop(), posters.getPaddingTop() >= 8);
            String out = System.getenv("BM_LAYOUT_SHOTS");
            if (out != null) {
                android.graphics.Bitmap bitmap = android.graphics.Bitmap.createBitmap(960, 540, android.graphics.Bitmap.Config.ARGB_8888);
                decor.draw(new android.graphics.Canvas(bitmap));
                try (java.io.FileOutputStream f = new java.io.FileOutputStream(out + "/" + kind + ".png")) {
                    bitmap.compress(android.graphics.Bitmap.CompressFormat.PNG, 100, f);
                }
            }
            queue.shutdownNow();
        }
    }
}
