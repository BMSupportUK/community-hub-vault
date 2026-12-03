package uk.bmsupport.downloader;

import java.util.Locale;

/** File-name rules shared by the file list and local Wi-Fi transfer. */
final class FileNames {
    private FileNames() {}

    static boolean isApp(String name) {
        return name != null && name.toLowerCase(Locale.ROOT).endsWith(".apk");
    }

    /** Only a plain file name is accepted: no paths, hidden files or control characters. */
    static String safeUploadName(String raw) {
        if (raw == null) return null;
        String name = raw.trim();
        if (name.isEmpty() || name.startsWith(".") || name.equals(".") || name.equals("..")) return null;
        if (name.indexOf('/') >= 0 || name.indexOf('\\') >= 0) return null;
        for (int i = 0; i < name.length(); i++) {
            if (Character.isISOControl(name.charAt(i))) return null;
        }
        if (name.length() <= 120) return name;
        int dot = name.lastIndexOf('.');
        String extension = dot > 0 && name.length() - dot <= 20 ? name.substring(dot) : "";
        return name.substring(0, 120 - extension.length()) + extension;
    }
}
