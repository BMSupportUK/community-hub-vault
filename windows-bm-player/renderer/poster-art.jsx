import React from 'react';

/** Poster artwork with a non-interactive marker for an existing favourite. */
export function PosterArt({item,favourite}){
 const showHeart=favourite&&(item.kind==='film'||item.kind==='series');
 return <div className="poster-art">
  {item.poster?<img src={item.poster} alt={item.name} loading="lazy" onError={e=>{e.currentTarget.style.visibility='hidden';}}/>:<div className="no-poster">🎬</div>}
  {showHeart&&<span className="favourite-heart" role="img" aria-label="Favourite" title="Favourite">♥</span>}
 </div>;
}
