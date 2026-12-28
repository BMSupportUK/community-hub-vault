/** Count completed top-level objects without parsing/copying the growing JSON list. */
function counter(){let depth=0,quoted=false,escaped=false,count=0,bytes=0;return {push(chunk){bytes+=chunk.length;for(const b of chunk){if(quoted){if(escaped)escaped=false;else if(b===92)escaped=true;else if(b===34)quoted=false;continue;}if(b===34)quoted=true;else if(b===91||b===123)depth++;else if(b===93||b===125){if(b===125&&depth===2)count++;depth--;}}return {count,bytes};}};}
async function readText(response,progress){
 if(!progress)return response.text();
 const reader=response.body?.getReader();if(!reader)return response.text();
 const decoder=new TextDecoder(),meter=counter();let text='',last=0;
 progress({count:0,bytes:0});
 try{for(;;){const {done,value}=await reader.read();if(done)break;text+=decoder.decode(value,{stream:true});const state=meter.push(value);if(Date.now()-last>=250){progress(state);last=Date.now();}}
 text+=decoder.decode();progress(meter.push(new Uint8Array()));return text;
 }finally{reader.releaseLock();}
}
function detail(state,word){return require('./playback-core.cjs').thousands(state.count)+' '+word+' received · '+(state.bytes/1048576).toFixed(2)+' MB downloaded';}
module.exports={counter,readText,detail};