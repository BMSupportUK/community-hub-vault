package uk.bmsupport.player;

import java.util.Collection;
import java.util.Locale;

/** One moving bar per playlist section in the update pop-up; desktop playlist-bars.cjs follows the same rule. */
final class PlaylistBars {
    static final int WAITING = 0, DOWNLOADING = 1, PREPARING = 2, DONE = 3, FAILED = 4;
    /** The category list is the first sliver; a download never reads as finished before it is. */
    static final double START = 0.05, CAP = 0.95;

    static final class Row {
        final String kind, label, word;
        volatile int state = WAITING, received, previous, total;
        volatile long bytes;
        volatile String problem = "";
        Row(String kind, String label, String word, int previous) { this.kind = kind; this.label = label; this.word = word; this.previous = Math.max(0, previous); }
    }

    /** No earlier count to measure against: the bar sweeps instead of pretending to know how far it is. */
    static boolean indeterminate(Row r) { return r.state == DOWNLOADING && r.previous <= 0; }

    static double fraction(Row r) {
        switch (r.state) {
            case DOWNLOADING:
                if (r.previous <= 0) return START;
                return Math.min(CAP, START + (CAP - START) * Math.min(1.0, r.received / (double) r.previous));
            case PREPARING: case DONE: return 1;
            default: return 0;
        }
    }

    static boolean active(Row r) { return r.state == DOWNLOADING || r.state == PREPARING; }

    static String text(Row r) {
        switch (r.state) {
            case DOWNLOADING:
                if (r.received <= 0 && r.bytes <= 0) return "Starting…";
                return String.format(Locale.UK, "%,d %s · %.2f MB", r.received, r.word, r.bytes / 1048576.0);
            case PREPARING: return "Preparing…";
            case DONE: return String.format(Locale.UK, "✓ %,d %s", r.total, r.word);
            case FAILED: return r.problem == null || r.problem.isEmpty() ? "Couldn't update" : r.problem;
            default: return "Waiting…";
        }
    }

    /** Share of the whole update done: the mean of the rows, with a failed section counted as dealt with. */
    static double overall(Collection<Row> rows) {
        if (rows == null || rows.isEmpty()) return 1;
        double sum = 0; boolean busy = false;
        for (Row r : rows) {
            if (r.state == FAILED) { sum += 1; continue; }
            if (r.state != DONE) busy = true;
            sum += r.state == PREPARING ? 0.98 : fraction(r);
        }
        double v = sum / rows.size();
        return busy ? Math.min(0.99, v) : 1;
    }
}
