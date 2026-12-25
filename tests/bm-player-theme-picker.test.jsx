import {afterAll,expect,test} from 'bun:test';
import {Window} from 'happy-dom';
import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {ThemeSetting} from '../windows-bm-player/renderer/theme-setting.jsx';
import {orderPlayerThemes} from '../src/lib/player-theme-order';

const win=new Window({url:'http://localhost:8080'});
const names=['window','document','navigator','HTMLElement','Node','IS_REACT_ACT_ENVIRONMENT'];
const saved=Object.fromEntries(names.map(name=>[name,globalThis[name]]));
Object.assign(globalThis,{window:win,document:win.document,navigator:win.navigator,HTMLElement:win.HTMLElement,Node:win.Node,IS_REACT_ACT_ENVIRONMENT:true});
afterAll(()=>Object.assign(globalThis,saved));
const items=[{id:'boro',name:'Middlesbrough FC',group:'Football'},{id:'pink',name:'Pink Sparkle Wave',group:'Colours'},{id:'blue',name:'Ocean Blue Waves',group:'Colours'}];
win.bm={themes:async()=>items};

test('player renders alphabetical feed categories and themes in the picker',async()=>{
 const ordered=orderPlayerThemes(items.map(t=>({...t,grp:t.group})));
 win.bm={themes:async()=>ordered};
 const host=win.document.createElement('div');win.document.body.append(host);
 const root=createRoot(host);
 const button=name=>[...host.querySelectorAll('button')].find(b=>b.textContent===name);
 try{
  await act(async()=>root.render(<ThemeSetting current={items[1]} onPick={()=>{}} onShade={()=>{}}/>));
  await act(async()=>button('Choose theme · Pink Sparkle Wave').click());
  expect([...host.querySelectorAll('.theme-picker-categories button')].map(b=>b.textContent)).toEqual(['Standard','Colours','Football']);
  expect([...host.querySelectorAll('.theme-picker-grid button')].map(b=>b.textContent)).toEqual(['Ocean Blue Waves','Pink Sparkle Wave ✓']);
 }finally{await act(async()=>root.unmount());host.remove();win.bm={themes:async()=>items};}
});

test('theme picker keeps each theme in its category and retains the chosen theme when closed',async()=>{
 const host=win.document.createElement('div');win.document.body.append(host);
 const root=createRoot(host);const picks=[];
 const button=name=>[...host.querySelectorAll('button')].find(b=>b.textContent===name);
 try{
  await act(async()=>root.render(<ThemeSetting current={items[1]} onPick={t=>picks.push(t)} onShade={()=>{}}/>));
  await act(async()=>button('Choose theme · Pink Sparkle Wave').click());
  expect(host.querySelector('[role="dialog"]')).not.toBeNull();
  expect(button('Colours').getAttribute('aria-pressed')).toBe('true');
  expect(button('Pink Sparkle Wave ✓')).toBeDefined();
  expect(win.document.activeElement).toBe(button('Pink Sparkle Wave ✓'));
  expect(button('Middlesbrough FC')).toBeUndefined();
  await act(async()=>button('Football').click());
  expect(button('Middlesbrough FC')).toBeDefined();
  expect(button('Pink Sparkle Wave ✓')).toBeUndefined();
  await act(async()=>button('Close').click());
  expect(host.querySelector('[role="dialog"]')).toBeNull();
  expect(picks).toEqual([]);
  expect(win.document.activeElement).toBe(button('Choose theme · Pink Sparkle Wave'));
  await act(async()=>button('Choose theme · Pink Sparkle Wave').click());
  expect(win.document.activeElement).toBe(button('Pink Sparkle Wave ✓'));
  await act(async()=>button('Football').click());
  await act(async()=>button('Middlesbrough FC').click());
  expect(picks).toEqual([items[0]]);
  expect(host.querySelector('[role="dialog"]')).toBeNull();
 }finally{await act(async()=>root.unmount());host.remove();}
});

test('opening with Standard selected focuses the Standard theme rather than Close',async()=>{
 const host=win.document.createElement('div');win.document.body.append(host);
 const root=createRoot(host);const picks=[];
 const button=name=>[...host.querySelectorAll('button')].find(b=>b.textContent===name);
 try{
  await act(async()=>root.render(<ThemeSetting current={null} onPick={t=>picks.push(t)} onShade={()=>{}}/>));
  await act(async()=>button('Choose theme · Standard (BM Player)').click());
  expect(win.document.activeElement).toBe(button('Standard (BM Player) ✓'));
  expect(picks).toEqual([]);
 }finally{await act(async()=>root.unmount());host.remove();}
});

test('Standard remains available separately from the theme categories',async()=>{
 const host=win.document.createElement('div');win.document.body.append(host);
 const root=createRoot(host);const picks=[];
 const button=name=>[...host.querySelectorAll('button')].find(b=>b.textContent===name);
 try{
  await act(async()=>root.render(<ThemeSetting current={items[0]} onPick={t=>picks.push(t)} onShade={()=>{}}/>));
  await act(async()=>button('Choose theme · Middlesbrough FC').click());
  await act(async()=>button('Standard').click());
  expect(button('Middlesbrough FC')).toBeUndefined();
  await act(async()=>button('Standard (BM Player)').click());
  expect(picks).toEqual([null]);
 }finally{await act(async()=>root.unmount());host.remove();}
});