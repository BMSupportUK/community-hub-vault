// The last few searches on this computer, offered as one-press buttons (Android RecentSearches).
// Nothing is remembered while the adult section is unlocked.
const MAX=8,MIN_LENGTH=3,MAX_LENGTH=60;
function list(saved){return (Array.isArray(saved)?saved:[]).map(s=>String(s??'').trim()).filter(Boolean).slice(0,MAX);}
function add(saved,term,adultUnlocked){
 const old=list(saved);let t=String(term??'').trim().replace(/\s+/g,' ');
 if(adultUnlocked||t.length<MIN_LENGTH)return old;
 t=t.slice(0,MAX_LENGTH);
 return [t,...old.filter(s=>s.toLowerCase()!==t.toLowerCase())].slice(0,MAX);
}
module.exports={MAX,list,add};
