package uk.bmsupport.player;

import org.junit.Test;
import static org.junit.Assert.*;

public class SofaSettingsTest {
    @Test public void standardTextSizeLeavesTheAppAsItWas() {
        assertEquals(1f, TextScale.factor("standard", false), 0f);
        assertEquals(1f, TextScale.factor(null, false), 0f);
        assertEquals(1f, TextScale.factor("nonsense", true), 0f);
        assertEquals("Standard", TextScale.label("anything"));
    }
    @Test public void largeAndExtraLargeGrowTheText() {
        assertEquals(1.15f, TextScale.factor("large", false), 0.001f);
        assertEquals(1.3f, TextScale.factor("xlarge", false), 0.001f);
        assertEquals("Extra large", TextScale.label("xlarge"));
        assertEquals(2, TextScale.index("xlarge"));
    }
    @Test public void phonesStopAtLargeSoNothingRunsOffTheScreen() {
        assertEquals(1.15f, TextScale.factor("large", true), 0.001f);
        assertEquals(1.15f, TextScale.factor("xlarge", true), 0.001f);
    }
    @Test public void strongHighlightIsThickerAndBright() {
        assertEquals(3, FocusStyle.ring(3, false));
        assertEquals(6, FocusStyle.ring(3, true));
        assertEquals(0xFFE11D48, FocusStyle.colour(0xFFE11D48, false));
        assertEquals(0xFFFFFFFF, FocusStyle.colour(0xFFE11D48, true));
    }
}
