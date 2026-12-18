package uk.bmsupport.player;
import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.annotation.Config;
import static org.junit.Assert.*;
@RunWith(RobolectricTestRunner.class) @Config(sdk=34)
public class FixtureGuideTest {
 @Test public void sportsFixturesAreAuthoritative() throws Exception { JSONArray rows=new JSONArray().put("Fixture");assertSame(rows,FixtureGuide.listings("Coupang | Event 1",()->new JSONObject().put("source","sports").put("epg_listings",rows))); }
 @Test public void ordinaryChannelsNeverRequestWebsite() { assertNull(FixtureGuide.listings("BBC One",()->{fail("ordinary provider EPG");return null;})); }
 @Test public void unmatchedAndFailedReadsAllowProviderFallback() { assertNull(FixtureGuide.listings("Celtic TV",()->new JSONObject().put("source","none")));assertNull(FixtureGuide.listings("DAZN CA 18",()->{throw new Exception();})); }
 @Test public void tntSportChannelsKeepTheProviderGuide() { for (String n : new String[]{"TNT Sport 1 | FHD |","TNT Sports 1","TNT Sport 10 | SD |"}) { assertFalse(FixtureGuide.candidate(n)); assertNull(FixtureGuide.listings(n,()->{fail("real TNT guide comes from the provider");return null;})); } }
 @Test public void skySportAndUsaNetworkKeepTheProviderGuide() { for (String n : new String[]{"Sky Sport 1 | FHD |","Sky Sport Premier League | HD |","Sky Sport 6","USA Network"}) assertFalse(n, FixtureGuide.candidate(n)); assertTrue(FixtureGuide.candidate("Rugby Pass 03 | Newcastle v Bath Rugby 19:45")); }
}
