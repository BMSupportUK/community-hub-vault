// Home-screen themes (shared by Windows and Mac): only pictures from our own website are accepted.
const PREFIX='https://bmsupport.uk/player-themes/';
function clean(items){return (Array.isArray(items)?items:[]).filter(t=>t&&typeof t.id==='string'&&typeof t.image==='string'&&t.image.startsWith(PREFIX)).slice(0,100).map(t=>({id:t.id.slice(0,40),name:String(t.name||'').slice(0,60),group:String(t.group||'').slice(0,30),image:t.image,accent:/^#[0-9a-fA-F]{6}$/.test(t.accent||'')?t.accent:null}));}
function safeImage(theme){return theme&&typeof theme.image==='string'&&theme.image.startsWith(PREFIX)&&!/["()\\\s]/.test(theme.image)?theme.image:null;}
function stillOffered(theme,items){return !theme||!Array.isArray(items)||items.some(t=>t.id===theme.id);}
// Picture shading the customer picks in Settings: [top, middle, bottom] darkness. Medium is the default.
const SHADES={light:[0.30,0.05,0.25],medium:[0.45,0.15,0.40],strong:[0.70,0.40,0.65]};
function shadeId(id){return Object.prototype.hasOwnProperty.call(SHADES,id)?id:'medium';}
function safeAccent(theme){return theme&&/^#[0-9a-fA-F]{6}$/.test(theme.accent||'')?theme.accent:null;}
function hex(a){return Math.round(a*255).toString(16).padStart(2,'0');}
// Home screen style for a theme: lighter shading in the middle so the picture shows; the layout itself never changes.
function homeStyle(theme,shade){const img=safeImage(theme);if(!img)return undefined;const [t,m,b]=SHADES[shadeId(shade)];const style={backgroundImage:'linear-gradient(#101219'+hex(t)+',#101219'+hex(m)+' 45%,#101219'+hex(b)+'),url("'+img+'")',backgroundSize:'cover',backgroundPosition:'center top'};const a=safeAccent(theme);if(a)style['--accent']=palette(theme).accent;return style;}
// One restrained palette for every screen, including dialogs outside the Home subtree.
const STANDARD={background:'#0b1220',surface:'#16213a',raised:'#1c2a48',border:'#24324f',accent:'#e11d48',accentForeground:'#ffffff',track:'#334155',muted:'#94a3b8'};
function rgb(h){return [1,3,5].map(i=>parseInt(h.slice(i,i+2),16));}
function mix(a,b,t){const x=rgb(a),y=rgb(b);return '#'+x.map((v,i)=>Math.round(v+(y[i]-v)*t).toString(16).padStart(2,'0')).join('');}
function luminance(h){return rgb(h).map(v=>{v/=255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4);}).reduce((n,v,i)=>n+v*[.2126,.7152,.0722][i],0);}
function contrast(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
function palette(theme){
 const colour=theme&&theme.id?safeAccent(theme):null;
 if(!colour)return {...STANDARD};
 const background=mix('#101219',colour,.22),surface=mix('#1b1d23',colour,.24),raised=mix('#252730',colour,.26);
 let accent=colour;
 for(let n=1;contrast(accent,surface)<3||contrast(accent,raised)<3;n++){accent=mix(colour,'#ffffff',n/100);if(n===100)break;}
 const accentForeground=contrast(accent,'#ffffff')>=contrast(accent,STANDARD.background)?'#ffffff':STANDARD.background;
 let textAccent=accent;for(let n=1;contrast(textAccent,surface)<4.5||contrast(textAccent,raised)<4.5;n++){textAccent=mix(accent,'#ffffff',n/100);if(n===100)break;}
 let muted=STANDARD.muted;for(let n=1;contrast(muted,surface)<4.5||contrast(muted,raised)<4.5;n++){muted=mix(STANDARD.muted,'#ffffff',n/100);if(n===100)break;}
 return {...STANDARD,background,muted,textAccent,surface,raised,border:mix('#33363e',colour,.30),track:mix('#434650',colour,.30),accent,accentForeground};
}
function appStyle(theme){const p=palette(theme);return {'--background':p.background,'--surface':p.surface,'--muted':p.muted,'--raised':p.raised,'--border':p.border,'--accent':p.accent,'--accent-foreground':p.accentForeground,'--accent-text':p.textAccent||p.accent,'--track':p.track,'--overlay':p.background+'eb','--scrim':p.background+'b8'};}
module.exports={clean,safeImage,stillOffered,PREFIX,SHADES,shadeId,safeAccent,homeStyle,palette,appStyle,contrast};
