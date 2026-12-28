package uk.bmsupport.player;

import android.view.View;
import android.widget.TextView;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.annotation.Config;
import org.robolectric.util.ReflectionHelpers;
import static org.junit.Assert.*;

/** The playlist pop-up must show how much has actually arrived, not just a bar. */
@RunWith(RobolectricTestRunner.class)
@Config(sdk = 34, application = PlayerApplication.class)
public class PlaylistCountsTest {

    private static MainActivity open() {
        return Robolectric.buildActivity(MainActivity.class).get();
    }

    @Test public void finishedSectionsShowTheirNumbersUnderThePercentage() {
        MainActivity a = open();
        ReflectionHelpers.setField(a, "plTotal", 6);
        ReflectionHelpers.setField(a, "plDone", 2);
        ReflectionHelpers.setField(a, "plMsg", "Downloading Films…");
        ReflectionHelpers.setField(a, "plCounts", "1,204 channels");
        ReflectionHelpers.callInstanceMethod(a, "showPlaylistDialog");
        ReflectionHelpers.callInstanceMethod(a, "renderPlaylistProgress");
        TextView counts = ReflectionHelpers.getField(a, "plCountsText");
        assertEquals("1,204 channels", counts.getText().toString());
        assertEquals(View.VISIBLE, counts.getVisibility());
    }

    @Test public void receivedNumbersChangeBeforeASectionFinishes() {
        MainActivity a = open();
        ReflectionHelpers.setField(a, "plTotal", 6);
        ReflectionHelpers.setField(a, "plDone", 0);
        ReflectionHelpers.setField(a, "plReceiving", PlaylistDownload.detail(12, 1024, "films"));
        ReflectionHelpers.callInstanceMethod(a, "showPlaylistDialog");
        TextView counts = ReflectionHelpers.getField(a, "plCountsText");
        assertTrue(counts.getText().toString().startsWith("12 films received"));
        ReflectionHelpers.setField(a, "plReceiving", PlaylistDownload.detail(25, 4096, "films"));
        ReflectionHelpers.callInstanceMethod(a, "renderPlaylistProgress");
        assertTrue(counts.getText().toString().startsWith("25 films received"));
        assertEquals(View.VISIBLE, counts.getVisibility());
        assertEquals(0, (int) ReflectionHelpers.getField(a, "plDone"));
    }

    @Test public void theNumbersLineHidesUntilDataArrives() {
        MainActivity a = open();
        ReflectionHelpers.setField(a, "plTotal", 6);
        ReflectionHelpers.setField(a, "plDone", 0);
        ReflectionHelpers.setField(a, "plMsg", "Getting ready…");
        ReflectionHelpers.callInstanceMethod(a, "showPlaylistDialog");
        ReflectionHelpers.callInstanceMethod(a, "renderPlaylistProgress");
        TextView counts = ReflectionHelpers.getField(a, "plCountsText");
        assertEquals(View.GONE, counts.getVisibility());
    }
}
