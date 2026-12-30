package uk.bmsupport.player;

import android.widget.ProgressBar;
import android.widget.TextView;
import java.util.Map;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.annotation.Config;
import org.robolectric.util.ReflectionHelpers;
import static org.junit.Assert.*;

/** The playlist pop-up must show each section moving, with how much has actually arrived. */
@RunWith(RobolectricTestRunner.class)
@Config(sdk = 34, application = PlayerApplication.class)
public class PlaylistCountsTest {

    private static MainActivity open(PlaylistBars.Row... rows) {
        MainActivity a = Robolectric.buildActivity(MainActivity.class).get();
        Map<String, PlaylistBars.Row> map = ReflectionHelpers.getField(a, "plRows");
        for (PlaylistBars.Row r : rows) map.put(r.kind, r);
        ReflectionHelpers.setField(a, "plTotal", rows.length * 2);
        ReflectionHelpers.setField(a, "plDone", 0);
        ReflectionHelpers.callInstanceMethod(a, "showPlaylistDialog");
        return a;
    }
    private static ProgressBar bar(MainActivity a, String kind) { Map<String, ProgressBar> m = ReflectionHelpers.getField(a, "plRowBars"); return m.get(kind); }
    private static String text(MainActivity a, String kind) { Map<String, TextView> m = ReflectionHelpers.getField(a, "plRowTexts"); return m.get(kind).getText().toString(); }

    @Test public void everySectionHasItsOwnBarAndWording() {
        PlaylistBars.Row live = new PlaylistBars.Row("live", "Live TV", "channels", 1200);
        live.state = PlaylistBars.DONE; live.total = 1204;
        PlaylistBars.Row film = new PlaylistBars.Row("film", "Movies", "films", 8000);
        film.state = PlaylistBars.DOWNLOADING; film.received = 4000; film.bytes = 2097152;
        PlaylistBars.Row series = new PlaylistBars.Row("series", "Series", "series", 900);
        MainActivity a = open(live, film, series);
        assertEquals("✓ 1,204 channels", text(a, "live"));
        assertEquals(1000, bar(a, "live").getProgress());
        assertEquals("4,000 films · 2.00 MB", text(a, "film"));
        assertTrue(bar(a, "film").getProgress() > 400 && bar(a, "film").getProgress() < 600);
        assertEquals("Waiting…", text(a, "series"));
        assertEquals(0, bar(a, "series").getProgress());
    }

    @Test public void theBarAndNumbersMoveBeforeASectionFinishes() {
        PlaylistBars.Row film = new PlaylistBars.Row("film", "Movies", "films", 100);
        film.state = PlaylistBars.DOWNLOADING; film.received = 12; film.bytes = 1024;
        MainActivity a = open(film);
        int before = bar(a, "film").getProgress();
        ProgressBar top = ReflectionHelpers.getField(a, "plBar");
        int topBefore = top.getProgress();
        film.received = 60; film.bytes = 4096;
        ReflectionHelpers.callInstanceMethod(a, "renderPlaylistProgress");
        assertTrue(bar(a, "film").getProgress() > before);
        assertTrue(top.getProgress() > topBefore);
        assertTrue(text(a, "film").startsWith("60 films"));
        assertNotNull(ReflectionHelpers.getField(a, "plPulse"));
        assertEquals(0, (int) ReflectionHelpers.getField(a, "plDone"));
    }

    @Test public void aFirstEverUpdateSweepsInsteadOfGuessing() {
        PlaylistBars.Row series = new PlaylistBars.Row("series", "Series", "series", 0);
        series.state = PlaylistBars.DOWNLOADING; series.received = 30; series.bytes = 9000;
        MainActivity a = open(series);
        assertTrue(bar(a, "series").isIndeterminate());
        series.state = PlaylistBars.DONE; series.total = 31;
        ReflectionHelpers.callInstanceMethod(a, "renderPlaylistProgress");
        assertFalse(bar(a, "series").isIndeterminate());
        assertEquals(1000, bar(a, "series").getProgress());
    }
}
