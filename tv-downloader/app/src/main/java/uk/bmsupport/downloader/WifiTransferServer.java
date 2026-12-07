package uk.bmsupport.downloader;

import java.io.BufferedInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.InterfaceAddress;
import java.net.NetworkInterface;
import java.net.ServerSocket;
import java.net.Socket;
import java.net.URI;
import java.net.URLDecoder;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * A user-started, local-network-only file transfer server. It has no Internet client,
 * no remote URL fetching and no media streaming or conversion. The server binds to one
 * private Wi-Fi/Ethernet address, accepts only that subnet, and shares only appDownloads.
 */
final class WifiTransferServer {
    interface Listener { void onReceived(File file); }

    static final class Endpoint {
        final InetAddress address;
        final int prefix;
        Endpoint(InetAddress address, int prefix) { this.address = address; this.prefix = prefix; }
    }

    static final int PREFERRED_PORT = 8080;
    private static final long MAX_UPLOAD = 8L * 1024L * 1024L * 1024L;
    private final File folder;
    private final String label;
    private final Listener listener;
    private final Endpoint endpoint;
    private final SecureRandom random = new SecureRandom();
    private final ExecutorService workers = Executors.newFixedThreadPool(16);
    private final String pin = String.format(Locale.UK, "%06d", random.nextInt(1000000));
    private final Object authLock = new Object();
    private ServerSocket server;
    private volatile boolean running;
    private volatile String session;
    private int failures;
    private long lockedUntil;

    WifiTransferServer(File folder, Listener listener) throws IOException {
        this(folder, "My downloads", homeEndpoint(), listener);
    }

    WifiTransferServer(File folder, String label, Listener listener) throws IOException {
        this(folder, label, homeEndpoint(), listener);
    }

    WifiTransferServer(File folder, Endpoint endpoint, Listener listener) throws IOException {
        this(folder, "My downloads", endpoint, listener);
    }

    /** Package-private endpoint injection keeps socket tests local and deterministic. */
    WifiTransferServer(File folder, String label, Endpoint endpoint, Listener listener) throws IOException {
        this.folder = folder.getCanonicalFile();
        this.label = label;
        this.endpoint = endpoint;
        this.listener = listener;
        if (!this.folder.isDirectory() && !this.folder.mkdirs()) throw new IOException(label + " is unavailable");
    }

    void start() throws IOException {
        if (running) return;
        server = new ServerSocket();
        server.setReuseAddress(true);
        // The same address each time (bookmarkable); any free port only when 8080 is taken.
        try { server.bind(new InetSocketAddress(endpoint.address, PREFERRED_PORT)); }
        catch (IOException busy) {
            try { server.close(); } catch (IOException ignored) {}
            server = new ServerSocket(); server.setReuseAddress(true);
            server.bind(new InetSocketAddress(endpoint.address, 0));
        }
        running = true;
        Thread acceptor = new Thread(this::accept, "BM-WiFi-transfer");
        acceptor.setDaemon(true);
        acceptor.start();
    }

    String url() {
        if (server == null) return "";
        return "http://" + endpoint.address.getHostAddress() + ":" + server.getLocalPort();
    }

    String pin() { return pin; }

    void close() {
        running = false;
        try { if (server != null) server.close(); } catch (IOException ignored) {}
        workers.shutdownNow();
    }

    private void accept() {
        while (running) {
            try {
                Socket socket = server.accept();
                if (!sameNetwork(endpoint.address, socket.getInetAddress(), endpoint.prefix)) {
                    socket.close();
                    continue;
                }
                workers.execute(() -> handle(socket));
            } catch (IOException e) {
                if (running) continue;
                return;
            } catch (RuntimeException e) {
                if (!running) return;
            }
        }
    }

