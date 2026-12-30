package uk.bmsupport.player;

import org.junit.Test;
import static org.junit.Assert.assertEquals;

@org.junit.runner.RunWith(org.robolectric.RobolectricTestRunner.class)
@org.robolectric.annotation.Config(sdk = 34)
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

    @Test public void twoGigabyteSticksCountAsSmall() {
        long gb = 1024L * 1024 * 1024;
        assertEquals(true, PictureMemory.small(gb));
        assertEquals(true, PictureMemory.small(3 * gb / 2));
        assertEquals(true, PictureMemory.small(2 * gb));
        assertEquals(false, PictureMemory.small(3 * gb));
        assertEquals(false, PictureMemory.small(0));
    }

    @Test public void openingFullScreenEmptiesThePictureStores() {
        android.util.LruCache<String, String> cache = PictureMemory.track(new android.util.LruCache<String, String>(10));
        cache.put("poster", "x"); cache.put("logo", "y");
        PictureMemory.release(PictureMemory.PLAYER_OPEN_KEEP);
        assertEquals(0, cache.size());
    }

    @Test public void smallSticksHoldLessVideoAhead() {
        long mb = 1024L * 1024;
        assertEquals(64 * mb, StreamRecovery.bufferBytes(256 * mb, false));
        assertEquals(51 * mb + (mb / 5), StreamRecovery.bufferBytes(256 * mb, true));
        assertEquals(64 * mb, StreamRecovery.bufferBytes(512 * mb, true));
        assertEquals(128 * mb, StreamRecovery.bufferBytes(512 * mb, false));
        assertEquals(32 * mb, StreamRecovery.bufferBytes(96 * mb, true));
    }
}
