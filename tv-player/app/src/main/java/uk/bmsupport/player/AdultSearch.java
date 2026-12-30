package uk.bmsupport.player;

/** Home search lists adult categories only once a parental PIN exists and has been entered. */
final class AdultSearch {
    private AdultSearch() {}
    static boolean shown(boolean pinSet, boolean unlocked) { return pinSet && unlocked; }
}
