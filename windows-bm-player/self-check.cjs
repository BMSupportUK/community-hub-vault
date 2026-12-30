// Settings › Check my connection (Android SelfCheck, same wording): one plain line per check and
// one verdict saying what to do. Notes never hold the service address or login.
const OK='ok',WARN='warn',FAIL='fail';
const ORDER=['internet','website','service','speed','vpn','device'];
const LABELS={internet:'Internet connection',website:'BM Support website',service:'TV service and login',speed:'Speed',vpn:'VPN',device:'Device'};
const row=(id,status,note)=>({id,status,note});
const date=ms=>new Date(ms).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
const internet=connected=>connected?row('internet',OK,'Connected'):row('internet',FAIL,'Not connected');
const website=reachable=>reachable?row('website',OK,'Reachable'):row('website',FAIL,"Can't be reached from this device");
function service(answered,accepted,expiryMs,now=Date.now()){
 if(!answered)return row('service',FAIL,"The TV service isn't answering");
 if(!accepted)return row('service',FAIL,"Your login wasn't accepted");
 if(!(expiryMs>0))return row('service',OK,'Working · no expiry date');
 if(expiryMs<=now)return row('service',FAIL,'Your subscription ended on '+date(expiryMs));
 if((expiryMs-now)/86400000<=7)return row('service',WARN,'Working · subscription ends on '+date(expiryMs));
 return row('service',OK,'Working · subscription runs to '+date(expiryMs));
}
function speed(pingMs,downKbps){
 if(!(downKbps>0))return row('speed',WARN,"Couldn't measure the speed");
 const mbps=(downKbps/1000).toFixed(1)+' Mbps download'+(pingMs>0?' · '+pingMs+' ms response':'');
 if(downKbps<3000)return row('speed',FAIL,mbps+' — too slow for TV');
 if(downKbps<8000)return row('speed',WARN,mbps+' — HD channels may buffer');
 if(pingMs>150)return row('speed',WARN,mbps+' — slow response');
 return row('speed',OK,mbps+(downKbps<25000?' — fine for HD':' — fine for HD and 4K'));
}
const vpn=(owned,on)=>row('vpn',OK,!owned?'Not on this account':on?'On':'Off');
function device(freeMemoryMb,freeStorageMb,version,latest,updateWaiting){
 const parts=[freeMemoryMb+' MB memory free',freeStorageMb+' MB storage free','version '+version];
 let warn=freeMemoryMb<150||freeStorageMb<200;
 if(updateWaiting){warn=true;parts.push('update '+latest+' waiting');}
 return row('device',warn?WARN:OK,parts.join(' · '));
}
function verdict(rows){
 const find=id=>rows.find(r=>r.id===id),is=(id,status)=>find(id)?.status===status;
 if(is('internet',FAIL))return "Your internet isn't connected. Check your Wi-Fi or cable, then try again.";
 if(is('website',FAIL))return "Your internet is on but BM Support can't be reached. Restart your router, and switch the VPN off if it is on.";
 const s=find('service');
 if(s?.status===FAIL){
  if(s.note.startsWith('Your subscription ended'))return s.note+'. Renew it at bmsupport.uk to carry on watching.';
  if(s.note.startsWith('Your login'))return "Your service login wasn't accepted. It may have expired or be in use on too many devices — send this to BM Support.";
  return "The TV service isn't answering right now. This is not your internet — please try again shortly.";
 }
 if(is('speed',FAIL))return 'Your internet is too slow for TV. Move the computer closer to the router or use a cable.';
 if(is('speed',WARN))return find('speed').note.startsWith("Couldn't")?"Everything answered, but the speed couldn't be measured. Try the check again.":'Your internet is too slow for HD channels — move the computer closer to the router or use a cable.';
 const d=find('device');
 if(d?.status===WARN)return d.note.includes('waiting')?'Everything is working. A BM Player update is waiting — download it from bmsupport.uk.':"Everything is working, but this computer is running low on space or memory. Restart it, and close programs you don't use.";
 if(is('service',WARN))return 'Everything is working. Your subscription ends soon — renew at bmsupport.uk.';
 return "Everything looks fine. If something still won't play, use Report a problem on that channel, film or episode.";
}
/** What is sent to the website: fixed ids, capped notes, no address or login. */
function report(rows,deviceName,version){
 return {action:'self_check',checks:ORDER.map(id=>rows.find(r=>r.id===id)).filter(Boolean).map(r=>({id:r.id,status:r.status,note:String(r.note).slice(0,200)})),verdict:verdict(rows).slice(0,300),device:String(deviceName||'').slice(0,80),version:String(version||'').slice(0,20)};
}
module.exports={OK,WARN,FAIL,ORDER,LABELS,internet,website,service,speed,vpn,device,verdict,report};
