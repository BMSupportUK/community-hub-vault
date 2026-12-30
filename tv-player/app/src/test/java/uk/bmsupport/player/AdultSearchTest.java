package uk.bmsupport.player;

import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;
import org.junit.Test;

public class AdultSearchTest {
    @Test public void adultCategoriesStayOutOfSearchWithNoPin() {
        assertFalse(AdultSearch.shown(false, false));
        assertFalse(AdultSearch.shown(false, true));
    }
    @Test public void adultCategoriesStayOutOfSearchWhileLocked() { assertFalse(AdultSearch.shown(true, false)); }
    @Test public void adultCategoriesAppearOnlyAfterThePinIsEntered() { assertTrue(AdultSearch.shown(true, true)); }
}
