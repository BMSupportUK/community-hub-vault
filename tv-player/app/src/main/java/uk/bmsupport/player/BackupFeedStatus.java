package uk.bmsupport.player;

/** VLC's buffering percentage is not a playback stall; require stopped progress too. */
final class BackupFeedStatus {
    private boolean buffering;
    private long lastProgressAt;
    private long lastPosition = -1;
    private long lastPictures = -1, lastAudio = -1;

    void reset(long now) {
        buffering = false;
        lastProgressAt = now;
        lastPosition = -1;
        lastPictures = -1;
        lastAudio = -1;
    }

    void buffering(float percent) { buffering = percent < 100f; }

    /** Returns true when the playback clock moved, including after a reconnect. */
    boolean progress(long position, long now) {
        if (position < 0 || position == lastPosition) return false;
        boolean advanced = lastPosition >= 0;
        lastPosition = position;
        lastProgressAt = now;
        return advanced;
    }

    /** Live MPEG-TS clocks can stay at zero; decoded pictures/sound are recovery evidence too. */
    boolean rendered(long pictures, long audio, long now) {
        boolean advanced = (pictures >= 0 && lastPictures >= 0 && pictures > lastPictures)
                || (audio >= 0 && lastAudio >= 0 && audio > lastAudio);
        if (pictures >= 0) lastPictures = pictures;
        if (audio >= 0) lastAudio = audio;
        if (advanced) {
            lastProgressAt = now;
            buffering = false;
        }
        return advanced;
    }

    void playing(long now) { lastProgressAt = now; buffering = false; }

    boolean stalled(boolean started, boolean playing, long now) {
        return started && playing && ((buffering && now - lastProgressAt >= 2000)
                || (lastPosition >= 0 && now - lastProgressAt >= 4000));
    }
}