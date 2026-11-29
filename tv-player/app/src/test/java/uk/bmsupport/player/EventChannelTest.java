package uk.bmsupport.player;
import org.junit.Test;
import java.util.Collections;
import java.util.List;
import static org.junit.Assert.*;
public class EventChannelTest {
 @Test public void eventNameListedOnly(){assertEquals("08  FIA WEC",EventChannel.label("08 | 09:30 FIA WEC (28/11/2026)",2));}
 @Test public void ordinaryLabelsUnchanged(){assertEquals("3  Sky Sports F1",EventChannel.label("Sky Sports F1",2));}
 @Test public void leadingTimeBecomesProgrammeStart(){GuideGridView.Prog p=EventChannel.programme("08 | 09:30 FIA WEC ",1794211200L);assertEquals("FIA WEC",p.title);assertEquals(1794216600L,p.st);}
 @Test public void dateOnlyChannelHidden(){assertTrue(EventChannel.dateOnly("##### 28/11/2026 #####"));assertFalse(EventChannel.dateOnly("08 | 09:30 FIA WEC"));}
 @Test public void trailingTimeKeepsEventNumbers(){GuideGridView.Prog p=EventChannel.programme("18 | OKTAGON 97: Severino vs. Holzer 17:00",1794211200L);assertEquals("OKTAGON 97: Severino vs. Holzer",p.title);assertEquals(1794243600L,p.st);}
 @Test public void summerClockIsUK(){GuideGridView.Prog p=EventChannel.programme("01 | 12:00 Trackside Live!",1782892800L);assertEquals(1782903600L,p.st);}
 @Test public void noInventedStart(){assertNull(EventChannel.programme("21 | ",1794211200L));assertNull(EventChannel.programme("07 | Live Cycling",1794211200L));}
 @Test public void dateSuffixRemovedWithoutChangingEventNumber(){assertEquals("OKTAGON 97",EventChannel.programme("18 | OKTAGON 97 17:00 (28/11/2026)",1795867200L).title);}
 @Test public void suppliedTimesAndOriginalTitlePreserved(){
  GuideGridView.Prog source=new GuideGridView.Prog("OKTAGON 97 | Sat, 28 Nov 2026",1795867200L,1795870800L);
  List<GuideGridView.Prog> rows=EventChannel.listings("18 | ",Collections.singletonList(source),1795867200L);
  GuideGridView.Prog event=rows.get(1);assertEquals("OKTAGON 97",event.title);assertEquals(source.st,event.st);assertEquals(source.en,event.en);assertEquals("OKTAGON 97 | Sat, 28 Nov 2026",source.title);
 }
 @Test public void emptyFeedShowsNoEventScheduled(){List<GuideGridView.Prog> rows=EventChannel.listings("21 | ",Collections.emptyList(),1795867200L);assertEquals(1,rows.size());assertEquals("No Event Scheduled",rows.get(0).title);assertTrue(rows.get(0).st<=1795867200L&&rows.get(0).en>1795867200L);}
 @Test public void gapsBeforeAndAfterEvent(){List<GuideGridView.Prog> rows=EventChannel.listings("01 | 17:00 Live Racing 28/11",Collections.emptyList(),1795867200L);assertEquals(3,rows.size());assertEquals("No Event Scheduled",rows.get(0).title);assertEquals("Live Racing",rows.get(1).title);assertEquals("No Event Scheduled",rows.get(2).title);assertEquals(rows.get(0).en,rows.get(1).st);assertEquals(rows.get(1).en,rows.get(2).st);}
 @Test public void ordinaryListingsUntouched(){List<GuideGridView.Prog> rows=Collections.singletonList(new GuideGridView.Prog("News 28/11",1,2));assertSame(rows,EventChannel.listings("BBC One",rows,1795867200L));}
 @Test public void providerDayDividersHidden(){
  for(String n:new String[]{"##### SATURDAY 28TH NOVEMBER #####","Saturday 28th November 2026","00 | Sat 28th Nov","--- 2026-11-28 ---","Todays Live Events - Saturday 28/11","*** Sunday 29th November - UK Time ***"})assertTrue(n,EventChannel.dateOnly(n));
  for(String n:new String[]{"08 | 09:30 FIA WEC","23 | WWE Crown Jewel | 17:00","12 | Toughman Contest | 12AM","19 | Manx ABC vs Merseyside 18:30 (Not guaranteed )","Super Sunday","NFL Sunday Ticket 08 |","Sky Sports Main Event"})assertFalse(n,EventChannel.dateOnly(n));
 }
 @Test public void eventTimesNeverShownInListOrGuide(){
  assertEquals("23  WWE Crown Jewel",EventChannel.label("23 | WWE Crown Jewel | 17:00",0));
  assertEquals("12  Toughman Contest",EventChannel.label("12 | Toughman Contest | 12AM",0));
  List<GuideGridView.Prog> rows=EventChannel.listings("05 | ",Collections.singletonList(new GuideGridView.Prog("Arsenal v Chelsea @ 19:30 UK",1795867200L,1795870800L)),1795867200L);
  assertEquals("Arsenal v Chelsea",rows.get(1).title);
  assertEquals("Live Racing",EventChannel.title("(17:00 - 19:00) Live Racing"));
  assertEquals("UFC 300",EventChannel.title("UFC 300"));assertEquals("Wolves 2-1 Spurs",EventChannel.title("Wolves 2-1 Spurs"));
 }
 @Test public void eventNamesShownWithoutTimesEverywhere(){
  assertEquals("08",EventChannel.shown("08 | 09:30 FIA WEC"));assertEquals("08",EventChannel.listName("08 | 09:30 FIA WEC"));assertEquals("Sky Sports F1",EventChannel.shown("Sky Sports F1"));
  assertEquals("FIA WEC",EventChannel.progTitle("08 | 09:30 FIA WEC","09:30 FIA WEC"));assertEquals("News 18:00",EventChannel.progTitle("BBC One","News 18:00"));
 }
}
