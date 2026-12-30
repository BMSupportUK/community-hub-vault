// Search matching shared by every desktop search box, in step with Android SearchMatch:
// words in any order, accents, punctuation and country tags ignored, best matches first.
const NONE=-1,EXACT=0,STARTS=1,WORDS=2,CONTAINS=3;
const LEAD_TAG=/^(?:\s*(?:\|[^|]{1,12}\||\[[^\]]{1,12}\]|\([^)]{1,12}\)|[A-Za-z]{2,4}\s*[:|]|[A-Za-z]{2,4}\s+-\s))+/;
function fold(value){return String(value??'').normalize('NFD').replace(/\p{M}+/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();}
function bareName(name){const s=String(name??'').trim();const stripped=s.replace(LEAD_TAG,'');return stripped.trim()?stripped:s;}
function rank(name,query){
 const q=fold(query);if(!q)return NONE;
 const full=fold(name);if(!full)return NONE;
 const bare=fold(bareName(name)),joined=full.replaceAll(' ',''),qJoined=q.replaceAll(' ','');
 let wordStarts=true;
 for(const t of q.split(' ')){
  if(!full.includes(t)&&!joined.includes(t)){if(joined.includes(qJoined)){wordStarts=false;continue;}return NONE;}
  if(!(' '+full).includes(' '+t))wordStarts=false;
 }
 if(bare===q||full===q)return EXACT;
 if(bare.startsWith(q)||full.startsWith(q))return STARTS;
 return wordStarts?WORDS:CONTAINS;
}
const matches=(name,query)=>rank(name,query)!==NONE;
/** Matching items, best match first; equal matches keep the order they came in. extra(item) lets Live TV keep its own name matches. */
function search(items,query,extra){
 const out=[];
 (items||[]).forEach((item,at)=>{let r=rank(item.name,query);if(r===NONE&&extra&&extra(item))r=CONTAINS;if(r!==NONE)out.push({item,r,at});});
 return out.sort((a,b)=>a.r-b.r||a.at-b.at).map(x=>x.item);
}
module.exports={NONE,EXACT,STARTS,WORDS,CONTAINS,fold,rank,matches,search};
