package uk.bmsupport.downloader;

import java.io.*;
import java.net.*;
import java.util.Locale;

/** Only the existing BM Support app-transfer endpoint may serve files. */
final class BmDownload {
    interface Progress { void update(long bytes, long total); }
    interface Connection { HttpURLConnection open(URL url) throws IOException; }
    static URL approvedUrl(String raw) throws IOException {
        try {
            // TV keyboards add capitals, spaces and trailing slashes; the website shows /di/ and /a/ links too.
            String value = raw.trim().replaceAll("\\s+", "");
            // The website's download code on its own, however a remote types it (spaces, dashes, capitals).
            String code = value.replace("-", "");
            if (code.matches("[A-Za-z0-9]{6,16}")) return new URL("https://bmsupport.uk/api/public/a/" + code.toUpperCase(Locale.ROOT));
            while (value.endsWith("/")) value = value.substring(0, value.length() - 1);
            String lower = value.toLowerCase(Locale.ROOT);
            if (lower.startsWith("bmsupport.uk/") || lower.startsWith("www.bmsupport.uk/")) value = "https://" + value;
            URI uri = new URI(value);
            String host = uri.getHost();
            if (!"https".equalsIgnoreCase(uri.getScheme()) || host == null
                    || !(host.equalsIgnoreCase("bmsupport.uk") || host.equalsIgnoreCase("www.bmsupport.uk"))
                    || uri.getRawUserInfo() != null || (uri.getPort() != -1 && uri.getPort() != 443)
                    || uri.getRawQuery() != null || uri.getRawFragment() != null) throw new IOException();
            String path = uri.getRawPath();
            String token = null;
            for (String prefix : new String[]{"/api/public/a/", "/di/", "/a/", "/"}) {
                if (path.toLowerCase(Locale.ROOT).startsWith(prefix)) { token = path.substring(prefix.length()); break; }
            }
            if (token == null || !token.matches("[A-Za-z0-9]{6,16}")) throw new IOException();
            return new URL("https://bmsupport.uk/api/public/a/" + token.toUpperCase(Locale.ROOT));
        } catch (Exception e) { throw new IOException("Enter the download code exactly as the BM Support website shows it, such as AB23CD."); }
    }

    static File receive(String raw, File folder, Progress progress) throws IOException {
        return receive(raw, folder, progress, url -> (HttpURLConnection) url.openConnection());
    }

    static File receive(String raw, File folder, Progress progress, Connection factory) throws IOException {
        URL url = approvedUrl(raw);
        if (!folder.isDirectory() && !folder.mkdirs()) throw new IOException("Cannot save to the downloads folder.");
        HttpURLConnection connection = factory.open(url);
        File part = null;
        try {
            connection.setInstanceFollowRedirects(false);
            connection.setConnectTimeout(20000); connection.setReadTimeout(30000);
            connection.setRequestProperty("Accept-Encoding", "identity");
            int status = connection.getResponseCode();
            if (status != 200) throw new IOException(status == 404 || status == 410 ? "This download code is wrong, already used or expired. Get a new code on the BM Support website and type it exactly."
                    : status == 429 ? "Too many wrong codes were tried. Wait a while, then try a new code."
                    : "BM Support could not send the file (error " + status + "). Please try again.");
            String type = connection.getContentType();
            if (type == null || !(type.toLowerCase(Locale.ROOT).startsWith("application/vnd.android.package-archive")
                    || type.toLowerCase(Locale.ROOT).startsWith("application/octet-stream"))) throw new IOException("This link does not return an app file.");
            String name = "BMSupport.apk";
            String disposition = connection.getHeaderField("Content-Disposition");
            if (disposition != null) {
                java.util.regex.Matcher match = java.util.regex.Pattern.compile("filename=\"([^\"]+)\"").matcher(disposition);
                if (match.find()) name = match.group(1);
            }
            name = FileNames.safeUploadName(name);
            if (name == null || !FileNames.isApp(name)) throw new IOException("Invalid app filename.");
            File target = new File(folder, name);
            for (int i = 1; target.exists(); i++) target = new File(folder, name.substring(0, name.length() - 4) + "-" + i + ".apk");
            part = File.createTempFile(".bm-download-", ".part", folder);
            long total = -1, bytes = 0;
            String length = connection.getHeaderField("Content-Length");
            if (length != null) try { total = Long.parseLong(length); } catch (NumberFormatException ignored) {}
            progress.update(0, total);
            try (InputStream in = connection.getInputStream(); OutputStream out = new FileOutputStream(part)) {
                byte[] buffer = new byte[65536]; int read;
                while ((read = in.read(buffer)) != -1) {
                    if (Thread.currentThread().isInterrupted()) throw new IOException("Download cancelled.");
                    out.write(buffer, 0, read); bytes += read; progress.update(bytes, total);
                }
            }
            if (bytes == 0 || (total >= 0 && bytes != total)) throw new IOException("Download incomplete. Please try again.");
            if (!part.renameTo(target)) throw new IOException("Could not save the downloaded file.");
            return target;
        } finally {
            connection.disconnect();
            if (part != null && part.exists()) part.delete();
        }
    }
}