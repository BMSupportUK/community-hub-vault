function orderBrowse(items,kind,mode='added'){
 const rows=[...items];
 if(kind==='live'||mode==='default')return rows;
 return rows.sort((a,b)=>mode==='az'?a.name.localeCompare(b.name):mode==='za'?b.name.localeCompare(a.name):mode==='rating'?b.rating-a.rating:b.added-a.added);
}
const RECENT_CATEGORY_ID='__bm_recently_added__';
const RECENT_CATEGORY_NAME='Recently Added';
function recentItems(items,kind,recentSeries=[]){
 const firstSeen=new Map((Array.isArray(recentSeries)?recentSeries:[]).map(r=>[String(r.id),Number(r.added)]));
 return (Array.isArray(items)?items:[]).map(item=>{
  const added=kind==='series'?firstSeen.get(String(item.id)):Number(item.providerAdded||0);
  return {...item,added};
 }).filter(item=>Number.isFinite(item.added)&&item.added>0).sort((a,b)=>b.added-a.added||String(a.name||'').localeCompare(String(b.name||''))).slice(0,50);
}
function withRecentlyAdded(data,kind,recentSeries=[]){
 if(kind==='live')return data;
 return {...data,categories:[{id:RECENT_CATEGORY_ID,name:RECENT_CATEGORY_NAME},...(data.categories||[]).filter(c=>c.id!==RECENT_CATEGORY_ID)],recent:recentItems(data.items,kind,recentSeries)};
}
function pinRecentlyAdded(categories){
 const rows=categories||[];const recent=rows.find(c=>c.id===RECENT_CATEGORY_ID);
 return recent?[recent,...rows.filter(c=>c.id!==RECENT_CATEGORY_ID)]:rows;
}
function defaultCategory(categories,kind){
 const rows=categories||[];
 if((kind==='film'||kind==='series')&&rows.some(c=>c.id===RECENT_CATEGORY_ID))return RECENT_CATEGORY_ID;
 const pattern=kind==='live'?/^uk\s*\|\s*free\s*to\s*air/i:kind==='film'?/\bcinema\b/i:kind==='series'?/\brecommend(?:ed)?\b/i:null;
 return (pattern&&rows.find(c=>pattern.test(c.name))||rows[0])?.id||'all';
}
function surfaceRows(value){
 if(!Array.isArray(value)||value.length>3)return [];
 return value.filter(r=>Number.isInteger(r.index)&&r.index>=0&&r.index<3&&['x','y','width','height'].every(k=>Number.isFinite(r[k])&&r[k]>=0&&r[k]<=1)&&r.x+r.width<=1.001&&r.y+r.height<=1.001).map(r=>({...r,visible:r.visible===true}));
}
// Screen-pixel box for a pane; null when it is too small to draw into. libVLC's
// video output fails if its window is squashed to ~0px mid-play (preview → full screen
// relayout), which ended the stream and forced a reconnect, so tiny boxes hide instead.
function paneBox(row,width,height){const x=Math.round(row.x*width),y=Math.round(row.y*height),w=Math.round(row.width*width),h=Math.round(row.height*height);return row.visible&&w>=16&&h>=16?{x,y,w,h}:null;}
/** 1204 -> "1,204" without relying on the runtime's locale data. */
function thousands(n){const s=String(Math.max(0,Math.floor(Number(n)||0)));return s.replace(/\B(?=(\d{3})+(?!\d))/g,',');}
/** "1,204 channels · 8,432 films" — what a playlist update has finished so far. */
function countLine(counts){return (counts||[]).filter(c=>c&&Number.isFinite(c.n)&&c.n>=0&&c.word).map(c=>thousands(c.n)+' '+c.word).join(' · ');}

module.exports={orderBrowse,surfaceRows,defaultCategory,paneBox,recentItems,withRecentlyAdded,pinRecentlyAdded,thousands,countLine,RECENT_CATEGORY_ID,RECENT_CATEGORY_NAME};