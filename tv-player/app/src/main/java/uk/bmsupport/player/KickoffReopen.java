package uk.bmsupport.player;

/**
 * Premier League Hub channels show the provider's own "OFFLINE" picture between matches, which plays like a
 * normal stream, so nothing else ever reopens it. While one plays full screen, it is reopened at each listed
 * programme start and again a few minutes later, so the match appears once the provider starts the channel.
 */
final class KickoffReopen {
    private KickoffReopen() {}

    /** Seconds after a listed start at which the channel is reopened. */
    static final long[] AFTER = {30, 180, 360};

    static boolean applies(String categoryName) { return HubSplit.isHub(categoryName); }

    /** Next reopen time (epoch seconds) after {@code now}, or -1 when no listed start needs one. */
    static long next(long[] starts, long now) {
        long best = -1;
        if (starts == null) return -1;
        for (long s : starts) for (long a : AFTER) {
            long t = s + a;
            if (t > now && (best < 0 || t < best)) best = t;
        }
        return best;
    }
}
