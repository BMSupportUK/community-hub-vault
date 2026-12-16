package uk.bmsupport.player;

import org.junit.Test;
import static org.junit.Assert.*;

public class InstallPinTest {
    @Test public void freshInstallOrReinstallIsAskedBeforeLinking() {
        assertTrue(InstallPin.needed(false, false));
    }
    @Test public void acceptedPinIsNotAskedAgain() {
        assertFalse(InstallPin.needed(true, false));
    }
    @Test public void updateOverALinkedPlayerIsNeverAskedAndIsMarked() {
        assertFalse(InstallPin.needed(false, true));
        assertTrue(InstallPin.shouldMark(false, true));
        assertFalse(InstallPin.shouldMark(true, true));
        assertFalse(InstallPin.shouldMark(false, false));
    }
    @Test public void pinIsExactlySixDigits() {
        assertEquals("123456", InstallPin.clean("123 456"));
        assertEquals("123456", InstallPin.clean("123-456"));
        assertNull(InstallPin.clean("12345"));
        assertNull(InstallPin.clean("1234567"));
        assertNull(InstallPin.clean("12a456"));
        assertNull(InstallPin.clean(null));
    }
    @Test public void onlyTheWebsiteOkMarkerOpensTheApp() {
        assertEquals("ok", InstallPin.outcome("BM-PIN-OK\n"));
        assertEquals("wrong", InstallPin.outcome("BM-PIN-NO"));
        assertEquals("wait", InstallPin.outcome("BM-PIN-WAIT"));
        assertEquals("offline", InstallPin.outcome("<html>BM-PIN-OK</html>"));
        assertEquals("offline", InstallPin.outcome(""));
        assertEquals("offline", InstallPin.outcome(null));
    }
}
