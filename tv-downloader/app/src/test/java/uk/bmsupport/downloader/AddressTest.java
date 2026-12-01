package uk.bmsupport.downloader;

import static org.junit.Assert.*;
import org.junit.Test;

public class AddressTest {
    @Test public void typedSiteBecomesHttps() { assertEquals("https://bmsupport.uk/download", Address.resolve("bmsupport.uk/download")); }
    @Test public void fullUrlKept() { assertEquals("http://1.2.3.4:8080/a.apk", Address.resolve("http://1.2.3.4:8080/a.apk")); }
    @Test public void ipAddressBecomesHttps() { assertEquals("https://10.0.0.5/x", Address.resolve("10.0.0.5/x")); }
    @Test public void wordsAreNotSearched() { assertNull(Address.resolve("fire tv tips")); assertNull(Address.resolve("hello")); }
    @Test public void webPagesRefused() { assertTrue(Address.isWebPage("text/html; charset=utf-8")); assertFalse(Address.isWebPage("application/vnd.android.package-archive")); assertFalse(Address.isWebPage(null)); }
    @Test public void emptyIsNothing() { assertNull(Address.resolve("  ")); }
    @Test public void apkLinkIsFile() { assertTrue(Address.isFileLink("https://x.com/app.apk?v=2")); assertFalse(Address.isFileLink("https://x.com/page")); }
    @Test public void nameFromDisposition() { assertEquals("BM Player.apk", Address.fileName("https://x.com/dl", "attachment; filename=\"BM Player.apk\"", null)); }
    @Test public void nameFromUrlAndMime() { assertEquals("get.apk", Address.fileName("https://x.com/get?id=1", null, "application/vnd.android.package-archive")); }
    @Test public void unsafeNameCleaned() { assertEquals("download", Address.fileName("https://x.com/", null, null)); assertFalse(Address.fileName("https://x.com/a%2F..%2Fb.apk", null, null).contains("/")); }
}
