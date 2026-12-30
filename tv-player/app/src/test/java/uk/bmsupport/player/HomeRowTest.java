package uk.bmsupport.player;

import android.os.Looper;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.LinearLayout;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.annotation.Config;

import java.lang.reflect.Method;
import java.time.Duration;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;
import static org.robolectric.Shadows.shadowOf;

/**
 * The home screen's bottom boxes: icon on top, the name underneath with each word on its own
 * line, and every box exactly the same width and height with level edges.
 */
@RunWith(RobolectricTestRunner.class)
@Config(sdk = 34, qualifiers = "w960dp-h540dp-xhdpi")
public class HomeRowTest {

    private static final String[][] BOXES = {
            {"\uD83D\uDDA5", "Multi-screen (3)"}, {"\uD83C\uDFC6", "Sports guide"}, {"⏰", "Catch up"},
            {"\uD83D\uDCFB", "Radio"}, {"▶", "Continue watching"}, {"\u2605", "Favourites"},
            {"\u27F2", "Recently watched"}, {"\u2699", "Settings"}};

    private LinearLayout buildRow(MainActivity activity, int count) throws Exception {
        Method box = MainActivity.class.getDeclaredMethod("homeBox", String.class, String.class, View.OnClickListener.class);
        Method params = MainActivity.class.getDeclaredMethod("homeBoxParams");
        box.setAccessible(true); params.setAccessible(true);
        LinearLayout row = new LinearLayout(activity);
        row.setOrientation(LinearLayout.HORIZONTAL);
        for (int i = 0; i < count; i++)
            row.addView((View) box.invoke(activity, BOXES[i][0], BOXES[i][1], (View.OnClickListener) v -> {}),
                    (LinearLayout.LayoutParams) params.invoke(activity));
        int width = (int) (896 * activity.getResources().getDisplayMetrics().density);
        row.measure(View.MeasureSpec.makeMeasureSpec(width, View.MeasureSpec.EXACTLY),
                View.MeasureSpec.makeMeasureSpec(0, View.MeasureSpec.UNSPECIFIED));
        row.layout(0, 0, width, row.getMeasuredHeight());
        return row;
    }

    /** Long and short names get exactly the same box: same width and same height. */
    @Test
    public void everyHomeBoxHasTheSameWidthAndHeight() throws Exception {
        MainActivity activity = Robolectric.buildActivity(MainActivity.class).get();
        for (int count : new int[]{BOXES.length, BOXES.length - 1}) {
            LinearLayout row = buildRow(activity, count);
            View first = row.getChildAt(0);
            assertTrue(first.getWidth() > 0 && first.getHeight() > 0);
            for (int i = 0; i < row.getChildCount(); i++) {
                View b = row.getChildAt(i);
                assertTrue("Same width for " + b.getContentDescription(), Math.abs(first.getWidth() - b.getWidth()) <= 1);
                assertEquals("Same height for " + b.getContentDescription(), first.getHeight(), b.getHeight());
            }
        }
    }

    /** Icon on the top line, then each word of the name on its own line, at the same place in every box. */
    @Test
    public void iconSitsOnTopWithEachWordOnItsOwnLine() throws Exception {
        MainActivity activity = Robolectric.buildActivity(MainActivity.class).get();
        LinearLayout row = buildRow(activity, BOXES.length);
        View firstIcon = ((ViewGroup) row.getChildAt(0)).getChildAt(0), firstName = ((ViewGroup) row.getChildAt(0)).getChildAt(1);
        for (int i = 0; i < row.getChildCount(); i++) {
            ViewGroup box = (ViewGroup) row.getChildAt(i);
            assertEquals(2, box.getChildCount());
            android.widget.TextView icon = (android.widget.TextView) box.getChildAt(0), name = (android.widget.TextView) box.getChildAt(1);
            assertEquals(BOXES[i][0], icon.getText().toString());
            assertEquals(BOXES[i][1].replace(' ', '\n'), name.getText().toString());
            assertEquals(BOXES[i][1], box.getContentDescription().toString());
            assertTrue("Icon above the name", icon.getBottom() <= name.getTop());
            assertEquals("Icons level", firstIcon.getTop(), icon.getTop());
            assertEquals("Names start level", firstName.getTop(), name.getTop());
            assertEquals("Name text starts at the top of its area", Gravity.TOP, name.getGravity() & Gravity.VERTICAL_GRAVITY_MASK);
            assertTrue("Box can be selected with the remote", box.isFocusable() && box.hasOnClickListeners());
        }
    }

