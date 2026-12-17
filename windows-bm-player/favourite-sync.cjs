'use strict';
const crypto=require('node:crypto');

/** Favourites are restored per account login; provider credentials never appear in store keys. */
function scope(login){return crypto.createHash('sha256').update(String(login||'').trim().toLowerCase()).digest('hex');}
function firstSync(store,login){return !store.favSyncedFor?.[scope(login)];}
function markSynced(store,login){
 store.favSyncedFor={...(store.favSyncedFor||{}),[scope(login)]:true};
 delete store.favSynced; // Retire the old marker that incorrectly covered every login on this device.
}
function reconcile({remote,local,stored,first,localChanged}){
 const mine=Array.isArray(local)?local:[];
 // A local add/remove made while the request was travelling is newer than its response.
 if(localChanged)return {items:mine,push:true};
 if(!stored)return {items:mine,push:mine.length>0};
 const theirs=Array.isArray(remote)?remote:[];
 if(!first)return {items:theirs,push:false};
 const seen=new Set(theirs.map(item=>item.kind+'|'+String(item.id)));
 const extra=mine.filter(item=>!seen.has(item.kind+'|'+String(item.id)));
 return {items:[...theirs,...extra],push:extra.length>0};
}
module.exports={scope,firstSync,markSynced,reconcile};
