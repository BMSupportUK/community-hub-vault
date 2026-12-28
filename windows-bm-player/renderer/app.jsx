import React,{useEffect,useLayoutEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {matchChannel} from '../../src/lib/player-channel-match';
import {orderBrowse,defaultCategory,pinRecentlyAdded,thousands,RECENT_CATEGORY_ID} from '../playback-core.cjs';
import {forScreen as safeText} from '../safe-error.cjs';
import {LEVELS as BOOST_LEVELS,HIGH_NOTE,level as boostLevel,next as nextBoost} from '../sound-boost.cjs';
import {LABELS as FEED_LABELS} from '../feed-status.cjs';
import {isRadio,splitRadioChannels} from '../radio-channel.cjs';
import {dateOnly,shownName,progTitle} from '../event-channel.cjs';
import {episodeTitle} from '../episode-title.cjs';
import {VideoSurface} from './video-surface';
import {PlayerControls,usePlayerControls} from './player-controls';
import playerControls from '../player-controls.cjs';
import {VoiceButton} from './voice';
import {LiveGuide} from './live-guide';
import {MultiPicker} from './multi-picker';
import {LiveVoiceResults} from './live-voice-results';
import {SportsGuide} from './sports-guide';
import {CategoryOrderEditor} from './category-order';
import {PosterArt,FavouriteHeart} from './poster-art';
import {orderCategories} from '../category-order.cjs';
import {filterLive} from '../live-search.cjs';
import {createGuideCache} from '../guide-refresh.cjs';
import {ParentalSetting} from './parental-setting';
import {filterCatalog,hideChosen} from '../parental.cjs';
import {ThemeSetting} from './theme-setting';
import {VpnBadge,VpnSetting,VpnLocations,GetVpnPill,DnsPill} from './vpn-controls';
import {homeStyle as themeStyle,appStyle as themeAppStyle,stillOffered as themeOffered} from '../theme.cjs';
import {introFilm} from '../intro-season.cjs';
import {heading as episodeHeading,label as episodeLabel} from '../episode-alerts.cjs';
const bm=window.bm;
const stamp=value=>value?'Updated '+new Date(value).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'Not updated yet';
const clock=value=>new Date(value).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});
const percent=p=>p?.duration?Math.min(100,Math.round(p.position/p.duration*100)):0;
const resumable=p=>p?.position>0&&p?.duration>0&&p.position<p.duration*.95;
let previewTapAt=0;
const previewTaps=()=>{const t=Date.now();if(t-previewTapAt<500){previewTapAt=0;return true;}previewTapAt=t;return false;};
function App(){
 const resumed=location.hash==='#resume';const [intro,setIntro]=useState(!resumed),[linkGo,setLinkGo]=useState(resumed);
 const [vpn,setVpn]=useState(null),[vpnOpen,setVpnOpen]=useState(false);
 const vpnCommand=async value=>{const next=await bm.vpnCommand(value);setVpn(next);return next;};
 const epgCache=useRef(null);if(!epgCache.current)epgCache.current=createGuideCache();
 const epgScope=useRef(null);
 const revoked=useRef(false);
 function clearDevice(){revoked.current=true;catalogs.current={};epgScope.current=null;epgCache.current.clear();try{localStorage.clear();sessionStorage.clear();}catch{}clearTimeout(previewTimer.current);clearTimeout(window.__bmReturn);previewSequence.current++;setData({categories:[],items:[]});setSeries(null);setSelected(null);setSports({events:[],aliases:[],order:[]});setGuide({});setRatings({});setPlayingView(false);setMulti(1);setModal(null);setEpisodeAlerts([]);setProgress(null);setNotice('');setVpn(null);setVpnOpen(false);setInactive(0);}
 function receiveState(next){if(revoked.current&&!next?.unlinked)return;if(next?.unlinked){clearDevice();setState(next);return;}const scope=next?.linked&&!next.locked?next.user:null;if(scope!==epgScope.current){saveGuide();epgCache.current.clear();epgScope.current=scope;if(scope)try{epgCache.current.restore(JSON.parse(localStorage.getItem(guideKey(scope))||'null'));}catch{}}setState(next);}
 function guideKey(scope){let h=0;for(const c of String(scope))h=(h*31+c.charCodeAt(0))|0;return 'bm-guide-'+(h>>>0).toString(16);}
 function saveGuide(){const scope=epgScope.current;if(revoked.current||!scope)return;try{localStorage.setItem(guideKey(scope),JSON.stringify(epgCache.current.snapshot()));}catch{}}
 useEffect(()=>{window.addEventListener('beforeunload',saveGuide);return()=>window.removeEventListener('beforeunload',saveGuide);},[]);
 const cachedEpg=id=>Promise.resolve(epgCache.current.peek(id)||[]);
// Startup and manual refresh load every guide row behind the locked screen, without a time limit.
// After an update the renderer keeps only Live TV; Films/Series stay in the main process cache (holding all three crashed the screen on big playlists).
async function keepCatalogues(){const user=stateRef.current?.user;for(const k of ['live']){try{const d=await bm.catalog(k);if(d)catalogs.current[k]={preloaded:true,stamp:stateRef.current?.refreshed?.[k]||0,user,data:d};}catch{}}}
 async function preloadGuide(){epgCache.current.invalidate();let ids=[];try{ids=[...new Set(splitRadioChannels(catalogs.current.live?.data,false).items.map(c=>c.id))];}catch{}
 const total=ids.length;let done=0,next=0,open=true;
 // A guide saved last time stays on screen while it updates quietly; only a first-ever load locks the screen.
 const saved=ids.some(id=>(epgCache.current.peek(id)||[]).length);
 const show=()=>{if(open)setProgress({locked:!saved,message:saved?'Updating TV guide…':'Loading TV guide… please wait',percent:Math.min(99,60+Math.round(done/Math.max(1,total)*39)),detail:total?thousands(done)+' of '+thousands(total)+' channels':''});};show();
 const worker=async()=>{while(next<ids.length){const id=ids[next++];try{await epgCache.current.load(id,key=>bm.epg(key));}catch{}done++;show();}};
 const all=Promise.all(Array.from({length:16},worker));
 await all;open=false;setProgress(null);saveGuide();}
 const [ratings,setRatings]=useState({}),[voteBusy,setVoteBusy]=useState(false);
 const ratingKey=item=>item.kind+':'+item.name;
 function mergeRatings(rows){setRatings(old=>({...old,...Object.fromEntries(rows.map(r=>[r.kind+':'+r.title,r]))}));}
 async function loadRatings(list){const unique=[...new Map(list.filter(i=>['film','series'].includes(i.kind)).map(i=>[ratingKey(i),{kind:i.kind,title:i.name}])).values()];for(let at=0;at<unique.length;at+=200){try{const r=await bm.ratings(unique.slice(at,at+200));mergeRatings(r.ratings);}catch{break;}}}
 function ratingLabel(item){const r=ratings[ratingKey(item)];return <span className="bm-rating">{r?r.count?'BM ★ '+Number(r.average).toFixed(1)+'/5 · '+r.count+' vote'+(r.count===1?'':'s'):'BM ☆ Not rated':'BM ☆ —'}</span>;}
 function voteButton(item){return ['film','series'].includes(item.kind)?(ratings[ratingKey(item)]?.mine?<button disabled title="Votes can't be changed">★ You voted {ratings[ratingKey(item)].mine}/5</button>:<button onClick={()=>{loadRatings([item]);setModal({type:'vote',item});}}>☆ Vote</button>):null;}
 async function vote(item,stars){if(voteBusy)return;setVoteBusy(true);const r=await act(()=>bm.vote({kind:item.kind,title:item.name,stars}));if(r){mergeRatings(r.ratings);setModal(null);toast('Your '+stars+'-star vote is saved.');}else{setModal(null);loadRatings([item],true);}setVoteBusy(false);}
 useEffect(()=>{const timer=setTimeout(()=>setIntro(false),8000);return()=>clearTimeout(timer);},[]);
 const [state,setState]=useState(null),[view,setView]=useState('home'),[notice,setNotice]=useState(''),[modal,setModal]=useState(null),[progress,setProgress]=useState(null),[inactive,setInactive]=useState(0);
 const [episodeAlerts,setEpisodeAlerts]=useState([]);
 const stateRef=useRef(null);stateRef.current=state;
 // Which multi-screen has the sound (main process is the source; clicks on a picture arrive as 'audible').
 const [audibleIdx,setAudibleIdx]=useState(0);
 const [kind,setKind]=useState('live'),[data,setData]=useState({categories:[],items:[]}),[category,setCategory]=useState('all'),[query,setQuery]=useState(''),[sort,setSort]=useState('added'),[heroItem,setHeroItem]=useState(null),[radioMode,setRadioMode]=useState(false);
 const [selected,setSelected]=useState(null),[programmes,setProgrammes]=useState([]),[series,setSeries]=useState(null),[season,setSeason]=useState('1');
 const [sports,setSports]=useState({events:[],aliases:[],order:[]}),[sportsPath,setSportsPath]=useState([]),[guide,setGuide]=useState({}),[guideStart,setGuideStart]=useState(Math.floor(Date.now()/1800000)*1800000),[guideCategory,setGuideCategory]=useState('all'),[catchupView,setCatchupView]=useState(null),[catchupPick,setCatchupPick]=useState(null),[guidePage,setGuidePage]=useState(0);
 const [voiceResults,setVoiceResults]=useState(null),[voiceEvent,setVoiceEvent]=useState(null);
 useEffect(()=>{setVoiceResults(null);},[view,kind]);
 const [rooms,setRooms]=useState([]);
 const [pkgCons,setPkgCons]=useState(null);
 // Home screen selection: arrow keys move the accent ring between tiles and buttons, Enter opens (matches the box apps).
 const [homeSel,setHomeSel]=useState(0);
 const [adultUnlocked,setAdultUnlocked]=useState(false);
 const homeItemsRef=useRef([]);
 useEffect(()=>{if(view!=='home'||!state?.signedIn){setRooms([]);return;}let live=true;const load=()=>bm.rooms().then(r=>{if(!live)return;setRooms(Array.isArray(r?.rooms)?r.rooms:[]);if(r?.connections)setPkgCons(r.connections);}).catch(()=>{});load();const t=setInterval(load,5000);return()=>{live=false;clearInterval(t);};},[view,state?.signedIn,state?.maxConnections]);
 const [multi,setMulti]=useState(1),[loading,setLoading]=useState(false),[issue,setIssue]=useState(''),[speed,setSpeed]=useState(null);
 // Home screen selection: arrow keys move the accent ring, Enter opens. Hooks must sit before the early returns below.
 useEffect(()=>{if(view==='home')setHomeSel(0);},[view]);
 useEffect(()=>{
  if(view!=='home'||modal||voiceResults||progress)return;
  const onKey=e=>{
   if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Enter'].includes(e.key))return;
   if(/INPUT|TEXTAREA|SELECT/.test(e.target?.tagName||''))return;
   e.preventDefault();
   const items=homeItemsRef.current;
   setHomeSel(sel=>{
    const last=items.length-1;let next=sel;
    if(e.key==='ArrowRight')next=Math.min(last,sel+1);
    else if(e.key==='ArrowLeft')next=Math.max(0,sel-1);
    else if(e.key==='ArrowDown')next=Math.min(last,sel+3);
    else if(e.key==='ArrowUp')next=Math.max(0,sel-3);
    else if(e.key==='Enter'){items[Math.min(sel,last)]?.open();return sel;}
    return next;
   });
  };
  window.addEventListener('keydown',onKey);
  return()=>window.removeEventListener('keydown',onKey);
 },[view,modal,voiceResults,progress]);
 const pane=useRef(null),channelPane=useRef(null),previewTimer=useRef(null),previewSequence=useRef(0);
 const [playingView,setPlayingView]=useState(false),[volume,setVolume]=useState(100);
 const [feed,setFeed]=useState({});const [stills,setStills]=useState({});
 useEffect(()=>{if(!state?.signedIn){setVpn(null);setVpnOpen(false);return;}bm.vpnState().then(setVpn).catch(()=>{});},[state?.signedIn]);
 const [isFs,setIsFs]=React.useState(!!document.fullscreenElement);const toggleFs=React.useCallback(()=>{bm.fullscreen?.('toggle').then(v=>setIsFs(!!v)).catch(()=>{});},[]);React.useEffect(()=>{const f=()=>bm.fullscreen?.('query').then(v=>setIsFs(!!v)).catch(()=>{});window.addEventListener('resize',f);return()=>window.removeEventListener('resize',f);},[]);React.useEffect(()=>{if(!playingView)return;const k=e=>{if(e.key==='Escape'&&isFs){bm.fullscreen?.('off').then(v=>setIsFs(!!v));return;}if((e.key==='f'||e.key==='F')&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!/INPUT|TEXTAREA|SELECT/.test(e.target?.tagName||'')){e.preventDefault();toggleFs();}};window.addEventListener('keydown',k);return()=>window.removeEventListener('keydown',k);},[playingView,toggleFs,isFs]);
 const movieFullscreen=useRef(false);
 useEffect(()=>{
  if(!playingView){if(movieFullscreen.current){movieFullscreen.current=false;bm.fullscreen('off').then(v=>setIsFs(!!v)).catch(()=>{});}return;}
  if(!playerControls.canSkip(state?.playing?.[0]?.item?.kind))return;
  let active=true;
  bm.fullscreen('query').then(async current=>{if(!active)return;if(current){setIsFs(true);return;}movieFullscreen.current=true;const full=await bm.fullscreen('on');if(active)setIsFs(!!full);else if(full){movieFullscreen.current=false;await bm.fullscreen('off');}}).catch(()=>{});
  return()=>{active=false;};
 },[playingView,state?.playing?.[0]?.item?.kind]);
 const controlsShown=usePlayerControls(playingView,!!modal||vpnOpen||inactive>0||!!progress,isFs);
 useEffect(()=>{
  if(!state?.signedIn||playingView||modal||progress||!episodeAlerts.length)return;
  const [next,...rest]=episodeAlerts;
  setEpisodeAlerts(rest);setModal({type:'episode-alert',alert:next});
 },[state?.signedIn,playingView,modal,progress,episodeAlerts]);
 function toast(message){setNotice(safeText(message,'Something went wrong. Try again.'));setTimeout(()=>setNotice(''),7000);}
 async function act(fn){try{return await fn();}catch(error){toast(error.message);return null;}}
 useEffect(()=>{bm.state().then(receiveState);return bm.subscribe(event=>{
  if(event.type==='unlinked'){clearDevice();setState({unlinked:true,signedIn:false});return;}
  if(revoked.current&&event.type!=='state')return;
  if(event.type==='state')receiveState(event.state);
  if(event.type==='notice')toast(event.message);
  if(event.type==='vpn')setVpn(event.state);
  if(event.type==='household-warning'){setModal({type:'household',message:event.message});}
  if(event.type==='stream-taken'){setPlayingView(false);setModal({type:'stream-taken'});}
  if(event.type==='auto-backup'){bm.swapped({index:event.index,to:event.to.name,reason:'auto'});toast('Channel kept dropping – switched to backup: '+event.to.name);play(event.to,false,undefined,event.eventKey);clearTimeout(window.__bmReturn);const orig=event.original,backupId=event.to.id;window.__bmReturn=setTimeout(()=>{bm.state?.().then?.(st=>{const p=(st?.playing||[])[0];if(p&&String(p.item?.id)===String(backupId)){toast('Trying '+orig.name+' again');play(orig,false,undefined,event.eventKey);}}).catch(()=>{});},600000);return;}
  if(event.type==='alternate-feed')setModal({type:'alternate-feed',auto:!!event.auto,index:event.index,items:event.items,eventKey:event.eventKey});
  if(event.type==='progress')setProgress(event.percent<100?event:null);
  if(event.type==='catalogues')void keepCatalogues().then(()=>{if(event.guide)return preloadGuide();});
  if(event.type==='audible'&&Number.isInteger(event.index))setAudibleIdx(event.index);
  if(event.type==='inactive')setInactive(event.seconds);
  if(event.type==='subtitles-found')setModal({type:'subs-found',index:event.index,item:event.item});
  if(event.type==='reminder')setModal({type:'reminder-alert',reminder:event.reminder});
  if(event.type==='episode-alert'&&event.alert?.item)setEpisodeAlerts(queue=>[...queue,event.alert].slice(-20));
  if(event.type==='playback')setState(s=>s?{...s,playing:(s.playing||[]).map(p=>p.index===event.index?{...p,position:event.position,duration:event.duration,paused:event.paused,seekable:event.seekable,backup:event.backup,link:event.link||null}:p)}:s);
  if(event.type==='still'&&Number.isInteger(event.index))setStills(v=>({...v,[event.index]:typeof event.src==='string'&&event.src.startsWith('data:image/jpeg;base64,')?event.src:null}));
  if(event.type==='feed')setFeed(f=>({...f,[event.index]:event.status}));
  if(event.type==='watch')choose(event.item);
 });},[]);
 const catalogs=useRef({});
 const adultLocked=!!state?.settings?.parentalPin&&!adultUnlocked;
 async function browse(nextKind,source,favourites=false,radio=false){setRadioMode(radio&&nextKind==='live'&&!source);setKind(source?'live':nextKind);setCategory(source?'live':'all');setQuery('');setHeroItem(null);setSelected(null);setProgrammes([]);setView('browse');setLoading(true);setSort(state?.settings?.['sort_'+nextKind]||'added');const openingCategory=d=>radio?'all':nextKind==='live'?defaultCategory(splitRadioChannels(d,false).categories,nextKind):defaultCategory(d.categories,nextKind);if(source){const latest=await act(()=>bm.state({refreshProgress:true,refreshFavourites:favourites}));if(latest)setState(latest);const restored=favourites?latest?.favourites:latest?.recent;setData(filterCatalog({saved:true,favourites,categories:[{id:'live',name:'Live TV'},{id:'film',name:'Movies'},{id:'series',name:'Series'}],items:(restored||source).map(i=>({...i,category:i.kind==='live'?'live':i.kind==='film'?'film':'series'}))},adultLocked));setLoading(false);return;}const stamp=state?.refreshed?.[nextKind]||0,kept=catalogs.current[nextKind];if(kept&&(kept.preloaded||kept.stamp===stamp)&&kept.user===state?.user){setCategory(openingCategory(kept.data));setData(hideChosen(filterCatalog(kept.data,adultLocked),state?.settings?.['category_hidden_'+nextKind]));setLoading(false);pane.current?.scrollTo(0,0);return;}const result=await act(()=>bm.catalog(nextKind));if(result){catalogs.current[nextKind]={stamp:state?.refreshed?.[nextKind]||stamp,user:state?.user,data:result};setCategory(openingCategory(result));setData(hideChosen(filterCatalog(result,adultLocked),state?.settings?.['category_hidden_'+nextKind]));}setLoading(false);pane.current?.scrollTo(0,0);}
 const navData=kind==='live'&&!data.saved?splitRadioChannels(data,radioMode):data;
 const orderedCategories=navData.saved?navData.categories:orderCategories(navData.categories,state?.settings?.['category_order_'+kind]);
 const categories=kind==='live'?orderedCategories:pinRecentlyAdded(orderedCategories);
 const [shown,setShown]=useState(150);useEffect(()=>setShown(150),[kind,category,query,sort,data]);
 const grow=e=>{const t=e.currentTarget;if(t.scrollTop+t.clientHeight*3>t.scrollHeight)setShown(n=>n+150);};
 const visibleItems=category===RECENT_CATEGORY_ID?(navData.recent||[]):navData.items;
 const items=orderBrowse(kind==='live'&&!navData.saved?filterLive(navData.items.filter(i=>!dateOnly(i.name)),category,query):visibleItems.filter(i=>(category==='all'||category===RECENT_CATEGORY_ID||i.category===category)&&i.name.toLowerCase().includes(query.toLowerCase())),kind,sort);
 const emptyMessage=category===RECENT_CATEGORY_ID?(kind==='series'?'New series will appear here when they are added.':'New films will appear here when they are added.'):'No items found.';
 useEffect(()=>{if(view!=='browse'||loading||kind==='live')return;const visible=data.saved?items:items.slice(0,shown);loadRatings(visible.filter(item=>!ratings[ratingKey(item)]));},[view,loading,kind,data,category,query,sort,shown]);
 async function preview(item){
  if(playingView)return;
  if(multi>1){setSelected(item);choose(item);return;}
  const sequence=++previewSequence.current;setSelected(item);
  const p=isRadio(item)?[]:await act(()=>cachedEpg(item.id));if(sequence!==previewSequence.current)return;setProgrammes(p||[]);
  if(state?.playing?.[0]?.item.id!==item.id){const r=await act(()=>bm.play({item,screens:1}));if(r?.busy)setModal({type:'takeover',busy:r.busy,message:r.message,refused:r.refused,item,full:false});}
 }
 function highlight(item){clearTimeout(previewTimer.current);previewTimer.current=setTimeout(()=>preview(item),250);}
 function changeCategory(value){if(data.saved)setKind(value==='live'?'live':value==='film'?'film':'series');clearTimeout(previewTimer.current);previewSequence.current++;setCategory(value);channelPane.current?.scrollTo(0,0);pane.current?.scrollTo(0,0);}
 useEffect(()=>{if(view!=='browse'||kind!=='live'||multi>1)return;clearTimeout(previewTimer.current);previewSequence.current++;setSelected(null);setProgrammes([]);if(state?.playing?.length)bm.stop().catch(()=>{});},[view,kind,category]);
 useEffect(()=>{if(playingView||view==='browse'&&kind==='live')return;clearTimeout(previewTimer.current);previewSequence.current++;if(state?.playing?.length)bm.stop().catch(()=>{});},[view,kind,playingView]);
 function watched(item){const suffix=`:${item.kind}:${item.id}`;return Object.entries(state?.progress||{}).find(([k])=>k.endsWith(suffix))?.[1];}
 function bar(item){const p=watched(item);if(!(p?.duration>0))return null;const done=percent(p)>=90;return <><div className="watchbar"><i style={{width:percent(p)+'%'}}/></div>{done&&<span className="watched-tick" aria-label="Watched">✓ Watched</span>}</>;}
 function isFavourite(item){return state.favourites.some(i=>i.id===item.id&&i.kind===item.kind);}
 async function toggleFavourite(item){const s=await act(()=>bm.favourite(item));if(s){setState(s);if(data.favourites)setData(d=>({...d,items:s.favourites.map(i=>({...i,category:i.kind==='live'?'live':i.kind==='film'?'film':'series'}))}));}}
 function favouriteButton(item){return <button aria-label={(isFavourite(item)?'Remove favourite: ':'Add favourite: ')+item.name} aria-pressed={isFavourite(item)} title={isFavourite(item)?'Remove favourite':'Add favourite'} onClick={()=>toggleFavourite(item)}>★ {isFavourite(item)?'Remove favourite':'Add favourite'}</button>;}
 async function choose(item){if(['film','episode','series'].includes(item.kind)){const latest=await act(()=>bm.state({refreshProgress:true}));if(latest)setState(latest);}loadRatings([item]);if(item.kind==='series'){setLoading(true);const r=await act(()=>bm.series(item.id));if(r){setSeries({item,...r});setSeason(Object.keys(r.episodes)[0]||'1');setView('series');}setLoading(false);return;}setSelected(item);if(item.kind==='film'){setModal(null);setView('film');return;}setModal({type:'item',item});if(item.kind==='live'){const p=isRadio(item)?[]:await act(()=>cachedEpg(item.id));setProgrammes(p||[]);}}
 async function play(item,resume=false,subtitles,eventKey=null){clearTimeout(previewTimer.current);previewSequence.current++;const ok=await act(()=>bm.play({item,resume,screens:multi,subtitles:subtitles!==false,eventKey}));if(ok?.busy){setModal({type:'takeover',busy:ok.busy,message:ok.message,refused:ok.refused,item,full:true,resume,subtitles,eventKey});return;}if(ok){setModal(null);setPlayingView(true);}}
 async function settings(value){const s=await act(()=>bm.settings(value));if(s)setState(s);}
 const themeChecked=useRef(false);
 useEffect(()=>{if(themeChecked.current||!state?.signedIn||!state.settings?.theme)return;bm.themes().then(items=>{if(!Array.isArray(items)||!items.length)return;themeChecked.current=true;if(!themeOffered(state.settings.theme,items))settings({theme:null});}).catch(()=>{});},[state?.signedIn,state?.locked,state?.linkVerified,state?.settings?.theme?.id]);
 async function openSports(){setVoiceEvent(null);setView('sports');setLoading(true);setSportsPath([]);const r=await act(()=>bm.sports());if(r)setSports(r);setLoading(false);}
 async function eventChannels(event){setLoading(true);const channels=await act(()=>bm.catalog('live'));setLoading(false);if(!channels)return;const names=new Set((event.channels||[]).flatMap(name=>matchChannel(name,channels.items.map(i=>i.name),sports.aliases)));let matched=channels.items.filter(i=>names.has(i.name));if(event.teamChannels){const teams=String(event.title||event.event||'').split(/\s+v(?:s)?\s+/i);const found=channels.items.filter(i=>teams.some(t=>t.trim()&&i.name.toLowerCase().includes(t.trim().toLowerCase())));matched=[...found,...matched.filter(i=>!found.includes(i))];}setQuery('');setModal({type:'channels',event,matched,all:channels.items});}
 async function openRadio(){setMulti(1);await browse('live',null,false,true);}
 async function openCatchupPicker(){setPlayingView(false);setModal(null);setView('catchup-pick');let kept=catalogs.current.live;let d=kept&&kept.user===state?.user?kept.data:null;if(!d){setCatchupPick({loading:true});d=await act(()=>bm.catalog('live'));if(d)catalogs.current.live={stamp:state?.refreshed?.live||0,user:state?.user,data:d};}const f=d?filterCatalog(d,adultLocked):{categories:[],items:[]};const items=(f.items||[]).filter(c=>c.archive>0);const cats=(f.categories||[]).filter(c=>items.some(i=>i.category===c.id));setCatchupPick({cats,items,cat:cats[0]?.id||null,failed:!d});}
 async function openCatchup(channel){setPlayingView(false);setModal(null);setCatchupView({channel,list:null,day:null});setView('catchup');const l=await act(()=>bm.catchup(channel));setCatchupView(c=>c&&c.channel.id===channel.id?{...c,list:l||[]}:c);}
 async function openGuide(){setRadioMode(false);setView('guide');setLoading(true);const raw=await act(()=>bm.catalog('live')),d=raw?splitRadioChannels(raw,false):null;if(d){setData(d);const first=d.items.slice(0,15);for(let at=0;at<first.length;at+=3){await Promise.all(first.slice(at,at+3).map(async c=>{const p=await act(()=>cachedEpg(c.id));if(p)setGuide(g=>({...g,[c.id]:p}));}));}}setLoading(false);}
 async function reminder(item,p){const old=state.reminders.find(r=>r.id===`${item.id}:${p.start}`);setModal({type:'reminder-confirm',item,p,old});}
 async function changeReminder(m){if(m.old){const s=await act(()=>bm.reminder({remove:true,id:m.old.id}));if(s)setState(s);}else{const s=await act(()=>bm.reminder({...m.p,item:m.item}));if(s)setState(s);}setModal(null);}
 // Root variables also reach sibling announcements and dialogs. Removing a theme restores all defaults.
 useEffect(()=>{const style=themeAppStyle(state?.settings?.theme);for(const [key,value] of Object.entries(style))document.documentElement.style.setProperty(key,value);return()=>{for(const key of Object.keys(style))document.documentElement.style.removeProperty(key);};},[state?.settings?.theme]);
 const inApp=!intro&&linkGo&&!!state&&!!state.linked&&!state.locked&&!!state.signedIn;useEffect(()=>{setInApp(inApp);},[inApp]);
 if(state?.unlinked)return <main className="link-screen"><h1>This device has been unlinked</h1><button className="primary" autoFocus onClick={()=>bm.relink().then(next=>{revoked.current=false;setState(next);}).catch(e=>toast(e.message||'Something went wrong. Try again.'))}>Link this device again</button>{notice&&<p role="alert">{notice}</p>}</main>;
 if(intro)return <main className="opening"><video src={introFilm()} autoPlay playsInline onEnded={()=>setIntro(false)} onError={()=>setIntro(false)} aria-label="BM Player family opening intro"/></main>;
 if(!state)return <main className="link-screen"><img src="logo.png" width="90"/><h1>BM Player</h1><p>Connecting…</p></main>;
 if(state.installPin)return <InstallPinScreen bm={bm} onDone={setState}/>;
 if(!state.linked||state.locked)return <SigninScreen bm={bm} platformName={state.platformName} code={state.code}/>;
 if(!linkGo)return <LinkCheckScreen bm={bm} verified={!!state.linkVerified} platformName={state.platformName} onGo={()=>setLinkGo(true)}/>;
 const now=Date.now(),hidden=!!modal||vpnOpen||!!voiceResults||inactive>0||!!progress,playing=state.playing||[];
 const header=<header className="bar"><img src="logo.png" alt="BM Support"/><span className="brand">BM Player</span><span className="version">v{state.version}</span><span className="testing">{state.platformName||'Windows'}</span>{state.signedIn&&view!=='home'&&<VpnBadge vpn={vpn} onLocation={()=>setVpnOpen(true)} onSwitchOn={()=>act(()=>vpnCommand({command:'on'}))}/>}{view==='home'&&state.signedIn&&vpn?.status!=='on'&&<DnsPill on={state.settings?.privateDns!==false} server={state.settings?.dnsServer} onChoose={v=>bm.settings(v).then(setState)}/>}<div className="spacer"/>{view==='home'&&<><button className="pill" onClick={()=>browse('live')}>🔍 Search TV</button><button className="pill" onClick={()=>browse('film')}>🔍 Search Movies</button><button className="pill" onClick={()=>browse('series')}>🔍 Search Series</button></>}{view!=='home'&&<button onClick={()=>{setPlayingView(false);setView('home');setModal(null);bm.stop();}}>⌂ Home</button>}{view!=='home'&&<button onClick={()=>{setPlayingView(false);setView('settings');bm.stop();}}>⚙ Settings</button>}<button aria-label="Close app" title="Close app" onClick={()=>setModal({type:'exit'})}>×</button></header>;
 if(state.maintenance)return <div className="app">{header}<main className="link-screen"><h1>Down for maintenance</h1><p>{state.maintenance}</p><button onClick={()=>bm.exit()}>Close</button></main></div>;
 if(state.expired)return <div className="app">{header}<main className="expiry"><img src="expired.jpg" alt="Subscription renewal illustration"/><h1>Your subscription has expired</h1><p>Visit BM Support to renew your subscription.</p><button className="primary" onClick={()=>bm.exit()}>Close</button></main></div>;
 const filteredEvents=sports.events.filter(e=>{const fields=[e.sport,e.subcategory,e.competition];return sportsPath.every((value,index)=>fields.filter(Boolean)[index]===value);});
 const groupNames=[...new Set(filteredEvents.map(e=>[e.sport,e.subcategory,e.competition].filter(Boolean)[sportsPath.length]).filter(Boolean))].sort((a,b)=>{const ai=sports.order?.indexOf(a),bi=sports.order?.indexOf(b);return (ai<0?999:ai)-(bi<0?999:bi);});
 const homeCons=(state.providerConnections||pkgCons||state.maxConnections)||1;
 const homeItems=[
  {key:'live',icon:'📺',name:'Live TV',tile:true,open:()=>browse('live')},
  {key:'film',icon:'🎬',name:'Films',tile:true,open:()=>browse('film')},
  {key:'series',icon:'🎞',name:'Series',tile:true,open:()=>browse('series')},
  {key:'sports',icon:'🏆',name:'Sports guide',open:openSports},
  ...(homeCons>=2?[{key:'multi',icon:'🖥',name:'Multi-screen ('+Math.min(3,homeCons)+')',open:()=>{if(Math.min(3,homeCons)>=3)setModal({type:'multi'});else{setMulti(2);setView('browse');setKind('live');setPlayingView(true);}}}]:[]),
  {key:'catchup',icon:'⏰',name:'Catch up',open:openCatchupPicker},
  {key:'radio',icon:'📻',name:'Radio',open:openRadio},
  {key:'favourites',icon:'★',name:'Favourites',open:()=>browse('film',state.favourites,true)},
  {key:'recent',icon:'⟲',name:'Recently watched',open:()=>browse('film',state.recent)},
  {key:'settings',icon:'⚙',name:'Settings',open:()=>{setPlayingView(false);setView('settings');}},
 ];
 homeItemsRef.current=homeItems;
 return <div className="app">{header}
 {vpnOpen&&state.signedIn&&<VpnLocations bm={bm} vpn={vpn} onClose={()=>setVpnOpen(false)} onCommand={vpnCommand}/>}
 {playingView&&(playing.length>0||multi>1)?<main className={'watch-screen'+(controlsShown?'':' controls-hidden')+(isFs?' is-fullscreen':'')}><div className="watch-heading"><button onClick={()=>{setPlayingView(false);setMulti(1);bm.stop();}}>← Back</button><h2>{playing.map(p=>shownName(p.item.name)).join(' · ')}</h2><button title="Full screen (F)" onClick={toggleFs}>⛶</button></div><div className={'watch-panes screens-'+multi}>{playing.map(p=><section key={p.index} tabIndex={-1} className={multi>1&&audibleIdx===p.index?'audible-pane':undefined} onPointerDown={()=>{setAudibleIdx(p.index);bm.control({index:p.index,action:'audio'});}} onDoubleClick={toggleFs}><VideoSurface index={p.index} visible={!hidden} still={stills[p.index]||null} audioOnly={isRadio(p.item)} stationName={p.item.name||''}/>{feed[p.index]&&<div role="status" className={'feed-pill '+feed[p.index]}>{FEED_LABELS[feed[p.index]]}</div>}{p.link&&!hidden&&<div className={'link-pill '+p.link.rating.toLowerCase()} title="Channel connection">● {p.link.rating}{p.link.ping>0?' · Channel ping '+p.link.ping+' ms':''}</div>}<PlayerControls p={p} bm={bm} volume={volume} onVolume={value=>{setVolume(value);setAudibleIdx(p.index);bm.control({index:p.index,action:'volume',volume:value});}} actions={<>{vpn?.present&&<button aria-label="Change VPN location" title="Change VPN location" onClick={()=>setVpnOpen(true)}>🌐</button>}<button title={'Sound booster: '+boostLevel(state.settings.boost).label+(boostLevel(state.settings.boost).id==='high'?' — '+HIGH_NOTE:'')} aria-label="Sound booster" onClick={()=>bm.control({index:p.index,action:'boost',level:nextBoost(boostLevel(state.settings.boost).id)})}>🔊 {boostLevel(state.settings.boost).id==='off'?'Boost off':boostLevel(state.settings.boost).label.split(' ')[0]}</button>{favouriteButton(p.item)}{playerControls.canReport(p.item.kind)&&<button title="Report a problem" onClick={()=>{setIssue('');setModal({type:'report',item:p.item});}}>⚠</button>}{p.item.kind==='live'&&!p.item.catchup&&<button title="Swap channel" aria-label="Swap channel" onClick={async()=>{const r=await bm.swap(p.index);if(r?.items?.length)setModal({type:'alternate-feed',auto:false,index:p.index,items:r.items,eventKey:r.eventKey});else toast('No other versions of this channel found.');}}>⇄ Swap</button>}{multi>1&&<button onClick={()=>{setPlayingView(false);browse('live');}}>＋ Channel</button>}{multi===1&&p.item.kind==='live'&&!p.item.catchup&&Math.min(3,(state.providerConnections||pkgCons||state.maxConnections)||1)>=2&&<button title="Add a second screen and keep this channel playing" onClick={()=>{setMulti(2);setPlayingView(false);browse('live');}}>＋ Add screen</button>}</>}/></section>)}{multi>1&&Array.from({length:Math.max(0,multi-playing.length)},(_,n)=><section key={'empty'+n} className="empty-screen"><p>Screen {playing.length+n+1}</p><button className="primary" onClick={()=>{setPlayingView(false);browse('live');}}>＋ Choose channel</button></section>)}</div></main>:!state.linked?<SigninScreen bm={bm} platformName={state.platformName} code={state.code}/>:
 view==='home'?<main className={'home'+(themeStyle(state.settings?.theme)?' themed':'')} style={themeStyle(state.settings?.theme,state.settings?.themeShade)}><div className="account-row"><p className="account">Signed in as {state.user}{state.status?' · '+state.status:''}{state.expiry?' (expires '+new Date(state.expiry).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})+')':' (no expiry)'}{' · '+((state.providerConnections||pkgCons||state.maxConnections))+(((state.providerConnections||pkgCons||state.maxConnections))===1?' connection':' connections')}</p>{state.signedIn&&<VpnBadge vpn={vpn} onLocation={()=>setVpnOpen(true)} onSwitchOn={()=>act(()=>vpnCommand({command:'on'}))}/>}<GetVpnPill vpn={vpn} signedIn={state.signedIn} onReady={setVpn}/></div>{rooms.length>0&&<p className="account rooms">Also watching on your login: {rooms.map(r=>r.name+(r.screens>1?' ('+r.screens+' screens)':'')+(r.title?' – '+r.title:'')).join(' · ')}</p>}<div className="tiles">{homeItems.filter(i=>i.tile).map((item,i)=><div className={'tile'+(homeSel===i?' selected':'')} key={item.key} onMouseEnter={()=>setHomeSel(i)}><button className="big" onClick={item.open}><span>{item.icon}</span>{item.name}</button><button className="refresh" title={'Refresh '+item.name} onClick={()=>act(()=>bm.refresh())}>⟳  Refresh {item.name}</button><span className="refreshed">{stamp(state.refreshed?.[item.key])}</span></div>)}</div><nav className="home-nav">{homeItems.filter(i=>!i.tile).map((item,i)=><button key={item.key} className={homeSel===i+3?'selected':''} onMouseEnter={()=>setHomeSel(i+3)} onClick={item.open}>{item.icon} {item.name}</button>)}</nav>{state.playing.length>0&&<div className="playing-status"><span>▶ {state.playing.map(p=>p.item.name).join(' · ')}</span><button onClick={()=>bm.stop()}>■ Stop playback</button></div>}</main>:
 view==='browse'&&kind==='live'&&!data.saved&&!playingView?<main className="live-guide-view">{loading?<p className="empty">Loading playlist…</p>:multi>1?<MultiPicker channels={items} categories={categories} category={category} onCategory={changeCategory} allCount={data.items.length} epg={cachedEpg} cache={epgCache.current} screen={Math.min(multi,playing.length+1)} onPick={item=>play(item)} onBack={()=>setPlayingView(true)}/>:<LiveGuide radioMode={radioMode} channels={items} categories={categories} category={category} onCategory={changeCategory} allCount={navData.items.length} selected={selected} onPreview={item=>{clearTimeout(previewTimer.current);preview(item);}} onChoose={choose} onFull={item=>play(item)} onReminder={reminder} onCatchup={openCatchup} reminders={state.reminders||[]} isFavourite={isFavourite} onFavourite={toggleFavourite} playing={playing} hidden={hidden} query={query} onQuery={t=>{setVoiceResults(null);setQuery(t);}} onVoice={t=>setVoiceResults(t)} maxScreens={Math.min(3,(state.providerConnections||pkgCons||state.maxConnections)||1)} toast={toast} epg={cachedEpg} cache={epgCache.current} feedLabel={playing.length>0?FEED_LABELS[feed[playing[0].index]]:''}/>}</main>:
 view==='browse'&&kind!=='live'&&!data.saved&&!playingView?<main className="media-view"><div className="media-bar"><h2>{kind==='film'?'Films':'Series'}</h2><div className="spacer"/><label className="pill category-pill">☰ Category: <select autoFocus aria-label="Category" value={category} onChange={e=>changeCategory(e.target.value)}>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><button className={'pill search-pill'+(query?' primary':'')} onClick={()=>setModal({type:'search',kind})}>🔍 {query?query:'Search '+(kind==='film'?'Movies':'Series')}</button><label className="pill sort-pill" title="Sort">⇅<select aria-label="Sort" value={sort} onChange={e=>{const k=e.target.value;setSort(k);settings({['sort_'+kind]:k});pane.current?.scrollTo(0,0);}}>{[['default','Default'],['added','Recently added'],['az','A–Z'],['za','Z–A'],['rating','Top rated']].map(([k,l])=><option key={k} value={k}>{l}</option>)}</select></label></div><h3 className="grid-title">{category==='all'?(kind==='film'?'All movies':'All series'):(data.categories.find(c=>c.id===category)?.name||'')} <span className="muted">· {items.length} titles</span></h3><section className="media-grid" ref={pane} onScroll={grow}>{loading?<p className="empty">Loading playlist…</p>:<div className="posters">{items.slice(0,shown).map((item,n)=><button className="poster" key={item.kind+item.id} onFocus={()=>{setHeroItem(item);if(n>shown-30)setShown(c=>c+150);}} onMouseEnter={()=>setHeroItem(item)} onClick={()=>choose(item)}><PosterArt item={item} favourite={isFavourite(item)}/>{item.kind!=='series'&&bar(item)}<div className="name">{item.name}</div>{ratingLabel(item)}</button>)}</div>}{!loading&&items.length===0&&<p className="empty">{emptyMessage}</p>}</section></main>:
