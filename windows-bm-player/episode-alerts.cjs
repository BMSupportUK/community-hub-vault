// New-episode detection for favourite series. The first successful read is a quiet baseline.
const MAX_SERIES_PER_CHECK=12;
const CHECK_INTERVAL_MS=30*60*1000;
const MAX_EPISODES_PER_SERIES=5000;
const clean=value=>String(value??'').trim().replace(/\s+/g,' ');
function slotPart(value){
 const part=clean(value);
 if(/^0*\d+$/.test(part))return part.replace(/^0+(?=$|\d)/,'')||'0';
 if(/^0*\d+\.0+$/.test(part))return (part.replace(/^0+(?=$|\d)/,'')||'0').replace(/\.0+$/,'');
 return part.toLowerCase();
}
function episodes(response){
 const found=new Map(),seasons=response?.episodes;
 if(!seasons||typeof seasons!=='object'||Array.isArray(seasons))return [];
 for(const [rawSeason,rows] of Object.entries(seasons)){
  if(found.size>=MAX_EPISODES_PER_SERIES)break;
  if(!Array.isArray(rows))continue;
  const season=clean(rawSeason);
  for(const row of rows){
   if(found.size>=MAX_EPISODES_PER_SERIES)break;
   if(!row||typeof row!=='object')continue;
   const number=clean(row.episode_num),title=clean(row.title),id=clean(row.id);
   let key;
   if(season&&number)key='slot:'+slotPart(season)+':'+slotPart(number);
   else if(id)key='id:'+id;
   else if(title)key='title:'+slotPart(season)+':'+title.toLowerCase();
   else continue;
   if(!found.has(key))found.set(key,{key,season:slotPart(season),number:slotPart(number),title});
  }
 }
 return [...found.values()];
}
function previousSeen(state){
 if(typeof state!=='string')return null;
 try{
  const rows=JSON.parse(state)?.seen;
  if(!Array.isArray(rows))return null;
  return new Set(rows.map(clean).filter(Boolean));
 }catch{return null;}
}
function serialise(seen){return JSON.stringify({seen:[...seen]});}
function compare(previous,response){
 const current=episodes(response),before=previousSeen(previous);
 if(before===null){
  // Empty or malformed first replies stay unset, so a restored back catalogue is not announced.
  if(!current.length)return{state:previous,save:false,baseline:false,added:[]};
  return{state:serialise(current.map(episode=>episode.key)),save:true,baseline:true,added:[]};
 }
 // A temporary empty reply must not make restored episodes look new next time.
 if(!current.length&&before.size)return{state:previous,save:false,baseline:false,added:[]};
 const added=[],next=new Set(before);
 for(const episode of current)if(!next.has(episode.key)){next.add(episode.key);added.push(episode);}
 const state=serialise(next);
 return{state,save:state!==previous,baseline:false,added};
}
function favouriteSeries(items){
 const seen=new Set(),series=[];
 for(const item of Array.isArray(items)?items:[]){
  const id=clean(item?.id);
  if(item?.kind!=='series'||!/^[A-Za-z0-9._-]{1,80}$/.test(id)||seen.has(id))continue;
  seen.add(id);series.push({...item,id});
  if(series.length>=500)break;
 }
 return series;
}
function batch(items,offset){
 const series=favouriteSeries(items);
 if(!series.length)return{items:[],nextOffset:0};
 const start=((Number(offset)||0)%series.length+series.length)%series.length;
 const count=Math.min(MAX_SERIES_PER_CHECK,series.length-start),selected=[];
 for(let i=0;i<count;i++)selected.push(series[start+i]);
 return{items:selected,nextOffset:(start+count)%series.length};
}
function label(episode){
 const parts=[];
 if(episode.number){if(episode.season)parts.push('Season '+episode.season);parts.push('Episode '+episode.number);}
 let text=parts.join(' · ');
 const title=clean(episode.title);
 if(title&&(!text||!new RegExp('^(episode\\s*)?'+episode.number+'$','i').test(title)))text+=(text?' — ':'')+title;
 return text||title||'New episode';
}
function heading(count){return count===1?'New episode':count+' new episodes';}
function summary(seriesName,added){
 const lines=[clean(seriesName),...added.slice(0,3).map(label)];
 if(added.length>3)lines.push('+ '+(added.length-3)+' more');
 return lines.join('\n');
}
module.exports={MAX_SERIES_PER_CHECK,CHECK_INTERVAL_MS,episodes,compare,favouriteSeries,batch,label,heading,summary};