    private void handle(Socket socket) {
        try (Socket s = socket) {
            // Browsers open spare connections that send nothing; drop them quickly so they never block real requests.
            s.setSoTimeout(10000);
            BufferedInputStream in = new BufferedInputStream(s.getInputStream());
            OutputStream out = s.getOutputStream();
            String request = line(in, 8192);
            if (request == null) return;
            s.setSoTimeout(60000);
            String[] parts = request.split(" ");
            if (parts.length != 3) { text(out, 400, "Bad request"); return; }
            Map<String, String> headers = headers(in);
            URI uri = new URI(parts[1]);
            String method = parts[0];
            String path = uri.getPath();
            Map<String, String> query = query(uri.getRawQuery());

            if (path.equals("/") && method.equals("GET")) {
                if (authorised(headers)) page(out);
                else unlockPage(out, null);
            } else if (path.equals("/unlock") && method.equals("POST")) {
                unlock(in, out, headers);
            } else if (path.equals("/upload") && method.equals("POST")) {
                if (!authorised(headers) || !sameSecret(session, query.get("key"))) text(out, 403, "Unlock the transfer page first");
                else upload(in, out, headers, query.get("name"));
            } else if (path.equals("/check") && method.equals("GET")) {
                if (!authorised(headers) || !sameSecret(session, query.get("key"))) text(out, 403, "This page has expired. Reload it, enter the code shown on the TV and try again.");
                else check(out, query.get("name"), query.get("size"));
            } else if (path.equals("/download") && method.equals("GET")) {
                if (!authorised(headers)) text(out, 403, "Unlock the transfer page first");
                else download(out, query.get("name"));
            } else text(out, 404, "Not found");
        } catch (Exception e) {
            // The connection is closed. Failed partial uploads are removed inside upload().
        }
    }

    private void unlock(InputStream in, OutputStream out, Map<String, String> headers) throws IOException {
        long length = length(headers);
        if (length < 0 || length > 4096) { text(out, 413, "Invalid request"); return; }
        String body = new String(read(in, length), StandardCharsets.UTF_8);
        String entered = query(body).get("pin");
        synchronized (authLock) {
            long now = System.currentTimeMillis();
            if (now < lockedUntil) { text(out, 429, "Too many wrong codes. Wait 30 seconds and try again."); return; }
            if (!sameSecret(pin, entered)) {
                failures++;
                if (failures >= 5) { failures = 0; lockedUntil = now + 30000; }
                unlockPage(out, "That code did not match. Check the TV screen and try again.");
                return;
            }
            failures = 0;
            session = token();
        }
        out.write(("HTTP/1.1 303 See Other\r\nLocation: /\r\nSet-Cookie: BMFS=" + session
                + "; HttpOnly; SameSite=Strict; Path=/\r\nCache-Control: no-store\r\nConnection: close\r\nContent-Length: 0\r\n\r\n")
                .getBytes(StandardCharsets.UTF_8));
        out.flush();
    }

    private void check(OutputStream out, String rawName, String rawSize) throws IOException {
        if (FileNames.safeUploadName(rawName) == null) { text(out, 400, "That file name can't be used. Rename the file and try again."); return; }
        long size;
        try { size = Long.parseLong(rawSize == null ? "" : rawSize); } catch (NumberFormatException e) { text(out, 400, "The browser did not supply the file size"); return; }
        if (size > MAX_UPLOAD) { text(out, 413, "That file is too large (8 GB maximum)"); return; }
        if (size + 8L * 1024L * 1024L > folder.getUsableSpace()) { text(out, 507, "Not enough free space on this device. Free up some space and try again."); return; }
        text(out, 200, "OK");
    }

    private void upload(InputStream in, OutputStream out, Map<String, String> headers, String rawName) throws IOException {
        String name = FileNames.safeUploadName(rawName);
        if (name == null) { text(out, 400, "Choose a valid file name"); return; }
        long length = length(headers);
        if (length < 0) { text(out, 411, "The browser did not supply the file size"); return; }
        if (length > MAX_UPLOAD) { text(out, 413, "That file is too large"); return; }
        if (length + 8L * 1024L * 1024L > folder.getUsableSpace()) { text(out, 507, "Not enough free space on this device"); return; }
        File partial = File.createTempFile(".wifi-", ".part", folder);
        try {
            long left = length;
            try (FileOutputStream file = new FileOutputStream(partial)) {
                byte[] buffer = new byte[65536];
                while (left > 0) {
                    int count = in.read(buffer, 0, (int) Math.min(buffer.length, left));
                    if (count < 0) throw new IOException("Upload ended early");
                    file.write(buffer, 0, count);
                    left -= count;
                }
            }
            File destination;
            synchronized (this) {
                destination = unique(name);
                if (!partial.renameTo(destination)) throw new IOException("Could not save the file");
            }
            listener.onReceived(destination);
            text(out, 201, "Saved");
        } catch (Exception e) {
            partial.delete();
            text(out, 500, e.getMessage() == null ? "Upload failed" : e.getMessage());
        }
    }

