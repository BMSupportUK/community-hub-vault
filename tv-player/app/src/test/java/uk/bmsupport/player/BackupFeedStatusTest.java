package uk.bmsupport.player;

import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;
import org.junit.Test;

public final class BackupFeedStatusTest {
    @Test public void silentStallShowsNoticeWithoutBufferingEvent() {
        BackupFeedStatus status = new BackupFeedStatus();
        status.reset(0); status.playing(0); status.progress(1000, 1000);
        assertFalse(status.stalled(true, true, 4999));
        assertTrue(status.stalled(true, true, 5000));
        status.progress(2000, 5100);
        assertFalse(status.stalled(true, true, 5100));
    }
    @Test public void bufferingWhilePictureProgressesNeverShowsAStall() {
        BackupFeedStatus status = new BackupFeedStatus();
        status.reset(0); status.playing(0); status.buffering(25);
        status.progress(1000, 1000); status.progress(2000, 2000);
        assertFalse(status.stalled(true, true, 2500));
    }

    @Test public void completedBufferClearsWithoutAnotherPlayingEvent() {
        BackupFeedStatus status = new BackupFeedStatus();
        status.reset(0); status.playing(0); status.buffering(20);
        assertTrue(status.stalled(true, true, 2000));
        status.buffering(100);
        assertFalse(status.stalled(true, true, 3000));
    }

    @Test public void resumedProgressClearsTheStallImmediately() {
        BackupFeedStatus status = new BackupFeedStatus();
        status.reset(0); status.playing(0); status.buffering(20);
        assertTrue(status.stalled(true, true, 2000));
        status.progress(1000, 2050);
        assertTrue(status.progress(3000, 2100));
        assertFalse(status.stalled(true, true, 2100));
    }

    @Test public void decodedPicturesClearBufferingWhenTheLiveClockDoesNotMove() {
        BackupFeedStatus status = new BackupFeedStatus();
        status.reset(0); status.playing(0); status.buffering(20);
        status.progress(0, 1000);
        status.rendered(20, 0, 2000);
        assertTrue(status.stalled(true, true, 3000));
        assertTrue(status.rendered(40, 0, 3100));
        assertFalse(status.stalled(true, true, 3100));
    }

    @Test public void decodedSoundClearsBufferingForAudioOnlyStreams() {
        BackupFeedStatus status = new BackupFeedStatus();
        status.reset(0); status.playing(0); status.buffering(20);
        status.rendered(0, 10, 1000);
        assertTrue(status.stalled(true, true, 3000));
        assertTrue(status.rendered(0, 20, 3100));
        assertFalse(status.stalled(true, true, 3100));
    }

    @Test public void startupPauseAndReopenNeverInheritAStall() {
        BackupFeedStatus status = new BackupFeedStatus();
        status.reset(0); status.buffering(10);
        assertFalse(status.stalled(false, true, 4000));
        assertFalse(status.stalled(true, false, 4000));
        status.reset(4000);
        assertFalse(status.stalled(true, true, 6000));
    }
}