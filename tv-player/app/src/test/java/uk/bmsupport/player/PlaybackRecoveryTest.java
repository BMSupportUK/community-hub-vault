package uk.bmsupport.player;

import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.Test;
import java.util.Arrays;
import static org.junit.Assert.*;

@org.junit.runner.RunWith(org.robolectric.RobolectricTestRunner.class)
@org.robolectric.annotation.Config(sdk = 34)
public class PlaybackRecoveryTest {
    @Test public void offlineWaitsWithoutSpendingATry() {
        OfflineHold hold = new OfflineHold();
        LiveReconnect tries = new LiveReconnect();
        int spent = 0;
        // Ten drops reported while the box has no network: the player waits each time.
        for (int i = 0; i < 10; i++) { if (!hold.hold(false)) { tries.failed(i * 1000L); spent++; } }
        assertEquals(0, spent);
        assertFalse(tries.active());
        assertTrue(hold.waiting());
    }

    @Test public void theWaitIsSetUpOnceAndResumedOnce() {
        OfflineHold hold = new OfflineHold();
        assertTrue(hold.hold(false)); assertTrue(hold.began());
        assertTrue(hold.hold(false)); assertFalse(hold.began());
        assertTrue(hold.resume());
        assertFalse(hold.resume());
    }

    @Test public void aConnectedBoxRetriesAsNormal() {
        OfflineHold hold = new OfflineHold();
        assertFalse(hold.hold(true));
        hold.hold(false);
        assertFalse(hold.hold(true));
        assertFalse(hold.resume());
    }

    @Test public void tryAgainStartsAFreshReconnectWindow() {
        LiveReconnect r = new LiveReconnect();
        assertEquals(1000, r.failed(0));
        assertEquals(-1, r.failed(LiveReconnect.WINDOW_MS));
        r.reset();
        assertEquals(1000, r.failed(LiveReconnect.WINDOW_MS + 5));
        assertFalse(r.wantsBackup(LiveReconnect.WINDOW_MS + 5));
    }

    @Test public void failedPanelButtonsPerKind() {
        assertEquals(Arrays.asList("retry", "swap", "report", "check", "close"), PlaybackFailedPanel.actions("live", true, true));
        assertEquals(Arrays.asList("retry", "report", "check", "close"), PlaybackFailedPanel.actions("live", false, true));
        assertEquals(Arrays.asList("retry", "report", "check", "close"), PlaybackFailedPanel.actions("film", true, true));
        assertEquals(Arrays.asList("retry", "report", "check", "close"), PlaybackFailedPanel.actions("episode", false, true));
        assertEquals(Arrays.asList("retry", "check", "close"), PlaybackFailedPanel.actions("catchup", true, PlayerControls.canReport("catchup")));
        assertEquals("↻ Try again", PlaybackFailedPanel.label("retry"));
        assertEquals("📶 Check my connection", PlaybackFailedPanel.label("check"));
    }

    private static JSONArray recent() throws Exception {
        return new JSONArray().put(new JSONObject().put("kind", "live").put("name", "BBC One HD"))
                .put(new JSONObject().put("kind", "film").put("name", "Paddington"));
    }

    @Test public void carryOnOffersWhatWasPlaying() throws Exception {
        assertEquals(1, CarryOn.pick(recent(), 5, false, "film", "Paddington"));
        assertEquals(0, CarryOn.pick(recent(), 5, false, "live", "BBC One HD"));
    }

    @Test public void carryOnNeverOffersAdultItemsBecauseRecentlyWatchedNeverHoldsThem() throws Exception {
        // Adult channels and adult media are never saved to Recently watched, so they cannot be found.
        assertEquals(-1, CarryOn.pick(recent(), 5, false, "live", "XXX Channel"));
        assertEquals(-1, CarryOn.pick(recent(), 5, false, "film", "BBC One HD"));
    }

    @Test public void carryOnSkipsPreviewsCatchUpAndNothingPlaying() throws Exception {
        assertEquals(-1, CarryOn.pick(recent(), 0, false, "film", "Paddington"));
        assertEquals(-1, CarryOn.pick(recent(), 5, true, "live", "BBC One HD"));
        assertEquals(-1, CarryOn.pick(recent().put(new JSONObject().put("kind", "catchup").put("name", "News")), 5, false, "catchup", "News"));
        assertEquals(-1, CarryOn.pick(null, 5, false, "film", "Paddington"));
    }
}
