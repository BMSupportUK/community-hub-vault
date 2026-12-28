package uk.bmsupport.player;
import org.junit.Test;
import java.nio.charset.StandardCharsets;
import static org.junit.Assert.*;
public class PlaylistDownloadTest {
    @Test public void countsAdvanceAcrossChunksWithoutCountingNestedOrQuotedBraces() {
        PlaylistDownload m = new PlaylistDownload();
        String raw = "[{\"name\":\"a } brace\",\"nested\":{\"a\":1}},{\"name\":\"second\"}]";
        byte[] bytes = raw.getBytes(StandardCharsets.UTF_8);
        int first = raw.indexOf(",{\"name\":\"second\"");
        m.push(bytes, first); assertEquals(1, m.count());
        for (int i = first; i < bytes.length; i++) m.push(new byte[]{bytes[i]}, 1);
        assertEquals(2, m.count()); assertEquals(bytes.length, m.bytes());
        assertEquals("1,204 channels received · 1.00 MB downloaded", PlaylistDownload.detail(1204, 1048576, "channels"));
    }
}