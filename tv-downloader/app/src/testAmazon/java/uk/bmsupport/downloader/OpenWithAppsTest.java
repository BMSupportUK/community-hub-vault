package uk.bmsupport.downloader;

import static org.junit.Assert.*;
import java.util.Arrays;
import org.junit.Test;

public class OpenWithAppsTest {
    @Test public void installedTotalCommanderDoesNotFallBackToFileCommanderStore() {
        assertEquals("com.ghisler.android.TotalCommander",
                OpenWithApps.installedManager(pkg -> pkg.equals("com.ghisler.android.TotalCommander")));
    }

    @Test public void installedXploreDoesNotFallBackToFileCommanderStore() {
        assertEquals("com.lonelycatgames.Xplore",
                OpenWithApps.installedManager(pkg -> pkg.equals("com.lonelycatgames.Xplore")));
    }

    @Test public void totalCommanderTakesPriorityOverLegacyFileCommander() {
        assertEquals("com.ghisler.android.TotalCommander", OpenWithApps.installedManager(
                pkg -> Arrays.asList("com.mobisystems.fileman", "com.ghisler.android.TotalCommander").contains(pkg)));
    }

    @Test public void noInstalledManagerReturnsNoLaunchTarget() {
        assertNull(OpenWithApps.installedManager(pkg -> false));
    }
}