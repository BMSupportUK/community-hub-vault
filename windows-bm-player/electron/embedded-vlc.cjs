const path=require('node:path');
const os=require('node:os');
const fs=require('node:fs');
const {decodeOptions}=require('../video-decode-policy.cjs');

/** Native surfaces belong to BM Player, never a separately launched VLC process. */
class EmbeddedVlc {
 constructor(win,{koffi,root,transport=url=>url}={}) {
  this.transport=transport;
  if(!koffi&&process.platform!=='win32')throw new Error('Embedded playback requires Windows.');
  this.win=win;this.k=koffi||require('../vendor/koffi');this.surfaces=new Map();
  root=root||path.join(__dirname,'../tools/vlc-3.0.21');
  process.env.VLC_PLUGIN_PATH=path.join(root,'plugins');
  const kernel=this.k.load('kernel32.dll');
  kernel.func('__stdcall','SetDllDirectoryW','bool',['str16'])(root);
  this.user=this.k.load('user32.dll');
  this.create=this.user.func('__stdcall','CreateWindowExW','void *',['uint32','str16','str16','uint32','int','int','int','int','void *','void *','void *','void *']);
  this.move=this.user.func('__stdcall','SetWindowPos','bool',['void *','void *','int','int','int','int','uint32']);
  this.show=this.user.func('__stdcall','ShowWindow','bool',['void *','int']);
  this.destroy=this.user.func('__stdcall','DestroyWindow','bool',['void *']);
  this.client=this.user.func('__stdcall','GetClientRect','bool',['void *','void *']);
  // Clicks on a picture land in VLC's own window, never the page, so the main process reads them natively to move the sound.
  try{this.keyState=this.user.func('__stdcall','GetAsyncKeyState','short',['int']);this.cursor=this.user.func('__stdcall','GetCursorPos','bool',['void *']);this.winRect=this.user.func('__stdcall','GetWindowRect','bool',['void *','void *']);this.visible=this.user.func('__stdcall','IsWindowVisible','bool',['void *']);}catch{}
  this.dll=this.k.load(path.join(root,'libvlc.dll'));
  const api={new:['void *',['int','const char **']],release:['void',['void *']],media_new_location:['void *',['void *','str']],media_add_option:['void',['void *','str']],media_release:['void',['void *']],media_player_new:['void *',['void *']],media_player_release:['void',['void *']],media_player_set_media:['void',['void *','void *']],media_player_set_hwnd:['void',['void *','void *']],media_player_play:['int',['void *']],media_player_stop:['void',['void *']],media_player_set_pause:['void',['void *','int']],media_player_get_state:['int',['void *']],media_player_get_time:['int64',['void *']],media_player_get_length:['int64',['void *']],media_player_set_time:['void',['void *','int64']],media_player_is_seekable:['int',['void *']],audio_set_volume:['int',['void *','int']],audio_set_mute:['void',['void *','int']],audio_get_mute:['int',['void *']],audio_get_volume:['int',['void *']],media_player_set_rate:['int',['void *','float']],audio_get_track:['int',['void *']],audio_set_track:['int',['void *','int']],audio_output_set:['int',['void *','str']],audio_get_track_description:['void *',['void *']],video_get_spu:['int',['void *']],video_set_aspect_ratio:['void',['void *','str']],video_set_crop_geometry:['void',['void *','str']],video_take_snapshot:['int',['void *','uint','str','uint','uint']],video_get_size:['int',['void *','uint','_Out_ uint *','_Out_ uint *']],video_set_mouse_input:['void',['void *','uint']],video_set_key_input:['void',['void *','uint']],video_get_spu_count:['int',['void *']],video_set_spu:['int',['void *','int']],video_get_spu_description:['void *',['void *']],track_description_list_release:['void',['void *']]};
  this.api=Object.fromEntries(Object.entries(api).map(([name,[ret,args]])=>[name,this.dll.func('libvlc_'+name,ret,args)]));
  this.api.media_player_get_media=this.dll.func('libvlc_media_player_get_media','void *',['void *']);
  this.api.media_get_stats=this.dll.func('libvlc_media_get_stats','int',['void *','void *']);
  // Normal Windows sound (WASAPI) first: DirectSound played nothing on some PCs. DirectSound/any remain fallbacks; quiet multi-screen panes switch their track off.
  const args=['--ignore-config','--no-video-title-show','--no-osd','--stats','--quiet','--aout=mmdevice,directsound,any','--snapshot-format=jpg'];
  this.instance=this.api.new(args.length,args);
  if(!this.instance)throw new Error('The included playback engine could not initialise.');
  const buffer=win.getNativeWindowHandle();this.parent=buffer.length===8?buffer.readBigUInt64LE():BigInt(buffer.readUInt32LE());
 }
 surface(index){
  if(this.surfaces.has(index))return this.surfaces.get(index);
  // One window per pane, handed to libVLC once; it is only ever moved/resized with the pane, never zoomed or cropped (that left a stale second picture).
  const hwnd=this.create(0,'STATIC','BM Player video',0x40000000|0x04000000|0x02000000,0,0,1,1,this.parent,null,null,null);
  if(!hwnd)throw new Error('The in-app video surface could not be created.');
  const player=this.api.media_player_new(this.instance);
  if(!player){this.destroy(hwnd);throw new Error('The included player could not start.');}
  this.api.media_player_set_hwnd(player,hwnd);
  this.api.video_set_mouse_input(player,0);this.api.video_set_key_input(player,0);
  const s={hwnd,player,index};this.surfaces.set(index,s);return s;
 }
 play(index,url,opts={}){
  this.cancelHandoff(index);
  const s=this.surface(index);s.fill=!!opts.fill;s.picture=opts.picture??null;s.shape=null;this.api.media_player_stop(s.player);
  if(opts.kind==='catchup')this.hush(s);
  this.load(s,url,opts);
 }
 /** Catch up sound waits for the picture: forced silent (libVLC drops a mute set before its sound output exists, so it is
  *  re-applied every 40ms) until the player has shown a picture, then the wanted volume returns. 10s cap. */
 hush(s){this.unhush(s,false);const started=Date.now();let shownAt=0;
  const tick=()=>{let frames=0;try{frames=this.pictureProgress(s.player).videoFrames||0;}catch{}
   const now=Date.now();if(frames>=1&&!shownAt)shownAt=now;
   if((shownAt&&now-shownAt>=(s.holding?300:0))||now-started>10000){this.unhush(s,true);return;}
   try{if(this.api.audio_get_mute(s.player)!==1)this.api.audio_set_mute(s.player,1);}catch{}};
  s.hush=setInterval(tick,40);s.hush.unref?.();tick();}
 unhush(s,restore){if(!s.hush)return;clearInterval(s.hush);s.hush=null;if(restore){try{this.api.audio_set_mute(s.player,0);}catch{}this.applyVolume(s);}}
 /** Catch up skip on ONE connection, like other IPTV apps: the current picture is saved as a still and shown by the page
  *  in the pane, the video window is hidden, then the same player closes the old time and opens the new one. Once the new
  *  time has drawn real pictures the window is shown again and the still is dropped, so the screen never goes black.
  *  (A second player opening the new time while the old one stayed open needed two provider connections.) */
 reopenHeld(index,url,opts={}){
  const s=this.surfaces.get(index);if(!s)return this.play(index,url,opts);
  this.cancelHandoff(index);
  let still=null;
  try{const file=path.join(os.tmpdir(),'bm-still-'+process.pid+'-'+index+'.jpg');try{fs.unlinkSync(file);}catch{}
   if(this.api.video_take_snapshot(s.player,0,file,0,0)===0&&fs.existsSync(file)){still='data:image/jpeg;base64,'+fs.readFileSync(file).toString('base64');}
   try{fs.unlinkSync(file);}catch{}}catch{}
  const hold={index,url,opts};s.hold=hold;
  const open=()=>{if(s.hold!==hold)return;
   if(still){s.holding=true;this.show(s.hwnd,0);}
   this.api.media_player_stop(s.player); // old time's connection closes before the new one opens
   this.hush(s); // sound waits for the picture
   try{this.load(s,url,opts);}catch(e){this.release(s);throw e;}
   const started=Date.now();let shownAt=0;
   hold.timer=setInterval(()=>{let frames=0,state=0;try{frames=this.pictureProgress(s.player).videoFrames||0;state=this.api.media_player_get_state(s.player);}catch{}
    const now=Date.now();if(frames>=2&&!shownAt)shownAt=now;
    if(state!==7&&state!==6&&!(shownAt&&now-shownAt>=300)&&now-started<20000)return;
    this.release(s);
   },100);hold.timer.unref?.();
  };
  if(still){this.onStill?.(index,still);hold.wait=setTimeout(open,120);hold.wait.unref?.();} // page paints the still before the window hides
  else open();
 }
 /** Show the video window again and drop the page's still. */
 release(s){const hold=s.hold;if(!hold)return;clearInterval(hold.timer);clearTimeout(hold.wait);s.hold=null;
  if(s.holding){s.holding=false;if(this.lastRows)this.layout(this.lastRows);else this.show(s.hwnd,5);}
  this.onStill?.(s.index,null);}
 cancelHandoff(index){const s=this.surfaces?.get(index);if(s&&s.hold)this.release(s);}
 load(s,url,{buffer=8000,resume=0,subtitles=null,maxHeight=0,kind,name,multi}={}){
  if(kind!==undefined)s.decodeContext={kind,name,multi:!!multi};
  // Multi-screen panes use DirectSound per player (as up to 0.4.129): each pane keeps its own mute/volume, so switching
  // the picked screen never depends on re-enabling a switched-off live sound track (that left the re-picked screen silent).
  const ds=!!multi;if(ds!==!!s.ds){try{this.api.audio_output_set(s.player,ds?'directsound':'mmdevice');}catch{}s.ds=ds;}
  const media=this.api.media_new_location(this.instance,this.transport(url));
  if(!media)throw new Error('This stream could not be opened.');
  try{
   this.api.media_add_option(media,':network-caching='+Math.max(500,Math.min(Number(buffer)===30000?30000:15000,Number(buffer)||3000)));
   this.api.media_add_option(media,':http-user-agent=VLC/3.0.21 LibVLC/3.0.21');
   this.api.media_add_option(media,':input-fast-seek'); // skips land on the nearest keyframe at once instead of decoding up to the exact second
   // Demanding live channels use available hardware with VLC's software fallback;
   // recordings and MonoMax retain their corruption workaround, including retries.
   for(const option of decodeOptions(s.decodeContext))this.api.media_add_option(media,option);
   if(maxHeight>0)this.api.media_add_option(media,':adaptive-maxheight='+Math.floor(maxHeight));
   if(subtitles===false)this.api.media_add_option(media,':no-spu');
   if(subtitles===true)this.api.media_add_option(media,':sub-track=0');
   if(resume>0)this.api.media_add_option(media,':start-time='+Math.floor(resume));
   this.api.media_player_set_media(s.player,media);
  }finally{this.api.media_release(media);}
  if(this.api.media_player_play(s.player)<0)throw new Error('This stream could not start.');
  // A reconnect or swap on a screen keeps its sound choice; only a brand-new screen starts silent (screen 1 audible).
  this.volume(s.index??0,s.wantVolume!=null?s.wantVolume:(s.index??0)===0?100:0);
 }
 layout(rows){
  this.lastRows=rows;
  const rect=Buffer.alloc(16);if(!this.client(this.parent,rect))return;
  const width=rect.readInt32LE(8),height=rect.readInt32LE(12);
  const shown=new Set();
  for(const row of rows||[]){
   const s=this.surfaces.get(row.index);if(!s)continue;
   shown.add(row.index);
   const box=require('../playback-core.cjs').paneBox(row,width,height);
   if(!box){this.show(s.hwnd,0);continue;} // hide but keep the last real size
   this.move(s.hwnd,null,box.x,box.y,box.w,box.h,0x0010|0x0040);this.shape(s,box.w,box.h);this.show(s.hwnd,s.holding?0:5); // held: the page's still shows instead
  }
  for(const [index,s]of this.surfaces)if(!shown.has(index))this.show(s.hwnd,0);
 }
 /** Films/episodes: Stretch sets the pane's own aspect (fills, nothing cut), Zoom crops to it, Fit leaves VLC's whole picture. Applied once per change. */
 shape(s,w,h){if(w<16||h<16)return;const key=s.picture?s.picture+':'+w+':'+h:'none';if(s.shape===key)return;s.shape=key;
  try{const r=w+':'+h;this.api.video_set_aspect_ratio(s.player,s.picture==='stretch'?r:null);this.api.video_set_crop_geometry(s.player,s.picture==='zoom'?r:null);}catch{}}
 setPicture(index,mode){const s=this.surfaces.get(index);if(!s)return;s.picture=mode;s.shape=null;if(this.lastRows)this.layout(this.lastRows);}
 /** Index of the visible screen just clicked with the left mouse button, or null. */
 clickedPane(){if(!this.keyState||this.surfaces.size<2)return null;try{
  // Low bit = pressed since the last poll, so a quick click between 60ms polls is never missed.
  const st=this.keyState(0x01),down=(st&0x8000)!==0,was=this.mouseDown;this.mouseDown=down;if(!((st&1)||(down&&!was)))return null;
  const pt=Buffer.alloc(8);if(!this.cursor(pt))return null;const x=pt.readInt32LE(0),y=pt.readInt32LE(4);
  for(const [index,s]of this.surfaces){if(!this.visible(s.hwnd))continue;const r=Buffer.alloc(16);if(!this.winRect(s.hwnd,r))continue;if(x>=r.readInt32LE(0)&&x<r.readInt32LE(8)&&y>=r.readInt32LE(4)&&y<r.readInt32LE(12))return index;}
 }catch{}return null;}
 /** Black-bar zoom removed: any live re-sizing of the picture caused a duplicate frame on Windows. */
 checkBars(){}
 status(index){const s=this.surfaces.get(index);if(!s)return null;this.applyVolume(s);return{position:Math.max(0,Number(this.api.media_player_get_time(s.player))/1000),duration:Math.max(0,Number(this.api.media_player_get_length(s.player))/1000),state:this.api.media_player_get_state(s.player),seekable:!!this.api.media_player_is_seekable(s.player),nativeVideo:true,...this.pictureProgress(s.player),...this.size(s.player)};}
 /** VLC 3's live MPEG-TS clock may stay at zero while pictures advance. */
 pictureProgress(player){try{const media=this.api.media_player_get_media(player);if(!media)return{};const stats=Buffer.alloc(60);if(!this.api.media_get_stats(media,stats))return{};return{videoFrames:stats.readInt32LE(32),audioBuffers:stats.readInt32LE(40),hasAudio:this.api.audio_get_track(player)!==-1};}catch{return{};}}
 size(player){try{const w=[0],h=[0];if(this.api.video_get_size(player,0,w,h)===0)return{w:w[0]||0,h:h[0]||0};}catch{}return{};}
 pause(index,paused){const s=this.surfaces.get(index);if(s)this.api.media_player_set_pause(s.player,paused?1:0);}
 seek(index,seconds){const s=this.surfaces.get(index);if(s&&this.api.media_player_is_seekable(s.player))this.api.media_player_set_time(s.player,Math.round(seconds*1000));}
 // Windows sound (WASAPI) is shared by the whole app, so the picked screen owns mute/volume and quiet screens only switch their track off.
 // libVLC ignores this before the stream's sound exists and resets it on new media, so a short timer re-applies it.
 volume(index,value){const s=this.surfaces.get(index);if(!s)return;s.wantVolume=value;this.applyVolume(s);this.keepAudio();}
 applyVolume(s){if(s.wantVolume==null||s.hush)return;try{ // a held catch up skip stays silent until its picture shows
  // Windows' normal sound (WASAPI) shares ONE mute/volume across every player in the app. Quiet screens therefore only
  // switch their sound track off and never touch mute/volume; otherwise a quiet screen silenced the picked one.
  if(s.ds){if(this.api.audio_get_track(s.player)===-1&&s.audioId!=null)this.api.audio_set_track(s.player,s.audioId);const m=s.wantVolume<=0?1:0;if(this.api.audio_get_mute(s.player)!==m)this.api.audio_set_mute(s.player,m);const v=Math.max(0,s.wantVolume);if(this.api.audio_get_volume(s.player)!==v)this.api.audio_set_volume(s.player,v);return;}
  // A screen started alone stays on normal Windows sound when more screens are added (those use DirectSound), so it is the
  // only player on that shared mute: going quiet mutes it instead of switching its live track off, which never came back.
  if(s.wantVolume<=0){if(this.api.audio_get_mute(s.player)!==1)this.api.audio_set_mute(s.player,1);return;}
  if(this.api.audio_get_track(s.player)===-1){let ids=[];try{ids=this.trackRows(s.index,'audio').map(t=>t.id);}catch{}const id=ids.includes(s.audioId)?s.audioId:(ids[0]??s.audioId);if(id!=null)this.api.audio_set_track(s.player,id);}
  if(this.api.audio_get_mute(s.player)===1)this.api.audio_set_mute(s.player,0);if(this.api.audio_get_volume(s.player)!==s.wantVolume)this.api.audio_set_volume(s.player,s.wantVolume);
 }catch{}}
 keepAudio(){if(this.audioTimer)return;this.audioTimer=setInterval(()=>{if(!this.surfaces.size){clearInterval(this.audioTimer);this.audioTimer=null;return;}for(const s of this.surfaces.values())this.applyVolume(s);},400);this.audioTimer.unref?.();}
 /** Real subtitle track ids (VLC's list also holds a "Disable" entry with id -1). */
 spuIds(index){const s=this.surfaces.get(index);if(!s)return[];if(!this.desc)this.desc=this.k.struct('BMTrackDescription',{i_id:'int',psz_name:'char *',p_next:'void *'});const head=this.api.video_get_spu_description(s.player);if(!head)return[];const ids=[];try{let p=head;for(let n=0;p&&n<64;n++){const d=this.k.decode(p,this.desc);if(d.i_id!==-1)ids.push(d.i_id);p=d.p_next;}}finally{this.api.track_description_list_release(head);}return ids;}
 subtitleTracks(index){return this.spuIds(index).length;}
 setSubtitles(index,on){const s=this.surfaces.get(index);if(!s)return;const ids=on?this.spuIds(index):[];this.api.video_set_spu(s.player,on&&ids.length?ids[0]:-1);}
 trackRows(index,type){const s=this.surfaces.get(index);if(!s)return[];if(!this.desc)this.desc=this.k.struct('BMTrackDescription',{i_id:'int',psz_name:'char *',p_next:'void *'});const head=(type==='audio'?this.api.audio_get_track_description:this.api.video_get_spu_description)(s.player);if(!head)return[];const rows=[];try{let p=head;for(let n=0;p&&n<64;n++){const d=this.k.decode(p,this.desc);if(d.i_id!==-1)rows.push({id:d.i_id,name:d.psz_name?String(this.k.decode(d.psz_name,'char',-1)):type+' '+(rows.length+1)});p=d.p_next;}}finally{this.api.track_description_list_release(head);}return rows;}
 tracks(index){const s=this.surfaces.get(index);return{audio:this.trackRows(index,'audio'),subtitles:this.trackRows(index,'subtitles'),audioId:s?this.api.audio_get_track(s.player):-1,subtitleId:s?this.api.video_get_spu(s.player):-1};}
 setAudioTrack(index,id){const s=this.surfaces.get(index);if(s&&this.trackRows(index,'audio').some(t=>t.id===id)){s.audioId=id;this.api.audio_set_track(s.player,id);}}
 setSubtitleTrack(index,id){const s=this.surfaces.get(index);if(s&&(id===-1||this.trackRows(index,'subtitles').some(t=>t.id===id)))this.api.video_set_spu(s.player,id);}
 speed(index,rate){const s=this.surfaces.get(index);if(s)this.api.media_player_set_rate(s.player,rate);}
 stop(index){this.cancelHandoff(index);const s=this.surfaces.get(index);if(!s)return;this.api.media_player_stop(s.player);this.api.media_player_release(s.player);this.destroy(s.hwnd);this.surfaces.delete(index);}
 close(){if(this.audioTimer){clearInterval(this.audioTimer);this.audioTimer=null;}for(const index of [...this.surfaces.keys()])this.stop(index);if(this.instance){this.api.release(this.instance);this.instance=null;}}
}
module.exports={EmbeddedVlc};