    private void download(OutputStream out, String rawName) throws IOException {
        String name = FileNames.safeUploadName(rawName);
        File file = name == null ? null : new File(folder, name).getCanonicalFile();
        if (file == null || !file.getParentFile().equals(folder) || !file.isFile() || name.startsWith(".")) {
            text(out, 404, "File not found");
            return;
        }
        String encoded = URLEncoder.encode(name, "UTF-8").replace("+", "%20");
        String fallback = name.replaceAll("[^A-Za-z0-9._-]", "_");
        out.write(("HTTP/1.1 200 OK\r\nContent-Type: application/octet-stream\r\nContent-Length: " + file.length()
                + "\r\nContent-Disposition: attachment; filename=\"" + fallback + "\"; filename*=UTF-8''" + encoded
                + "\r\nCache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\nConnection: close\r\n\r\n")
                .getBytes(StandardCharsets.UTF_8));
        try (FileInputStream input = new FileInputStream(file)) {
            byte[] buffer = new byte[65536];
            int count;
            while ((count = input.read(buffer)) >= 0) out.write(buffer, 0, count);
        }
        out.flush();
    }

    private void unlockPage(OutputStream out, String error) throws IOException {
        String message = error == null ? "" : "<p class='error'>" + escape(error) + "</p>";
        String html = shell("Unlock Wi-Fi transfer", "<h1>BM Support File Manager</h1><p>Enter the six-digit code shown on your TV or Android device.</p>"
                + message + "<form method='post' action='/unlock'><label for='pin'>Transfer code</label>"
                + "<input id='pin' name='pin' type='password' inputmode='numeric' pattern='[0-9]{6}' maxlength='6' required autofocus>"
                + "<button type='submit'>Unlock files</button></form>", "");
        text(out, 200, html, "text/html; charset=utf-8");
    }

    private void page(OutputStream out) throws IOException {
        StringBuilder rows = new StringBuilder();
        File[] files = folder.listFiles();
        List<File> visible = new ArrayList<>();
        if (files != null) for (File file : files) if (file.isFile() && !file.getName().startsWith(".")) visible.add(file);
        Collections.sort(visible, (a, b) -> String.CASE_INSENSITIVE_ORDER.compare(a.getName(), b.getName()));
        for (File file : visible) {
            String name = file.getName();
            rows.append("<div class='file'><div><strong>").append(escape(name)).append("</strong><small>")
                    .append(String.format(Locale.UK, "%.1f MB", file.length() / 1048576.0))
                    .append("</small></div><a href='/download?name=").append(URLEncoder.encode(name, "UTF-8"))
                    .append("'>Download to computer</a></div>");
        }
        if (rows.length() == 0) rows.append("<p class='empty'>No files yet. Choose a file below to send it to " + label + ".</p>");
        String key = session == null ? "" : session;
        String body = "<h1>BM Support File Manager</h1><p>Two-way transfer with <strong>" + label + "</strong>. Keep the transfer screen open on your TV or Android device.</p>"
                + "<div class='panel'><label for='file'>Send a file to " + label + "</label><input id='file' type='file'>"
                + "<button id='send' type='button' onclick='sendFile()'>Send to this device</button><progress id='progress' value='0' max='100'></progress><p id='status'></p></div>"
                + "<h2>Files on this device</h2>" + rows;
        String script = "const key='" + key + "';const button=document.getElementById('send'),status=document.getElementById('status'),progress=document.getElementById('progress');"
                + "function sendFile(){const file=document.getElementById('file').files[0];if(!file){status.textContent='Choose a file first.';return;}button.disabled=true;status.textContent='Checking with the device…';"
                + "fetch('/check?name='+encodeURIComponent(file.name)+'&size='+file.size+'&key='+encodeURIComponent(key),{cache:'no-store'}).then(r=>r.text().then(t=>{if(!r.ok){status.textContent=t;button.disabled=false;return;}status.textContent='Sending…';upload(file);})).catch(()=>{status.textContent='The device is not responding. Keep the Wi-Fi transfer screen open on the TV, reload this page and try again.';button.disabled=false;});}"
                + "function upload(file){const request=new XMLHttpRequest();request.open('POST','/upload?name='+encodeURIComponent(file.name)+'&key='+encodeURIComponent(key));request.setRequestHeader('Content-Type','application/octet-stream');"
                + "request.upload.onprogress=e=>{if(e.lengthComputable){progress.value=e.loaded*100/e.total;status.textContent='Sending… '+Math.round(progress.value)+'%';}};"
                + "request.onload=()=>{if(request.status===201){location.reload();}else{status.textContent=request.responseText;button.disabled=false;}};"
                + "request.onerror=()=>{status.textContent='Transfer stopped. Keep the Wi-Fi transfer screen open on the TV, reload this page and try again.';button.disabled=false;};request.send(file);}";
        text(out, 200, shell("BM Support File Manager — Wi-Fi transfer", body, script), "text/html; charset=utf-8");
    }

