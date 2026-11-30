const test=require('node:test'),assert=require('node:assert/strict');
const {createVpn}=require('../vpn.cjs');
test('VPN config/private keys never enter public state or events',async()=>{
 const events=[],calls=[];const vpn=createVpn({site:async r=>{calls.push(r);return r.action==='vpn'?{vpn:{enabled:true,server:'London #3',config:'[Interface]\nPrivateKey=PRIVATE'}}:{ok:true};},native:{connect:async c=>assert.ok(c.includes('PRIVATE')),connected:async()=>true,disconnect:async()=>{}},changed:s=>events.push(s)});
 assert.equal((await vpn.sync()).status,'on');assert.ok(!JSON.stringify(events).includes('PRIVATE'));assert.ok(!JSON.stringify(vpn.snapshot()).includes('config'));assert.equal(calls.at(-1).status,'on');
});
test('missing native tunnel never claims VPN is connected or changes entitlement',async()=>{
 const calls=[];const vpn=createVpn({site:async r=>{calls.push(r);return {vpn:{enabled:true,server:'London #3',config:'[Interface]\nPrivateKey=PRIVATE'}};}});
 assert.equal((await vpn.sync()).status,'unavailable');await assert.rejects(vpn.command({command:'on'}),/not available/);assert.deepEqual(calls.map(r=>r.action),['vpn']);
});
test('no green on state before handshake confirmation',async()=>{
 const calls=[];const vpn=createVpn({site:async r=>{calls.push(r);return r.action==='vpn'?{vpn:{enabled:true,config:'[Interface]'}}:{ok:true};},native:{connect:async()=>{},connected:async()=>false,disconnect:async()=>{}}});
 await assert.rejects(vpn.sync(),/Could not connect/);assert.equal(vpn.snapshot().status,'failed');assert.ok(!calls.some(r=>r.status==='on'));
});
test('unlinked/expired entitlement disconnects and forgets server',async()=>{
 let stops=0;const vpn=createVpn({site:async()=>({vpn:null}),native:{disconnect:async()=>{stops++;}}});
 assert.equal((await vpn.sync()).present,false);assert.equal(stops,1);assert.equal(vpn.snapshot().server,'');
});
test('renderer cannot supply config, shell commands or arbitrary server IDs',async()=>{
 let calls=0;const vpn=createVpn({site:async()=>{calls++;},native:{}});
 await assert.rejects(vpn.command({command:'exec',config:'secret'}),/Choose/);await assert.rejects(vpn.command({command:'server',server_id:'1; command'}),/Choose/);assert.equal(calls,0);
});
test('switch off succeeds when the old tunnel cannot connect',async()=>{
 let enabled=true,off=0;const vpn=createVpn({site:async r=>{if(r.action==='vpn_command'){enabled=false;return {ok:true};}return {vpn:{enabled,config:'[Interface]'}};},native:{connect:async()=>{throw Error('failed');},disconnect:async()=>{},off:async()=>{off++;}}});
 assert.equal((await vpn.command({command:'off'})).status,'off');assert.equal(off,1);
});
test('server list keeps the website order and real traffic readings when no pings are measured',async()=>{
 const vpn=createVpn({site:async()=>({servers:[{id:1,traffic:1280000,traffic_bar:100},{id:2,traffic:451000,traffic_bar:35},{id:3}]})});
 const rows=await vpn.servers();assert.deepEqual(rows.map(r=>r.id),[1,2,3]);assert.equal(rows[1].traffic,451000);assert.equal(rows[2].traffic,null);
});
test('a lost handshake removes green state and blocks direct fallback',async()=>{
 let connected=true,blocked=0;const vpn=createVpn({site:async r=>r.action==='vpn'?{vpn:{enabled:true,config:'[Interface]'}}:{ok:true},native:{connect:async()=>{},connected:async()=>connected,disconnect:async()=>{blocked++;}}});
 await vpn.sync();connected=false;assert.equal((await vpn.health()).status,'failed');assert.equal(blocked,1);
});
test('VPN assigned on another device exposes switching rather than a new purchase',async()=>{
 const vpn=createVpn({site:async()=>({vpn:null,offer:'elsewhere'}),native:{disconnect:async()=>{}}});
 assert.equal((await vpn.sync()).offer,'elsewhere');assert.equal(vpn.snapshot().present,false);
});
test('device chooser passes only safe labels and no credentials to the renderer',async()=>{
 const calls=[];const vpn=createVpn({site:async r=>{calls.push(r);return {current:'here',slots:1,devices:[{id:'source',name:'Living room',assigned:true,status:'on',config:'PRIVATE',password:'PRIVATE'}]};}});
 const result=await vpn.command({command:'devices'});assert.deepEqual(calls,[{action:'vpn_devices'}]);
 assert.equal(result.devices[0].name,'Living room');assert.ok(!JSON.stringify(result).includes('PRIVATE'));
});
test('switching to this player moves the selected connection then explicitly turns it on',async()=>{
 const calls=[];const source='11111111-1111-4111-8111-111111111111';
 const vpn=createVpn({site:async r=>{calls.push(r);return r.action==='vpn'?{vpn:{enabled:true,config:'[Interface]',server:'London'}}:{ok:true};},native:{connect:async()=>{},connected:async()=>true,disconnect:async()=>{}}});
 assert.equal((await vpn.command({command:'transfer',source_device_id:source})).status,'on');
 assert.deepEqual(calls.slice(0,2),[{action:'vpn_transfer',source_device_id:source},{action:'vpn_command',command:'on'}]);
 assert.ok(!calls.some(r=>r.action==='vpn_buy'));
});
test('foreign-device transfer rejection never enables a VPN or charges for another',async()=>{
 const calls=[];const vpn=createVpn({site:async r=>{calls.push(r);return {error:'That source device is not linked to your account.'};},native:{}});
 await assert.rejects(vpn.command({command:'transfer',source_device_id:'11111111-1111-4111-8111-111111111111'}),/not linked/);
 assert.deepEqual(calls.map(r=>r.action),['vpn_transfer']);
});
test('a malformed source never reaches the website',async()=>{
 let calls=0;const vpn=createVpn({site:async()=>{calls++;},native:{}});
 await assert.rejects(vpn.command({command:'transfer',source_device_id:'other;private'}),/Choose a linked/);assert.equal(calls,0);
});
test('a chosen numbered connection reaches the website before the explicit on command',async()=>{
 const calls=[];const vpn=createVpn({site:async r=>{calls.push(r);return r.action==='vpn'?{vpn:{enabled:false,connection_number:3}}:{ok:true};},native:{off:async()=>{}}});
 const state=await vpn.command({command:'transfer',connection_number:3});
 assert.deepEqual(calls.slice(0,2),[{action:'vpn_transfer',connection_number:3},{action:'vpn_command',command:'on'}]);
 assert.equal(state.connectionNumber,3);
});
test('numbered connection chooser preserves separate assignments but strips private account fields',async()=>{
 const vpn=createVpn({site:async()=>({slots:2,connections:[{number:1,deviceId:'a',name:'Living room',status:'on',password:'PRIVATE'},{number:2,deviceId:null,name:null,status:'off',account_id:'PRIVATE'}]})});
 const result=await vpn.command({command:'devices'});
 assert.deepEqual(result.connections,[{number:1,deviceId:'a',name:'Living room',status:'on'},{number:2,deviceId:null,name:null,status:'off'}]);
 assert.ok(!JSON.stringify(result).includes('PRIVATE'));
});
test('invalid connection numbers never reach the website',async()=>{
 let calls=0;const vpn=createVpn({site:async()=>{calls++;},native:{}});
 await assert.rejects(vpn.command({command:'transfer',connection_number:0}),/connection number/);
 await assert.rejects(vpn.command({command:'transfer',connection_number:1.5}),/connection number/);
 assert.equal(calls,0);
});
test('Single switches its existing VPN using older website device replies, without repurchase',async()=>{
 const source='11111111-1111-4111-8111-111111111111',calls=[];
 const vpn=createVpn({native:{off:async()=>{}},site:async r=>{calls.push(r);if(r.action==='vpn_devices')return{slots:1,devices:[{id:source,name:'Android TV',assigned:true,status:'off'}]};return r.action==='vpn'?{vpn:{enabled:false,connection_number:1}}:{ok:true};}});
 const choices=await vpn.command({command:'devices'});
 assert.deepEqual(choices.connections,[{number:1,deviceId:source,name:'Android TV',status:'off'}]);
 await vpn.command({command:'transfer',connection_number:choices.connections[0].number,source_device_id:choices.connections[0].deviceId});
 assert.deepEqual(calls[1],{action:'vpn_transfer',connection_number:1,source_device_id:source});
 assert.equal(calls.some(c=>c.action==='vpn_buy'),false);
});
test('Single chooser cannot expose three old saved connections',async()=>{
 const vpn=createVpn({site:async()=>({slots:1,connections:[{number:1,deviceId:'tv'},{number:2,deviceId:'phone'},{number:3,deviceId:'fire'}]})});
 const choices=await vpn.command({command:'devices'});
 assert.equal(choices.connections.length,1);assert.equal(choices.connections[0].deviceId,'tv');
});test('changing server while connected drops the old tunnel, then connects to the new server',async()=>{
 let server='London #3';const order=[];const vpn=createVpn({site:async r=>{if(r.action==='vpn_command'){order.push('command');server='Paris #1';return {ok:true};}return r.action==='vpn'?{vpn:{enabled:true,server,config:'[Interface]\n'+server}}:{ok:true};},native:{connect:async c=>{order.push('connect:'+c.split('\n')[1]);},connected:async()=>true,disconnect:async()=>{},off:async()=>{order.push('off');}}});
 await vpn.sync();order.length=0;
 const s=await vpn.command({command:'server',server_id:7});
 assert.deepEqual(order,['off','command','connect:Paris #1']);assert.equal(s.status,'on');assert.equal(s.server,'Paris #1');
});
