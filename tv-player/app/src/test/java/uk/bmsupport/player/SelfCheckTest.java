package uk.bmsupport.player;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import org.json.JSONObject;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.RobolectricTestRunner;
import static org.junit.Assert.*;

@RunWith(RobolectricTestRunner.class)
@org.robolectric.annotation.Config(sdk = 34)
public class SelfCheckTest {
    private static final long NOW = 1_800_000_000_000L, DAY = 86_400_000L;
    private static List<SelfCheck.Row> good() {
        return new ArrayList<>(Arrays.asList(SelfCheck.internet(true), SelfCheck.website(true), SelfCheck.service(true, true, NOW + 90 * DAY, NOW),
                SelfCheck.speed(20, 60000), SelfCheck.vpn(true, false), SelfCheck.device(900, 4000, "7.20", "7.20", false)));
    }
    private static String verdict(int index, SelfCheck.Row row) { List<SelfCheck.Row> rows = good(); rows.set(index, row); return SelfCheck.verdict(rows); }

    @Test public void allGoodSaysSo() {
        assertTrue(SelfCheck.verdict(good()).startsWith("Everything looks fine."));
        for (SelfCheck.Row r : good()) assertEquals(SelfCheck.OK, r.status);
    }
    @Test public void noInternetIsNamedFirst() {
        List<SelfCheck.Row> rows = good();
        rows.set(0, SelfCheck.internet(false)); rows.set(1, SelfCheck.website(false)); rows.set(2, SelfCheck.service(false, false, 0, NOW));
        assertEquals("Your internet isn't connected. Check your Wi-Fi or cable, then try again.", SelfCheck.verdict(rows));
    }
    @Test public void serviceProblemsAreNotBlamedOnTheInternet() {
        assertTrue(verdict(2, SelfCheck.service(false, false, 0, NOW)).startsWith("The TV service isn't answering right now. This is not your internet"));
        assertTrue(verdict(2, SelfCheck.service(true, false, 0, NOW)).startsWith("Your service login wasn't accepted."));
        assertTrue(verdict(2, SelfCheck.service(true, true, NOW - DAY, NOW)).startsWith("Your subscription ended on "));
        assertEquals(SelfCheck.WARN, SelfCheck.service(true, true, NOW + 3 * DAY, NOW).status);
        assertEquals(SelfCheck.OK, SelfCheck.service(true, true, 0, NOW).status);
    }
    @Test public void slowInternetGivesAdvice() {
        assertEquals(SelfCheck.FAIL, SelfCheck.speed(30, 2000).status);
        assertEquals("Your internet is too slow for TV. Move the box closer to the router or use a cable.", verdict(3, SelfCheck.speed(30, 2000)));
        assertEquals(SelfCheck.WARN, SelfCheck.speed(30, 5000).status);
        assertEquals("Your internet is too slow for HD channels — move the box closer to the router or use a cable.", verdict(3, SelfCheck.speed(30, 5000)));
        assertEquals(SelfCheck.OK, SelfCheck.speed(30, 12000).status);
        assertEquals(SelfCheck.WARN, SelfCheck.speed(-1, -1).status);
    }
    @Test public void deviceWarnsOnLowSpaceOrAWaitingUpdate() {
        assertEquals(SelfCheck.WARN, SelfCheck.device(90, 4000, "7.20", "7.20", false).status);
        assertEquals(SelfCheck.WARN, SelfCheck.device(900, 50, "7.20", "7.20", false).status);
        assertTrue(verdict(5, SelfCheck.device(900, 4000, "7.19", "7.20", true)).contains("update is waiting"));
    }
    @Test public void reportCarriesOnlyFixedCheckNamesAndNotes() throws Exception {
        JSONObject o = SelfCheck.report(good(), "Fire TV Stick", "7.20");
        assertEquals("self_check", o.getString("action"));
        assertEquals(6, o.getJSONArray("checks").length());
        assertEquals("internet", o.getJSONArray("checks").getJSONObject(0).getString("id"));
        String all = o.toString();
        assertFalse(all.contains("http"));
        assertFalse(all.contains("password"));
        assertFalse(all.contains("username"));
    }
}
