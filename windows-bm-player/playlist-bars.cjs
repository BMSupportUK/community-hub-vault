/** One moving bar per playlist section in the update pop-up; Android PlaylistBars.java follows the same rule. */
const START=0.05,CAP=0.95;
const thousands=n=>Number(n||0).toLocaleString('en-GB');
function row(kind,label,word,previous){return {kind,label,word,previous:Math.max(0,Number(previous)||0),state:'waiting',received:0,bytes:0,total:0};}
function indeterminate(r){return r.state==='downloading'&&!(r.previous>0);}
function fraction(r){
 if(r.state==='downloading')return r.previous>0?Math.min(CAP,START+(CAP-START)*Math.min(1,r.received/r.previous)):START;
 return r.state==='preparing'||r.state==='done'?1:0;
}
function text(r){
 if(r.state==='downloading')return r.received<=0&&r.bytes<=0?'Starting…':thousands(r.received)+' '+r.word+' · '+(r.bytes/1048576).toFixed(2)+' MB';
 if(r.state==='preparing')return 'Preparing…';
 if(r.state==='done')return '✓ '+thousands(r.total)+' '+r.word;
 if(r.state==='failed')return r.problem||"Couldn't update";
 return 'Waiting…';
}
function overall(rows){
 if(!rows||!rows.length)return 1;
 let sum=0,busy=false;
 for(const r of rows){if(r.state==='failed'){sum+=1;continue;}if(r.state!=='done')busy=true;sum+=r.state==='preparing'?0.98:fraction(r);}
 return busy?Math.min(0.99,sum/rows.length):1;
}
/** What the renderer draws: no counts logic there. */
function view(rows){return rows.map(r=>({kind:r.kind,label:r.label,state:r.state,fraction:fraction(r),indeterminate:indeterminate(r),text:text(r)}));}
module.exports={START,CAP,row,indeterminate,fraction,text,overall,view};