    private String shell(String title, String body, String script) {
        return "<!doctype html><html><head><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'>"
                + "<title>" + escape(title) + "</title><style>body{margin:0;background:#07152d;color:#f4f6fb;font:18px system-ui,sans-serif}main{max-width:900px;margin:auto;padding:32px}"
                + "h1{color:#61a9ff;font-size:30px}h2{margin-top:34px}.panel,.file{background:#132543;border:1px solid #294468;border-radius:12px;padding:20px;margin:18px 0}"
                + "label{display:block;margin-bottom:12px}input{display:block;max-width:100%;margin:12px 0 20px;font-size:18px}input[type=password]{font-size:30px;letter-spacing:8px;width:240px;padding:10px}"
                + "button,.file a{display:inline-block;background:#1e7be6;color:white;border:0;border-radius:8px;padding:14px 20px;font-size:17px;text-decoration:none;cursor:pointer}"
                + "button:disabled{opacity:.5}.file{display:flex;align-items:center;justify-content:space-between;gap:18px}.file small{display:block;color:#b8c0d4;margin-top:6px}"
                + ".error{color:#ffabab}.empty{color:#b8c0d4}progress{display:block;width:100%;height:18px} @media(max-width:600px){main{padding:20px}.file{align-items:flex-start;flex-direction:column}}</style></head><body><main>"
                + body + "</main><script>" + script + "</script></body></html>";
    }

    private File unique(String name) {
        File candidate = new File(folder, name);
        if (!candidate.exists()) return candidate;
        int dot = name.lastIndexOf('.');
        String base = dot > 0 ? name.substring(0, dot) : name;
        String extension = dot > 0 ? name.substring(dot) : "";
        for (int i = 1; ; i++) {
            candidate = new File(folder, base + " (" + i + ")" + extension);
            if (!candidate.exists()) return candidate;
        }
    }

    private boolean authorised(Map<String, String> headers) {
        String cookies = headers.get("cookie");
        if (cookies == null || session == null) return false;
        for (String cookie : cookies.split(";")) {
            String[] pair = cookie.trim().split("=", 2);
            if (pair.length == 2 && pair[0].equals("BMFS") && sameSecret(session, pair[1])) return true;
        }
        return false;
    }

    private static boolean sameSecret(String expected, String supplied) {
        if (expected == null || supplied == null) return false;
        return MessageDigest.isEqual(expected.getBytes(StandardCharsets.UTF_8), supplied.getBytes(StandardCharsets.UTF_8));
    }

    private String token() {
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        StringBuilder out = new StringBuilder();
        for (byte value : bytes) out.append(String.format(Locale.UK, "%02x", value));
        return out.toString();
    }

    private static Map<String, String> headers(InputStream in) throws IOException {
        Map<String, String> out = new HashMap<>();
        for (int count = 0; count < 100; count++) {
            String line = line(in, 8192);
            if (line == null || line.isEmpty()) return out;
            int colon = line.indexOf(':');
            if (colon > 0) out.put(line.substring(0, colon).trim().toLowerCase(Locale.UK), line.substring(colon + 1).trim());
        }
        throw new IOException("Too many headers");
    }

