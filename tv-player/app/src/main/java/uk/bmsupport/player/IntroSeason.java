package uk.bmsupport.player;

import java.util.Calendar;

/** Chooses the bundled opening film from the device's local calendar date. */
final class IntroSeason {
    private IntroSeason() {}

    static boolean isChristmas(Calendar date) {
        return date.get(Calendar.MONTH) == Calendar.DECEMBER
            && date.get(Calendar.DAY_OF_MONTH) >= 1
            && date.get(Calendar.DAY_OF_MONTH) <= 25;
    }

    static int filmFor(Calendar date) {
        return isChristmas(date) ? R.raw.player_intro_christmas : R.raw.player_intro;
    }
}
