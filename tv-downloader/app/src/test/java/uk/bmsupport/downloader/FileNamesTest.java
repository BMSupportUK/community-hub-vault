package uk.bmsupport.downloader;

import static org.junit.Assert.*;
import org.junit.Test;

public class FileNamesTest {
    @Test public void apkDetectionIsCaseInsensitive() {
        assertTrue(FileNames.isApp("BM Player.APK"));
        assertFalse(FileNames.isApp("notes.txt"));
        assertFalse(FileNames.isApp(null));
    }

    @Test public void ordinaryUploadNameIsKept() {
        assertEquals("Family photo.jpg", FileNames.safeUploadName("Family photo.jpg"));
    }

    @Test public void uploadCannotEscapeMyDownloads() {
        assertNull(FileNames.safeUploadName("../secret.apk"));
        assertNull(FileNames.safeUploadName("folder/app.apk"));
        assertNull(FileNames.safeUploadName("folder\\app.apk"));
    }

    @Test public void hiddenAndInvalidNamesAreRejected() {
        assertNull(FileNames.safeUploadName(".wifi-upload.part"));
        assertNull(FileNames.safeUploadName(".."));
        assertNull(FileNames.safeUploadName(""));
        assertNull(FileNames.safeUploadName(null));
        assertNull(FileNames.safeUploadName("bad\u0000name.apk"));
    }

    @Test public void longNameKeepsItsExtension() {
        String name = new String(new char[150]).replace('\0', 'a') + ".apk";
        String safe = FileNames.safeUploadName(name);
        assertNotNull(safe);
        assertEquals(120, safe.length());
        assertTrue(safe.endsWith(".apk"));
    }
}
