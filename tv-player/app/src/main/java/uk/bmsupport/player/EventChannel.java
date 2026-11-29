package uk.bmsupport.player;
import java.util.Calendar;
import java.util.ArrayList;
import java.util.List;
import java.util.TimeZone;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
/** Daily feed display only: original channel identity remains untouched. */
final class EventChannel {
 private static final Pattern FEED=Pattern.compile("^\\s*(\\d{1,4})\\s*\\|\\s*(.*)$");
 private static final Pattern TIME=Pattern.compile("(?:^|\\s)([01]?\\d|2[0-3]):([0-5]\\d)(?=\\s|$)");
 private static final Pattern DATE_TAIL=Pattern.compile("\\s*(?:[|·–-]\\s*)?\\(?\\[?(?:(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)(?:day)?[, ]+)?(?:\\d{1,2}[/.-]\\d{1,2}(?:[/.-]\\d{2,4})?|\\d{1,2}\\s+(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)(?:\\s+\\d{4})?)\\]?\\)?\\s*$",Pattern.CASE_INSENSITIVE);
 /** Today's Live Events show the title only: start times ("17:00", "12AM", "@ 19:30 UK", "(17:00 - 19:00)") are dropped from labels and guide boxes. Kept in step with event-channel.cjs eventTitle. */
 private static final String T="(?:(?:[01]?\\d|2[0-3]):[0-5]\\d(?:\\s*[ap]\\.?m\\.?)?|(?:0?[1-9]|1[0-2])(?:[.:][0-5]\\d)?\\s*[ap]\\.?m\\.?)";
 private static final Pattern TIME_ANY=Pattern.compile("(?:^|\\s|(?<=[|(\\[@]))(?:(?:ko|kick[- ]?off|starts?)\\s*:?\\s*)?[(\\[]?"+T+"(?:\\s*(?:[-–]|to)\\s*"+T+")?(?:\\s*(?:uk|gmt|bst|cet|et|est|pt))?[)\\]]?(?=$|[\\s|)\\]@,])",Pattern.CASE_INSENSITIVE);
 private static String tidy(String s){return s.replaceAll("\\(\\s*\\)|\\[\\s*\\]"," ").replaceAll("\\s*@\\s*(?=$|[|·–-])"," ").replaceAll("^[\\s|·–@:,-]+|[\\s|·–@:,-]+$","").replaceAll("\\s{2,}"," ").trim();}
 static String title(String text){if(text==null)return "";return tidy(DATE_TAIL.matcher(tidy(TIME_ANY.matcher(text).replaceAll(" "))).replaceFirst(""));}
 private static final Pattern DATE_ANY=Pattern.compile(DATE_TAIL.pattern().replaceFirst("^\\\\s\\*","").replaceFirst("\\\\s\\*\\$$",""),Pattern.CASE_INSENSITIVE);
 /** Channel list never shows a date in the name; identity/playback keep the original name. */
 static String name(String name){return DATE_ANY.matcher(name).replaceAll(" ").replaceAll("\\(\\s*\\)|\\[\\s*\\]"," ").replaceAll("\\s{2,}"," ").replaceAll("\\s*[|·–-]\\s*$","").trim();}
 /** A channel whose name is only a date (a provider day divider, e.g. "##### SATURDAY 28TH NOVEMBER #####") is never listed as a channel. */
 private static final Pattern DAY_WORD=Pattern.compile("(?i)\\b(?:(?:mon|tues?|wed(?:nes)?|thu(?:rs?)?|fri|sat(?:ur)?|sun)(?:day)?|jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\b");
 private static final Pattern DAY_NUM=Pattern.compile("(?i)\\b(?:\\d{4}[/.-]\\d{1,2}[/.-]\\d{1,2}|\\d{1,2}[/.-]\\d{1,2}(?:[/.-]\\d{2,4})?|\\d{1,2}(?:st|nd|rd|th))\\b");
 private static final Pattern DAY_FILLER=Pattern.compile("(?i)\\b(?:today'?s?|tonight'?s?|tomorrow'?s?|live|events?|sports?|schedule|fixtures?|listings?|of|the|on|for|uk|gmt|bst|time|\\d{1,2}:\\d{2}|\\d{1,4})\\b");
 static boolean dateOnly(String name){
  if(name==null)return false;
  String s=name.replaceFirst("^\\s*\\d{1,4}\\s*\\|","");
  if(!DAY_WORD.matcher(s).find()&&!DAY_NUM.matcher(s).find())return false;
  String rest=DAY_FILLER.matcher(DAY_WORD.matcher(DAY_NUM.matcher(s).replaceAll(" ")).replaceAll(" ")).replaceAll(" ");
  return rest.replaceAll("[^\\p{L}\\p{N}]+","").isEmpty();
 }
 /** Today's Live Events channels show only their number wherever channels are listed (Live TV list, guide, drawer); the event title is shown as the programme at its start time. */
 /** True for a Today's Live Events feed ("08 | ..."). */
 static boolean feed(String name){return name!=null&&FEED.matcher(name).matches();}
 static String shown(String name){return name!=null&&FEED.matcher(name).matches()?guideLabel(name,0):name;}
 /** Programme titles on Today's Live Events channels drop start times and dates; other channels are untouched. */
 static String progTitle(String channel,String t){return channel!=null&&t!=null&&FEED.matcher(channel).matches()?title(t):t;}
 /** TV guide side column: Today's Live Events channels show only their number; the event title sits in the guide box at its start time. */
 static String guideLabel(String name,int row){Matcher m=FEED.matcher(name);return m.matches()?m.group(1):label(name,row);}
 static String listName(String name){return FEED.matcher(name).matches()?guideLabel(name,0):name(name);}
 static String label(String name,int row){Matcher m=FEED.matcher(name);if(m.matches()){String t=title(TIME.matcher(m.group(2).trim()).replaceFirst(" ").trim());return t.isEmpty()?m.group(1):m.group(1)+"  "+t;}return (row+1)+"  "+name(name);}
 static GuideGridView.Prog programme(String name,long now){
  Matcher m=FEED.matcher(name);if(!m.matches())return null;
  String text=m.group(2).trim();Matcher t=TIME.matcher(text);if(!t.find())return null;
  String title=title(text.substring(0,t.start())+" "+text.substring(t.end()));if(title.isEmpty())return null;
  Calendar date=Calendar.getInstance(TimeZone.getTimeZone("Europe/London"));date.setTimeInMillis(now*1000);
  date.set(Calendar.HOUR_OF_DAY,Integer.parseInt(t.group(1)));date.set(Calendar.MINUTE,Integer.parseInt(t.group(2)));date.set(Calendar.SECOND,0);date.set(Calendar.MILLISECOND,0);
  long start=date.getTimeInMillis()/1000;
  // Match saved fixtures' three-hour fallback when no finish time is supplied.
  return new GuideGridView.Prog(title,start,start+10800);
 }
 static List<GuideGridView.Prog> listings(String name,List<GuideGridView.Prog> rows,long now){
  if(!FEED.matcher(name).matches())return rows;
  List<GuideGridView.Prog> programmes=new ArrayList<>();
  for(GuideGridView.Prog p:rows){GuideGridView.Prog clean=new GuideGridView.Prog(title(p.title),p.st,p.en);clean.desc=p.desc;programmes.add(clean);}
  if(rows.isEmpty()){GuideGridView.Prog p=programme(name,now);if(p!=null)programmes.add(p);}
  programmes.sort((a,b)->Long.compare(a.st,b.st));
  long from=now-10800,to=now+129600;
  for(GuideGridView.Prog p:programmes){from=Math.min(from,p.st);to=Math.max(to,p.en);}
  long at=from;
  List<GuideGridView.Prog> out=new ArrayList<>();
  for(GuideGridView.Prog p:programmes){
   if(p.en<=from||p.st>=to)continue;
   if(p.st>at)out.add(new GuideGridView.Prog("No Event Scheduled",at,p.st));
   out.add(p);at=Math.max(at,p.en);
  }
  if(at<to)out.add(new GuideGridView.Prog("No Event Scheduled",at,to));
  return out;
 }
}