    /** Check real button coordinates, not just their requested heights. */
    @org.robolectric.annotation.GraphicsMode(org.robolectric.annotation.GraphicsMode.Mode.NATIVE)
    @Test public void actualHomeButtonsHaveIdenticalTopAndBottomEdges() throws Exception {
        org.robolectric.android.controller.ActivityController<MainActivity> controller = Robolectric.buildActivity(MainActivity.class);
        MainActivity activity = controller.get();
        java.lang.reflect.Field prefs = MainActivity.class.getDeclaredField("prefs");
        prefs.setAccessible(true);
        prefs.set(activity, activity.getSharedPreferences("bmplayer", 0));
        activity.getSharedPreferences("bmplayer", 0).edit().putString("token", "layout-test")
                .putString("unlocked_for", "layout-test").apply();
        PlayerApplication.pinPassed = true;
        Method home = MainActivity.class.getDeclaredMethod("showHome"); home.setAccessible(true);
        home.invoke(activity);
        controller.visible();
        View decor = activity.getWindow().getDecorView();
        decor.measure(View.MeasureSpec.makeMeasureSpec(1920, View.MeasureSpec.EXACTLY),
                View.MeasureSpec.makeMeasureSpec(1080, View.MeasureSpec.EXACTLY));
        decor.layout(0, 0, 1920, 1080);
        LinearLayout actual = findHomeRow(decor);
        assertTrue("Find actual bottom-button row", actual != null);
        assertFalse("Multiline labels must not shift neighbouring boxes by baseline", actual.isBaselineAligned());
        int top = actual.getChildAt(0).getTop(), bottom = actual.getChildAt(0).getBottom();
        for (int i = 0; i < actual.getChildCount(); i++) {
            View b = actual.getChildAt(i);
            assertEquals("Aligned top for button " + i, top, b.getTop());
            assertEquals("Aligned bottom for button " + i, bottom, b.getBottom());
            assertTrue("Same width for button " + i, Math.abs(actual.getChildAt(0).getWidth() - b.getWidth()) <= 1);
        }
        PlayerApplication.pinPassed = false;
        String out = System.getenv("BM_LAYOUT_SHOTS");
        if (out != null) {
            android.graphics.Bitmap bitmap = android.graphics.Bitmap.createBitmap(1920, 1080, android.graphics.Bitmap.Config.ARGB_8888);
            decor.draw(new android.graphics.Canvas(bitmap));
            try (java.io.FileOutputStream f = new java.io.FileOutputStream(out + "/home.png")) {
                bitmap.compress(android.graphics.Bitmap.CompressFormat.PNG, 100, f);
            }
        }
    }
    private LinearLayout findHomeRow(View view) {
        if (view instanceof LinearLayout) {
            LinearLayout row = (LinearLayout) view;
            for (int i = 0; i < row.getChildCount(); i++) {
                View child = row.getChildAt(i);
                if ("Continue watching".contentEquals(String.valueOf(child.getContentDescription()))) return row;
            }
        }
        if (view instanceof ViewGroup) for (int i = 0; i < ((ViewGroup) view).getChildCount(); i++) {
            LinearLayout row = findHomeRow(((ViewGroup) view).getChildAt(i));
            if (row != null) return row;
        }
        return null;
    }

