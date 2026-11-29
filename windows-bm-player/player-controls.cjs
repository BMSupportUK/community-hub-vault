'use strict';
const HIDE_MS=3500;
const canSkip=kind=>kind==='film'||kind==='episode';
const canReport=kind=>kind!=='catchup';
const canSwap=kind=>kind==='live';
const skipPosition=(position,duration,delta)=>Math.max(0,Math.min(duration,position+delta));
const visible=(now,lastInput,held=false)=>held||now-lastInput<HIDE_MS;
// Full screen: a native picture can't sit under the buttons, so mouse movement alone never reveals them (that shrank the picture).
const revealEvents=fullscreen=>fullscreen?['pointerdown','keydown','focusin']:['pointermove','pointerdown','keydown','focusin'];
// Films/episodes start stretched full screen (no bars, nothing cut off); the Picture button cycles Stretch → Fit → Zoom.
const PICTURES=['stretch','fit','zoom'],PICTURE_LABELS={stretch:'Stretch',fit:'Fit',zoom:'Zoom'};
const picture=mode=>PICTURES.includes(mode)?mode:'stretch';
const nextPicture=mode=>PICTURES[(PICTURES.indexOf(picture(mode))+1)%PICTURES.length];
const pictureLabel=mode=>PICTURE_LABELS[picture(mode)];
const objectFit=mode=>mode==null?'contain':({stretch:'fill',fit:'contain',zoom:'cover'})[picture(mode)];
module.exports={picture,nextPicture,pictureLabel,objectFit,HIDE_MS,revealEvents,canSkip,canReport,canSwap,skipPosition,visible};