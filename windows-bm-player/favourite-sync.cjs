'use strict';
const crypto=require('node:crypto');

/** Favourites are restored per account login; provider credentials never appear in store keys. */
function scope(login){return crypto.createHash('sha256').update(String(login||'').trim().toLowerCase()).digest('hex');}
function firstSync(store,login){return !store.favSyncedFor?.[scope(login)];}
function markSynced(store,login){
 store.favSyncedFor={...(store.favSyncedFor||{}),[scope(login)]:true};
 delete store.favSynced; // Retire the old marker that incorrectly covered every login on this device.
}
const key=item=>item.kind+'|'+String(item.id);
/**
 * `before` is the local list when the request left. A favourite added or removed while it was
 * travelling is applied on top of the account copy, so a reinstall's first restore is never lost.
 */
function reconcile({remote,local,stored,first,localChanged,before}){
 const mine=Array.isArray(local)?local:[];
 if(!stored)return {items:mine,push:mine.length>0};
 const theirs=Array.isArray(remote)?remote:[];
 const was=new Set((Array.isArray(before)?before:[]).map(key)),now=new Set(mine.map(key)),seen=new Set(theirs.map(key));
 const kept=localChanged?theirs.filter(item=>!was.has(key(item))||now.has(key(item))):theirs;
 const mineNew=first?mine:localChanged?mine.filter(item=>!was.has(key(item))):[];
 const extra=mineNew.filter(item=>!seen.has(key(item)));
 return {items:[...kept,...extra],push:!!localChanged||extra.length>0};
}
module.exports={scope,firstSync,markSynced,reconcile};
