package uk.bmsupport.player;

import static org.junit.Assert.*;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.annotation.Config;

@RunWith(RobolectricTestRunner.class)
@Config(sdk=34, application=PlayerApplication.class)
public class RecentlyAddedTest {
    private MainActivity.Item item(String kind, String id, String name, long added) {
        MainActivity.Item it = new MainActivity.Item(kind, id, name, "mp4", "1");
        it.added = added;
        return it;
    }

    @Test public void filmsUseProviderAddedDatesNewestFirstAndSkipMissingDates() {
        List<MainActivity.Item> items = new ArrayList<>();
        items.add(item("film", "1", "Older", 100));
        items.add(item("film", "2", "No date", 0));
        items.add(item("film", "3", "Newest", 300));
        items.add(item("film", "4", "Middle", 200));
        List<MainActivity.Item> out = RecentlyAdded.films(items);
        assertEquals(3, out.size());
        assertEquals("3", out.get(0).id);
        assertEquals("4", out.get(1).id);
        assertEquals("1", out.get(2).id);
    }

    @Test public void seriesOnlyIncludesWebsiteFirstSeenIdsNotEpisodeChanges() {
        List<MainActivity.Item> items = new ArrayList<>();
        items.add(item("series", "10", "Existing series", 999999));
        items.add(item("series", "20", "New series", 1));
        Map<String, Long> firstSeen = new HashMap<>();
        firstSeen.put("20", 500L);
        List<MainActivity.Item> out = RecentlyAdded.series(items, firstSeen);
        assertEquals(1, out.size());
        assertEquals("20", out.get(0).id);
        assertEquals(500L, out.get(0).added);
    }

    @Test public void recentCategoryIsLimitedToFiftyTitles() {
        List<MainActivity.Item> items = new ArrayList<>();
        for (int i = 1; i <= 60; i++) items.add(item("film", String.valueOf(i), "Film " + i, i));
        assertEquals(50, RecentlyAdded.films(items).size());
        assertEquals("60", RecentlyAdded.films(items).get(0).id);
    }

    @Test public void parsesOnlyValidRecentSeriesIds() throws Exception {
        Map<String, Long> out = RecentlyAdded.parseSeries("{\"items\":[{\"id\":\"12\",\"added\":123},{\"id\":\"bad\",\"added\":456},{\"id\":\"13\",\"added\":0}]}");
        assertEquals(1, out.size());
        assertEquals(Long.valueOf(123), out.get("12"));
    }
}
