package uk.bmsupport.remote;

/**
 * Keeps one Helper code request across screen resumes and identifies stale replies.
 * Only the customer's explicit New code action begins another request.
 */
final class PairingCodeGuard {
    private boolean requested;
    private int serial;

    boolean shouldStart() {
        return !requested;
    }

    int begin() {
        requested = true;
        return ++serial;
    }

    boolean isCurrent(int request) {
        return requested && request == serial;
    }
}
