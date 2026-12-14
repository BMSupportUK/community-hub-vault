package uk.bmsupport.remote;

/** A pairing code is issued only when the control component is current and enabled. */
public final class ControlGate {
    private ControlGate() {}

    public static boolean mayShowPairingCode(boolean needsInstall, boolean enabled) {
        return !needsInstall && enabled;
    }
}
