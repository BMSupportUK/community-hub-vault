const controls=require('../player-controls.cjs');
const {app,BrowserWindow,ipcMain,safeStorage,shell,dialog,powerSaveBlocker,powerMonitor,protocol,session:electronSession,systemPreferences}=require('electron');
const MAC=process.platform==='darwin';
const PLATFORM=MAC?{id:'mac',name:'Mac',device:'Mac BM Player'}:{id:'windows',name:'Windows',device:'Windows BM Player'};
require('./mac-engine.cjs').registerScheme(protocol);
const fs=require('node:fs');
const path=require('node:path');
const nodeNet=require('node:net');
const {pathToFileURL}=require('node:url');
const {execFile}=require('node:child_process');
const core=require('../core.cjs');
const {movieDescription}=require('../movie-description.cjs');
const deviceLock=require('../device-lock.cjs');
const gate=require('../account-gate.cjs').createAccountGate();
const startupRefresh=require('../startup-refresh.cjs').createStartupRefresh();
const {surfaceRows,countLine}=require('../playback-core.cjs');
const boost=require('../sound-boost.cjs');
const recovery=require('../stream-recovery.cjs');
const feedst=require('../feed-status.cjs');
const {isRadio}=require('../radio-channel.cjs');
const checkin=require('../checkin.cjs');
const broadband=require('../network-test.cjs');
const textScale=require('../text-scale.cjs'),selfCheck=require('../self-check.cjs'),searchMatch=require('../search-match.cjs'),recentSearches=require('../recent-searches.cjs');
// Settings › Text size: the whole window is scaled, so every screen follows it; Standard is exactly 1.
function applyTextSize(){try{if(win&&!win.isDestroyed())win.webContents.setZoomFactor(textScale.factor(store.settings?.textSize));}catch{}}
const categoryOrder=require('../category-order.cjs');
const catchupStart=require('../catchup-start.cjs');
const channelLink=require('../channel-link.cjs');
const watchreq=require('../watch-request.cjs');
const episodeAlerts=require('../episode-alerts.cjs');
const favouriteSync=require('../favourite-sync.cjs');
const episodeCrypto=require('node:crypto');
const nativeVpn=require('../vpn-native.cjs').createNative();
const vpn=require('../vpn.cjs').createVpn({site,native:nativeVpn,pinger:require('../vpn.cjs').tcpPinger(),changed:state=>send({type:'vpn',state})});
let vpnReady=null;
function prepareVpn(){if(!vpnReady)vpnReady=nativeVpn.init().then(()=>vpn.sync()).catch(()=>{send({type:'notice',message:'VPN could not connect. Switch it off or choose another server.'});});return vpnReady;}
require('./mac-engine.cjs').setTransport({fetch:(url,options)=>nativeVpn.fetch(url,options),stream:url=>nativeVpn.stream(url)});
let userVolume=100,audible=0;
function applyAudio(){if(!engine)return;for(const s of sessions)engine.volume(s.index,s.index===audible?boost.boostedVolume(userVolume,store.settings?.boost):0);}
function createEngine(w){const {MacEngine}=require('./mac-engine.cjs'),{BackupSwitch}=require('../backup-switch.cjs'),ua=()=>store.settings?.userAgent;if(MAC){const e=new MacEngine(w,ua);return new BackupSwitch(e,e);}let primary=null;try{const {EmbeddedVlc}=require('./embedded-vlc.cjs');primary=new EmbeddedVlc(w,{transport:url=>nativeVpn.stream(url)});primary.onStill=(index,src)=>send({type:'still',index,src});}catch{}return new BackupSwitch(primary,new MacEngine(w,ua));}
/** Main player gave up: hand the screen to the BM backup engine (once), keeping a film's place. */
function toBackup(session){
 if(session.backup||!engine?.useBackup)return false;
 const live=session.item.kind==='live';
 try{if(!engine.useBackup(session.index,session.urls[session.urlIndex]||session.urls[0],{steady:recovery.cushioned(session.recoveryName),buffer:live?recovery.liveBufferMs(store.settings?.buffer,session.recoveryName):recovery.bufferMs(store.settings?.buffer),resume:live?0:session.position||0,live}))return false;}catch{return false;}
 Object.assign(session,{backup:true,ready:false,failed:false,since:Date.now(),stallAt:0,reconnects:0,retryAt:0,stallTimes:[],stillSince:0,lastPos:undefined,subCheck:false});
 applyAudio();send({type:'notice',message:'The main player couldn\'t play this, so the BM backup engine has taken over.'});
 return true;
}
const SITE='https://bmsupport.uk';
let win,store={},file,lastInput=Date.now(),promptedAt=0,excessSince=0,excessReported=false,linkCode='',maintenance=null;
let sportsSnapshot=null;
let sessions=[],awake=null,pollBusy=false,pollStarted=0,checkBusy=false,engine=null;
let lastSystemIdle=0,refreshPromise=null;
const page=path.join(__dirname,'../dist/index.html');
const cache=new Map(),pending=new Map();
function save(){ if(store.unlinked)deviceLock.wipeStore(store);if(!safeStorage.isEncryptionAvailable())throw new Error(PLATFORM.name+' credential protection unavailable.'); fs.writeFileSync(file,safeStorage.encryptString(JSON.stringify(store))); }
function send(data){ if(store.unlinked&&!['state','unlinked'].includes(data.type))return;if(win&&!win.isDestroyed())win.webContents.send('player:event',data); }
function key(item){return core.watchKey(store.dns||'',store.user||'',item.kind,item.id);}
let pinPassed=false,pinNeed=null,linkVerified=false;
const installPin=require('../install-pin.cjs');let installPinNeeded=false,installMark='';
let pinSetup=false,pinDigits=4,pinFallback=false,totpSetup=false,totpData=null;
function refreshAtStartup(){startupRefresh.run({token:store.token,user:store.user,unlocked:gate.unlocked,pinPassed,linkVerified},()=>refresh(true).catch(e=>{send({type:'progress',message:'Could not update playlists. Try Refresh again.',percent:100});send({type:'notice',message:require('../safe-error.cjs').forScreen(e.message,'Could not update playlists. Try again.')});}));}
async function afterPin(){if(totpSetup){try{totpData=await site({action:'totp_start'});return publicState();}catch(e){if(!/already set up/i.test(String(e&&e.message)))throw e;totpSetup=false;}}pinPassed=true;refreshAtStartup();return publicState();}
async function checkPin(){pinSetup=false;totpSetup=false;totpData=null;pinNeed=false;pinPassed=true;store.pinRequired=false;send({type:'state',state:publicState()});refreshAtStartup();}
function publicState(){
 if(store.unlinked)return {unlinked:true,linked:false,locked:true,signedIn:false,favourites:[],recent:[],progress:{},reminders:[],playing:[],major:[],announcement:null};
 const a=store.account||{};
 const expiry=Number(a.exp_date)*1000;
 return {platform:PLATFORM.id,installPin:installPinNeeded,platformName:PLATFORM.name,version:app.getVersion(),linked:!!store.user,locked:!!store.user&&!gate.unlocked,pinLocked:!!store.user&&gate.unlocked&&!pinPassed&&pinNeed===true,pinSetup:!!store.user&&gate.unlocked&&!pinPassed&&pinSetup,pinDigits,pinFallback,totpSetup:!!store.user&&gate.unlocked&&!pinPassed&&totpSetup&&!!totpData,totpData:totpSetup?totpData:null,pinChecking:!!store.user&&gate.unlocked&&!pinPassed&&pinNeed===null,unlockQr:gate.qr,user:gate.unlocked?store.user||'':'',code:linkCode,maintenance,announcement:store.user&&gate.unlocked&&pinPassed&&announcement&&announcement.id!==store.annClosed?announcement:null,major:store.user&&gate.unlocked&&pinPassed?major:[],signedIn:!!store.user&&gate.unlocked&&pinPassed,majorSeen:store.majorSeen||[],
  expired:String(a.status||'').toLowerCase()==='expired'||(expiry>0&&expiry<Date.now()),expiry:expiry>0?expiry:null,status:a.status||'',
  maxConnections:realCons(a.max_connections)||1,providerConnections:realCons(a.max_connections),settings:gate.unlocked?store.settings||{}:{},favourites:gate.unlocked?store.favourites||[]:[],recent:gate.unlocked?store.recent||[]:[],
  progress:gate.unlocked?store.progress||{}:{},reminders:gate.unlocked?store.reminders||[]:[],refreshed:gate.unlocked?store.refreshed||{}:{},linkVerified,playing:sessions.map(s=>({index:s.index,item:s.item,position:s.position||0,duration:s.duration||0,paused:s.paused||false,seekable:s.seekable||false,backup:s.backup||false}))};
}
async function site(body){
 if(installPinNeeded)throw new Error('Enter your website PIN first.');
 deviceLock.requireActive(store);
 let response;try{response=await fetch(SITE+'/api/public/player',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...body,...(body.action==='register'?{}:{device_token:store.token})}),signal:AbortSignal.timeout(20000)});}catch(e){checkin.fail();throw e;}
 if(response.status===429||response.status>=500)checkin.fail(response.headers.get('retry-after'));else checkin.ok();
 let data;try{data=await response.json();}catch{throw new Error('BM Support is unavailable. Try again shortly.');}
 if(!response.ok){if(deviceLock.revokedResponse(response.status,data))await unlinked();throw new Error(data.error||'BM Support request failed.');}
 deviceLock.requireActive(store);
 return data;
}
// Revoked installations keep only a persistent lock, never a fresh linking code.
let unlinking=false;
async function unlinked(){if(unlinking||store.unlinked)return;unlinking=true;try{deviceLock.wipeStore(store);gate.lock();linkVerified=false;pinPassed=false;linkCode=null;major=[];announcement=null;sportsSnapshot=null;cache.clear();pending.clear();save();send({type:'unlinked'});send({type:'state',state:publicState()});await stopAll().catch(()=>{});nativeVpn.close();void vpn.close().catch(()=>{});await win?.webContents.session.clearStorageData().catch(()=>{});deviceLock.wipeStore(store);save();}finally{unlinking=false;}}
async function getCode(){if(!store.token){const r=await site({action:'register',platform:PLATFORM.id,name:'BM Player '+PLATFORM.name});store.token=r.device_token;save();}const r=await site({action:'code'});linkCode=r.code;send({type:'state',state:publicState()});return publicState();}
let major=[],majorBusy=false;
async function fetchMajor(){if(majorBusy||!store.token)return;majorBusy=true;try{const r=await site({action:'major_announcements'});if(r&&Array.isArray(r.items)){const next=r.items.slice(0,30).map(i=>({id:String(i.id),title:String(i.title||'').slice(0,120),body:String(i.body||'').slice(0,4000),created_at:String(i.created_at||''),image_url:typeof i.image_url==='string'&&/^https:\/\//.test(i.image_url)?i.image_url:null}));if(JSON.stringify(next)!==JSON.stringify(major)){major=next;send({type:'state',state:publicState()});}}}catch{}finally{majorBusy=false;}}
let announcement=null,annBusy=false;const STARTED_AT=Date.now();
async function fetchAnnouncement(){if(annBusy||!store.token)return;annBusy=true;try{const r=await site({action:'announcement'});const fresh=r&&r.announcement&&Date.now()-Number(r.announcement.age_ms||0)>=STARTED_AT;const next=fresh&&typeof r.announcement.message==='string'?{id:String(r.announcement.id),message:r.announcement.message.slice(0,300)}:null;if(JSON.stringify(next)!==JSON.stringify(announcement)){announcement=next;send({type:'state',state:publicState()});}if(r&&r.watch)openWatch(r.watch).catch(()=>{});if(r&&r.stop_stream&&sessions.length){stopAll().catch(()=>{}).finally(()=>send({type:'stream-taken'}));}}catch{}finally{annBusy=false;}}
// Broadband capacity only comes from the explicit Settings speed test.
let lastPing=0, broadbandResult=null, broadbandBusy=false;
// Separate TCP connection time to the stream server.
function streamPing(url){return new Promise(res=>{try{const u=new URL(url);const port=Number(u.port)||(u.protocol==='https:'?443:80);const t=Date.now();const s=nodeNet.connect({host:u.hostname,port,timeout:5000},()=>{s.destroy();res(Math.min(60000,Date.now()-t));});s.on('error',()=>{s.destroy();res(0);});s.on('timeout',()=>{s.destroy();res(0);});}catch{res(0);}});}
async function poll(){
 // A stuck check (e.g. a stop that never returns) must never stop the box from picking up its link.
 if(!store.token||(pollBusy&&Date.now()-pollStarted<45000))return;pollBusy=true;pollStarted=Date.now();
 try{
  const session=sessions[0];
  lastPing=session?await streamPing(session.urls?.[session.urlIndex]||session.urls?.[0]):0;
  const r=await site({action:'poll',...(broadbandResult?{broadband_test:broadbandResult}:{}),...(session&&lastPing?{ping_ms:lastPing}:{}),login:store.user||'',version:app.getVersion(),watching:session?{kind:session.item.kind==='episode'?'series':session.item.kind,title:sessions.map(x=>x.item.name).filter(Boolean).join(' · ').slice(0,200)||session.item.name,category:session.item.categoryName||'',player:'BM Player',since:session.since}:null});
  linkVerified=r.linked===true||!!r.credentials;
  checkin.setSlow(r.slow);maintenance=r.maintenance?.enabled?r.maintenance.message:null;
  if(maintenance)await stopAll();
  let changed=false;
  if(r.credentials){gate.restore();store.unlockedFor=store.token;await stopAll();store.user=r.credentials.username;store.pass=r.credentials.password;store.account=null;excessSince=0;excessReported=false;changed=true;cache.clear();}
  if(gate.restoreLinked(store,r))changed=true;
  if(store.user&&gate.unlocked&&!pinPassed)await checkPin();
  if(r.dns&&r.dns!==store.dns){store.dns=r.dns;changed=true;cache.clear();}
  if(changed){save();if(store.user&&gate.unlocked&&pinPassed)refreshAtStartup();}
  if(store.user&&gate.unlocked)syncFavourites().catch(()=>{});
  send({type:'state',state:publicState()});refreshAtStartup();
 }catch(error){send({type:'notice',message:error.message});}finally{pollBusy=false;}
}
async function provider(action='',extra={},progress){
 gate.require();
 if(!linkVerified||!pinPassed||maintenance)throw new Error('Wait for BM Player to finish signing in.');
 if(!store.user||!store.dns)throw new Error('Link the app to your account first.');
 const url=new URL('/player_api.php',store.dns);url.searchParams.set('username',store.user);url.searchParams.set('password',store.pass);
 if(action)url.searchParams.set('action',action);
 for(const [k,v]of Object.entries(extra))url.searchParams.set(k,String(v));
 const response=await nativeVpn.fetch(url,{headers:{'User-Agent':store.settings?.userAgent||'VLC/3.0.21 LibVLC/3.0.21',...(store.settings?.privateDns===false?{}:{'X-BM-DNS':store.settings?.dnsServer==='google'?'private:google':'private'})},signal:AbortSignal.timeout(45000)});
 if(!response.ok)throw new Error('The service provider could not load this section. Try Refresh.');
 const result=progress?JSON.parse(await require('../playlist-download.cjs').readText(response,progress)):await response.json();deviceLock.requireActive(store);return result;
}
// Whole guide in one provider download (xmltv.php); per-channel get_short_epg stays the fallback.
let guideFile=null,noteFault=()=>{};
async function loadGuideFile(progress){
 const t0=Date.now();guideFile=null;
 try{gate.require();if(!store.user||!store.dns)return null;
  const url=new URL('/xmltv.php',store.dns);url.searchParams.set('username',store.user);url.searchParams.set('password',store.pass);
  const response=await nativeVpn.fetch(url,{headers:{'User-Agent':store.settings?.userAgent||'VLC/3.0.21 LibVLC/3.0.21',...(store.settings?.privateDns===false?{}:{'X-BM-DNS':store.settings?.dnsServer==='google'?'private:google':'private'})},signal:AbortSignal.timeout(180000)});
  if(!response.ok)throw new Error('status '+response.status);
  const text=await require('../playlist-download.cjs').readText(response,progress);const map=require('../xmltv.cjs').parse(text);
  if(map.size)guideFile={map,at:Date.now(),user:store.user};
  noteFault('timing guide file '+(Date.now()-t0)+'ms '+Math.round(text.length/1048576)+'MB '+map.size+' channels');
 }catch(e){noteFault('timing guide file failed after '+(Date.now()-t0)+'ms: '+String(e?.message||e).slice(0,120));}
 return guideFile;
}
async function catalogue(kind,progress){
 if(!['live','film','series'].includes(kind))throw new Error('Unknown section.');
 if(cache.has(kind))return cache.get(kind);
 if(pending.has(kind))return pending.get(kind);
 const task=(async()=>{const t0=Date.now();
 const prefix={live:'live',film:'vod',series:'series'}[kind];
 const categories=await provider('get_'+prefix+'_categories');
 const rows=await provider(kind==='series'?'get_series':'get_'+prefix+'_streams',{},progress);
 const cats=(Array.isArray(categories)?categories:[]).map(c=>({id:String(c.category_id),name:c.category_name}));
 const names=new Map(cats.map(c=>[c.id,c.name]));const items=(Array.isArray(rows)?rows:[]).map(r=>core.itemFromProvider(kind,r)).map(i=>({...i,categoryName:names.get(i.category)||''}));
 const recent=kind==='series'?await site({action:'recent_series'}).catch(()=>({items:[]})):{items:[]};
 const result=kind==='live'?require('../hub-split.cjs').split(cats,items.filter(i=>!require('../event-channel.cjs').dateOnly(i.name))):core.withRecentlyAdded({categories:cats,items},kind,recent.items);noteFault('timing '+kind+' '+(Date.now()-t0)+'ms '+items.length+' items');cache.set(kind,result);store.refreshed={...(store.refreshed||{}),[kind]:Date.now()};save();send({type:'state',state:publicState()});return result;
 })();pending.set(kind,task);try{return await task;}finally{pending.delete(kind);}
}
async function refresh(startup=false){
 if(!store.user||!gate.unlocked||!pinPassed||!linkVerified||maintenance)return false;
 if(refreshPromise)return refreshPromise;
 refreshPromise=refreshInner(startup);try{return await refreshPromise;}finally{refreshPromise=null;}
}
async function refreshInner(startup){
 await prepareVpn();
 const kinds=['live','film','series'];let step=0;const span=60;
 const names={live:'Live TV',film:'Films',series:'Series'},words={live:'channels',film:'films',series:'series'};
 const finished=[];const bars=require('../playlist-bars.cjs');
 const rows=kinds.map(kind=>bars.row(kind,names[kind],words[kind],(store.playlistCounts||{})[kind]));
 const show=kind=>send({type:'progress',locked:true,message:'Updating '+names[kind],percent:Math.floor(bars.overall(rows)*span),sections:bars.view(rows)});
 for(const kind of kinds){
  const row=rows[step];row.state='downloading';show(kind);
  cache.delete(kind);
  let result;
  try{result=await catalogue(kind,state=>{row.received=state.count;row.bytes=state.bytes;show(kind);});}
  catch(e){row.state='failed';show(kind);throw e;}
  row.total=(result.items||[]).length;row.state='done';
  store.playlistCounts={...(store.playlistCounts||{}),[kind]:row.total};save();
  finished.push({n:row.total,word:words[kind]});
  show(kind);
  step++;
 }
 send({type:'progress',locked:false,message:'Updating TV guide…',percent:span,detail:countLine(finished)});await loadGuideFile(state=>send({type:'progress',locked:false,message:'Updating TV guide…',percent:span,detail:countLine(finished)+' · '+(state.bytes/1048576).toFixed(2)+' MB guide downloaded'}));
 send({type:'catalogues',guide:true});return true;
}
async function catchup(channel){if(!channel||!(Number(channel.archive)>0)||String(channel.id).length>80)throw new Error('Catch up isn\'t available on this channel.');const r=await provider('get_simple_data_table',{stream_id:String(channel.id)});return core.catchupProgrammes(r.epg_listings,Math.min(30,Number(channel.archive)));}
// Resolve trusted catalogue names; only saved sports fixtures override provider EPG.
const channelIndex=new WeakMap();
function channelById(catalog,id){let m=channelIndex.get(catalog);if(!m){m=new Map(catalog.items.map(c=>[String(c.id),c]));channelIndex.set(catalog,m);}return m.get(String(id));}
async function epg(id){const catalog=await catalogue('live');const channel=channelById(catalog,id);const file=guideFile&&guideFile.user===store.user?guideFile:null;
 if(file){const rows=channel?.epg?file.map.get(channel.epg):null;const {loadFixtureGuide}=require('../fixture-guide.cjs');return core.programmes(await loadFixtureGuide(channel,site,async()=>rows||[]));}
const {loadFixtureGuide}=require('../fixture-guide.cjs');const rows=await loadFixtureGuide(channel,site,async()=>{const r=await provider('get_short_epg',{stream_id:String(id),limit:50});return r.epg_listings;});return core.programmes(rows);}
function persistProgress(session){
 if(store.unlinked)return;
 if(!['film','episode'].includes(session.item.kind)||!(session.duration>0))return;
 store.progress=store.progress||{};const k=key(session.item);store.progress[k]={position:session.position||0,duration:session.duration,at:Date.now()};
 store.progressDirty=[...new Set([...(store.progressDirty||[]),k])].slice(-500);save();pushProgress(false);
}
// Watch progress follows the account across devices (see progress-sync.cjs).
const psync=require('../progress-sync.cjs');let lastProgressPush=0;
function progressPrefix(){return key({kind:'x',id:'y'}).slice(0,-4);}
async function pushProgress(force){
 if(!store.user||!store.token||!gate.unlocked)return;if(!force&&Date.now()-lastProgressPush<30000)return;lastProgressPush=Date.now();
 const pre=progressPrefix(),items=[],sent=new Set();
 for(const k of store.progressDirty||[]){if(!k.startsWith(pre+':')){sent.add(k);continue;}const it=psync.toRemote(k,store.progress?.[k]);if(!it){sent.add(k);continue;}if(items.length>=50)break;items.push(it);sent.add(k);}
 if(items.length){try{const r=await site({action:'progress_set',login:store.user,items});if(!r?.ok)return;}catch{return;}}
 store.progressDirty=(store.progressDirty||[]).filter(k=>!sent.has(k));save();
}
let lastProgressPull=0;
async function syncProgress(force=true){
 if(!store.user||!store.token||!gate.unlocked)return;if(!force&&Date.now()-lastProgressPull<30000)return;lastProgressPull=Date.now();const pre=progressPrefix();store.progress=store.progress||{};
 if(store.progressSeeded!==pre){store.progressDirty=[...new Set([...(store.progressDirty||[]),...Object.keys(store.progress).filter(k=>k.startsWith(pre+':')&&psync.portable(k))])];store.progressSeeded=pre;save();}
 const r=await site({action:'progress',login:store.user});
 if(Array.isArray(r?.items)&&psync.mergeRemote(store.progress,pre,r.items,Number.isFinite(r?.now)?Date.now()-r.now:0)){save();send({type:'state',state:publicState()});}
 await pushProgress(true);
}
async function stopAll(){
 for(const s of sessions){const status=engine?.status(s.index);if(status)Object.assign(s,status);persistProgress(s);engine?.stop(s.index);}
 pushProgress(true).catch(()=>{});
 sessions=[];
 if(awake!==null){powerSaveBlocker.stop(awake);awake=null;}
 send({type:'state',state:publicState()});
}
let pkgConnections=null;
// Packages are 1-3 connections; a provider's huge "unlimited" placeholder (e.g. 315368056) is not a real count.
function realCons(v){const n=Number(v);return Number.isFinite(n)&&n>=1&&n<=3?Math.floor(n):null;}
async function play({item,resume=false,screens=1,subtitles=null,eventKey=null,takeover=false}){
 deviceLock.requireActive(store);
 if(item?.kind==='catchup'&&!(Number.isFinite(item.start)&&Number.isFinite(item.end)&&item.end>item.start&&item.end<=Date.now()))throw new Error('Choose a programme that has finished.');
 if(!item||!['live','film','episode','catchup'].includes(item.kind)||String(item.id).length>80)throw new Error('Choose a playable item.');
 if(maintenance)throw new Error(maintenance);
 if(publicState().expired)throw new Error('Your subscription has expired. Visit BM Support to renew.');
 const allowed=Math.min(3,realCons(store.account?.max_connections)||pkgConnections||1);
 if(screens<1||screens>allowed)throw new Error('This exceeds your subscription connections.');
 // Preview → full screen on the same live channel keeps the running stream and its filled buffer.
 if(screens===1&&sessions.length===1&&item?.kind==='live'&&sessions[0].item.kind==='live'&&String(sessions[0].item.id)===String(item.id)&&!sessions[0].failed){lastInput=Date.now();promptedAt=0;send({type:'state',state:publicState()});return true;}
 // One login, limited connections: ask before taking the stream from another device on the same login.
 if(store.token&&store.user&&(!sessions.length||(screens>1&&sessions.length<screens))){let claim=null;try{claim=await site({action:'stream_claim',login:store.user,max:allowed,screens:screens>1?Math.min(screens,sessions.length+1):1,takeover:!!takeover,kind:item.kind==='episode'?'series':item.kind,title:(screens>1?[...sessions.map(x=>x.item.name),item.name]:[item.name]).filter(Boolean).join(' · ').slice(0,200)||'Channel'});}catch{}if(claim&&claim.busy)return{busy:Array.isArray(claim.devices)?claim.devices.slice(0,5):[],message:claim.message?String(claim.message).slice(0,300):'',refused:!!claim.refused};if(claim&&claim.warning)send({type:'household-warning',message:String(claim.warning).slice(0,300)});}
 if(screens===1||sessions.length>=screens)await stopAll();
 const catalog=item.kind==='live'?await catalogue('live'):null;
 if(catalog){const verified=catalog.items.find(c=>String(c.id)===String(item.id));if(!verified)throw new Error('Channel unavailable.');item={...verified};}
 const event=sportsSnapshot?.events?.find(e=>String(e.start)+':'+e.title===eventKey);
 const recoveryName=item.kind==='live'?item.name+' '+(item.categoryName||''):'';
 const catchupMinutes=item.kind==='catchup'?catchupStart.offset(store.catchupStarts,key({kind:'live',id:item.id})):0;
 const streamItem=item.kind==='catchup'?catchupStart.recording(item,catchupMinutes):item;
 deviceLock.requireActive(store);
 const baseUrls=core.streamUrls(store.dns,store.user,store.pass,streamItem,store.settings?.format||'auto'),urls=baseUrls;
 if(!engine)engine=createEngine(win);
 const index=sessions.length,watched=store.progress?.[key(item)];
 const startAt=resume&&watched&&core.resume(watched.position,watched.duration)?watched.position:0;
 try{engine.play(index,urls[0],{kind:item.kind,name:item.name,multi:screens>1,steady:recovery.cushioned(recoveryName),buffer:item.kind==='live'?recovery.liveBufferMs(store.settings?.buffer,recoveryName):recovery.bufferMs(store.settings?.buffer),live:item.kind!=='catchup',subtitles:['film','episode'].includes(item.kind)?subtitles!==false:null,picture:store.settings?.filmPicture,resume:startAt});}
 catch{let ok=false;try{ok=engine.useBackup(index,urls[0],{steady:recovery.cushioned(recoveryName),buffer:item.kind==='live'?recovery.liveBufferMs(store.settings?.buffer,recoveryName):recovery.bufferMs(store.settings?.buffer),resume:item.kind==='live'?0:startAt,live:item.kind==='live'});}catch{}if(!ok){engine.stop(index);throw new Error('In-app playback could not start. Reinstall BM Player using the '+PLATFORM.name+' download and try again.');}}
 const onBackup=engine.usingBackup(index);
 const session={link:channelLink.createLink(),index,item,event,recoveryName,radio:item.kind==='live'&&isRadio(item),catchupBase:catchupMinutes*60,position:0,duration:0,since:Date.now(),urls,urlIndex:0,paused:false,backup:onBackup,subCheck:!onBackup&&['film','episode'].includes(item.kind)&&subtitles!==false};sessions.push(session);
 if(index===0)audible=0;applyAudio();send({type:"audible",index:audible});
 if(awake===null)awake=powerSaveBlocker.start('prevent-display-sleep');
 if(item.kind!=='catchup'&&!core.adult(item.categoryName)){store.recent=[item,...(store.recent||[]).filter(i=>i.id!==item.id||i.kind!==item.kind)].slice(0,100);save();}
 lastInput=Date.now();promptedAt=0;poll();send({type:'state',state:publicState()});return true;
}
/** "Watch on my box" from the website: open the title the customer picked on this screen. */
async function openWatch(w){
 const kind=String(w?.kind||'');
 if(!['film','series'].includes(kind))return;
 if(!store.user||!gate.unlocked||maintenance||publicState().expired)return;
 const title=String(w?.title||'').slice(0,200);
 const catalog=await catalogue(kind);
 const item=watchreq.find(catalog?.items||[],w?.id,title);
 if(!item){send({type:'notice',message:'BM Player couldn\'t find "'+title+'" on your playlist.'});return;}
 await foreground();
 send({type:'watch',item});
}
async function updatePlayback(){for(const session of [...sessions]){try{const s=engine?.status(session.index);if(!s)continue;Object.assign(session,s);session.paused=s.state===4;
 const rec=recovery.tick(session,s.state,Date.now(),session.item.kind==='live');
 if(session.item.kind==='live'&&recovery.heavyFormat(Number(s.w)||0,Number(s.h)||0,Number(s.fps)||0,Number(s.bitrate)||0)&&recovery.rememberHeavy(session.recoveryName)){store.heavyChannels=recovery.heavyList();try{save();}catch{}}
 if(session.item.kind==='live')recovery.feedChange(session,s,Date.now());
 if(recovery.advertJump(session,Number(s.w)||0,Number(s.h)||0,s.state,Date.now(),session.item.kind==='live')){try{engine.play(session.index,session.urls[session.urlIndex],{steady:recovery.cushioned(session.recoveryName),buffer:recovery.liveBufferMs(store.settings?.buffer,session.recoveryName),resume:0,maxHeight:session.maxHeight});applyAudio();}catch{}}
 if(rec.event){queueBuffer(session.item,rec.event,session);session.link?.stalled();}
 if(rec.reconnect!==undefined)session.link?.reconnected();
 if(session.item.kind==='live'&&session.link&&Date.now()-(session.linkPingAt||0)>15000){session.linkPingAt=Date.now();streamPing(session.urls?.[session.urlIndex]||session.urls?.[0]).then(ms=>session.link.ping(ms)).catch(()=>{});}
 if(session.switchLog?.length&&session.item.kind==='live'){for(const w of session.switchLog.splice(0))switchQueue.push({type:w.type,content_id:String(session.item.id||'').slice(0,200),name:String(session.item.name||'').slice(0,200),...(session.item.category?{category:String(session.item.category).slice(0,200)}:{}),stalled:!!session.advertStall,at:w.at});if(switchQueue.length>50)switchQueue=switchQueue.slice(-50);}
 if(rec.lower)session.maxHeight=720;
 /* ts/m3u8 is never switched or shared because of buffering: playlist order only. */
 let swapped=false;if(rec.reconnect!==undefined&&session.item.kind==='live'&&!session.catchup&&sessions.length===1&&!session.autoBackupDone&&require('../auto-backup.cjs').wantsBackup(session.dropTimes||(session.dropTimes=[]),Date.now())){session.autoBackupDone=true;const r=await swapOptions(session);const to=require('../auto-backup.cjs').pick(r.items);if(to){swapped=true;send({type:'auto-backup',index:session.index,to,original:session.item,eventKey:r.eventKey});return;}}if(rec.offerFeed&&sessions.length===1){const r=await swapOptions(session);if(r.items.length){swapped=true;send({type:'alternate-feed',auto:true,index:session.index,...r});}}
 if(rec.raise){session.maxHeight=0;if(/\.m3u8$/i.test(session.urls[session.urlIndex]||'')){try{engine.play(session.index,session.urls[session.urlIndex],{steady:recovery.cushioned(session.recoveryName),buffer:session.item.kind==='live'?recovery.liveBufferMs(store.settings?.buffer,session.recoveryName):recovery.bufferMs(store.settings?.buffer),resume:session.item.kind==='live'?0:session.position,maxHeight:0});applyAudio();}catch{}}}
 session.quiet=sessions.length>1&&session.index!==audible;if(session.ready&&!session.backup&&recovery.soundLost(session,s,Date.now())){queueBuffer(session.item,{ms:recovery.SILENT_MS,reconnected:true,freeze:false,cause:'audio_drop'},session);try{engine.play(session.index,session.urls[session.urlIndex],{steady:recovery.cushioned(session.recoveryName),buffer:recovery.liveBufferMs(store.settings?.buffer,session.recoveryName),resume:0,maxHeight:session.maxHeight});applyAudio();}catch{}}
 {const off=session.ready&&!session.backup&&!session.quiet?recovery.offlineSlate(session,s,Date.now()):null;if(off==='offline'){switchQueue.push({type:'stream_probe',content_id:String(session.item.id||'').slice(0,200),name:String(session.item.name||'').slice(0,200),stalled:false,detail:'offline_screen',at:Date.now()});send({type:'notice',message:'This channel is offline right now. BM Player will start it by itself as soon as it comes back.'});}else if(off==='reopen'){try{engine.play(session.index,session.urls[session.urlIndex],{steady:recovery.cushioned(session.recoveryName),buffer:recovery.liveBufferMs(store.settings?.buffer,session.recoveryName),resume:0,maxHeight:session.maxHeight});applyAudio();}catch{}}}
 if(session.ready&&recovery.frozen(session,s.state,s.position,Date.now(),s)){queueBuffer(session.item,{ms:s.nativeVideo&&session.item.kind==='live'?recovery.profile(session.recoveryName).live:recovery.FREEZE_MS,reconnected:true,freeze:true},session);const at=session.item.kind==='live'?0:session.position;try{engine.play(session.index,session.urls[session.urlIndex],{steady:recovery.cushioned(session.recoveryName),buffer:session.item.kind==='live'?recovery.liveBufferMs(store.settings?.buffer,session.recoveryName):recovery.bufferMs(store.settings?.buffer),resume:at,maxHeight:session.maxHeight});applyAudio();}catch{}}
 if(rec.reconnect!==undefined){const at=session.item.kind==='live'?0:session.position,generation=session.catchupGeneration;setTimeout(()=>{if(sessions.includes(session)&&session.catchupGeneration===generation&&session.state!==3)send({type:'notice',message:'Reconnecting…'});},3000);setTimeout(()=>{if(!sessions.includes(session)||!engine||session.catchupGeneration!==generation)return;try{engine.play(session.index,session.urls[session.urlIndex],{steady:recovery.cushioned(session.recoveryName),buffer:session.item.kind==='live'?recovery.liveBufferMs(store.settings?.buffer,session.recoveryName):recovery.bufferMs(store.settings?.buffer),resume:at,maxHeight:session.maxHeight});applyAudio();}catch{}},rec.reconnect);}
 if(rec.offerSd&&!swapped)send({type:'notice',message:'This HD channel keeps buffering on your connection. Try the SD version of the channel for smoother playback.'});
 if(rec.failed&&!toBackup(session))send({type:'notice',message:'This stream keeps dropping and couldn\'t reconnect. Try again or report the issue.'});
 if(!session.ready&&(s.state===7||s.state===5)&&Date.now()-session.since>15000){if(session.urlIndex+1<session.urls.length){session.urlIndex++;session.since=Date.now();engine.play(session.index,session.urls[session.urlIndex],{buffer:recovery.bufferMs(store.settings?.buffer)});}else if(!session.failed&&!toBackup(session)){session.failed=true;send({type:'notice',message:'This stream could not play. Try another channel or report the issue.'});}}
 // Like Android: subtitles start on; only ask (paused) when the film actually has some.
 if(session.subCheck&&s.state===3){const n=Number(engine.subtitleTracks?.(session.index))||0;if(n>0){session.subCheck=false;engine.pause(session.index,true);session.paused=true;send({type:'subtitles-found',index:session.index,item:session.item});}else if(Date.now()-session.since>25000)session.subCheck=false;}
 healthTick(session,s);
 persistProgress(session);send({type:'playback',index:session.index,item:session.item,position:session.position,duration:session.duration,paused:session.paused,seekable:session.seekable,backup:session.backup,link:session.item.kind==='live'&&session.link?session.link.snapshot():null});}catch{}}}
// Sports Guide crosses: tell the website a live channel failed, showed no picture after 10s, or played 2 clean minutes.
function healthTick(session,s){if(session.item.kind!=='live')return;const now=Date.now(),name=String(session.item.name||'').slice(0,200);if(!name)return;
 const report=status=>site({action:'channel_health',name,status}).catch(()=>{});
 if(session.failed&&!session.hFailed){session.hFailed=true;report('failed');return;}
 if(!session.radio&&!session.hBlack&&!session.backup&&s.state===3&&now-session.since>10000&&!(Number(s.w)>0)){session.hBlack=true;report('black');}
 if(s.state===3){if(!session.cleanSince)session.cleanSince=now;}else if(s.state===2||s.state===7)session.cleanSince=0;
 if(!session.hOk&&!session.hBlack&&session.cleanSince&&now-session.cleanSince>=120000){session.hOk=true;report('ok');}
 // Live feed status pill: tell the renderer when Buffering…/No picture starts or clears.
 const fs=feedst.feedStatus(session,s);
 if(fs!==session.feedStatus){session.feedStatus=fs;send({type:'feed',index:session.index,status:fs});}
}
let bufferQueue=[],bufferBusy=false;
async function swapOptions(session){const catalog=await catalogue('live');const {sportsRows}=require('../sports-context.cjs');const cv=require('../channel-variants.cjs');const ev=session.event?sportsRows(session.event,catalog.items,sportsSnapshot?.aliases||[]):[];return {items:cv.swapList(session.item,ev,cv.variants(session.item,catalog.items),sportsSnapshot?.unavailable||[]),eventKey:session.event?String(session.event.start)+':'+session.event.title:undefined};}
function queueBuffer(item,ev,session){const url=session?.urls?.[session.urlIndex]||'';bufferQueue.push({stream_format:url.endsWith('.m3u8')?'m3u8':url.endsWith('.ts')?'ts':'direct',decoder:session?.backup?'ffmpeg':MAC?'browser-video':'libvlc/software',...(recovery.providerTag(session?.recoveryName)?{recovery_provider:recovery.providerTag(session?.recoveryName)}:{}),...(session?.event?.title?{event_name:String(session.event.title).slice(0,200)}:{}),kind:item.kind==='episode'?'series':item.kind,content_id:String(item.id||'').slice(0,200),name:String(item.name||'').slice(0,200),stall_ms:Math.max(0,Math.min(3600000,Math.round(ev.ms))),reconnected:!!ev.reconnected,freeze:!!ev.freeze,...(ev.cause?{cause:ev.cause}:{}),at:Date.now()});if(bufferQueue.length>100)bufferQueue=bufferQueue.slice(-100);if(bufferQueue.length>=10)flushBuffer();}
async function flushBuffer(){if(bufferBusy||!store.token||!bufferQueue.length)return;bufferBusy=true;const events=bufferQueue.splice(0,recovery.BATCH);try{await site({action:'buffering',version:app.getVersion(),events});}catch{}finally{bufferBusy=false;}}
checkin.every(flushBuffer,()=>60000,60000);
let switchQueue=[],switchBusy=false;
async function flushSwitches(){if(switchBusy||!store.token||!switchQueue.length)return;switchBusy=true;const switches=switchQueue.splice(0,50);try{await site({action:'feed_switches',switches});}catch{}finally{switchBusy=false;}}
checkin.every(flushSwitches,()=>60000,60000);
// Films/episodes: zoom past black bars baked into the picture (Windows libVLC; Mac and backup check in the window).
setInterval(()=>{if(!engine?.checkBars)return;const {nativeImage}=require('electron');const decode=f=>{const im=nativeImage.createFromPath(f);if(im.isEmpty())return null;const sz=im.getSize();return{data:im.toBitmap(),width:sz.width,height:sz.height};};for(const s of sessions)if(['film','episode'].includes(s.item.kind)&&!s.backup)engine.checkBars(s.index,decode);},2000);
async function connectionCheck(){
 if(checkBusy||!store.user||!gate.unlocked)return;checkBusy=true;
 try{
  const data=await provider();const info=data.user_info;if(!info)throw new Error('Unknown account');store.account=info;save();
  const active=Number(info.active_cons),max=Number(info.max_connections);
  if(!Number.isFinite(active)||!Number.isFinite(max)||max<=0||active<=max){excessSince=0;excessReported=false;}
  else {if(!excessSince)excessSince=Date.now();if(!excessReported&&Date.now()-excessSince>=180000){const r=await site({action:'connection_alert',active,max,exceeded_since:excessSince,login:store.user,version:app.getVersion()});if(r.reported){excessReported=true;await foreground();await dialog.showMessageBox(win,{type:'warning',title:'Maximum connections exceeded',message:`Your subscription allows ${max} connections, but ${active} are active.`,detail:'The limit has been exceeded for at least 3 minutes. This has been reported to BM Support for investigation.',buttons:['Close']});}}}
  send({type:'state',state:publicState()});
 }catch{excessSince=0;excessReported=false;}finally{checkBusy=false;}
}
async function foreground(){if(!win||win.isDestroyed())return;if(win.isMinimized())win.restore();win.show();win.focus();}
// Includes input while VLC has focus; avoids treating active remote/keyboard use as inactivity.
function systemInput(){
 if(MAC){const idle=powerMonitor.getSystemIdleTime()*1000;if(idle<lastSystemIdle||idle<30000)lastInput=Date.now()-idle;lastSystemIdle=idle;return;}
 if(process.platform!=='win32'||promptedAt)return;
 const code='Add-Type -TypeDefinition \'using System; using System.Runtime.InteropServices; public static class BMIdle { [StructLayout(LayoutKind.Sequential)] struct LASTINPUTINFO { public uint cbSize; public uint dwTime; } [DllImport("user32.dll")] static extern bool GetLastInputInfo(ref LASTINPUTINFO x); public static uint Milliseconds() { LASTINPUTINFO x = new LASTINPUTINFO(); x.cbSize = (uint)Marshal.SizeOf(x); return GetLastInputInfo(ref x) ? unchecked((uint)Environment.TickCount - x.dwTime) : uint.MaxValue; }}\'; [BMIdle]::Milliseconds()';
 execFile('powershell.exe',['-NoProfile','-NonInteractive','-Command',code],{windowsHide:true,timeout:10000},(err,out)=>{const idle=Number(out.trim());if(!err&&Number.isFinite(idle)){if(idle<lastSystemIdle||idle<30000)lastInput=Date.now()-idle;lastSystemIdle=idle;}});
}
async function timers(){
 const now=Date.now();
 if(!store.user||!gate.unlocked||maintenance||publicState().expired){lastInput=now;promptedAt=0;return;}
 if(!promptedAt&&now-lastInput>=core.IDLE_MS){promptedAt=now;await foreground();send({type:'inactive',seconds:120});}
 if(promptedAt){if(now-promptedAt>=core.RESPONSE_MS){promptedAt=0;setTimeout(()=>app.exit(0),5000);try{await Promise.race([stopAll(),new Promise(r=>setTimeout(r,3000))]);}catch{}app.quit();return;}send({type:'inactive',seconds:Math.ceil((core.RESPONSE_MS-(now-promptedAt))/1000)});}
 for(const reminder of store.reminders||[]){if(!reminder.notified&&reminder.start-300000<=now&&reminder.start>now){reminder.notified=true;save();await foreground();send({type:'reminder',reminder});}}
}
function trusted(event){return event.sender===win?.webContents&&event.senderFrame?.url===pathToFileURL(page).href;}
/** Favourites live on the website per account and provider login, so every BM Player shows the same list. */
let favouriteRevision=0,favouriteSyncQueued=false;
function favouriteItems(){return (store.favourites||[]).filter(i=>i&&i.id!=null&&i.kind&&JSON.stringify(i).length<=4000).slice(0,500).map(i=>({...i,id:String(i.id)}));}
function pushFavourites(){if(!store.user||!store.token)return;favouriteRevision++;site({action:'favourites_set',login:store.user,items:favouriteItems()}).catch(()=>{});}
async function syncFormats(){if(!store.token)return;const r=await site({action:'formats'});if(!r||typeof r.formats!=='object')return;const ok=Object.fromEntries(Object.entries(r.formats).filter(([,v])=>v==='ts'||v==='m3u8'));store.formatPref={...(store.formatPref||{}),...ok};save();}
/** Every caller shares the restore in flight, so a screen opened mid-restore waits for the restored list. */
let favouriteSyncActive=null;
function syncFavourites(){
 if(!store.user||!store.token||!gate.unlocked)return Promise.resolve();
 if(favouriteSyncActive){favouriteSyncQueued=true;return favouriteSyncActive;}
 favouriteSyncActive=(async()=>{
  try{
   do{
    favouriteSyncQueued=false;
    const login=store.user,requestRevision=favouriteRevision,before=[...(store.favourites||[])];
    const r=await site({action:'favourites',login});if(!r||!Array.isArray(r.items))return;
    if(login!==store.user)continue;
    const result=favouriteSync.reconcile({remote:r.items,local:store.favourites,before,stored:!!r.stored,first:favouriteSync.firstSync(store,login),localChanged:requestRevision!==favouriteRevision});
    store.favourites=result.items;favouriteSync.markSynced(store,login);save();
    if(result.push)pushFavourites();
    send({type:'state',state:publicState()});
   }while(favouriteSyncQueued&&store.user&&gate.unlocked);
  }finally{favouriteSyncActive=null;}
 })();
 return favouriteSyncActive;
}
/** Favourite-series baselines stay encrypted with the rest of this device's player state. */
function recordFavouriteSeries(item,response){
 if(!item||item.kind!=='series'||!store.favourites?.some(i=>i.kind==='series'&&String(i.id)===String(item.id)))return;
 if(store.settings?.parentalPin&&require('../parental.cjs').isAdult(item.categoryName||item.category))return;
 const scope=episodeCrypto.createHash('sha256').update(String(store.user||'').trim().toLowerCase()).digest('hex');
 const key=scope+':'+item.id,previous=store.episodeAlerts?.[key];
 const compared=episodeAlerts.compare(previous,response);
 if(compared.save){store.episodeAlerts={...(store.episodeAlerts||{}),[key]:compared.state};save();}
 if(compared.added.length)send({type:'episode-alert',alert:{item,episodes:compared.added}});
}
let episodeCheckBusy=false,episodeAlertOffset=0;
async function checkFavouriteSeries(){
 if(episodeCheckBusy||!store.user||!gate.unlocked||!pinPassed||!linkVerified||maintenance||sessions.length)return;
 episodeCheckBusy=true;
 try{
  const batch=episodeAlerts.batch(store.favourites,episodeAlertOffset);episodeAlertOffset=batch.nextOffset;
  for(const item of batch.items){
   if(store.settings?.parentalPin&&require('../parental.cjs').isAdult(item.categoryName||item.category))continue;
   try{recordFavouriteSeries(item,await provider('get_series_info',{series_id:item.id}));}catch{}
   await new Promise(resolve=>setTimeout(resolve,250));
  }
 }finally{episodeCheckBusy=false;}
}
function register(name,fn){ipcMain.handle('player:'+name,async(event,value)=>{if(!trusted(event))throw new Error('Untrusted window.');if(!['state','exit','stop','relink','installPin'].includes(name))deviceLock.requireActive(store);if(!['state','relink','link','unlock','exit','openLink','stop','closeAnnouncement','majorSeen','signinChat','signinCode','installPin'].includes(name)){gate.require();if(name!=='pinCheck'&&name!=='pinCreate'&&name!=='usePinInstead'&&name!=='totpConfirm'&&name!=='totpStart'&&name!=='totpResetRequest'&&!pinPassed)throw new Error('Enter your PIN first.');}if(!promptedAt)lastInput=Date.now();return fn(value);});}
if(!app.requestSingleInstanceLock())app.quit();
else{
 app.on('second-instance',foreground);
 app.whenReady().then(async()=>{
  file=path.join(app.getPath('userData'),'player-encrypted.bin');
  installMark=path.join(app.getPath('userData'),'install-pin-ok');{const seen={mac:MAC,markExists:fs.existsSync(installMark),storeExists:fs.existsSync(file)};installPinNeeded=installPin.needed(seen);if(installPin.shouldMark(seen))try{fs.writeFileSync(installMark,'1');}catch{}}
  if(fs.existsSync(file)){try{store=JSON.parse(safeStorage.decryptString(fs.readFileSync(file)));}catch{store={};}}
  if(store.unlinked){deviceLock.wipeStore(store);save();}
  recovery.loadHeavy(store.heavyChannels);
  store.recent=(store.recent||[]).filter(i=>!core.adult(i.categoryName));
  win=new BrowserWindow({title:'BM Player · '+PLATFORM.name,show:false,width:1280,height:820,minWidth:920,minHeight:650,autoHideMenuBar:true,...(MAC?{}:{icon:path.join(__dirname,'../build.ico')}),webPreferences:{preload:path.join(__dirname,'preload.cjs'),nodeIntegration:false,contextIsolation:true,sandbox:true}});
  win.once('ready-to-show',()=>{win.maximize();win.show();});
  win.webContents.on('did-finish-load',applyTextSize);
  win.webContents.setWindowOpenHandler(()=>({action:'deny'}));win.webContents.on('will-navigate',e=>e.preventDefault());
  win.webContents.on('before-input-event',()=>{if(!promptedAt)lastInput=Date.now();});
  register('swap',async index=>{const session=sessions.find(x=>x.index===Number(index));if(!session||session.item.kind!=='live'||session.catchup)return {items:[]};return swapOptions(session);});register('swapped',({index,to,reason}={})=>{const session=sessions.find(x=>x.index===Number(index));if(!session)return false;const item=session.item;bufferQueue.push({kind:'live',content_id:String(item.id||'').slice(0,200),name:String(item.name||'').slice(0,200),stall_ms:0,reconnected:false,freeze:false,swapped_to:String(to||'').slice(0,200),swap_reason:reason==='auto'?'auto':'manual',...(session.event?.title?{event_name:String(session.event.title).slice(0,200)}:{}),at:Date.now()});flushBuffer();return true;});register('state',async request=>{if(request?.refreshProgress||request?.refreshFavourites){gate.require();if(!pinPassed)throw new Error('Enter your PIN first.');if(request.refreshFavourites)await syncFavourites().catch(()=>{});if(request.refreshProgress)return psync.beforeOpen(()=>syncProgress(true),publicState);}return publicState();});register('link',getCode);register('relink',async()=>{if(!store.unlinked)return publicState();deviceLock.relink(store);save();return getCode();});register('refresh',refresh);register('catalog',kind=>{if(kind==='film'||kind==='series')syncProgress(false).catch(()=>{});return catalogue(kind);});register('epg',epg);register('catchup',catchup);register('sports',async()=>{sportsSnapshot=await site({action:'sports'});return sportsSnapshot;});
  if(store.token&&store.unlockedFor===store.token){gate.restore();checkPin().catch(()=>{});}
  const afterUnlock=()=>{checkPin().catch(()=>{});if(store.token&&store.unlockedFor!==store.token){store.unlockedFor=store.token;try{save();}catch{}}syncFavourites().catch(()=>{});syncProgress().catch(()=>{});send({type:'state',state:publicState()});refreshAtStartup();connectionCheck();};
  register('pinCreate',async pin=>{if(!/^\d{4}$/.test(String(pin||'')))throw new Error('Enter all 4 digits.');await site({action:'pin_create',pin:String(pin)});pinSetup=false;store.pinRequired=true;try{save();}catch{}totpSetup=true;return afterPin();});
  register('totpStart',async()=>afterPin());
  register('installPin',async value=>{if(!installPinNeeded)return publicState();const digits=installPin.clean(value);if(!digits)throw new Error(installPin.MESSAGES.digits);let text='';try{const r=await fetch(SITE+'/api/public/player-install-pin',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({platform:PLATFORM.id,pin:digits}),signal:AbortSignal.timeout(20000)});text=await r.text();}catch{}const result=installPin.outcome(text);if(result!=='ok')throw new Error(installPin.MESSAGES[result]);installPinNeeded=false;try{fs.writeFileSync(installMark,'1');}catch{}send({type:'state',state:publicState()});return publicState();});
  register('totpConfirm',async code=>{if(!/^\d{6}$/.test(String(code||'')))throw new Error('Enter all 6 digits.');await site({action:'totp_confirm',code:String(code)});totpSetup=false;totpData=null;pinPassed=true;refreshAtStartup();return publicState();});
  register('usePinInstead',async()=>{pinDigits=pinDigits===8?6:8;return publicState();});
  register('pinCheck',async pin=>{pin=String(pin||'').replace(/[\s-]/g,'');if(!new RegExp('^\\d{'+pinDigits+'}$').test(pin))throw new Error('Enter all '+pinDigits+' digits.');const res=await site({action:'pin_check',pin});if(res&&res.reset){pinDigits=6;pinNeed=null;await checkPin();return publicState();}return afterPin();});
  register('totpResetRequest',async()=>{await site({action:'totp_reset_request'});return true;});
  register('signinChat',async()=>{if(!store.token){const r=await site({action:'register',platform:PLATFORM.id,name:'BM Player '+PLATFORM.name});store.token=r.device_token;save();}return site({action:'signin_chat'});});register('signinCode',async code=>{if(!/^\d{6}$/.test(String(code||'')))throw new Error('Enter all 6 digits.');if(!store.token){const r=await site({action:'register',platform:PLATFORM.id,name:'BM Player '+PLATFORM.name});store.token=r.device_token;save();}const r=await site({action:'signin_code',code:String(code)});pinPassed=true;pinNeed=false;poll().catch(()=>{});return r;});register('unlock',async number=>{await gate.unlock(number,site);afterUnlock();return publicState();});
  let remoteBusy=false;setInterval(async()=>{if(remoteBusy||!store.user||!store.token||gate.unlocked)return;remoteBusy=true;try{if(await gate.remote(site,()=>send({type:'state',state:publicState()})))afterUnlock();}catch{}finally{remoteBusy=false;}},3000);
  register('series',async id=>{const r=await provider('get_series_info',{series_id:String(id)});try{recordFavouriteSeries(store.favourites?.find(i=>i.kind==='series'&&String(i.id)===String(id)),r);}catch{}return{info:{plot:String(r.info?.plot||'').slice(0,10000),cover:String(r.info?.cover||'')},episodes:Object.fromEntries(Object.entries(r.episodes||{}).map(([season,rows])=>[season,rows.map(p=>({...core.itemFromProvider('episode',p),name:p.title||'Episode '+p.episode_num,episode:p.episode_num,season,poster:String(p.info?.movie_image||'')}))]))};});
  electronSession.defaultSession.setPermissionRequestHandler((wc,perm,cb,details)=>cb(perm==='media'&&wc===win?.webContents&&(details?.mediaTypes||['audio']).every(t=>t==='audio')));
  electronSession.defaultSession.setPermissionCheckHandler((wc,perm)=>perm==='media'&&wc===win?.webContents);
  register('micAccess',async()=>{if(MAC&&systemPreferences.getMediaAccessStatus('microphone')!=='granted')return systemPreferences.askForMediaAccess('microphone');return true;});
  register('fullscreen',mode=>{if(!win)return false;const want=mode==='toggle'?!win.isFullScreen():mode==='on'?true:mode==='off'?false:win.isFullScreen();if(want&&!win.isFullScreen()){win.bmWasMax=win.isMaximized();if(win.bmWasMax)win.unmaximize();const d=require('electron').screen.getDisplayMatching(win.getBounds());win.setBounds(d.bounds);win.setFullScreen(true);}else if(!want&&win.isFullScreen()){win.setFullScreen(false);if(win.bmWasMax)win.maximize();}return win.isFullScreen();});
  register('voice',async v=>{const audio=String(v?.audio||'');if(!['audio/wav','audio/webm'].includes(v?.mime)||audio.length<100||audio.length>1700000||!/^[A-Za-z0-9+/=]+$/.test(audio))throw new Error('That recording could not be used. Try again.');const r=await site({action:'voice',audio,mime:v.mime});return String(r.text||'');});
  register('ratings',items=>{if(!Array.isArray(items)||!items.length||items.length>200)throw new Error('Choose titles to rate.');return site({action:'ratings',items:items.map(r=>({kind:r.kind,title:String(r.title||'').slice(0,300)}))});});
  register('vote',v=>{if(!['film','series'].includes(v?.kind)||!Number.isInteger(v?.stars)||v.stars<1||v.stars>5)throw new Error('Choose 1–5 stars.');return site({action:'vote',kind:v.kind,title:String(v.title||'').slice(0,300),stars:v.stars});});
  register('details',async v=>{const id=String(v?.id||'');if(!['film','series'].includes(v?.kind)||!/^[A-Za-z0-9._-]{1,80}$/.test(id))throw new Error('Choose a title.');const r=v.kind==='series'?await provider('get_series_info',{series_id:id}):await provider('get_vod_info',{vod_id:id});const i=r?.info||{};const s=x=>String(x||'').slice(0,2000);const bd=Array.isArray(i.backdrop_path)?i.backdrop_path[0]:'';return{plot:v.kind==='film'?movieDescription(r):s(i.plot||i.description),cast:s(i.cast||i.actors),director:s(i.director),genre:s(i.genre),year:s(i.releasedate||i.releaseDate).slice(0,4),duration:s(i.duration),rating:s(i.rating),backdrop:/^https?:\/\//.test(String(bd||''))?String(bd):''};});register('play',play);register('stop',async()=>{await stopAll();if(store.token)site({action:'stream_release'}).catch(()=>{});return true;});
  require('./mac-engine.cjs').handleProtocol(protocol);
  ipcMain.handle('player:videoStatus',(event,value)=>{if(!trusted(event))throw new Error('Untrusted window.');engine?.report?.(value);return true;});
  ipcMain.handle('player:surface',(event,value)=>{if(!trusted(event))throw new Error('Untrusted window.');engine?.layout(surfaceRows(value));return true;});
  register('control',value=>{
   const index=Number(value?.index),session=sessions.find(s=>s.index===index);if(!session||!engine)return false;
   if(value.action==='tracks')return engine.tracks(index);
   if(value.action==='picture'){const mode=controls.picture(value.mode||store.settings?.filmPicture);if(value.mode){store.settings={...(store.settings||{}),filmPicture:mode};save();engine.setPicture?.(index,mode);}return mode;}
   if(value.action==='speed'&&[.5,.75,1,1.25,1.5,2].includes(value.rate))engine.speed(index,value.rate);
   else if(value.action==='audioTrack'&&Number.isInteger(value.id)){engine.setAudioTrack(index,value.id);return engine.tracks(index);}
   else if(value.action==='subtitleTrack'&&Number.isInteger(value.id)){engine.setSubtitleTrack(index,value.id);return engine.tracks(index);}
   else if(value.action==='pause'){session.paused=!session.paused;engine.pause(index,session.paused);}
   else if(value.action==='catchupSkip'&&session.item.kind==='catchup'&&Number.isInteger(value.delta)&&value.delta!==0&&value.delta%60===0&&Math.abs(value.delta)<=10800){
    const minutes=catchupStart.target(session.catchupBase,session.position,value.delta,session.item);
    const item=catchupStart.recording(session.item,minutes);
    const urls=core.streamUrls(store.dns,store.user,store.pass,item);
    // One connection, like other IPTV apps: the last picture is held as a still while the same player opens the new time.
    engine.reopenHeld(index,urls[0],{kind:'catchup',name:session.item.name,multi:sessions.length>1,live:false,resume:0,buffer:recovery.bufferMs(store.settings?.buffer)});
    Object.assign(session,{urls,urlIndex:0,catchupGeneration:(session.catchupGeneration||0)+1,catchupBase:(item.start-session.item.start)/1000,position:0,duration:0,paused:false,ready:false,failed:false,since:Date.now(),stallAt:0,reconnects:0,retryAt:0,stallTimes:[],stillSince:0,lastPos:undefined});
    store.catchupStarts={...store.catchupStarts,[key({kind:'live',id:session.item.id})]:catchupStart.learned(minutes)};save();applyAudio();
   }
   else if(value.action==='seek'&&Number.isFinite(value.seconds))engine.seek(index,Math.max(0,Math.min(session.duration,value.seconds)));
   else if(value.action==='volume'&&Number.isFinite(value.volume)){userVolume=Math.max(0,Math.min(100,Math.round(value.volume)));audible=index;applyAudio();}
   else if(value.action==='boost'){store.settings={...store.settings,boost:boost.level(value.level).id};save();applyAudio();}
   else if(value.action==='subtitles'){engine.setSubtitles?.(index,value.on===true);session.paused=false;engine.pause(index,false);}
   else if(value.action==='audio'){audible=index;applyAudio();send({type:'audible',index});}
   send({type:'state',state:publicState()});return true;
  });
  register('settings',async value=>{
   if(value?.logout){try{await site({action:'unlink'});}finally{await unlinked();}}
   else if(value?.clear){store.recent=[];store.progress={};store.settings={...store.settings,recentSearches:[],cwHidden:{}};save();}
   else if(value?.categoryOrder){const {kind,ids}=value.categoryOrder;if(!['live','film','series'].includes(kind)||!Array.isArray(ids))throw new Error('Choose a category list.');store.settings={...store.settings,['category_order_'+kind]:categoryOrder.cleanIds(ids)};save();}
   else if(value){store.settings={...store.settings,...value};save();if('boost' in value)applyAudio();}
   applyTextSize();
   return publicState();
  });
  register('rooms',async()=>{if(!store.token||!store.user||!linkVerified)return {rooms:[],connections:null};try{const r=await site({action:'rooms',login:store.user});const c=Number(r.connections);pkgConnections=c>=1&&c<=3?c:pkgConnections;return {connections:c>=1&&c<=3?c:null,rooms:Array.isArray(r.rooms)?r.rooms.slice(0,5).map(d=>({name:String(d.name||'BM Player').slice(0,60),title:d.title?String(d.title).slice(0,120):''})):[]};}catch{return {rooms:[],connections:null};}});
  register('majorSeen',id=>{const seen=new Set(store.majorSeen||[]);seen.add(String(id||''));store.majorSeen=[...seen].slice(-200);save();return publicState();});
  register('closeAnnouncement',id=>{store.annClosed=String(id||'');save();return publicState();});
  register('favourite',item=>{store.favourites=store.favourites||[];const at=store.favourites.findIndex(i=>i.id===item.id&&i.kind===item.kind);if(at<0)store.favourites.push(item);else store.favourites.splice(at,1);save();pushFavourites();return publicState();});
  register('report',v=>site({action:'report',kind:v.item.kind==='episode'?'series':v.item.kind,title:v.item.name,category:v.item.categoryName,episode:v.item.kind==='episode'?v.item.name:undefined,issue:String(v.issue||'').slice(0,1000),device:PLATFORM.device,version:app.getVersion()}));
  register('reminder',value=>{store.reminders=store.reminders||[];if(value.remove)store.reminders=store.reminders.filter(r=>r.id!==value.id);else{if(value.start<=Date.now())throw new Error('Reminders are only for programmes that have not started.');store.reminders.push({...value,id:String(value.item.id)+':'+value.start,notified:false});}save();return publicState();});
  register('continue',()=>{lastInput=Date.now();promptedAt=0;send({type:'inactive',seconds:0});return true;});register('exit',async()=>{await stopAll();app.quit();});
  register('themes',async()=>{if(!store.token||!gate.unlocked)return null;const r=await site({action:'themes'});if(!r||!Array.isArray(r.items))return null;return require('../theme.cjs').clean(r.items);});
  register('vpnState',async()=>{await prepareVpn();return vpn.snapshot();});
  register('vpnServers',()=>vpn.servers());
  register('vpnCommand',async value=>{const r=await vpn.command(value);if(value?.command!=='off')for(const x of sessions)x.link?.serverChanged();return r;});
  register('vpnQuote',()=>vpn.quote());
  register('vpnPayLink',()=>vpn.buy());
  register('vpnBuy',async()=>{const url=await vpn.buy();await shell.openExternal(url);return true;});
  register('vpnRefresh',()=>vpn.sync());
  register('openLink',()=>shell.openExternal(SITE+'/send-to-app'));
  // Home search: Live TV, Movies and Series together, best matches first, adult and parent-hidden categories never listed.
  register('searchAll',async value=>{
   const query=String(value?.query||'').trim().slice(0,60);if(query.length<3)throw new Error('Type at least 3 letters.');
   const parental=require('../parental.cjs'),live=require('../live-search.cjs');
   store.settings={...store.settings,recentSearches:recentSearches.add(store.settings?.recentSearches,query,value?.adultUnlocked===true)};save();
   const groups=[];
   for(const [kind,label] of [['live','Live TV'],['film','Movies'],['series','Series']]){
    let data;try{data=await catalogue(kind);}catch{continue;}
    data=parental.hideChosen(parental.filterCatalog(data,parental.searchHidesAdult(value?.adultLocked===true,value?.adultUnlocked===true)),store.settings?.['category_hidden_'+kind]);
    const hits=searchMatch.search(data.items,query,kind==='live'?i=>live.matches(i.name,query):null);
    if(hits.length)groups.push({kind,label,count:hits.length,items:hits.slice(0,150)});
   }
   return {query,groups,state:publicState()};
  });
  // Settings › Check my connection: six plain checks sent to the screen as they finish.
  let selfCheckBusy=false,lastSelfCheck=null;
  register('selfCheck',async()=>{
   if(selfCheckBusy)throw new Error('A check is already running.');
   selfCheckBusy=true;lastSelfCheck=null;const rows=[];const add=row=>{rows.push(row);send({type:'selfcheck',row});};
   try{
    const connected=require('electron').net.isOnline();add(selfCheck.internet(connected));
    let reachable=false;if(connected)try{await fetch(SITE+'/favicon.ico',{method:'HEAD',cache:'no-store',signal:AbortSignal.timeout(8000)});reachable=true;}catch{}
    add(selfCheck.website(reachable));
    let answered=false,accepted=false,expiry=0;
    if(connected)try{const info=(await provider())?.user_info;if(info){answered=true;const status=String(info.status||'Active').toLowerCase();accepted=Number(info.auth??1)===1&&status!=='banned'&&status!=='disabled';const exp=Number(info.exp_date);if(exp>0)expiry=exp*1000;}}catch{}
    add(selfCheck.service(answered,accepted,expiry));
    const sp=connected?await broadband.quick():{ping:-1,down:-1};add(selfCheck.speed(sp.ping,sp.down));
    const v=vpn.snapshot();add(selfCheck.vpn(!!v.present,v.status==='on'));
    const os=require('node:os');let storage=0;try{const st=fs.statfsSync(app.getPath('userData'));storage=Math.floor(st.bavail*st.bsize/1048576);}catch{}
    add(selfCheck.device(Math.floor(os.freemem()/1048576),storage,app.getVersion(),'',false));
    lastSelfCheck=rows;return {rows,verdict:selfCheck.verdict(rows)};
   }finally{selfCheckBusy=false;}
  });
  // Only the results this app just measured are sent: the screen cannot supply its own text.
  register('selfCheckSend',async()=>{if(!lastSelfCheck)throw new Error('Run the check first.');const r=await site(selfCheck.report(lastSelfCheck,PLATFORM.device,app.getVersion()));return {ok:r?.ok===true};});
  register('speed',async()=>{
    if(broadbandBusy)throw new Error('A speed test is already running.');
    const choice=await dialog.showMessageBox(win,{type:'question',buttons:['Cancel','Test'],defaultId:0,cancelId:0,title:'Broadband speed test',message:'Test against Cloudflare?',detail:'This can use up to 456 MB of data and may affect playback while testing.'});
    if(choice.response!==1)return null;
    broadbandBusy=true;try{broadbandResult=await broadband.run();poll().catch(()=>{});return{ping:broadbandResult.ping,download:broadbandResult.down/1000,upload:broadbandResult.up/1000};}finally{broadbandBusy=false;}
  });
  // A crashed or broken screen must never sit white: note why in a small log and reload it.
  // Notes also go to BM Support (fault_notes) so a fault can be found without asking for the file.
  const faultFile=path.join(app.getPath('userData'),'bm-player-log.txt');
  const faultQueue=[];let faultTimer=null;
  const flushFaults=()=>{faultTimer=null;if(!store.token||store.unlinked||!faultQueue.length)return;const notes=faultQueue.splice(0,20);site({action:'fault_notes',version:app.getVersion(),notes}).then(()=>{store.faultSentAt=Date.now();try{save();}catch{}}).catch(()=>{});if(faultQueue.length)faultTimer=setTimeout(flushFaults,5000);};
  const memNote=()=>{try{return ' | memory MB: '+app.getAppMetrics().map(p=>p.type+'='+Math.round((p.memory?.workingSetSize||0)/1024)).join(', ');}catch{return '';}};
  noteFault=m=>crashLog(m);const crashLog=m=>{const line=new Date().toISOString()+' '+String(m).slice(0,1800);try{try{if(fs.statSync(faultFile).size>200000)fs.unlinkSync(faultFile);}catch{}fs.appendFileSync(faultFile,line+'\n');}catch{}faultQueue.push(line);if(faultQueue.length>40)faultQueue.splice(0,faultQueue.length-40);if(!faultTimer)faultTimer=setTimeout(flushFaults,3000);};
  // The last run's notes (including a run that never logged "closed", i.e. the whole app died) are sent once on start.
  try{const lines=fs.readFileSync(faultFile,'utf8').split('\n').filter(Boolean);const sent=Number(store.faultSentAt||0);const fresh=lines.filter(l=>Date.parse(l.slice(0,24))>sent).slice(-15);if(fresh.length){faultQueue.push(...fresh.map(l=>'earlier: '+l));store.faultSentAt=Date.now();try{save();}catch{}}}catch{}
  crashLog('started '+app.getVersion()+' '+process.platform+' '+require('node:os').release()+memNote());
  app.on('will-quit',()=>{try{fs.appendFileSync(faultFile,new Date().toISOString()+' closed\n');}catch{}});
  app.on('child-process-gone',(_e,d)=>crashLog('helper stopped: '+d.type+' '+d.reason+' '+d.exitCode+(d.name?' '+d.name:'')+memNote()));
  win.webContents.on('responsive',()=>crashLog('screen responding again'));
  setTimeout(()=>crashLog('running 2 min'+memNote()),120000).unref?.();
  let reloads=0;
  win.webContents.on('render-process-gone',(_e,d)=>{crashLog('screen stopped: '+d.reason+' '+d.exitCode+memNote());if(reloads++<3&&!win.isDestroyed())setTimeout(()=>{if(!win.isDestroyed())win.loadFile(page,{hash:'resume'});},1000);});
  win.webContents.on('unresponsive',()=>crashLog('screen not responding'));
  win.webContents.on('did-fail-load',(_e,c,d)=>crashLog('screen failed to load: '+c+' '+d));
  win.webContents.on('console-message',(e,level,message,line,source)=>{const lv=e&&e.level!==undefined?e.level:level;if(lv==='error'||lv>=3)crashLog('screen error: '+(e&&e.message!==undefined?e.message:message)+' @'+(e&&e.sourceId!==undefined?e.sourceId:source)+':'+(e&&e.lineNumber!==undefined?e.lineNumber:line));});
  process.on('uncaughtException',e=>crashLog('main error: '+(e&&e.stack||e)));
  await win.loadFile(page);
  setInterval(()=>{if(store.user&&gate.unlocked&&pinPassed)vpn.health().catch(()=>{});},15000);
  checkin.every(()=>{if(store.user&&gate.unlocked&&pinPassed)return vpn.sync().catch(()=>{});},()=>60000,30000);
  if(!store.user)getCode().catch(e=>send({type:'notice',message:require('../safe-error.cjs').forScreen(e.message,'Something went wrong. Try again.')}));else{poll();}
  checkin.every(poll,()=>store.user?60000:5000,store.user?60000*Math.random():5000);checkin.every(fetchAnnouncement,()=>15000,15000*Math.random());checkin.every(fetchMajor,()=>60000,15000*Math.random());setTimeout(checkFavouriteSeries,120000);setInterval(checkFavouriteSeries,episodeAlerts.CHECK_INTERVAL_MS);setInterval(connectionCheck,30000);setInterval(updatePlayback,5000);setInterval(()=>{const i=engine?.p?.clickedPane?.();if(i!=null&&!(win&&!win.isDestroyed()&&win.isFocused()&&!win.isMinimized()))return;if(i!=null&&sessions.some(x=>x.index===i)){audible=i;applyAudio();send({type:'audible',index:i});}},60);setInterval(timers,1000);setInterval(systemInput,15000);connectionCheck();
 });
 app.on('activate',foreground);
 app.on('window-all-closed',async()=>{await stopAll();app.quit();});
 app.on('before-quit',()=>{nativeVpn.close();for(const session of sessions){const status=engine?.status(session.index);if(status)Object.assign(session,status);persistProgress(session);}engine?.close();engine=null;});
}