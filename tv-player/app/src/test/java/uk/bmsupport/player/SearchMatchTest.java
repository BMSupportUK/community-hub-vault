package uk.bmsupport.player;

import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.RobolectricTestRunner;
import static org.junit.Assert.*;

@RunWith(RobolectricTestRunner.class)
@org.robolectric.annotation.Config(sdk = 34)
public class SearchMatchTest {
    @Test public void wordsMatchInAnyOrder() {
        assertTrue(SearchMatch.matches("Spider-Man: No Way Home", "man spider"));
        assertTrue(SearchMatch.matches("Spider-Man: No Way Home", "home spider"));
        assertFalse(SearchMatch.matches("Spider-Man: No Way Home", "spider batman"));
    }
    @Test public void accentsPunctuationAndClosedUpWordsAreIgnored() {
        assertTrue(SearchMatch.matches("Amélie", "amelie"));
        assertTrue(SearchMatch.matches("WALL·E", "wall e"));
        assertTrue(SearchMatch.matches("Spider-Man", "spiderman"));
        assertTrue(SearchMatch.matches("Marvel's Agents of S.H.I.E.L.D.", "marvels agents"));
    }
    @Test public void countryTagsDoNotStopAnExactOrStartingMatch() {
        assertEquals(SearchMatch.EXACT, SearchMatch.rank("UK: Sky Sports Main Event", "sky sports main event"));
        assertEquals(SearchMatch.STARTS, SearchMatch.rank("|UK| Sky Sports Main Event", "sky sports"));
    }
    @Test public void bestMatchesComeFirst() {
        int exact = SearchMatch.rank("Heat", "heat"), starts = SearchMatch.rank("Heat Wave", "heat"),
                words = SearchMatch.rank("Dead Heat", "heat"), inside = SearchMatch.rank("The Cheaters", "heat");
        assertEquals(SearchMatch.EXACT, exact);
        assertTrue(exact < starts && starts < words && words < inside);
    }
    @Test public void emptySearchMatchesNothing() {
        assertEquals(SearchMatch.NONE, SearchMatch.rank("Heat", "  "));
        assertEquals(SearchMatch.NONE, SearchMatch.rank(null, "heat"));
    }
    @Test public void recentSearchesKeepTheLastEightNewestFirstWithoutRepeats() {
        String json = "";
        for (int i = 1; i <= 10; i++) json = RecentSearches.add(json, "search " + i, false);
        json = RecentSearches.add(json, "SEARCH 5", false);
        java.util.List<String> list = RecentSearches.list(json);
        assertEquals(8, list.size());
        assertEquals("SEARCH 5", list.get(0));
        assertEquals("search 10", list.get(1));
        assertFalse(list.contains("search 5"));
        assertFalse(list.contains("search 1"));
    }
    @Test public void nothingIsRememberedWhileTheAdultSectionIsUnlockedOrForTinySearches() {
        String json = RecentSearches.add("", "family film", false);
        assertEquals(json, RecentSearches.add(json, "private search", true));
        assertEquals(json, RecentSearches.add(json, "ab", false));
        assertEquals(1, RecentSearches.list(json).size());
    }
}
