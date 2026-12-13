package uk.bmsupport.player;

import org.junit.Test;
import static org.junit.Assert.assertEquals;

public class PictureMemoryTest {
    @Test public void ordinaryRunningKeepsEveryPicture() {
        assertEquals(100, PictureMemory.keepPercent(0));
        assertEquals(100, PictureMemory.keepPercent(5));
    }

    @Test public void lowMemoryWarningHalvesThePictures() {
        assertEquals(50, PictureMemory.keepPercent(PictureMemory.RUNNING_LOW));
        assertEquals(50, PictureMemory.keepPercent(PictureMemory.UI_HIDDEN));
    }

    @Test public void criticalOrBackgroundWarningsDropEveryPicture() {
        assertEquals(0, PictureMemory.keepPercent(PictureMemory.RUNNING_CRITICAL));
        assertEquals(0, PictureMemory.keepPercent(PictureMemory.BACKGROUND));
        assertEquals(0, PictureMemory.keepPercent(80));
    }

    @Test public void playlistsGoOnlyWhenCriticalOrAboutToBeClosed() {
        assertEquals(true, PictureMemory.dropLists(PictureMemory.RUNNING_CRITICAL));
        assertEquals(true, PictureMemory.dropLists(PictureMemory.COMPLETE));
        assertEquals(false, PictureMemory.dropLists(PictureMemory.RUNNING_LOW));
        assertEquals(false, PictureMemory.dropLists(PictureMemory.UI_HIDDEN));
        assertEquals(false, PictureMemory.dropLists(PictureMemory.BACKGROUND));
    }

    @Test public void smallBoxesGetHalfSizeCaches() {
        assertEquals(12 * 1024 * 1024, PictureMemory.budget(24 * 1024 * 1024, true));
        assertEquals(24 * 1024 * 1024, PictureMemory.budget(24 * 1024 * 1024, false));
    }
}
