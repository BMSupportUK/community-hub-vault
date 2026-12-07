package uk.bmsupport.player;

import java.util.Calendar;
import java.util.TimeZone;
import org.junit.Test;
import static org.junit.Assert.assertEquals;

public class IntroSeasonTest {
    private static Calendar day(int year, int month, int day) {
        Calendar value = Calendar.getInstance(TimeZone.getTimeZone("Europe/London"));
        value.clear();
        value.set(year, month, day, 12, 0, 0);
        return value;
    }

    @Test public void november30UsesTheNormalIntro() {
        assertEquals(R.raw.player_intro, IntroSeason.filmFor(day(2026, Calendar.NOVEMBER, 30)));
    }

    @Test public void december1UsesTheChristmasIntro() {
        assertEquals(R.raw.player_intro_christmas, IntroSeason.filmFor(day(2026, Calendar.DECEMBER, 1)));
    }

    @Test public void christmasDayUsesTheChristmasIntro() {
        assertEquals(R.raw.player_intro_christmas, IntroSeason.filmFor(day(2026, Calendar.DECEMBER, 25)));
    }

    @Test public void boxingDayUsesTheNormalIntro() {
        assertEquals(R.raw.player_intro, IntroSeason.filmFor(day(2026, Calendar.DECEMBER, 26)));
    }

    @Test public void christmasDatesRepeatEveryYear() {
        assertEquals(R.raw.player_intro_christmas, IntroSeason.filmFor(day(2031, Calendar.DECEMBER, 25)));
        assertEquals(R.raw.player_intro, IntroSeason.filmFor(day(2031, Calendar.DECEMBER, 26)));
    }
}
