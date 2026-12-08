package uk.bmsupport.downloader;

import org.junit.Test;
import static org.junit.Assert.*;
import java.io.*;
import java.net.*;
import java.nio.file.Files;

public class BmDownloadTest {
    @Test public void acceptsBmSupportShortAndDirectLinks() throws Exception {
        assertEquals("https://bmsupport.uk/api/public/a/4839201", BmDownload.approvedUrl("bmsupport.uk/4839201").toString());
        assertEquals("https://bmsupport.uk/api/public/a/ABCDEF", BmDownload.approvedUrl("https://www.bmsupport.uk/api/public/a/abcdef").toString());
    }
    @Test public void acceptsEveryLinkFormTheWebsiteShowsHoweverItIsTyped() throws Exception {
        assertEquals("https://bmsupport.uk/api/public/a/AB23CD", BmDownload.approvedUrl("https://bmsupport.uk/di/ab23cd").toString());
        assertEquals("https://bmsupport.uk/api/public/a/AB23CD", BmDownload.approvedUrl(" Bmsupport.uk/DI/ab23cd/ ").toString());
        assertEquals("https://bmsupport.uk/api/public/a/4839201", BmDownload.approvedUrl("WWW.BMSUPPORT.UK/a/4839201").toString());
    }
    @Test public void acceptsTheWebsiteCodeOnItsOwnHoweverItIsTyped() throws Exception {
        assertEquals("https://bmsupport.uk/api/public/a/AB23CD", BmDownload.approvedUrl("ab23cd").toString());
        assertEquals("https://bmsupport.uk/api/public/a/AB23CD", BmDownload.approvedUrl(" AB2-3CD ").toString());
        assertEquals("https://bmsupport.uk/api/public/a/4839201", BmDownload.approvedUrl("483 9201").toString());
        for (String bad : new String[]{"ab23", "ab23cd!", "example.com"}) {
            try { BmDownload.approvedUrl(bad); fail("Accepted " + bad); } catch (IOException expected) {}
        }
    }
    @Test public void refusesEveryOtherWebsiteAndNonTransferPath() throws Exception {
        for (String link : new String[]{"https://example.com/4839201", "https://bmsupport.uk.evil.com/4839201", "http://bmsupport.uk/4839201", "https://bmsupport.uk/privacy-policy", "https://bmsupport.uk/4839201?url=evil", "https://user@bmsupport.uk/4839201", "https://bmsupport.uk:8080/4839201", "https://bmsupport.uk/%2e%2e/4839201", "https://bmsupport.uk/di/../4839201", "https://bmsupport.uk/shop/di/ab23cd"}) {
            try { BmDownload.approvedUrl(link); fail("Accepted " + link); } catch (IOException expected) {}
        }
    }
    private static class Fake extends HttpURLConnection {
        byte[] content = new byte[]{1,2,3,4}; int status = 200; String filename = "BM-Player.apk"; long length = 4;
        Fake(URL url) { super(url); }
        public void disconnect() {} public boolean usingProxy() { return false; } public void connect() {}
        public int getResponseCode() { return status; }
        public String getContentType() { return "application/vnd.android.package-archive"; }
        public String getHeaderField(String key) {
            if (key.equals("Content-Length")) return Long.toString(length);
            if (key.equals("Content-Disposition")) return "attachment; filename=\"" + filename + "\"";
            return null;
        }
        public InputStream getInputStream() { return new ByteArrayInputStream(content); }
    }
    @Test public void savesActualBytesAndReportsCompletedProgressWithoutOverwrite() throws Exception {
        File folder = Files.createTempDirectory("bm-download-test").toFile();
        try {
            Files.write(new File(folder,"BM-Player.apk").toPath(),new byte[]{9});
            long[] result = {0,0};
            File saved = BmDownload.receive("bmsupport.uk/4839201",folder,(bytes,total)->{result[0]=bytes;result[1]=total;},Fake::new);
            assertEquals("BM-Player-1.apk",saved.getName());
            assertArrayEquals(new byte[]{1,2,3,4},Files.readAllBytes(saved.toPath()));
            assertEquals(4,result[0]); assertEquals(4,result[1]);
            assertArrayEquals(new byte[]{9},Files.readAllBytes(new File(folder,"BM-Player.apk").toPath()));
        } finally { for(File f:folder.listFiles()) f.delete(); folder.delete(); }
    }
    @Test public void rejectsRedirectAndNeverFollowsExternalLocation() throws Exception {
        File folder=Files.createTempDirectory("bm-redirect-test").toFile();
        Fake fake=new Fake(new URL("https://bmsupport.uk/api/public/a/4839201"));fake.status=302;
        try {
            try { BmDownload.receive("bmsupport.uk/4839201",folder,(b,t)->{},url->fake); fail("Redirect accepted"); } catch(IOException expected) {}
            assertFalse(fake.getInstanceFollowRedirects()); assertEquals(0,folder.listFiles().length);
        } finally {folder.delete();}
    }
    @Test public void incompleteDownloadsNeverAppearAsFinishedFiles() throws Exception {
        File folder=Files.createTempDirectory("bm-partial-test").toFile();
        try {
            try { BmDownload.receive("bmsupport.uk/4839201",folder,(b,t)->{},url->{Fake f=new Fake(url);f.length=20;return f;}); fail("Incomplete accepted"); } catch(IOException expected) {}
            assertEquals(0,folder.listFiles().length);
        } finally {folder.delete();}
    }
    @Test public void filenameCannotEscapeDownloadFolder() throws Exception {
        File folder=Files.createTempDirectory("bm-filename-test").toFile();
        try {
            try { BmDownload.receive("bmsupport.uk/4839201",folder,(b,t)->{},url->{Fake f=new Fake(url);f.filename="../bad.apk";return f;}); fail("Unsafe name accepted"); } catch(IOException expected) {}
            assertEquals(0,folder.listFiles().length);
        } finally {folder.delete();}
    }
}