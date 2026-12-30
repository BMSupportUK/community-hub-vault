package uk.bmsupport.player;

import org.junit.Test;
import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

public class ExitReportTest {
    @Test public void backgroundMemoryReclaimIsNotACrash() {
        assertTrue(ExitReport.skip(ExitReport.LOW_MEMORY, 0, 400));
        assertTrue(ExitReport.skip(ExitReport.SIGNALED, 9, 400));
        assertTrue(ExitReport.skip(ExitReport.LOW_MEMORY, 0, 230));
    }

    @Test public void closuresWhileOnScreenAreAlwaysReported() {
        assertFalse(ExitReport.skip(ExitReport.LOW_MEMORY, 0, 100));
        assertFalse(ExitReport.skip(ExitReport.LOW_MEMORY, 0, 200));
        assertFalse(ExitReport.skip(ExitReport.SIGNALED, 9, 100));
    }

    @Test public void unknownScreenStateIsReported() {
        assertFalse(ExitReport.skip(ExitReport.LOW_MEMORY, 0, 0));
    }

    @Test public void otherBackgroundFaultsAreStillReported() {
        assertFalse(ExitReport.skip(6, 0, 400)); // ANR
        assertFalse(ExitReport.skip(5, 0, 400)); // native crash
        assertFalse(ExitReport.skip(ExitReport.SIGNALED, 11, 400));
    }

    @Test public void saysWhatWasPlaying() {
        assertEquals("Nothing playing", ExitReport.playing(0, "live", "Sky Sports Racing", "BM Player", false));
        assertEquals("Playing: live - Sky Sports Racing (BM Player)", ExitReport.playing(5, "live", " Sky Sports Racing ", "BM Player", false));
        assertEquals("Playing: preview of live - unknown (BM Player)", ExitReport.playing(5, null, "", null, true));
    }

    @Test public void onlyARecentMemoryWarningIsQuoted() {
        assertEquals("Last memory warning: critical, 85 MB free, 12s before", ExitReport.warning(15, 85L * 1024 * 1024, 12000));
        assertEquals("Last memory warning: low, 120 MB free, 0s before", ExitReport.warning(10, 120L * 1024 * 1024, 0));
        assertEquals("No memory warning from Android beforehand", ExitReport.warning(15, 1, ExitReport.WARNING_WINDOW_MS + 1));
        assertEquals("No memory warning from Android beforehand", ExitReport.warning(0, 1, 5));
        assertEquals("No memory warning from Android beforehand", ExitReport.warning(15, 1, -5));
    }

    @Test public void detailsReadAsOneLine() {
        assertEquals("BM Player was on screen. Nothing playing. Device memory 1.5 GB. No memory warning from Android beforehand.",
                ExitReport.details(100, 1536L * 1024 * 1024, "Nothing playing", "No memory warning from Android beforehand"));
        assertEquals("Screen state unknown. Nothing playing. Device memory unknown. x.", ExitReport.details(0, 0, "Nothing playing", "x"));
    }

    @Test public void memorySplitNamesWhereTheMemoryWent() {
        assertEquals(" Memory split 30s before (while playing): app data 90 MB, video and sound 60 MB, pictures 40 MB.",
                ExitReport.split(90 * 1024, 60 * 1024, 40 * 1024, 30000, "while playing"));
        assertEquals("", ExitReport.split(0, 0, 0, 30000, "while playing"));
        assertEquals("", ExitReport.split(90 * 1024, 60 * 1024, 40 * 1024, ExitReport.WARNING_WINDOW_MS + 1, "memory warning"));
    }
}
