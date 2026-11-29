package uk.bmsupport.player;
import org.junit.Test;
import static org.junit.Assert.*;
public class OfflineSlateTest {
 @Test public void silentPictureIsOffline(){assertTrue(OfflineSlate.looks(true,0,0));}
 @Test public void liveChannelWithSoundIsNot(){assertFalse(OfflineSlate.looks(true,1,723));}
 @Test public void soundDecodedWithoutTrackCountIsNot(){assertFalse(OfflineSlate.looks(true,0,50));}
 @Test public void noPictureYetIsNot(){assertFalse(OfflineSlate.looks(false,0,0));}
}
