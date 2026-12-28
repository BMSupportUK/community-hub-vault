package uk.bmsupport.player;

/** Counts complete catalogue objects across chunks, ignoring nested objects and quoted braces. */
final class PlaylistDownload {
    private int depth, count;
    private boolean quoted, escaped;
    private long bytes;
    void push(byte[] chunk, int length) {
        bytes += length;
        for (int i = 0; i < length; i++) {
            int b = chunk[i];
            if (quoted) { if (escaped) escaped = false; else if (b == 92) escaped = true; else if (b == 34) quoted = false; continue; }
            if (b == 34) quoted = true;
            else if (b == 91 || b == 123) depth++;
            else if (b == 93 || b == 125) { if (b == 125 && depth == 2) count++; depth--; }
        }
    }
    int count() { return count; }
    long bytes() { return bytes; }
    static String detail(int count, long bytes, String word) {
        return String.format(java.util.Locale.UK, "%,d %s received · %.2f MB downloaded", count, word, bytes / 1048576.0);
    }
}