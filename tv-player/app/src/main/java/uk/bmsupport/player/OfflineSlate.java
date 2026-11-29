package uk.bmsupport.player;

/**
 * The provider's "Offline" screen plays as a silent picture (no sound track, nothing decoded),
 * while a real live channel always carries sound. Seen by sampling the stream after it opens.
 */
final class OfflineSlate {
    static final long CHECK_AFTER_MS = 12_000;
    static final long REOPEN_EVERY_MS = 60_000;
    static final String NOTE = "This channel is offline right now.\nBM Player will start it by itself as soon as it comes back.";
    private OfflineSlate() {}

    /** True when the stream shows a picture but has no sound at all. */
    static boolean looks(boolean hasVideo, int audioTracks, long decodedAudio) {
        return hasVideo && audioTracks <= 0 && decodedAudio <= 0;
    }
}
