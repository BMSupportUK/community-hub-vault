import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {PosterArt} from '../renderer/poster-art';
import {test,expect} from 'bun:test';

test('favourite films and series show a heart on their poster artwork',()=>{
 for(const kind of ['film','series']){
  const html=renderToStaticMarkup(<PosterArt item={{kind,id:'1',name:'Favourite title',poster:''}} favourite={true}/>);
  expect(html).toContain('favourite-heart');
  expect(html).toContain('aria-label="Favourite"');
  expect(html).toContain('♥');
 }
});

test('non-favourites and live channels do not show the film/series heart',()=>{
 expect(renderToStaticMarkup(<PosterArt item={{kind:'film',id:'2',name:'Other',poster:''}} favourite={false}/>)).not.toContain('favourite-heart');
 expect(renderToStaticMarkup(<PosterArt item={{kind:'live',id:'3',name:'Channel',poster:''}} favourite={true}/>)).not.toContain('favourite-heart');
});
