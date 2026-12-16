package uk.bmsupport.player;

/**
 * Website PIN on BM Player's first opening after an install or reinstall, asked before the device code is shown.
 * A Device that already holds a login (an update over a linked BM Player) is never asked.
 */
final class InstallPin {
    private InstallPin() {}

    static final String PREF = "install_pin_ok";
    static final String WRONG = "That PIN is not right. Check the six digits on the BM Support website.";
    static final String WAIT = "Too many wrong PINs were tried. Wait an hour, then try again.";
    static final String OFFLINE = "Couldn't reach BM Support. Check the internet and try again.";
    static final String DIGITS = "Enter all 6 digits of your website PIN.";

    /** Asked only while this install has never passed the PIN and holds no login. */
    static boolean needed(boolean passed, boolean hasLogin) { return !passed && !hasLogin; }

    /** An install that is already linked gets the marker, so a later unlink never asks. */
    static boolean shouldMark(boolean passed, boolean hasLogin) { return !passed && hasLogin; }

    /** Exactly six digits, or null. */
    static String clean(String pin) {
        String digits = pin == null ? "" : pin.replaceAll("[\\s-]", "");
        return digits.matches("\\d{6}") ? digits : null;
    }

    /** The website answers with a bare marker; anything else counts as unreachable, never as accepted. */
    static String outcome(String body) {
        String t = body == null ? "" : body.trim();
        return "BM-PIN-OK".equals(t) ? "ok" : "BM-PIN-WAIT".equals(t) ? "wait" : "BM-PIN-NO".equals(t) ? "wrong" : "offline";
    }

    static String message(String outcome) { return "wait".equals(outcome) ? WAIT : "wrong".equals(outcome) ? WRONG : OFFLINE; }
}
