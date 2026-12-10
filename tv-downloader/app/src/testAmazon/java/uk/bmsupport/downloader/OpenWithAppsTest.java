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

    @Test public void totalCommanderChoiceOpensItsOwnStoreListing() {
        assertEquals("amzn://apps/android?p=com.ghisler.android.TotalCommander",
                OpenWithApps.storeUrl(OpenWithApps.TOTAL_COMMANDER, false));
        assertEquals("https://www.amazon.co.uk/gp/mas/dl/android?p=com.ghisler.android.TotalCommander",
                OpenWithApps.storeUrl(OpenWithApps.TOTAL_COMMANDER, true));
    }

    @Test public void xploreChoiceOpensItsOwnStoreListing() {
        assertEquals("amzn://apps/android?p=com.lonelycatgames.Xplore",
                OpenWithApps.storeUrl(OpenWithApps.X_PLORE, false));
        assertEquals("https://www.amazon.co.uk/gp/mas/dl/android?p=com.lonelycatgames.Xplore",
                OpenWithApps.storeUrl(OpenWithApps.X_PLORE, true));
    }

    @Test(expected = IllegalArgumentException.class) public void unavailableLegacyManagerIsNotAStoreChoice() {
        OpenWithApps.storeUrl("com.mobisystems.fileman", false);
    }

    private static final String SHARED = "/storage/emulated/0/Download/BM File Manager";

    @Test public void totalCommanderOpensAtTheSavedFolderThroughItsDocumentedExtra() {
        java.util.List<OpenWithApps.FolderRequest> r = OpenWithApps.folderRequests(OpenWithApps.TOTAL_COMMANDER, SHARED, null);
        assertEquals(1, r.size());
        assertEquals("com.ghisler.android.TotalCommander.TotalCommander", r.get(0).activity);
        assertEquals("ghisler_fileName", r.get(0).extra);
        assertEquals(SHARED, r.get(0).data);
    }

    @Test public void xploreTriesFolderTypesInOrderWithoutFileAddresses() {
        java.util.List<OpenWithApps.FolderRequest> r = OpenWithApps.folderRequests(OpenWithApps.X_PLORE, SHARED, "content://docs/x");
        assertEquals(3, r.size());
        assertEquals("resource/folder", r.get(0).type);
        assertEquals("vnd.android.document/directory", r.get(1).type);
        assertEquals("content://docs/x", r.get(1).data);
        assertEquals("inode/directory", r.get(2).type);
        for (OpenWithApps.FolderRequest f : r) assertFalse(f.data.startsWith("file:"));
    }

    @Test public void legacyOrUnknownManagerGetsNoFolderRequest() {
        assertTrue(OpenWithApps.folderRequests("com.mobisystems.fileman", SHARED, null).isEmpty());
        assertTrue(OpenWithApps.folderRequests(OpenWithApps.TOTAL_COMMANDER, "", null).isEmpty());
    }

    @Test public void onlyTheSharedDownloadFolderIsOpenedInAnotherApp() {
        assertTrue(OpenWithApps.folderReachable(SHARED + "/app.apk", SHARED));
        assertFalse(OpenWithApps.folderReachable("/storage/emulated/0/Android/data/uk.bmsupport.downloader/files/Downloads/app.apk", SHARED));
        assertFalse(OpenWithApps.folderReachable(SHARED + " copy/app.apk", SHARED));
    }

    @Test public void documentIdCoversOnlyFoldersUnderMainStorage() {
        assertEquals("primary:Download/BM File Manager", OpenWithApps.documentId("/storage/emulated/0", SHARED));
        assertNull(OpenWithApps.documentId("/storage/emulated/0", "/storage/1234-ABCD/Download"));
        assertNull(OpenWithApps.documentId("/storage/emulated/0", "/storage/emulated/0/"));
    }

    @Test public void onlyTheTwoOfferedManagersTriggerTheReturn() {
        assertTrue(OpenWithApps.returnsAfterInstall(OpenWithApps.TOTAL_COMMANDER));
        assertTrue(OpenWithApps.returnsAfterInstall(OpenWithApps.X_PLORE));
        assertFalse(OpenWithApps.returnsAfterInstall("com.mobisystems.fileman"));
        assertFalse(OpenWithApps.returnsAfterInstall("com.example.other"));
    }
}
