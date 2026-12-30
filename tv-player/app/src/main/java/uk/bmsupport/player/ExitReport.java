package uk.bmsupport.player;

import java.util.Locale;

/**
 * Rules and wording for the "App closed by Android" report sent on the next open. Android closing
 * a BM Player that was left in the background to free memory is normal and is never reported; a
 * closure while BM Player was on screen says what was playing and how short of memory the box was.
 */
final class ExitReport {
    // android.app.ApplicationExitInfo reasons and RunningAppProcessInfo importance, repeated so the rules can be tested off-device.
    static final int SIGNALED = 2, LOW_MEMORY = 3, VISIBLE = 200;
    /** A memory warning older than this says nothing about why the app closed. */
    static final long WARNING_WINDOW_MS = 5 * 60 * 1000L;

    private ExitReport() {}

    /** Unknown importance (0) counts as on screen, so a real crash is never hidden. */
    static boolean onScreen(int importance) { return importance <= VISIBLE; }

    /** Background memory reclaims (reported as low memory, or as a plain kill signal on boxes without that report). */
    static boolean skip(int reason, int status, int importance) {
        if (onScreen(importance)) return false;
        return reason == LOW_MEMORY || (reason == SIGNALED && status == 9);
    }

    static String playing(long since, String kind, String title, String player, boolean preview) {
        if (since <= 0) return "Nothing playing";
        return "Playing: " + (preview ? "preview of " : "") + clean(kind, "live") + " - " + clean(title, "unknown") + " (" + clean(player, "BM Player") + ")";
    }

    static String warning(int level, long freeBytes, long agoMs) {
        if (level <= 0 || agoMs < 0 || agoMs > WARNING_WINDOW_MS) return "No memory warning from Android beforehand";
        String name = level >= 15 ? "critical" : level >= 10 ? "low" : "moderate";
        return "Last memory warning: " + name + ", " + (freeBytes / (1024 * 1024)) + " MB free, " + (agoMs / 1000) + "s before";
    }

    /** How BM Player's memory was split when last measured (kB each); empty when never measured or too old to matter. */
    static String split(long appKb, long videoKb, long picturesKb, long agoMs, String when) {
        if (appKb + videoKb + picturesKb <= 0 || agoMs < 0 || agoMs > WARNING_WINDOW_MS) return "";
        return " Memory split " + (agoMs / 1000) + "s before (" + clean(when, "measured") + "): app data " + (appKb / 1024) + " MB, video and sound "
                + (videoKb / 1024) + " MB, pictures " + (picturesKb / 1024) + " MB.";
    }

    static String details(int importance, long totalBytes, String playing, String warning) {
        String where = importance <= 0 ? "Screen state unknown" : onScreen(importance) ? "BM Player was on screen" : "BM Player was in the background";
        String device = totalBytes > 0 ? String.format(Locale.UK, "Device memory %.1f GB", totalBytes / (1024.0 * 1024 * 1024)) : "Device memory unknown";
        return where + ". " + playing + ". " + device + ". " + warning + ".";
    }

    private static String clean(String s, String fallback) { return s == null || s.trim().isEmpty() ? fallback : s.trim(); }
}
