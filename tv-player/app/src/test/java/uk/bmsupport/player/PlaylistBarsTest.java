package uk.bmsupport.player;

import java.util.Arrays;
import org.junit.Test;
import static org.junit.Assert.*;

/** Each section's bar must move with what has arrived and never claim to be finished early. */
public class PlaylistBarsTest {
    private static PlaylistBars.Row row(int state, int received, int previous) {
        PlaylistBars.Row r = new PlaylistBars.Row("film", "Movies", "films", previous);
        r.state = state; r.received = received; r.bytes = received * 1000L;
        return r;
    }

    @Test public void fillsAgainstLastTimesCount() {
        double quarter = PlaylistBars.fraction(row(PlaylistBars.DOWNLOADING, 2500, 10000));
        double half = PlaylistBars.fraction(row(PlaylistBars.DOWNLOADING, 5000, 10000));
        assertTrue(quarter > PlaylistBars.START && half > quarter);
        assertEquals(0.5, half, 0.01);
        assertFalse(PlaylistBars.indeterminate(row(PlaylistBars.DOWNLOADING, 5000, 10000)));
    }

    @Test public void neverReachesFullBeforeTheSectionFinishes() {
        assertEquals(PlaylistBars.CAP, PlaylistBars.fraction(row(PlaylistBars.DOWNLOADING, 10000, 10000)), 0.0001);
        assertEquals(PlaylistBars.CAP, PlaylistBars.fraction(row(PlaylistBars.DOWNLOADING, 50000, 10000)), 0.0001);
        assertEquals(1, PlaylistBars.fraction(row(PlaylistBars.DONE, 50000, 10000)), 0);
    }

    @Test public void sweepsWhenThereIsNoEarlierCount() {
        assertTrue(PlaylistBars.indeterminate(row(PlaylistBars.DOWNLOADING, 300, 0)));
        assertFalse(PlaylistBars.indeterminate(row(PlaylistBars.WAITING, 0, 0)));
        assertFalse(PlaylistBars.indeterminate(row(PlaylistBars.DONE, 300, 0)));
    }

    @Test public void waitingAndFailedBarsAreEmpty() {
        assertEquals(0, PlaylistBars.fraction(row(PlaylistBars.WAITING, 0, 500)), 0);
        assertEquals(0, PlaylistBars.fraction(row(PlaylistBars.FAILED, 400, 500)), 0);
    }

    @Test public void wordingFollowsTheState() {
        assertEquals("Waiting…", PlaylistBars.text(row(PlaylistBars.WAITING, 0, 0)));
        assertEquals("Starting…", PlaylistBars.text(row(PlaylistBars.DOWNLOADING, 0, 0)));
        PlaylistBars.Row r = row(PlaylistBars.DOWNLOADING, 8214, 9000); r.bytes = 32715571L;
        assertEquals("8,214 films · 31.20 MB", PlaylistBars.text(r));
        assertEquals("Preparing…", PlaylistBars.text(row(PlaylistBars.PREPARING, 1, 1)));
        r.state = PlaylistBars.DONE; r.total = 12480;
        assertEquals("✓ 12,480 films", PlaylistBars.text(r));
        assertEquals("Couldn't update", PlaylistBars.text(row(PlaylistBars.FAILED, 0, 0)));
    }

    @Test public void overallBarIsTheAverageAndOnlyFullWhenEverySectionIsDealtWith() {
        PlaylistBars.Row done = row(PlaylistBars.DONE, 10, 10), half = row(PlaylistBars.DOWNLOADING, 5000, 10000), wait = row(PlaylistBars.WAITING, 0, 10);
        assertEquals((1 + 0.5 + 0) / 3, PlaylistBars.overall(Arrays.asList(done, half, wait)), 0.01);
        assertTrue(PlaylistBars.overall(Arrays.asList(done, row(PlaylistBars.PREPARING, 1, 1))) < 1);
        assertEquals(1, PlaylistBars.overall(Arrays.asList(done, row(PlaylistBars.FAILED, 0, 0))), 0);
    }
}
