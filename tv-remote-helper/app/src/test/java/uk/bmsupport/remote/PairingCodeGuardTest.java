package uk.bmsupport.remote;

import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;
import org.junit.Test;

public final class PairingCodeGuardTest {
    @Test
    public void resumesDoNotStartAnotherCodeRequest() {
        PairingCodeGuard guard = new PairingCodeGuard();
        assertTrue(guard.shouldStart());
        guard.begin();
        assertFalse(guard.shouldStart());
        assertFalse(guard.shouldStart());
    }

    @Test
    public void onlyTheNewestExplicitRequestCanAcceptAReply() {
        PairingCodeGuard guard = new PairingCodeGuard();
        int first = guard.begin();
        assertTrue(guard.isCurrent(first));
        int replacement = guard.begin();
        assertFalse(guard.isCurrent(first));
        assertTrue(guard.isCurrent(replacement));
    }
}
