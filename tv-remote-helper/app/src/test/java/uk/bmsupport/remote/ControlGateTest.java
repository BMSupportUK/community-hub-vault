package uk.bmsupport.remote;

import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;
import org.junit.Test;

public final class ControlGateTest {
    @Test
    public void freshInstallationCannotShowACode() {
        assertFalse(ControlGate.mayShowPairingCode(true, false));
    }

    @Test
    public void installedButDisabledControlCannotShowACode() {
        assertFalse(ControlGate.mayShowPairingCode(false, false));
    }

    @Test
    public void outdatedControlCannotShowACodeEvenIfPreviouslyEnabled() {
        assertFalse(ControlGate.mayShowPairingCode(true, true));
    }

    @Test
    public void verifiedCurrentControlCanShowACode() {
        assertTrue(ControlGate.mayShowPairingCode(false, true));
    }
}
