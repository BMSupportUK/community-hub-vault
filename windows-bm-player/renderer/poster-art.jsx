import React from 'react';

/** Poster artwork for a film, series or channel card. */
export function PosterArt({item}){
 return <div className="poster-art">
  {item.poster?<img src={item.poster} alt={item.name} loading="lazy" onError={e=>{e.currentTarget.style.visibility='hidden';}}/>:<div className="no-poster">🎬</div>}
 </div>;
}

/** Non-interactive favourite marker, shown after a film or series rating. */
export function FavouriteHeart({item,favourite}){
 const showHeart=favourite&&(item.kind==='film'||item.kind==='series');
 return showHeart?<span className="favourite-heart" role="img" aria-label="Favourite" title="Favourite">♥</span>:null;
}