    /** The refresh box carries its own updated date/time, and Strong's grown outline is not clipped. */
    @Test
    public void refreshTileCombinesUpdatedTimeAndDoesNotClipStrongOutline() throws Exception {
        MainActivity activity = Robolectric.buildActivity(MainActivity.class).get();
        java.lang.reflect.Field prefs = MainActivity.class.getDeclaredField("prefs");
        prefs.setAccessible(true);
        prefs.set(activity, activity.getSharedPreferences("bmplayer", 0));
        activity.getSharedPreferences("bmplayer", 0).edit().putLong("refreshed_live", 1700000000000L).apply();
        Method tile = MainActivity.class.getDeclaredMethod("tileWithRefresh", String.class, String.class, String.class);
        tile.setAccessible(true);
        LinearLayout box = (LinearLayout) tile.invoke(activity, "Live TV", "📺", "live");
        assertEquals("Refresh and its updated time are one box", 2, box.getChildCount());
        Button refresh = (Button) box.getChildAt(1);
        String label = refresh.getText().toString();
        assertTrue(label, label.startsWith("⟳  Refresh Live TV\nUpdated "));
        assertFalse("The tile box must not clip the Strong outline", box.getClipChildren());
        assertFalse("The tile box must not clip at its padding", box.getClipToPadding());
    }

    /** The header search pills must not sit flush against each other. */
    @Test
    public void searchPillsAreSpacedApart() throws Exception {
        MainActivity activity = Robolectric.buildActivity(MainActivity.class).get();
        Method headerPill = MainActivity.class.getDeclaredMethod("headerPill", String.class, View.OnClickListener.class);
        headerPill.setAccessible(true);
        Button pill = (Button) headerPill.invoke(activity, "\uD83D\uDD0D Search TV", (View.OnClickListener) v -> {});
        LinearLayout.LayoutParams lp = (LinearLayout.LayoutParams) pill.getLayoutParams();
        float density = activity.getResources().getDisplayMetrics().density;
        assertTrue("Gap before the pill", lp.leftMargin >= (int) (density * 8));
        assertTrue("Gap after the pill", lp.rightMargin >= (int) (density * 8));
    }

    /** The category list is a side panel: hidden off the left edge until it is opened. */
    @Test
    public void categoryPanelPopsOutFromTheSide() throws Exception {
        MainActivity activity = Robolectric.buildActivity(MainActivity.class).get();
        LinearLayout panel = new LinearLayout(activity);
        Method sideDrawer = MainActivity.class.getDeclaredMethod("sideDrawer", LinearLayout.class, LinearLayout.class);
        sideDrawer.setAccessible(true);
        sideDrawer.invoke(activity, new LinearLayout(activity), panel);
        Method panelOpen = MainActivity.class.getDeclaredMethod("panelOpen");
        panelOpen.setAccessible(true);
        assertFalse("Panel starts hidden", (Boolean) panelOpen.invoke(activity));
        assertTrue("Panel starts off the left edge", panel.getTranslationX() < 0);
        assertEquals("Panel is invisible until opened", View.INVISIBLE, panel.getVisibility());

        Method showPanel = MainActivity.class.getDeclaredMethod("showPanel");
        showPanel.setAccessible(true);
        showPanel.invoke(activity);
        shadowOf(Looper.getMainLooper()).idleFor(Duration.ofMillis(400));
        assertEquals("Panel shows when opened", View.VISIBLE, panel.getVisibility());
        assertTrue("Panel slides in flush with the edge", panel.getTranslationX() > -1f);
        assertTrue("Panel counts as open", (Boolean) panelOpen.invoke(activity));

        Method hidePanel = MainActivity.class.getDeclaredMethod("hidePanel");
        hidePanel.setAccessible(true);
        hidePanel.invoke(activity);
        shadowOf(Looper.getMainLooper()).idleFor(Duration.ofMillis(400));
        assertEquals("Panel slides back out of sight", View.INVISIBLE, panel.getVisibility());
        assertTrue("Panel sits off the left edge again", panel.getTranslationX() < 0);
        assertFalse("Panel closes again", (Boolean) panelOpen.invoke(activity));
    }
}
