// Presentation-only daily feeds: retain the original name/id for matching and playback.
const DATE_TAIL=/\s*(?:[|·–-]\s*)?\(?\[?(?:(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)(?:day)?[, ]+)?(?:\d{1,2}[\/.-]\d{1,2}(?:[\/.-]\d{2,4})?|\d{1,2}\s+(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)(?:\s+\d{4})?)\]?\)?\s*$/i;
// Today's Live Events show the title only: start times (e.g. "17:00", "12AM", "@ 19:30 UK", "(17:00 - 19:00)") are dropped from labels and guide boxes.
const T="(?:(?:[01]?\\d|2[0-3]):[0-5]\\d(?:\\s*[ap]\\.?m\\.?)?|(?:0?[1-9]|1[0-2])(?:[.:][0-5]\\d)?\\s*[ap]\\.?m\\.?)";
const TIME_ANY=new RegExp("(?:^|\\s|(?<=[|(\\[@]))(?:(?:ko|kick[- ]?off|starts?)\\s*:?\\s*)?[(\\[]?"+T+"(?:\\s*(?:[-–]|to)\\s*"+T+")?(?:\\s*(?:uk|gmt|bst|cet|et|est|pt))?[)\\]]?(?=$|[\\s|)\\]@,])","gi");
const tidy=s=>s.replace(/\(\s*\)|\[\s*\]/g,' ').replace(/\s*@\s*(?=$|[|·–-])/g,' ').replace(/^[\s|·–@:,-]+|[\s|·–@:,-]+$/g,'').replace(/\s{2,}/g,' ').trim();
function eventTitle(title){return tidy(tidy(String(title||'').replace(TIME_ANY,' ')).replace(DATE_TAIL,''));}
function eventChannel(name){
 const match=/^\s*(\d{1,4})\s*\|\s*(.*)$/.exec(String(name||''));
 if(!match)return null;
 const text=match[2].trim(),time=/(?:^|\s)([01]?\d|2[0-3]):([0-5]\d)(?=\s|$)/.exec(text);
 return {number:match[1],title:eventTitle(time?text.replace(time[0],' ').trim():text),hour:time?Number(time[1]):null,minute:time?Number(time[2]):null};
}
const DATE_ANY=new RegExp(DATE_TAIL.source.replace(/\\s\*\$$/,'').replace(/^\\s\*/,''),'gi');
// Channel list never shows a date in the name; identity/playback keep the original name.
function channelName(name){return String(name||'').replace(DATE_ANY,' ').replace(/\(\s*\)|\[\s*\]/g,' ').replace(/\s{2,}/g,' ').replace(/\s*[|·–-]\s*$/,'').trim();}
// A channel whose name is only a date (a provider day divider, e.g. "##### SATURDAY 28TH NOVEMBER #####") is never listed as a channel.
const DAY_WORD=/\b(?:(?:mon|tues?|wed(?:nes)?|thu(?:rs?)?|fri|sat(?:ur)?|sun)(?:day)?|jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b/gi;
const DAY_NUM=/\b(?:\d{4}[\/.-]\d{1,2}[\/.-]\d{1,2}|\d{1,2}[\/.-]\d{1,2}(?:[\/.-]\d{2,4})?|\d{1,2}(?:st|nd|rd|th))\b/gi;
const DAY_FILLER=/\b(?:today'?s?|tonight'?s?|tomorrow'?s?|live|events?|sports?|schedule|fixtures?|listings?|of|the|on|for|uk|gmt|bst|time|\d{1,2}:\d{2}|\d{1,4})\b/gi;
function dateOnly(name){
 const s=String(name||'').replace(/^\s*\d{1,4}\s*\|/,'');
 if(!s.match(DAY_WORD)&&!s.match(DAY_NUM))return false;
 return s.replace(DAY_NUM,' ').replace(DAY_WORD,' ').replace(DAY_FILLER,' ').replace(/[^\p{L}\p{N}]+/gu,'')==='';
}
function channelLabel(name,row){const e=eventChannel(name);return e?(e.title?e.number+'  '+e.title:e.number):(row+1)+'  '+channelName(name);}
// TV guide side column: Today's Live Events channels show only their number; the event title sits in the guide box at its start time.
function guideLabel(name,row){const e=eventChannel(name);return e?e.number:channelLabel(name,row);}
// Today's Live Events channels show only their number wherever channels are listed; the event title is the programme at its start time.
function shownName(name){return eventChannel(name)?guideLabel(name,0):name;}
// Programme titles on Today's Live Events channels drop start times and dates; other channels are untouched.
function progTitle(channel,title){return eventChannel(channel)?eventTitle(title):title;}
function eventProgramme(name,now=Date.now()){
 const e=eventChannel(name);if(!e||!e.title||e.hour===null)return null;
 const parts=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now).map(p=>[p.type,p.value]));
 let start=Date.UTC(Number(parts.year),Number(parts.month)-1,Number(parts.day),e.hour,e.minute);
 const ukHour=Number(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',hour:'2-digit',hourCycle:'h23'}).format(start));
 start-=((ukHour-e.hour+24)%24)*3600000;
 // Match saved fixtures' three-hour fallback when the provider supplies no finish time.
 return {id:'event:'+start,title:e.title,desc:'',start,end:start+10800000};
}
function eventGuide(name,rows,now=Date.now()){
 if(!eventChannel(name))return rows;
 const fallback=rows.length?null:eventProgramme(name,now);
 const programmes=(rows.length?rows:fallback?[fallback]:[]).map(p=>({...p,title:eventTitle(p.title)})).sort((a,b)=>a.start-b.start);
 const from=Math.min(now-10800000,...programmes.map(p=>p.start)),to=Math.max(now+129600000,...programmes.map(p=>p.end)),out=[];
 let at=from;
 const gap=(start,end)=>({id:'no-event:'+start,title:'No Event Scheduled',desc:'',start,end});
 for(const p of programmes){
  if(p.end<=from||p.start>=to)continue;
  if(p.start>at)out.push(gap(at,p.start));
  out.push(p);at=Math.max(at,p.end);
 }
 if(at<to)out.push(gap(at,to));
 return out;
}
module.exports={guideLabel,shownName,progTitle,eventTitle,dateOnly,channelName,eventChannel,channelLabel,eventProgramme,eventGuide};