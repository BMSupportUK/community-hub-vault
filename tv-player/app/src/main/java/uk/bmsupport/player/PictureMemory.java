package uk.bmsupport.player;

import android.util.LruCache;
import java.lang.ref.WeakReference;
import java.util.ArrayList;
import java.util.Iterator;
import java.util.List;

/**
 * One place that knows every in-memory picture cache (posters, guide logos, announcement pictures)
 * so they can be shrunk together when Android warns that the box is running out of memory, instead
 * of the whole app being closed in the middle of a programme.
 */
final class PictureMemory {
    // android.content.ComponentCallbacks2 levels, repeated so the rules can be tested off-device.
    static final int RUNNING_LOW = 10, RUNNING_CRITICAL = 15, UI_HIDDEN = 20, BACKGROUND = 40;
    /** Boxes with this much memory or less (1 GB, 1.5 GB and 2 GB sticks) get half-size picture caches and a smaller video buffer. */
    static final long SMALL_BOX_BYTES = 2200L * 1024 * 1024;
    /** Share of each picture cache kept when a full-screen player opens: none, the lists are not on the picture. */
    static final int PLAYER_OPEN_KEEP = 0;

    /** Film/series detail replies kept in memory at once. */
    static final int DETAILS_KEPT = 150;
    static final int COMPLETE = 80;
    /**
     * Parsed playlists go only when Android says the running app is critically short or is about to
     * be closed; an ordinary trip to the box's home screen keeps them so sections still open at once.
     */
    static boolean dropLists(int level) { return level == RUNNING_CRITICAL || level >= COMPLETE; }

    private static volatile boolean smallBox;
    private static final List<WeakReference<LruCache<?, ?>>> CACHES = new ArrayList<>();

    private PictureMemory() {}

    /** Called once at app start with the box's total memory. */
    static void deviceMemory(long totalBytes) { smallBox = small(totalBytes); }
    static boolean small(long totalBytes) { return totalBytes > 0 && totalBytes <= SMALL_BOX_BYTES; }
    static boolean smallBox() { return smallBox; }

    /** The size a cache may use on this box. */
    static int budget(int fullBytes) { return budget(fullBytes, smallBox); }
    static int budget(int fullBytes, boolean small) { return small ? fullBytes / 2 : fullBytes; }

    /**
     * How much of each cache survives a memory warning, in percent: nothing when Android says it is
     * critical or the app is already in the background, half on an ordinary low-memory warning or
     * when our screens are hidden, everything otherwise.
     */
    static int keepPercent(int level) {
        if (level >= BACKGROUND || level == RUNNING_CRITICAL) return 0;
        if (level >= RUNNING_LOW) return 50;
        return 100;
    }

    static <K, V> LruCache<K, V> track(LruCache<K, V> cache) {
        synchronized (CACHES) {
            for (Iterator<WeakReference<LruCache<?, ?>>> it = CACHES.iterator(); it.hasNext();) if (it.next().get() == null) it.remove();
            CACHES.add(new WeakReference<LruCache<?, ?>>(cache));
        }
        return cache;
    }

    static void trim(int level) { release(keepPercent(level)); }

    /** Shrinks every cache to the given share of its limit; pictures on screen stay drawn. */
    static void release(int keepPercent) {
        if (keepPercent >= 100) return;
        List<LruCache<?, ?>> live = new ArrayList<>();
        synchronized (CACHES) {
            for (Iterator<WeakReference<LruCache<?, ?>>> it = CACHES.iterator(); it.hasNext();) {
                LruCache<?, ?> c = it.next().get();
                if (c == null) it.remove(); else live.add(c);
            }
        }
        for (LruCache<?, ?> c : live) {
            try { if (keepPercent <= 0) c.evictAll(); else c.trimToSize((int) ((long) c.maxSize() * keepPercent / 100)); }
            catch (Throwable ignored) {}
        }
    }
}
