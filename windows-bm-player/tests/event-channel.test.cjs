const {test,expect}=require('bun:test');
const {channelLabel,eventProgramme,eventGuide}=require('../event-channel.cjs');
test('numbered event lists the event name only',()=>{expect(channelLabel('08 | 09:30 FIA WEC (28/11/2026)',2)).toBe('08  FIA WEC');expect(channelLabel('02 |',2)).toBe('02');});
test('ordinary channel keeps its existing label',()=>expect(channelLabel('Sky Sports F1',2)).toBe('3  Sky Sports F1'));
test('leading time becomes today’s event start, not part of its title',()=>{const p=eventProgramme('08 | 09:30 FIA WEC ',Date.parse('2026-11-09T08:00:00Z'));expect(p.title).toBe('FIA WEC');expect(p.start).toBe(Date.parse('2026-11-09T09:30:00Z'));});
test('trailing time preserves title numbers',()=>{const p=eventProgramme('18 | OKTAGON 97: Severino vs. Holzer 17:00',Date.parse('2026-11-09T08:00:00Z'));expect(p.title).toBe('OKTAGON 97: Severino vs. Holzer');expect(p.start).toBe(Date.parse('2026-11-09T17:00:00Z'));});
test('UK summer start converts to UTC',()=>expect(eventProgramme('01 | 12:00 Trackside Live!',Date.parse('2026-07-01T08:00:00Z')).start).toBe(Date.parse('2026-07-01T11:00:00Z')));
test('empty or untimed channels never invent programme times',()=>{expect(eventProgramme('21 | ')).toBeNull();expect(eventProgramme('07 | Live Cycling')).toBeNull();});
test('daily event dates are removed without changing event numbers or supplied times',()=>{
 const now=Date.parse('2026-11-28T12:00:00Z');
 expect(eventProgramme('18 | OKTAGON 97 17:00 (28/11/2026)',now).title).toBe('OKTAGON 97');
 const rows=[{id:'real',title:'OKTAGON 97 | Sat, 28 Nov 2026',start:now,end:now+3600000}];
 const event=eventGuide('18 | ',rows,now).find(p=>p.id==='real');
 expect(event.title).toBe('OKTAGON 97');expect(event.start).toBe(now);expect(event.end).toBe(now+3600000);
 expect(rows[0].title).toBe('OKTAGON 97 | Sat, 28 Nov 2026');
});
test('empty daily feeds show No Event Scheduled',()=>{
 const now=Date.parse('2026-11-28T12:00:00Z'),rows=eventGuide('21 | ',[],now);
 expect(rows.map(p=>p.title)).toEqual(['No Event Scheduled']);expect(rows[0].start<=now&&rows[0].end>now).toBe(true);
});
test('daily feeds fill the gaps before and after an event',()=>{
 const now=Date.parse('2026-11-28T12:00:00Z'),rows=eventGuide('01 | 17:00 Live Racing 28/11',[],now);
 expect(rows.map(p=>p.title)).toEqual(['No Event Scheduled','Live Racing','No Event Scheduled']);
 expect(rows[0].end).toBe(rows[1].start);expect(rows[2].start).toBe(rows[1].end);
});
test('ordinary provider listings remain untouched',()=>{const rows=[{title:'News 28/11',start:1,end:2}];expect(eventGuide('BBC One',rows,100)).toBe(rows);});
test('channel list names drop dates',()=>{const {channelName}=require('../event-channel.cjs');expect(channelName('UK | Live Events 28/11/2026')).toBe('UK | Live Events');expect(channelName('Racing (Sat 28 Nov)')).toBe('Racing');expect(channelName('Sky Sports Main Event')).toBe('Sky Sports Main Event');});

test('date-only channels are not listed',()=>{const {dateOnly}=require('../event-channel.cjs');expect(dateOnly('##### 28/11/2026 #####')).toBe(true);expect(dateOnly('Today\'s Live Events - Sat 28 Nov')).toBe(true);expect(dateOnly('08 | 09:30 FIA WEC')).toBe(false);expect(dateOnly('Sky Sports F1')).toBe(false);});

test('provider day dividers in any wording are not listed',()=>{const {dateOnly}=require('../event-channel.cjs');
 for(const n of ['##### SATURDAY 28TH NOVEMBER #####','Saturday 28th November 2026','00 | Sat 28th Nov','--- 2026-11-28 ---','Todays Live Events - Saturday 28/11','*** Sunday 29th November - UK Time ***'])expect(dateOnly(n)).toBe(true);
 for(const n of ['08 | 09:30 FIA WEC','23 | WWE Crown Jewel | 17:00','12 | Toughman Contest | 12AM','19 | Manx ABC vs Merseyside 18:30 (Not guaranteed )','Super Sunday','NFL Sunday Ticket 08 |','Sky Sports Main Event'])expect(dateOnly(n)).toBe(false);});

test('event times never shown in the list or guide boxes',()=>{const {eventTitle}=require('../event-channel.cjs');
 expect(channelLabel('23 | WWE Crown Jewel | 17:00',0)).toBe('23  WWE Crown Jewel');expect(channelLabel('12 | Toughman Contest | 12AM',0)).toBe('12  Toughman Contest');
 const now=Date.parse('2026-11-28T12:00:00Z');expect(eventGuide('05 | ',[{id:'a',title:'Arsenal v Chelsea @ 19:30 UK',start:now,end:now+3600000}],now).find(p=>p.id==='a').title).toBe('Arsenal v Chelsea');
 expect(eventTitle('(17:00 - 19:00) Live Racing')).toBe('Live Racing');expect(eventTitle('UFC 300')).toBe('UFC 300');expect(eventTitle('Wolves 2-1 Spurs')).toBe('Wolves 2-1 Spurs');});
test('event channels list only their number, other channels unchanged, other channels unchanged',()=>{const {shownName,progTitle}=require('../event-channel.cjs');
 expect(shownName('08 | 09:30 FIA WEC')).toBe('08');expect(shownName('Sky Sports F1')).toBe('Sky Sports F1');
 expect(progTitle('08 | 09:30 FIA WEC','09:30 FIA WEC')).toBe('FIA WEC');expect(progTitle('BBC One','News 18:00')).toBe('News 18:00');});
