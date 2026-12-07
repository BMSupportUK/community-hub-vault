package uk.bmsupport.player;

final class InactivityPolicy {
    static final long IDLE_MS = 3 * 60 * 60_000L;
    static final long RESPONSE_MS = 60_000L;
    /** On-screen playback controls must not sit on the picture: they go away this long after the last press. */
    static final long CONTROLS_MS = 3500L;
    static boolean prompt(long lastInput, long now) { return now - lastInput >= IDLE_MS; }
    static long promptAt(long lastInput) { return lastInput + IDLE_MS; }
    static long closeAt(long lastInput) { return promptAt(lastInput) + RESPONSE_MS; }
    static boolean overdue(long lastInput, long now) { return now >= closeAt(lastInput); }
    static boolean exit(long promptedAt, long now) { return now - promptedAt >= RESPONSE_MS; }
    /** The home screen may only be opened by a BM Player that is showing on an awake box (not asleep, screensaver or background). */
    static boolean showHome(boolean onPicture, boolean awake, boolean screensaver) { return onPicture && awake && !screensaver; }
    static boolean hideControls(long lastPress, long now) { return now - lastPress >= CONTROLS_MS; }
}