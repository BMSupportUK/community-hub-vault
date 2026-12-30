// Home-screen Continue Watching row (Android ContinueWatching): films and episodes started but not
// finished, newest first. Built from Recently watched, which never holds adult items or catch up.
const MAX=12;
const percent=p=>p?.duration>0?Math.min(100,Math.max(0,p.position)*100/p.duration):0;
function qualifies(kind,p,hiddenAt){
 if(kind!=='film'&&kind!=='episode')return false;
 if(!p||!(p.duration>0)||!(p.position>0)||p.position>=p.duration)return false;
 if(p.watched||percent(p)>=90)return false;
 return hiddenAt!==p.position;
}
/** progressFor(item) returns that item's saved {position,duration,watched}; hidden maps "kind:id" to the position it was removed at. */
function pick(recent,progressFor,hidden={},allowed=()=>true){
 const out=[],seen=new Set();
 for(const item of Array.isArray(recent)?recent:[]){
  if(out.length>=MAX)break;
  if(!item||!item.id)continue;
  const key=item.kind+':'+item.id;if(seen.has(key))continue;seen.add(key);
  const p=progressFor(item);
  if(!qualifies(item.kind,p,hidden?.[key]))continue;
  if(!allowed(item))continue;
  out.push({item,position:p.position,duration:p.duration,percent:Math.floor(percent(p)),left:left(p.position,p.duration)});
 }
 return out;
}
function left(position,duration){
 const mins=Math.floor(Math.max(0,duration-position)/60000);
 if(mins<1)return 'Under a minute left';
 if(mins<60)return mins+' min left';
 const h=Math.floor(mins/60),m=mins%60;
 return h+' h'+(m?' '+m+' min':'')+' left';
}
module.exports={MAX,qualifies,pick,left};
