package uk.bmsupport.helperactivator;

/** One visible stage at a time; only a real verified activation can finish. */
final class SetupWizard {
    enum Step { CHOOSE, DEBUGGING, CONNECT, DONE }
    Step step = Step.CHOOSE;
    String device;
    boolean ready;

    void choose(String value) {
        if (step != Step.CHOOSE || !("amazon".equals(value) || "android".equals(value))) return;
        device = value;
        step = Step.DEBUGGING;
    }

    void debuggingConfirmed() { if (step == Step.DEBUGGING) step = Step.CONNECT; }

    void completed(boolean verified) {
        if (step != Step.CONNECT || !verified) return;
        ready = true;
        step = Step.DONE;
    }

    void back() {
        if (step == Step.CONNECT) step = Step.DEBUGGING;
        else if (step == Step.DEBUGGING) { step = Step.CHOOSE; device = null; }
    }

    void reset() { step = Step.CHOOSE; device = null; ready = false; }
}
