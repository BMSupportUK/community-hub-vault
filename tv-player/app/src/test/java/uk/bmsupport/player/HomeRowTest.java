package uk.bmsupport.player;

import android.os.Looper;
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
 * The home row must never clip a name: a long label may fold onto a second line, but every box
 * in the row keeps the same height so a two-line name never stands taller than its neighbours,
 * and "Recently watched" still gets a wider box than "Settings" instead of the same share.
 *
 * Robolectric ships no real font data, so measured glyph widths here are meaningless; this test
 * only asserts what the layout code itself decides - line allowance, shared height, and how the
 * row is shared out.
 */
@RunWith(RobolectricTestRunner.class)
@Config(sdk = 34, qualifiers = "w960dp-h540dp-xhdpi")
public class HomeRowTest {

    private static final String[] PLAIN = {
            "\uD83C\uDFC6 Sports guide", "⏰ Catch up", "\uD83D\uDCFB Radio", "\u2605 Favourites",
            "\u27F2 Recently watched", "\u2699 Settings"};
    private static final String[] WITH_MULTI = {
            "\uD83D\uDDA5 Multi-screen (3)", "\uD83C\uDFC6 Sports guide", "⏰ Catch up", "\uD83D\uDCFB Radio",
            "\u2605 Favourites", "\u27F2 Recently watched", "\u2699 Settings"};

    private LinearLayout buildRow(MainActivity activity, String[] labels, int widthDp, boolean newWay)
            throws Exception {
        Method button = MainActivity.class.getDeclaredMethod("button", String.class, View.OnClickListener.class);
        Method weight = MainActivity.class.getDeclaredMethod("weight", float.class, int.class);
        Method smallButton = MainActivity.class.getDeclaredMethod("smallButton", String.class, View.OnClickListener.class);
        Method smallWeight = MainActivity.class.getDeclaredMethod("smallWeight", String.class);
        for (Method m : new Method[]{button, weight, smallButton, smallWeight}) m.setAccessible(true);

        LinearLayout row = new LinearLayout(activity);
        row.setOrientation(LinearLayout.HORIZONTAL);
        for (String label : labels) {
            if (newWay) {
                Button b = (Button) smallButton.invoke(activity, label, (View.OnClickListener) v -> {});
                row.addView(b, (LinearLayout.LayoutParams) smallWeight.invoke(activity, label));
            } else {
                Button b = (Button) button.invoke(activity, label, (View.OnClickListener) v -> {});
                row.addView(b, (LinearLayout.LayoutParams) weight.invoke(activity, 1f, ViewGroup.LayoutParams.WRAP_CONTENT));
            }
        }
        int width = (int) (widthDp * activity.getResources().getDisplayMetrics().density);
        row.measure(View.MeasureSpec.makeMeasureSpec(width, View.MeasureSpec.EXACTLY),
                View.MeasureSpec.makeMeasureSpec(0, View.MeasureSpec.UNSPECIFIED));
        row.layout(0, 0, width, row.getMeasuredHeight());
        return row;
    }

    private int boxOf(LinearLayout row, String label) {
        for (int i = 0; i < row.getChildCount(); i++) {
            if (label.equals(((Button) row.getChildAt(i)).getText().toString())) return row.getChildAt(i).getWidth();
        }
        throw new AssertionError("no button for " + label);
    }

    /** A name that will not fit across is allowed to fold onto a second line instead of being cut off. */
    @Test
    public void everyHomeLabelMayFoldOntoTwoLines() throws Exception {
        MainActivity activity = Robolectric.buildActivity(MainActivity.class).get();
        LinearLayout row = buildRow(activity, PLAIN, 960, true);
        for (int i = 0; i < row.getChildCount(); i++) {
            Button b = (Button) row.getChildAt(i);
            assertFalse("Not forced onto a single line: " + b.getText(), b.isSingleLine());
            assertEquals("Two lines allowed for " + b.getText(), 2, b.getMaxLines());
        }
    }

    /** Every box in the row is the same height, whether its name takes one line or two. */
    @Test
    public void everyHomeBoxSharesOneHeight() throws Exception {
        MainActivity activity = Robolectric.buildActivity(MainActivity.class).get();
        LinearLayout row = buildRow(activity, PLAIN, 960, true);
        int shared = -1;
        for (int i = 0; i < row.getChildCount(); i++) {
            Button b = (Button) row.getChildAt(i);
            int h = ((LinearLayout.LayoutParams) b.getLayoutParams()).height;
            assertTrue("Box has a real height: " + b.getText(), h > 0);
            if (shared < 0) shared = h;
            assertEquals("Same height for " + b.getText(), shared, h);
        }
    }

    @Test
    public void homeRowStillFitsWithTheMultiScreenButton() throws Exception {
        MainActivity activity = Robolectric.buildActivity(MainActivity.class).get();
        LinearLayout row = buildRow(activity, WITH_MULTI, 960, true);
        assertEquals(WITH_MULTI.length, row.getChildCount());
        int shared = -1;
        for (int i = 0; i < row.getChildCount(); i++) {
            Button b = (Button) row.getChildAt(i);
            assertEquals("Two lines allowed for " + b.getText(), 2, b.getMaxLines());
            int h = ((LinearLayout.LayoutParams) b.getLayoutParams()).height;
            if (shared < 0) shared = h;
            assertEquals("Same height for " + b.getText(), shared, h);
        }
    }

    /** The long name must get more room than a short one, and more than equal weights gave it. */
    @Test
    public void longestLabelGetsTheWidestBox() throws Exception {
        MainActivity activity = Robolectric.buildActivity(MainActivity.class).get();
        LinearLayout row = buildRow(activity, PLAIN, 960, true);
        int widest = 0;
        for (int i = 0; i < row.getChildCount(); i++) {
            if (row.getChildAt(i).getWidth() > row.getChildAt(widest).getWidth()) widest = i;
        }
        assertEquals("\u27F2 Recently watched", PLAIN[widest]);

        LinearLayout equal = buildRow(activity, PLAIN, 960, false);
        String longLabel = "\u27F2 Recently watched";
        assertTrue("Long name gets more room than equal weights gave it",
                boxOf(row, longLabel) > boxOf(equal, longLabel));
        assertTrue("Short name keeps a smaller box",
                boxOf(row, longLabel) > boxOf(row, "\u2699 Settings"));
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
                if (child instanceof Button && "▶ Continue watching".contentEquals(((Button) child).getText())) return row;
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
