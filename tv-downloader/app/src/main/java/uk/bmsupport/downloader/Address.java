package uk.bmsupport.downloader;

import java.net.URLEncoder;
import java.util.Locale;

/** Turns what was typed in the address bar into a URL, and decides whether a URL is a file to download. */
final class Address {
    static final String SEARCH = "https://duckduckgo.com/?q=";
    private Address() {}

    static String resolve(String typed) {
        String t = typed == null ? "" : typed.trim();
        if (t.isEmpty()) return null;
        String low = t.toLowerCase(Locale.ROOT);
        if (low.startsWith("http://") || low.startsWith("https://")) return t;
        boolean looksLikeHost = !t.contains(" ") && (t.matches("^[^/]+\\.[A-Za-z]{2,}(:\\d+)?(/.*)?$")
                || t.matches("^\\d{1,3}(\\.\\d{1,3}){3}(:\\d+)?(/.*)?$"));
        if (looksLikeHost) return "https://" + t;
        try { return SEARCH + URLEncoder.encode(t, "UTF-8"); } catch (Exception e) { return SEARCH + t; }
    }

    /** True for links that are clearly files (apps, archives, documents) rather than web pages. */
    static boolean isFileLink(String url) {
        if (url == null) return false;
        String path = url.split("[?#]", 2)[0].toLowerCase(Locale.ROOT);
        return path.matches(".*\\.(apk|xapk|zip|7z|rar|pdf|mp3|mp4|mkv|txt|json|xml|csv|obb|bin|img)$");
    }

    static boolean isApp(String name) {
        return name != null && name.toLowerCase(Locale.ROOT).endsWith(".apk");
    }

    /** Safe file name: from Content-Disposition, else the URL's last segment. */
    static String fileName(String url, String disposition, String mime) {
        String n = null;
        if (disposition != null) {
            java.util.regex.Matcher m = java.util.regex.Pattern.compile("filename\\*?=(?:UTF-8'')?\"?([^\";]+)\"?", java.util.regex.Pattern.CASE_INSENSITIVE).matcher(disposition);
            if (m.find()) n = m.group(1);
        }
        if (n == null && url != null) {
            String p = url.split("[?#]", 2)[0];
            int i = p.lastIndexOf('/');
            if (i >= 0 && i < p.length() - 1) n = p.substring(i + 1);
        }
        try { if (n != null) n = java.net.URLDecoder.decode(n, "UTF-8"); } catch (Exception ignored) {}
        if (n == null || n.trim().isEmpty() || n.matches("\\.+")) n = "download";
        n = n.replaceAll("[\\\\/:*?\"<>|\\p{Cntrl}]", "_").trim();
        if (!n.contains(".") && "application/vnd.android.package-archive".equals(mime)) n += ".apk";
        return n.length() > 120 ? n.substring(n.length() - 120) : n;
    }
}
