package uk.bmsupport.player;

import static org.junit.Assert.assertEquals;
import org.junit.Test;

public class FilmPictureTest {
    @Test public void startsOnStretch() { assertEquals("stretch", FilmPicture.norm(null)); }
    @Test public void cyclesStretchFitZoom() {
        assertEquals("fit", FilmPicture.next("stretch"));
        assertEquals("zoom", FilmPicture.next("fit"));
        assertEquals("stretch", FilmPicture.next("zoom"));
    }
}
