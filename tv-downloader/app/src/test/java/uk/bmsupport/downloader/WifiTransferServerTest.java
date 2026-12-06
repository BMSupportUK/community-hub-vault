package uk.bmsupport.downloader;

import static org.junit.Assert.*;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.InetAddress;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.After;
import org.junit.Before;
import org.junit.Test;

public class WifiTransferServerTest {
    private File folder;
    private WifiTransferServer server;
    private String cookie;
    private final AtomicReference<File> received = new AtomicReference<>();

    @Before public void startServer() throws Exception {
        folder = Files.createTempDirectory("bm-wifi-test").toFile();
        server = new WifiTransferServer(folder,
                new WifiTransferServer.Endpoint(InetAddress.getByName("127.0.0.1"), 8), received::set);
        server.start();
    }

    @After public void stopServer() { if (server != null) server.close(); }

    @Test public void privateHomeSubnetIsRequired() throws Exception {
        assertTrue(WifiTransferServer.sameNetwork(InetAddress.getByName("192.168.1.20"), InetAddress.getByName("192.168.1.50"), 24));
        assertFalse(WifiTransferServer.sameNetwork(InetAddress.getByName("192.168.1.20"), InetAddress.getByName("192.168.2.50"), 24));
        assertTrue(WifiTransferServer.sameNetwork(InetAddress.getByName("10.20.30.4"), InetAddress.getByName("10.20.99.8"), 16));
        assertFalse(WifiTransferServer.sameNetwork(InetAddress.getByName("192.168.1.20"), InetAddress.getByName("8.8.8.8"), 0));
    }

    @Test public void filesRequireTheSixDigitCode() throws Exception {
        HttpURLConnection locked = request("GET", "/", null, null);
        assertEquals(200, locked.getResponseCode());
        assertTrue(body(locked).contains("Enter the six-digit code"));
        assertEquals(403, request("GET", "/download?name=test.txt", null, null).getResponseCode());
        unlock();
        assertEquals(200, request("GET", "/", null, cookie).getResponseCode());
    }

    @Test public void pageAllowsTheBrowserToSendBackToTheDevice() throws Exception {
        unlock();
        String policy = request("GET", "/", null, cookie).getHeaderField("Content-Security-Policy");
        assertTrue(policy.contains("connect-src 'self'"));
    }

    @Test public void checkExplainsWhyASendIsRefused() throws Exception {
        assertEquals(403, request("GET", "/check?name=a.bin&size=10&key=x", null, null).getResponseCode());
        unlock();
        assertEquals(200, request("GET", "/check?name=a.bin&size=10&key=" + session(), null, cookie).getResponseCode());
        HttpURLConnection full = request("GET", "/check?name=a.bin&size=" + (folder.getUsableSpace() + 1) + "&key=" + session(), null, cookie);
        assertTrue(full.getResponseCode() == 507 || full.getResponseCode() == 413);
    }

    @Test public void computerCanUploadAndDownloadTheSameBytes() throws Exception {
        unlock();
        byte[] original = new byte[100000];
        for (int i = 0; i < original.length; i++) original[i] = (byte) (i % 251);
        HttpURLConnection upload = request("POST", "/upload?name=sample.bin&key=" + session(), original, cookie);
        assertEquals(201, upload.getResponseCode());
        assertArrayEquals(original, Files.readAllBytes(received.get().toPath()));

        HttpURLConnection download = request("GET", "/download?name=sample.bin", null, cookie);
        assertEquals(200, download.getResponseCode());
        assertArrayEquals(original, read(download.getInputStream()));
    }

    @Test public void uploadCannotOverwriteOrEscape() throws Exception {
        Files.write(new File(folder, "existing.txt").toPath(), "old".getBytes(StandardCharsets.UTF_8));
        unlock();
        assertEquals(201, request("POST", "/upload?name=existing.txt&key=" + session(), "new".getBytes(StandardCharsets.UTF_8), cookie).getResponseCode());
        assertEquals("existing (1).txt", received.get().getName());
        assertEquals(400, request("POST", "/upload?name=../escape.txt&key=" + session(), "bad".getBytes(StandardCharsets.UTF_8), cookie).getResponseCode());
        assertFalse(new File(folder.getParentFile(), "escape.txt").exists());
    }

    @Test public void wrongSessionKeyCannotUpload() throws Exception {
        unlock();
        HttpURLConnection upload = request("POST", "/upload?name=bad.txt&key=wrong", "bad".getBytes(StandardCharsets.UTF_8), cookie);
        assertEquals(403, upload.getResponseCode());
        assertEquals(0, folder.listFiles((dir, name) -> name.equals("bad.txt")).length);
    }

    private void unlock() throws Exception {
        HttpURLConnection response = request("POST", "/unlock", ("pin=" + server.pin()).getBytes(StandardCharsets.UTF_8), null);
        assertEquals(303, response.getResponseCode());
        cookie = response.getHeaderField("Set-Cookie").split(";", 2)[0];
    }

    private String session() { return cookie.substring(cookie.indexOf('=') + 1); }

    private HttpURLConnection request(String method, String path, byte[] body, String cookieValue) throws Exception {
        HttpURLConnection connection = (HttpURLConnection) new URL(server.url() + path).openConnection();
        connection.setRequestMethod(method);
        connection.setInstanceFollowRedirects(false);
        connection.setConnectTimeout(5000);
        connection.setReadTimeout(5000);
        if (cookieValue != null) connection.setRequestProperty("Cookie", cookieValue);
        if (body != null) {
            connection.setDoOutput(true);
            connection.setFixedLengthStreamingMode(body.length);
            connection.getOutputStream().write(body);
        }
        return connection;
    }

    private static String body(HttpURLConnection connection) throws Exception {
        return new String(read(connection.getInputStream()), StandardCharsets.UTF_8);
    }

    private static byte[] read(InputStream input) throws Exception {
        try (InputStream in = input; ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            byte[] buffer = new byte[8192];
            int count;
            while ((count = in.read(buffer)) >= 0) out.write(buffer, 0, count);
            return out.toByteArray();
        }
    }
}
