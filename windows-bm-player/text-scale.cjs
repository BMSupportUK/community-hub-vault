// Settings › Text size and Selection highlight (Android TextScale / FocusStyle). Standard leaves the app as it was.
const SIZES=[{id:'standard',label:'Standard',factor:1},{id:'large',label:'Large',factor:1.15},{id:'xlarge',label:'Extra large',factor:1.3}];
const size=id=>SIZES.find(s=>s.id===id)||SIZES[0];
const factor=id=>size(id).factor;
const strong=value=>value==='strong';
module.exports={SIZES,size,factor,strong};
