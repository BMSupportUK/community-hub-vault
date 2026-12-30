package uk.bmsupport.player;

import org.junit.Test;
import static org.junit.Assert.*;

public class PlaybackProblemTest {
    @Test public void noInternetIsNamedBeforeAnythingElse() {
        assertEquals(PlaybackProblem.OFFLINE, PlaybackProblem.classify(true, 403, true));
        assertEquals("Your internet isn't connected. Check your Wi-Fi or cable.", PlaybackProblem.message(PlaybackProblem.OFFLINE, "live"));
    }

    @Test public void refusedLoginIsNotBlamedOnTheChannel() {
        assertEquals(PlaybackProblem.LOGIN, PlaybackProblem.classify(false, 401, false));
        assertEquals(PlaybackProblem.LOGIN, PlaybackProblem.classify(false, 403, false));
        assertEquals("Your service login wasn't accepted. It may have expired or be in use on too many devices.", PlaybackProblem.message(PlaybackProblem.LOGIN, "film"));
    }

    @Test public void missingOrBrokenItemSaysWhichKindIsDown() {
        assertEquals(PlaybackProblem.ITEM_DOWN, PlaybackProblem.classify(false, 404, false));
        assertEquals(PlaybackProblem.ITEM_DOWN, PlaybackProblem.classify(false, 502, false));
        assertEquals("This channel isn't working right now. Try another, or report it.", PlaybackProblem.message(PlaybackProblem.ITEM_DOWN, "live"));
        assertEquals("This film isn't working right now. Try another, or report it.", PlaybackProblem.message(PlaybackProblem.ITEM_DOWN, "film"));
        assertEquals("This episode isn't working right now. Try another, or report it.", PlaybackProblem.message(PlaybackProblem.ITEM_DOWN, "episode"));
    }

    @Test public void providerNotAnsweringIsItsOwnMessage() {
        assertEquals(PlaybackProblem.SERVICE_DOWN, PlaybackProblem.classify(false, -1, true));
        assertEquals("The TV service isn't answering right now. Please try again in a few minutes.", PlaybackProblem.message(PlaybackProblem.SERVICE_DOWN, "live"));
    }

    @Test public void anythingElseKeepsTheGeneralMessage() {
        assertEquals(PlaybackProblem.GENERAL, PlaybackProblem.classify(false, 200, false));
        assertEquals(PlaybackProblem.GENERAL, PlaybackProblem.classify(false, -1, false));
        assertEquals(SafeError.PLAYBACK, PlaybackProblem.message(PlaybackProblem.GENERAL, "live"));
    }

    @Test public void noMessageEverCarriesAnAddressOrLogin() {
        for (int cause = 0; cause <= 4; cause++)
            for (String kind : new String[]{"live", "film", "episode", "catchup"})
                assertFalse(SafeError.leaks(PlaybackProblem.message(cause, kind)));
        assertFalse(SafeError.leaks(PlaybackProblem.updateFailed(true)));
        assertFalse(SafeError.leaks(PlaybackProblem.updateFailed(false)));
    }

    @Test public void errorCausesAreReadThroughTheirWrappers() {
        Throwable timeout = new RuntimeException("x", new java.io.IOException("http://1.2.3.4:8080/live/u/p/1.ts", new java.net.SocketTimeoutException()));
        assertTrue(PlaybackProblem.unreachable(timeout));
        assertFalse(PlaybackProblem.unreachable(new RuntimeException("decoder")));
        assertEquals(-1, PlaybackProblem.httpStatus(timeout));
    }

    @Test public void playlistUpdateSaysWhenThereIsNoInternet() {
        assertEquals("Couldn't update. Try again.", PlaybackProblem.updateFailed(true));
        assertEquals("No internet. Check your Wi-Fi or cable.", PlaybackProblem.updateFailed(false));
    }
}