    private static Map<String, String> query(String raw) throws IOException {
        Map<String, String> out = new HashMap<>();
        if (raw == null || raw.isEmpty()) return out;
        for (String part : raw.split("&")) {
            String[] pair = part.split("=", 2);
            out.put(URLDecoder.decode(pair[0], "UTF-8"), pair.length == 2 ? URLDecoder.decode(pair[1], "UTF-8") : "");
        }
        return out;
    }

    private static long length(Map<String, String> headers) {
        String value = headers.get("content-length");
        if (value == null) return -1;
        try { return Long.parseLong(value); }
        catch (NumberFormatException e) { return -1; }
    }

    private static byte[] read(InputStream in, long length) throws IOException {
        byte[] out = new byte[(int) length];
        int at = 0;
        while (at < out.length) {
            int count = in.read(out, at, out.length - at);
            if (count < 0) throw new IOException("Request ended early");
            at += count;
        }
        return out;
    }

    private static String line(InputStream in, int limit) throws IOException {
        StringBuilder out = new StringBuilder();
        int previous = -1;
        for (int i = 0; i < limit; i++) {
            int value = in.read();
            if (value < 0) return out.length() == 0 ? null : out.toString();
            if (previous == '\r' && value == '\n') return out.substring(0, out.length() - 1);
            out.append((char) value);
            previous = value;
        }
        throw new IOException("Header too long");
    }

    private static void text(OutputStream out, int status, String body) throws IOException {
        text(out, status, body, "text/plain; charset=utf-8");
    }

    private static void text(OutputStream out, int status, String body, String type) throws IOException {
        byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
        out.write(("HTTP/1.1 " + status + " " + reason(status) + "\r\nContent-Type: " + type + "\r\nContent-Length: " + bytes.length
                + "\r\nCache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\nReferrer-Policy: no-referrer"
                + "\r\nContent-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; form-action 'self'; base-uri 'none'"
                + "\r\nConnection: close\r\n\r\n").getBytes(StandardCharsets.UTF_8));
        out.write(bytes);
        out.flush();
    }

    private static String reason(int status) {
        switch (status) {
            case 200: return "OK";
            case 201: return "Created";
            case 303: return "See Other";
            case 400: return "Bad Request";
            case 403: return "Forbidden";
            case 404: return "Not Found";
            case 411: return "Length Required";
            case 413: return "Content Too Large";
            case 429: return "Too Many Requests";
            case 500: return "Internal Server Error";
            case 507: return "Insufficient Storage";
            default: return "Error";
        }
    }

    private static String escape(String value) {
        return value.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace("\"", "&quot;").replace("'", "&#39;");
    }

    private static Endpoint homeEndpoint() throws IOException {
        List<NetworkInterface> interfaces = Collections.list(NetworkInterface.getNetworkInterfaces());
        for (NetworkInterface network : interfaces) {
            String name = network.getName().toLowerCase(Locale.UK);
            if (!network.isUp() || network.isLoopback() || name.startsWith("rmnet") || name.startsWith("ccmni")
                    || name.startsWith("ppp") || name.startsWith("tun")) continue;
            for (InterfaceAddress address : network.getInterfaceAddresses()) {
                InetAddress ip = address.getAddress();
                if (ip instanceof Inet4Address && (ip.isSiteLocalAddress() || ip.isLinkLocalAddress())) {
                    return new Endpoint(ip, address.getNetworkPrefixLength());
                }
            }
        }
        throw new IOException("Connect this device to your home Wi-Fi or Ethernet first.");
    }

    static boolean sameNetwork(InetAddress local, InetAddress remote, int prefix) {
        if (local == null || remote == null) return false;
        if (local.isLoopbackAddress()) return remote.isLoopbackAddress();
        if (!(local instanceof Inet4Address) || !(remote instanceof Inet4Address) || prefix <= 0 || prefix > 32) return false;
        if (!remote.isSiteLocalAddress() && !remote.isLinkLocalAddress()) return false;
        byte[] a = local.getAddress(), b = remote.getAddress();
        for (int i = 0; i < 4; i++) {
            int bits = Math.max(0, Math.min(8, prefix - i * 8));
            int mask = bits == 0 ? 0 : (0xff << (8 - bits)) & 0xff;
            if (((a[i] ^ b[i]) & mask) != 0) return false;
        }
        return true;
    }
}
