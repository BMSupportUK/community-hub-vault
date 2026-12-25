import React,{useEffect,useState,useRef} from 'react';
// Settings › Theme: the owner's switched-on home-screen themes plus the standard look.
export function ThemeSetting({current,shade,onPick,onShade}){
 const [items,setItems]=useState(null),[error,setError]=useState(false),[open,setOpen]=useState(false),[group,setGroup]=useState('');
 const picker=useRef(null),trigger=useRef(null);
 useEffect(()=>{let on=true;window.bm.themes().then(r=>{if(on)setItems(r||[]);}).catch(()=>{if(on)setError(true);});return()=>{on=false;};},[]);
 useEffect(()=>{if(!open)return;const previous=document.body.style.overflow;document.body.style.overflow='hidden';const selected=picker.current?.querySelector('.theme-picker-grid button[aria-pressed="true"]')||picker.current?.querySelector('.theme-picker-grid button');selected?.focus({preventScroll:true});selected?.scrollIntoView?.({block:'nearest',inline:'nearest'});return()=>{document.body.style.overflow=previous;trigger.current?.focus({preventScroll:true});};},[open]);
 const groups=[...new Set((items||[]).map(t=>t.group||'Other'))];
 function keys(e){if(e.key==='Escape'){e.stopPropagation();setOpen(false);}if(e.key==='Tab'){const buttons=[...picker.current.querySelectorAll('button')],first=buttons[0],last=buttons[buttons.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}}}
 function choose(t){onPick(t);setOpen(false);}
 return <div className="setting"><h3>🎨 Theme</h3><span className="muted">Changes your Home picture, matching highlights and softly tinted menus.</span>
  {error?<span className="muted">Couldn't load themes. Check your internet.</span>:!items?<span className="muted">Loading themes…</span>:
  <button ref={trigger} onClick={()=>{setGroup(current?.group||'');setOpen(true);}}>Choose theme · {current?.name||'Standard (BM Player)'}</button>}
  {open&&<section ref={picker} className="theme-picker" role="dialog" aria-modal="true" aria-labelledby="theme-picker-title" onKeyDown={keys}>
   <header className="theme-picker-header"><h2 id="theme-picker-title">Theme</h2><button onClick={()=>setOpen(false)}>Close</button></header>
   <nav className="theme-picker-categories" aria-label="Theme categories">
    {['',...groups].map(g=><button key={g} aria-pressed={group===g} onClick={()=>setGroup(g)}>{g||'Standard'}</button>)}
   </nav>
   <div className="theme-picker-content"><h3>{group||'Standard'}</h3><div className="theme-picker-grid">
    {!group?<button aria-pressed={!current} onClick={()=>choose(null)}>Standard (BM Player){!current&&' ✓'}</button>:items.filter(t=>(t.group||'Other')===group).map(t=><button key={t.id} aria-pressed={current?.id===t.id} onClick={()=>choose(t)}>{t.name}{current?.id===t.id&&' ✓'}</button>)}
   </div></div>
  </section>}
  {current&&<select aria-label="Picture shading" value={shade||'medium'} onChange={e=>onShade(e.target.value)}><option value="light">Shading: Light (brightest picture)</option><option value="medium">Shading: Medium</option><option value="strong">Shading: Strong (easiest to read)</option></select>}</div>;
}