view==='browse'?<main className={'browse '+(kind==='live'?'live-browse':'')}><aside className="categories">{!data.saved&&<button className={category==='all'?'selected':''} onClick={()=>{changeCategory('all');}}>All <span className="count">{data.items.length}</span></button>}{categories.map(c=><button key={c.id} className={category===c.id?'selected':''} onClick={()=>{changeCategory(c.id);}}>{c.name}{data.saved&&<span className="count"> {data.items.filter(i=>i.category===c.id).length}</span>}</button>)}</aside><section className="content" ref={pane}><div className="toolbar"><h2>{kind==='live'?'Live TV':kind==='film'?'Films':'Series'}</h2><input aria-label="Search" placeholder="Search" value={query} onChange={e=>setQuery(e.target.value)}/><VoiceButton onText={setQuery} onError={toast}/><span className="count">{items.length} items</span></div>{kind!=='live'&&!data.saved&&<div className="sort-row"><span className="muted">Sort:</span>{[['default','Default'],['added','Recently added'],['az','A–Z'],['za','Z–A'],['rating','Top rated']].map(([k,l])=><button key={k} className={sort===k?'on':''} aria-pressed={sort===k} onClick={()=>{setSort(k);settings({['sort_'+kind]:k});pane.current?.scrollTo(0,0);}}>{l}</button>)}</div>}{loading?<p className="empty">Loading playlist…</p>:kind==='live'?<div className="live-layout"><div className="channel-list" ref={channelPane}>{items.map(item=><button key={item.id} className={selected?.id===item.id?'selected':''} onClick={()=>{if(selected?.id===item.id&&playing.length>0)choose(item);else highlight(item);}}>{item.poster&&<img src={item.poster} alt="" loading="lazy"/>}{shownName(item.name)}</button>)}</div><aside><h3 className="preview-heading">Preview</h3><div className="mini-preview" role={selected?"button":undefined} title={selected?"Click for full screen":undefined} onClick={()=>{if(!selected){toast("Highlight a channel first");return;}play(selected);}} style={{cursor:selected?"pointer":undefined}}>{playing.length>0?<VideoSurface key={playing[0].item.id} index={0} visible={!hidden} audioOnly={isRadio(playing[0].item)}/>:<div className="preview-placeholder"><img src="preview_family.jpg" alt="Family on a sofa watching TV, one pointing a remote at the screen"/></div>}</div><p className="muted preview-hint">Click a channel to preview in the preview box</p><strong className="preview-name">{shownName(selected?.name)||'Live TV'}</strong>{selected&&favouriteButton(selected)}<div className="mini-guide">{programmes.filter(p=>p.end>now).slice(0,8).map((p,i)=><div className="programme" key={p.id}><span className="badge">{p.start<=now?'NOW':'UP NEXT'}</span>{p.start<=now&&<span className="muted">{Math.min(100,Math.round((now-p.start)/(p.end-p.start)*100))}%</span>}<h3>{progTitle(selected?.name,p.title)}</h3><time>{clock(p.start)} – {clock(p.end)}</time></div>)}</div></aside></div>:<div className="posters">{items.map(item=><button className="poster" key={item.kind+item.id} onClick={()=>choose(item)}><PosterArt item={item}/>{item.kind!=='series'&&bar(item)}<div className="name">{item.name}</div>{['film','series'].includes(item.kind)&&<span className="poster-rating">{ratingLabel(item)}<FavouriteHeart item={item} favourite={isFavourite(item)}/></span>}</button>)}</div>}{!loading&&items.length===0&&<p className="empty">{emptyMessage}</p>}</section></main>:
 view==='film'&&selected?<MediaHero item={selected} ratingLabel={ratingLabel} page back={()=>setView('browse')} actions={<div className="rating-actions">{resumable(watched(selected))&&<button className="primary" onClick={()=>play(selected,true)}>▶ Continue watching · {percent(watched(selected))}%</button>}<button onClick={()=>play(selected)}>▶ {resumable(watched(selected))?'Play from beginning':'Play'}</button>{favouriteButton(selected)}{voteButton(selected)}</div>}/>:
 view==='series'&&series?<SeriesPage series={series} ratingLabel={ratingLabel} bar={bar} back={()=>setView('browse')} favourite={favouriteButton(series.item)} vote={voteButton(series.item)} onPlay={ep=>choose({...ep,categoryName:series.item.categoryName,seriesTitle:series.item.name})}/>:
 view==='sports'?<SportsGuide key={voiceEvent||'browse'} initialEvent={voiceEvent} sports={sports} loading={loading} onBack={()=>setView('home')} onRefresh={openSports} loadChannels={()=>act(()=>bm.catalog('live'))} play={(item,eventKey)=>play(item,false,undefined,eventKey)} voice={set=><VoiceButton onText={set} onError={toast}/>}/>:
 view==='guide'?(guideCategory==='all'&&categories.length&&setTimeout(()=>setGuideCategory((categories.find(c=>/uk.*free/i.test(c.name))||categories[0]).id),0),<main><div className="guide-toolbar"><h2>TV guide</h2><button disabled={guidePage===0} onClick={()=>setGuidePage(p=>p-1)}>Previous channels</button><button disabled={(guidePage+1)*120>=data.items.filter(c=>guideCategory==='all'||c.category===guideCategory).length} onClick={()=>setGuidePage(p=>p+1)}>Next channels</button><select aria-label="Guide category" value={guideCategory} onChange={e=>{setGuideCategory(e.target.value);setGuidePage(0);}}>{categories.map(c=><option value={c.id} key={c.id}>{c.name}</option>)}</select><button onClick={()=>setGuideStart(s=>s-7200000)}>←</button><button onClick={()=>setGuideStart(Math.floor(Date.now()/1800000)*1800000)}>Now</button><button onClick={()=>setGuideStart(s=>s+7200000)}>→</button></div><div className="guide-info"><strong>{selected?.title||'TV guide'}</strong>{selected?.start&&<p className="muted">{clock(selected.start)} – {clock(selected.end)}</p>}</div><div className="guide"><div className="guide-row"><div className="guide-channel">Channels</div><div className="guide-times">{[0,1,2,3].map(i=><span key={i}>{clock(guideStart+i*1800000)}</span>)}</div></div>{data.items.filter(c=>guideCategory==='all'||c.category===guideCategory).slice(guidePage*120,(guidePage+1)*120).map(channel=><div className="guide-row" key={channel.id}><div className="guide-chan-cell"><button className="guide-channel" onClick={async()=>{const p=await act(()=>cachedEpg(channel.id));if(p)setGuide(g=>({...g,[channel.id]:p}));}}>{channel.name}</button></div><div className="guide-timeline">{(guide[channel.id]||[]).filter(p=>p.end>guideStart&&p.start<guideStart+7200000).map(p=><button key={p.id} style={{left:Math.max(0,(p.start-guideStart)/7200000*100)+'%',width:(Math.min(guideStart+7200000,p.end)-Math.max(guideStart,p.start))/7200000*100+'%'}} onFocus={()=>setSelected(p)} onClick={()=>p.start>now?reminder(channel,p):p.end>now?play(channel):toast('This programme has ended.')}>{state.reminders.some(r=>r.id===channel.id+':'+p.start)?'⏰ ':''}{p.title}<br/><small>{clock(p.start)} – {clock(p.end)}</small></button>)}{!guide[channel.id]&&<button onClick={async()=>{const p=await act(()=>cachedEpg(channel.id));if(p)setGuide(g=>({...g,[channel.id]:p}));}}>Load programmes</button>}</div></div>)}</div>{loading&&<p className="content muted">Loading programmes…</p>}</main>):
 view==='catchup-pick'&&catchupPick?<main className="content"><div className="toolbar"><button onClick={()=>setView('home')}>← Home</button><h2>⏰ Catch up</h2></div>{catchupPick.loading?<p className="empty">Loading channels…</p>:catchupPick.failed?<div className="empty"><p>The channel list couldn't load.</p><button className="primary" onClick={openCatchupPicker}>Try again</button></div>:!catchupPick.items.length?<p className="empty">None of your channels have catch up.</p>:<div className="catchup"><aside className="categories">{catchupPick.cats.map(c=><button key={c.id} className={c.id===catchupPick.cat?'selected':''} aria-pressed={c.id===catchupPick.cat} onClick={()=>setCatchupPick(p=>({...p,cat:c.id}))}>{c.name}</button>)}</aside><div>{catchupPick.items.filter(i=>i.category===catchupPick.cat).map(ch=><button className="event-row" key={ch.id} onClick={()=>openCatchup(ch)}><strong>{ch.name}</strong> <span className="muted">{ch.archive} {ch.archive===1?'day':'days'}</span></button>)}</div></div>}</main>:
view==='catchup'&&catchupView?(()=>{const list=catchupView.list||[];const dayOf=p=>new Date(p.start).toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'});const days=[...new Set(list.map(dayOf))];const day=catchupView.day||days[0];return <main className="content"><div className="toolbar"><button onClick={()=>setView('catchup-pick')}>← Catch up channels</button><h2>⏰ Catch up · {catchupView.channel.name}</h2></div>{!catchupView.list?<p className="empty">Loading programmes…</p>:!list.length?<p className="empty">No catch up programmes are available for this channel right now.</p>:<div className="catchup"><aside className="categories">{days.map(d=><button key={d} className={d===day?'selected':''} aria-pressed={d===day} onClick={()=>setCatchupView(c=>({...c,day:d}))}>{d}</button>)}</aside><div>{list.filter(p=>dayOf(p)===day).map(p=><button className="event-row" key={p.id+':'+p.start} onClick={()=>play({kind:'catchup',id:catchupView.channel.id,name:catchupView.channel.name+' · '+p.title,categoryName:catchupView.channel.categoryName,start:p.start,end:p.end})}><span>{p.title}</span><time className="muted">{clock(p.start)} – {clock(p.end)}</time></button>)}</div></div>}</main>;})():
 view==='settings'?<main className="settings"><h1>Settings</h1><div className="settings-grid"><VpnSetting vpn={vpn} onLocation={()=>setVpnOpen(true)} onCommand={value=>act(()=>vpnCommand(value))} onReady={setVpn}/><ParentalSetting pinHash={state.settings?.parentalPin||null} unlocked={adultUnlocked} onUnlock={setAdultUnlocked} onSave={h=>settings({parentalPin:h})} toast={toast} hidden={state.settings||{}} onHide={(k,ids)=>settings({['category_hidden_'+k]:ids})} load={k=>bm.catalog(k)}/><ThemeSetting current={state.settings?.theme} shade={state.settings?.themeShade} onPick={t=>settings({theme:t})} onShade={v=>settings({themeShade:v})}/><div className="setting"><h3>🆕 New episode alerts</h3><span>On for favourite series</span><span className="muted">Checks while BM Player is open. Existing episodes are not announced, and alerts wait until you leave full-screen playback.</span></div><div className="setting"><h3>Account information</h3><span>{state.user}</span><span className="muted">{(state.providerConnections||pkgCons||state.maxConnections)} connections · {state.expiry?new Date(state.expiry).toLocaleDateString('en-GB'):'No expiry'}</span></div>{[['live','Live TV'],['film','Movies'],['series','Series']].map(([k,label])=><div className="setting" key={k}><h3>{label} categories</h3><button onClick={()=>setModal({type:'category-order',kind:k,label})}>⇅ Rearrange categories</button></div>)}<div className="setting"><h3>Playlist</h3><button onClick={()=>act(()=>bm.refresh())}>↻ Refresh all</button></div><div className="setting"><h3>Speed test</h3><button onClick={async()=>{setSpeed('Testing…');const r=await act(()=>bm.speed());if(r)setSpeed(`Ping ${r.ping} ms · Download ${r.download.toFixed(1)} Mbps · Upload ${r.upload.toFixed(1)} Mbps`);}}>⇅ Test connection</button>{speed&&<span className="muted">{speed}</span>}</div><label className="setting"><h3>Sound booster</h3><select aria-label="Sound booster" value={boostLevel(state.settings.boost).id} onChange={e=>settings({boost:e.target.value})}>{BOOST_LEVELS.map(l=><option value={l.id} key={l.id}>{l.label}</option>)}</select><span className="muted">Makes quiet channels, films and series louder.{boostLevel(state.settings.boost).id==='high'?' '+HIGH_NOTE:''}</span></label><div className="setting"><h3>Change login</h3><button onClick={()=>setModal({type:'logout'})}>⇥ Change login</button></div><div className="setting"><h3>History</h3><button onClick={()=>setModal({type:'clear'})}>⌫ Clear watched history</button></div>{[['Stream format','format',[['auto','Automatic'],['ts','MPEG-TS'],['hls','HLS']]],['Buffer','buffer',[[8000,'Smooth (fewer stalls)'],[1500,'Small (fast start)'],[3000,'Normal'],[12000,'Large']]]].map(([label,k,options])=><label className="setting" key={k}><h3>{label}</h3><select value={state.settings[k]||options[0][0]} onChange={e=>settings({[k]:e.target.value})}>{options.map(([v,l])=><option value={v} key={v}>{l}</option>)}</select></label>)}<div className="setting"><h3>🛡 Anti-Freeze: On</h3><span className="muted">Always on. Unfreezes stuck pictures, reconnects dropped streams and keeps live TV at now. It can't fix slow internet or a provider problem.</span></div><div className="setting"><h3>Player</h3><span className="muted">BM Player · built-in VLC engine</span></div><div className="setting"><h3>Inactivity</h3><span className="muted">3 hours · 1-minute confirmation</span></div></div></main>:null}
 {voiceResults&&<LiveVoiceResults key={voiceResults} spoken={voiceResults} categories={categories} channels={navData.items} onClose={()=>setVoiceResults(null)} onCategory={id=>{setVoiceResults(null);setQuery('');changeCategory(id);}} onChannel={item=>{setVoiceResults(null);if(selected?.id===item.id)choose(item);else preview(item);}}/>}
 {progress&&<div className="modal-backdrop"><div className="modal progress-modal"><h2>Updating playlists</h2><p>{progress.message}</p><progress max="100" value={progress.percent}/><span>{progress.percent}%</span>{progress.detail&&<span className="progress-detail">{progress.detail}</span>}{!progress.locked&&<div className="modal-actions"><button onClick={()=>setProgress(null)}>Hide – keep updating</button></div>}</div></div>}
 {modal&&<div className="modal-backdrop"><div className="modal"><button className="close" aria-label="Close dialog" onClick={()=>setModal(null)}>×</button>
 {modal.type==='category-order'?<CategoryOrderEditor kind={modal.kind} label={modal.label} saved={state.settings['category_order_'+modal.kind]} load={k=>bm.catalog(k)} onSave={async value=>{const result=await bm.settings(value);setState(result);}} onClose={()=>setModal(null)}/>:modal.type==='item'?<>{modal.item.kind==='film'?<MediaHero item={modal.item} ratingLabel={ratingLabel}/>:<><h2>{modal.item.name}</h2><p>{modal.item.categoryName}</p></>}<div className="modal-actions">{resumable(watched(modal.item))&&<button className="primary" onClick={()=>play(modal.item,true)}>▶ Continue watching · {percent(watched(modal.item))}%</button>}<button onClick={()=>play(modal.item)}>▶ {resumable(watched(modal.item))?'Play from beginning':'Play'}</button>{favouriteButton(modal.item)}{voteButton(modal.item)}</div></>:
 modal.type==='alternate-feed'?<><h2>{modal.auto?'This channel is struggling — swap to another?':'Swap channel'}</h2><div className="modal-actions">{modal.items.map(i=><button key={i.id} disabled={i.down} title={i.down?'Not working — try another':undefined} onClick={()=>{bm.swapped({index:modal.index,to:i.name,reason:modal.auto?'auto':'manual'});play(i,false,undefined,modal.eventKey);}}>{i.down?'✕ '+i.name+' — Not working':(i.sameEvent?'▶ ':'⇄ ')+i.name}</button>)}<button onClick={()=>setModal(null)}>Keep watching</button></div></>:modal.type==='vote'?<><h2>Rate {modal.item.name}</h2>{ratingLabel(modal.item)}<p>{ratings[ratingKey(modal.item)]?.mine?'Your vote: '+ratings[ratingKey(modal.item)].mine+'/5':'Choose your rating'}</p><div className="star-votes">{[1,2,3,4,5].map(stars=><button key={stars} disabled={voteBusy} aria-label={stars+' star'+(stars===1?'':'s')} aria-pressed={ratings[ratingKey(modal.item)]?.mine===stars} onClick={()=>vote(modal.item,stars)}>{'★'.repeat(stars)}<small>{stars}/5</small></button>)}</div></>:modal.type==='subs-found'?<><h2>Subtitles</h2><p>{modal.item.name}<br/>This has subtitles and they're on. Do you want to keep them?</p><div className="modal-actions"><button className="primary" autoFocus onClick={()=>{bm.control({index:modal.index,action:'subtitles',on:true});setModal(null);}}>Keep subtitles on</button><button onClick={()=>{bm.control({index:modal.index,action:'subtitles',on:false});setModal(null);}}>Turn subtitles off</button></div></>:
 modal.type==='report'?<><h2>Report a problem</h2><p>{modal.item.name}<br/>{modal.item.categoryName}</p><textarea aria-label="Brief issue" placeholder="Briefly describe the issue" value={issue} onChange={e=>setIssue(e.target.value)} maxLength={1000}/><div className="modal-actions"><button className="primary" disabled={issue.trim().length<3} onClick={async()=>{const r=await act(()=>bm.report({item:modal.item,issue}));if(r){setModal(null);toast('Report sent to BM Support.');}}}>Send to BM Support</button></div></>:
 modal.type==='takeover'&&modal.refused?<><h2>Can't play here</h2><p>{modal.message}</p><div className="modal-actions"><button className="primary" onClick={()=>setModal(null)}>OK</button></div></>:modal.type==='takeover'?<><h2>Your login is already watching</h2><p>{modal.message?modal.message:modal.busy.length?modal.busy.map(d=>(d.name||'Another device')+(d.title?' is watching '+d.title:'')).join('. ')+'.':'Another device is watching on this login.'}{modal.message?'':` Your login only allows ${(state.providerConnections||pkgCons||state.maxConnections)} ${((state.providerConnections||pkgCons||state.maxConnections))===1?'connection':'connections'}, so both can't play at once.`}</p><div className="modal-actions"><button className="primary" onClick={async()=>{const m=modal;setModal(null);const r=await act(()=>bm.play({item:m.item,resume:m.resume,screens:m.full?multi:1,subtitles:m.subtitles!==false,eventKey:m.eventKey,takeover:true}));if(r?.busy&&r.refused){setModal({type:'takeover',busy:[],message:r.message,refused:true});return;}if(r&&!r.busy&&m.full)setPlayingView(true);}}>Watch here instead</button><button onClick={()=>setModal(null)}>Cancel</button></div></>:modal.type==='household'?<><h2>Multi Room rule</h2><p>{modal.message}</p><div className="modal-actions"><button className="primary" onClick={()=>setModal(null)}>OK</button></div></>:modal.type==='stream-taken'?<><h2>Playback moved</h2><p>Another device on your login chose to watch, so it stopped here.</p><div className="modal-actions"><button className="primary" onClick={()=>setModal(null)}>OK</button></div></>:modal.type==='logout'?<><h2>Unlink this device?</h2><p>This signs out, wipes this device’s saved data and locks BM Player. You won’t be able to link it again in the app.</p><div className="modal-actions"><button className="primary" onClick={async()=>{await settings({logout:true});setModal(null);setView('home');}}>Log out</button><button onClick={()=>setModal(null)}>Cancel</button></div></>:
 modal.type==='exit'?<><h2>Exit BM Player?</h2><div className="modal-actions"><button className="primary" onClick={()=>bm.exit()}>Close app</button><button onClick={()=>setModal(null)}>Continue viewing</button></div></>:
 modal.type==='clear'?<><h2>Clear watched history?</h2><div className="modal-actions"><button onClick={async()=>{await settings({clear:true});setModal(null);}}>Clear</button><button onClick={()=>setModal(null)}>Cancel</button></div></>:
 modal.type==='multi'?<><h2>Multi-screen – how many?</h2><div className="modal-actions">{[2,3].filter(n=>n<=Math.min(3,(state.providerConnections||pkgCons||state.maxConnections)||1)).map(n=><button key={n} onClick={()=>{setMulti(n);setModal(null);if(n>1){setView('browse');setKind('live');setPlayingView(true);}else browse('live');}}>{n} {n===1?'screen – full size':'screens'}</button>)}</div></>:
 modal.type==='channels'?<><h2>{modal.event.event||modal.event.title}</h2><input aria-label="Search all channels" placeholder="Search all channels" value={query} onChange={e=>setQuery(e.target.value)}/><div className="modal-actions">{(query?modal.all.filter(i=>i.name.toLowerCase().includes(query.toLowerCase())):modal.matched).slice(0,100).map(i=><button key={i.id} onClick={()=>play(i)}>▶ {i.name}</button>)}{!query&&!modal.matched.length&&<p>No matched channels. Search your playlist.</p>}</div></>:
 modal.type==='reminder-confirm'?<><h2>{modal.old?'Remove reminder?':'Set a reminder?'}</h2><p>{modal.p.title}<br/>{shownName(modal.item.name)}<br/>{clock(modal.p.start)}</p><div className="modal-actions"><button className="primary" onClick={()=>changeReminder(modal)}>{modal.old?'Remove reminder':'Set reminder'}</button><button onClick={()=>setModal(null)}>{modal.old?'Keep reminder':'Cancel'}</button></div></>:
 modal.type==='episode-alert'?<><h2>{episodeHeading(modal.alert.episodes.length)}</h2><p>{modal.alert.item.name}</p><div className="episode-alert-list">{modal.alert.episodes.slice(0,5).map(episode=><div key={episode.key}>{episodeLabel(episode)}</div>)}{modal.alert.episodes.length>5&&<div>+ {modal.alert.episodes.length-5} more</div>}</div><div className="modal-actions"><button className="primary" autoFocus onClick={async()=>{await choose(modal.alert.item);setModal(null);}}>View series</button><button onClick={()=>setModal(null)}>Close</button></div></>:
 modal.type==='reminder-alert'?<><h2>Programme starts in 5 minutes</h2><p>{modal.reminder.title}<br/>{shownName(modal.reminder.item.name)} · {clock(modal.reminder.start)}</p><div className="modal-actions"><button className="primary" onClick={()=>play(modal.reminder.item)}>▶ Go to {modal.reminder.item.name}</button><button onClick={()=>setModal(null)}>Close</button></div></>:modal.type==='search'?<><h2>Search {modal.kind==='film'?'Movies':'Series'}</h2><input autoFocus aria-label="Search" placeholder="Type to search" value={query} onChange={e=>setQuery(e.target.value)}/><div className="modal-actions"><VoiceButton onText={t=>{setQuery(t);setModal(null);}} onError={toast}/>{query?<button onClick={()=>setQuery('')}>Clear</button>:null}<button className="primary" onClick={()=>setModal(null)}>Done</button></div></>:null}
 </div></div>}
 {inactive>0&&<div className="modal-backdrop"><div className="modal"><h2>Still watching?</h2><p>No activity for 3 hours. Continue viewing?<br/>The app will close in {inactive} seconds.</p><div className="modal-actions"><button className="primary" autoFocus onClick={()=>bm.continue()}>Continue viewing</button><button onClick={()=>bm.exit()}>Close app</button></div></div></div>}
 {notice&&<div role="status" className="toast">{notice}</div>}
 </div>;
}
function Announcement(){
 const [a0,setA]=useState(null);const inApp=useInApp();const a=inApp?a0:null;
 useEffect(()=>{bm.state().then(s=>setA(s.announcement||null));return bm.subscribe(e=>{if(e.type==='state')setA(e.state.announcement||null);});},[]);
 useEffect(()=>{document.body.classList.toggle('has-ann',!!a);},[a]);
 if(!a)return null;
 return <div className="announcement" role="status"><span>📢 {a.message}</span><button aria-label="Close announcement" onClick={()=>bm.closeAnnouncement(a.id).then(s=>setA(s.announcement||null))}>✕</button></div>;
}
function MajorAnnouncements(){
 const inApp=useInApp();
 const [st,setSt]=useState({major:[],majorSeen:[]});const [open,setOpen]=useState(false);const [item,setItem]=useState(null);
 useEffect(()=>{bm.state().then(s=>setSt(s));return bm.subscribe(e=>{if(e.type==='state')setSt(e.state);});},[]);
 const list=st.major||[],seen=new Set(st.majorSeen||[]);const unread=list.filter(i=>!seen.has(i.id)).length;
 if(!inApp||st.locked||!st.linked||!st.signedIn)return null;
 const view=i=>{setItem(i);if(!seen.has(i.id))bm.majorSeen(i.id).then(setSt);};
 const when=d=>{const t=new Date(d);return isNaN(t)?'':t.toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});};
 return <>
  <button className={'major-icon'+(unread?' has-new':'')} aria-label={unread?unread+' new announcements':'Announcements'} onClick={()=>{setItem(null);setOpen(true);}}>📣{unread>0&&<span className="major-count">{unread}</span>}</button>
  {open&&<div className="modal-backdrop" onClick={e=>{if(e.target===e.currentTarget)setOpen(false);}}><div className="modal major-modal">
   {item?<><h2>{item.title}</h2><p className="major-date">{when(item.created_at)}</p>{item.image_url&&<img className="major-pic" src={item.image_url} alt=""/>}<div className="major-body">{item.body}</div><div className="modal-actions"><button className="primary" autoFocus onClick={()=>setItem(null)}>Back to list</button><button onClick={()=>setOpen(false)}>Close</button></div></>
   :<><h2>News & Announcements</h2>{list.length===0?<p>There are no announcements right now.</p>:<ul className="major-grid">{list.map((i,n)=><li key={i.id}><button autoFocus={n===0} onClick={()=>view(i)}><span className="major-thumb">{i.image_url?<img src={i.image_url} alt=""/>:<span>📣</span>}</span><strong>{!seen.has(i.id)&&<span className="major-dot"/>}{i.title}</strong></button></li>)}</ul>}<div className="modal-actions"><button onClick={()=>setOpen(false)}>Close</button></div></>}
  </div></div>}
 </>;
}
// Announcements wait until the app itself is on screen (after the opening film and sign-in).
function useInApp(){const [ok,setOk]=useState(!!window.__bmInApp);useEffect(()=>{const f=()=>setOk(!!window.__bmInApp);window.addEventListener('bm-inapp',f);return()=>window.removeEventListener('bm-inapp',f);},[]);return ok;}
function setInApp(v){if(!!window.__bmInApp!==v){window.__bmInApp=v;window.dispatchEvent(new Event('bm-inapp'));}}
// A screen error must never leave a blank white window: show what broke and offer a reload.
class ScreenGuard extends React.Component{constructor(p){super(p);this.state={error:null};}static getDerivedStateFromError(error){return{error};}componentDidCatch(error,info){console.error('BM screen error: '+(error?.stack||error)+' '+(info?.componentStack||'').slice(0,800));}render(){if(!this.state.error)return this.props.children;return <main className="link-screen"><img src="logo.png" width="90"/><h1>Something went wrong</h1><p className="muted">{String(this.state.error?.message||this.state.error).slice(0,300)}</p><button className="primary" onClick={()=>location.reload()}>Reload BM Player</button></main>;}}
createRoot(document.getElementById('root')).render(<ScreenGuard><App/><Announcement/><MajorAnnouncements/></ScreenGuard>);
const heroCache=new Map();
/** Films/Series top panel (matches Android): backdrop, title, rating · year · length · genre, cast, director, plot. */
function SeriesPage({series,ratingLabel,bar,back,favourite,vote,onPlay}){
 const item=series.item,[info,setInfo]=useState(null),[pos,setPos]=useState({}),[picked,setPicked]=useState(null),top=useRef(null),scroll=useRef(null);
 useEffect(()=>{setPicked(null);},[item.id]);
 useEffect(()=>{const key=item.kind+':'+item.id;if(heroCache.has(key)){setInfo(heroCache.get(key));return;}bm.details({kind:item.kind,id:item.id}).then(r=>{heroCache.set(key,r);setInfo(r);}).catch(()=>setInfo({}));},[item.id]);
 useLayoutEffect(()=>{top.current?.focus({preventScroll:true});if(scroll.current)scroll.current.scrollTop=0;},[item.id]);
 // The series list already names the wide picture, so the page opens with it; details only add one when the list had none.
 const wide=item.backdrop||info?.backdrop||'';
 const seasons=Object.keys(series.episodes).sort((a,b)=>Number(a)-Number(b));
 const meta=[info?.rating&&info.rating!=='0'?'★ '+info.rating:'',info?.year,seasons.length+(seasons.length===1?' season':' seasons'),info?.genre].filter(Boolean).join('  •  ');
 // One season on the page at a time (the first to start); the Season picker beside Add favourite swaps it.
 const season=seasons.includes(picked)?picked:seasons[0];
 return <main className="series-page show-page"><MovieArtwork key={item.id+':'+wide} steady settled={!!wide||!!info} poster={item.poster||series.info.cover} backdrop={wide}/><div className="series-shade"/><div ref={scroll} className="series-scroll"><button ref={top} className="series-back" onClick={back}>← Series</button><div className="series-info"><h1>{item.name}</h1><p>{meta}</p><p className="muted">{ratingLabel(item)}</p>{info?.cast&&<p className="one-line"><span className="muted">Cast:</span> {info.cast}</p>}<p className="series-plot">{info?.plot||series.info.plot}</p><div className="rating-actions">{favourite}{seasons.length>1&&<select className="season-pick" aria-label="Season" value={season} onChange={e=>setPicked(e.target.value)}>{seasons.map(s=><option key={s} value={s}>Season {s} · {(series.episodes[s]||[]).length} {(series.episodes[s]||[]).length===1?'episode':'episodes'}</option>)}</select>}{vote}</div></div>{seasons.filter(s=>s===season).map(s=>{const eps=series.episodes[s]||[];return <section className="season-row" key={s}><div className="season-head"><h2>Season {s}</h2><span>{(pos[s]||0)+1} / {eps.length}</span></div><div className="episode-strip">{eps.map((ep,i)=>{const {number,title}=episodeTitle(ep,item.name);return <button key={ep.id} className="episode-card" onFocus={e=>{setPos(p=>({...p,[s]:i}));e.currentTarget.scrollIntoView({block:'nearest',inline:'nearest',behavior:'smooth'});}} onClick={()=>onPlay(ep)}>{ep.poster||item.poster?<img src={ep.poster||item.poster} alt="" loading="lazy"/>:<div className="no-poster">🎬</div>}<div className="ep-name">{number&&<span className="ep-no">Episode {number}</span>}{title&&<span className="ep-title">{title}</span>}</div>{bar(ep)}</button>;})}</div></section>;})}</div></main>;
}
function MovieArtwork({poster,backdrop,steady=false,settled=true}){
 // Film and series pages (steady) show one picture only, so the upright poster is never stretched across the page
 // and then swapped: it appears only if there is no wide picture or it fails.
 const [state,setState]=useState('loading'),wide=!!backdrop&&backdrop!==poster;
 if(!settled)return null;
 const showPoster=poster&&(steady?(!wide||state==='failed'):true);
 return <>{showPoster&&<img className="series-backdrop" src={poster} alt=""/>}{wide&&state!=='failed'&&<img className={'series-backdrop'+(state==='ready'?'':' artwork-pending')} src={backdrop} alt="" onLoad={()=>setState('ready')} onError={()=>setState('failed')}/>}</>;
}
function MediaHero({item,ratingLabel,page=false,back,actions}){
 const [info,setInfo]=useState(null),[failed,setFailed]=useState(false),top=useRef(null),scroll=useRef(null);
 useLayoutEffect(()=>{if(page){top.current?.focus({preventScroll:true});if(scroll.current)scroll.current.scrollTop=0;}},[page,item?.id]);
 useEffect(()=>{setInfo(null);setFailed(false);if(!item||!['film','series'].includes(item.kind))return;const key=item.kind+':'+item.id;if(heroCache.has(key)){setInfo(heroCache.get(key));return;}let live=true;const t=setTimeout(()=>{bm.details({kind:item.kind,id:item.id}).then(r=>{heroCache.set(key,r);if(live)setInfo(r);}).catch(()=>{if(live)setFailed(true);});},300);return()=>{live=false;clearTimeout(t);};},[item?.kind,item?.id]);
 if(!item)return <div className="media-hero"/>;
 const dur=String(info?.duration||'').replace(/^0?(\d+):(\d+):\d+$/,'$1h $2m');
 const meta=[info?.rating&&info.rating!=='0'?'★ '+info.rating:'',info?.year,dur&&!dur.startsWith('00:00')?dur:'',info?.genre].filter(Boolean).join('  ·  ');
 if(page)return <main className="series-page film-page"><MovieArtwork key={item.id+':'+(info?.backdrop||'')} steady settled={!!info||failed} poster={item.poster} backdrop={info?.backdrop}/><div className="series-shade"/><div className="series-scroll" ref={scroll}><button className="series-back" ref={top} onClick={back}>← Movies</button><div className="series-info"><h1>{item.name}</h1><p className="muted">{meta}</p>{ratingLabel(item)}{info?.cast&&<p><span className="muted">Cast:</span> {info.cast}</p>}{info?.director&&<p><span className="muted">Director:</span> {info.director}</p>}<p className="film-plot">{info?.plot||(!info&&!failed?'Loading movie description…':'No movie description available.')}</p>{actions}</div></div></main>;
 return <div className="media-hero">{(info?.backdrop||item.poster)&&<img className="media-backdrop" src={info?.backdrop||item.poster} alt=""/>}<div className="media-info"><h1>{item.name}</h1><p className="muted">{meta}{meta?'  ·  ':''}{ratingLabel(item)}</p>{info?.cast&&<p><span className="muted">Cast:</span> {info.cast}</p>}{info?.director&&<p><span className="muted">Director:</span> {info.director}</p>}{info?.plot&&<p className="media-plot">{info.plot}</p>}</div></div>;
}

/** First open: the customer chooses their 4-digit BM Player PIN (typed twice). */
function PinSetup({state,setState}){const[pin,setPin]=React.useState('');const[again,setAgain]=React.useState('');const[err,setErr]=React.useState('');const[busy,setBusy]=React.useState(false);const d=v=>v.replace(/\D/g,'').slice(0,4);
 return <main className="link-screen"><img src="logo.png" alt="BM Support" width="90"/><h1>Choose a PIN</h1><p className="muted">Pick a 4-digit PIN. BM Player will ask for it each time it opens. It shows in your subscription box on bmsupport.uk.</p><form className="modal-actions" onSubmit={async e=>{e.preventDefault();if(busy)return;if(pin!==again){setErr("The PINs didn't match. Try again.");setAgain('');return;}setBusy(true);setErr('');try{setState(await bm.pinCreate(pin));}catch(error){setErr(safeText(error.message,"Couldn't save your PIN. Try again."));setPin('');setAgain('');}finally{setBusy(false);}}}><input aria-label="New PIN" autoFocus type="password" inputMode="numeric" autoComplete="off" maxLength={4} placeholder="New PIN" value={pin} onChange={e=>setPin(d(e.target.value))}/><input aria-label="Repeat PIN" type="password" inputMode="numeric" autoComplete="off" maxLength={4} placeholder="Repeat PIN" value={again} onChange={e=>setAgain(d(e.target.value))}/>{err&&<p role="alert">{err}</p>}<button className="primary" type="submit" disabled={busy||pin.length!==4||again.length!==4}>{busy?'Saving…':'Save PIN'}</button><button type="button" onClick={()=>bm.exit()}>Close app</button></form><span className="version">v{state.version} · {state.platformName||'Windows'}</span></main>;}


/** First-visit 2FA setup: authenticator QR, store-download QR pop-ups for iPhone/Android, then one 6-digit code. */
function TotpSetup({data,version,platformName,onDone}){
 const [code,setCode]=React.useState('');const [err,setErr]=React.useState('');const [busy,setBusy]=React.useState(false);const [store,setStore]=React.useState(null);
 const svg=v=>typeof v==='string'&&v.trim().startsWith('<svg')?{__html:v}:null;
 return <main className="link-screen"><img src="logo.png" alt="BM Support" width="90"/><h1>Set up 2FA</h1>
  <p className="muted">1. Scan this QR code with an authenticator app on your phone. 2. Type the 6-digit code it shows. BM Player will ask for a code once a day.</p>
  {svg(data.qr_svg)&&<div className="qr-box" style={{background:'#fff',padding:8,borderRadius:8,width:220}} dangerouslySetInnerHTML={svg(data.qr_svg)}/>}
  <p className="muted">Or type this key: <code>{data.secret}</code></p>
  <p>No authenticator app? Get one:</p>
  <div className="modal-actions"><button type="button" onClick={()=>setStore('apple')}>iPhone (App Store)</button><button type="button" onClick={()=>setStore('android')}>Android (Play Store)</button></div>
  <form className="modal-actions" onSubmit={async e=>{e.preventDefault();if(busy)return;setBusy(true);setErr('');try{onDone(await bm.totpConfirm(code));}catch(error){setErr(safeText(error.message,"Couldn't check. Check the internet and try again."));setCode('');}finally{setBusy(false);}}}>
   <input aria-label="Authenticator code" autoFocus inputMode="numeric" autoComplete="off" maxLength={6} value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,''))}/>
   {err&&<p role="alert">{err}</p>}
   <button className="primary" type="submit" disabled={busy||code.length!==6}>{busy?'Checking…':'Turn on 2FA'}</button>
  </form>
  {store&&<div className="modal-backdrop" role="dialog" aria-label="Download authenticator"><div className="modal"><h2>Google Authenticator for {store==='apple'?'iPhone':'Android'}</h2><p className="muted">Scan with your phone's camera to download it.</p>
   {svg(store==='apple'?data.apple_qr_svg:data.android_qr_svg)&&<div style={{background:'#fff',padding:8,borderRadius:8,width:240}} dangerouslySetInnerHTML={svg(store==='apple'?data.apple_qr_svg:data.android_qr_svg)}/>}
   <div className="modal-actions"><button className="primary" type="button" onClick={()=>setStore(null)}>Close</button></div></div></div>}
  <span className="version">v{version} · {platformName||'Windows'}</span></main>;
}
/** Display the device code for entry on the website; polling delivers its login. */
// After the opening film: family picture while the website confirms this device's link, then the customer presses Go to home screen.
function LinkCheckScreen({bm,verified,platformName,onGo}){
  const [slow,setSlow]=React.useState(false);
  React.useEffect(()=>{const t=setTimeout(()=>setSlow(true),10000);return()=>clearTimeout(t);},[]);
  const ready=verified||slow;
  return <main className="family-screen"><section className="family-panel compact">
    <h1>Welcome to BM Player</h1>
    <p className="status-line">{verified?'✅ Your device is linked':slow?'⏳ Still checking your linked device… please wait':'⏳ Checking your linked device… please wait'}</p>
    {ready&&<button className="primary" autoFocus onClick={onGo}>Go to home screen</button>}
    <span className="version">{platformName}</span>
  </section></main>;
}
function InstallPinScreen({bm,onDone}){
  const [pin,setPin]=React.useState('');
  const [msg,setMsg]=React.useState('');
  const [busy,setBusy]=React.useState(false);
  const submit=async e=>{e.preventDefault();if(busy)return;setBusy(true);setMsg('');try{onDone(await bm.installPin(pin));}catch(err){setMsg(safeText(err?.message,"Couldn't check your PIN. Check the internet and try again."));}finally{setBusy(false);}};
  return <main className="family-screen"><section className="family-panel compact">
    <h1>Enter your website PIN</h1>
    <p className="muted">Sign in at bmsupport.uk and open Install Guides, then BM Player | Mac. Type the six-digit PIN shown there. You only do this once.</p>
    <form onSubmit={submit} style={{display:'flex',gap:12}}>
      <input autoFocus inputMode="numeric" maxLength={7} aria-label="Website PIN" value={pin} onChange={e=>setPin(e.target.value.replace(/[^\d\s-]/g,''))} style={{fontSize:34,textAlign:'center',letterSpacing:'.25em'}}/>
      <button className="primary" disabled={busy||pin.replace(/\D/g,'').length!==6}>{busy?'Checking your PIN…':'Continue'}</button>
    </form>
    <p className="status-line" role={msg?'alert':undefined}>{msg||'BM Player opens as soon as your PIN is accepted.'}</p>
    <button onClick={()=>bm.exit()}>Close BM Player</button>
  </section></main>;
}
function SigninScreen({bm,platformName,code}){
  const [msg,setMsg]=React.useState('');
  const [busy,setBusy]=React.useState(false);
  const refresh=async()=>{setBusy(true);setMsg('');try{await bm.link();}catch(e){setMsg(safeText(e?.message,"Couldn't get a code. Check the internet and try again."));}finally{setBusy(false);}};
  React.useEffect(()=>{if(!code)void refresh();},[]);
  return <main className="family-screen"><section className="family-panel compact">
    <h1>Welcome to BM Player</h1>
    <p className="muted">Sign in at bmsupport.uk, switch to the profile you want, then open Link Device. Enter the 6-digit linking code shown below and press Link this device.</p>
    <div className="code-boxes" aria-label="Device linking code">{Array.from({length:6},(_,i)=><span key={i}>{code?.[i]||'—'}</span>)}</div>
    <p className="status-line">{msg||'Waiting for you to link this device…'}</p>
    <button disabled={busy} onClick={refresh}>{busy?'Getting your code…':'New code'}</button>
    <p className="muted">No website account? Create one at bmsupport.uk/signup</p>
    <span className="version">{platformName}</span>
  </section></main>;
}
