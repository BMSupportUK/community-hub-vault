package uk.bmsupport.player;

/**
 * A dropped stream on a box with no internet waits for the connection instead of spending its
 * reconnect tries: with nothing to reach, every try would fail and the player would give up.
 */
final class OfflineHold {
    private boolean waiting, began;

    /** True while the box is offline: the caller waits and counts no try. */
    boolean hold(boolean connected) {
        if (connected) { waiting = false; began = false; return false; }
        began = !waiting; waiting = true;
        return true;
    }
    /** True only on the call that started this wait, so the note and the watch are set up once. */
    boolean began() { return began; }
    boolean waiting() { return waiting; }
    /** The connection is back: true once per wait, so the stream is reopened once. */
    boolean resume() { if (!waiting) return false; waiting = false; began = false; return true; }
}
