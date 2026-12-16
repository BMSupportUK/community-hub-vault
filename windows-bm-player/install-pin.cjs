// Website PIN on the Mac app's first opening (Windows asks in its installer instead). Shared by main process and tests.
// A computer that already had BM Player before this release is never asked: only a brand-new install is.
function needed({mac,markExists,storeExists}){return !!mac&&!markExists&&!storeExists;}
// An earlier install without the marker gets one, so later openings skip the check without reading the store again.
function shouldMark({mac,markExists,storeExists}){return !!mac&&!markExists&&!!storeExists;}
function clean(pin){const digits=String(pin==null?'':pin).replace(/[\s-]/g,'');return /^\d{6}$/.test(digits)?digits:null;}
function outcome(text){const t=String(text||'').trim();return t==='BM-PIN-OK'?'ok':t==='BM-PIN-WAIT'?'wait':t==='BM-PIN-NO'?'wrong':'offline';}
const MESSAGES={wrong:'That PIN is not right. Check the six digits on the BM Support website.',wait:'Too many wrong PINs were tried. Wait an hour, then try again.',offline:"Couldn't reach BM Support. Check the internet and try again.",digits:'Enter all 6 digits of your website PIN.'};
module.exports={needed,shouldMark,clean,outcome,MESSAGES};
