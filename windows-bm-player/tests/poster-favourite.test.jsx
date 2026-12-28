import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {FavouriteHeart} from '../renderer/poster-art';
import {test,expect} from 'bun:test';

test('favourite films and series show a heart after their rating',()=>{
 for(const kind of ['film','series']){
  const html=renderToStaticMarkup(<FavouriteHeart item={{kind,id:'1',name:'Favourite title',poster:''}} favourite={true}/>);
  expect(html).toContain('favourite-heart');
  expect(html).toContain('aria-label="Favourite"');
  expect(html).toContain('♥');
 }
});

test('non-favourites and live channels do not show the film/series heart',()=>{
 expect(renderToStaticMarkup(<FavouriteHeart item={{kind:'film',id:'2',name:'Other',poster:''}} favourite={false}/>)).not.toContain('favourite-heart');
 expect(renderToStaticMarkup(<FavouriteHeart item={{kind:'live',id:'3',name:'Channel',poster:''}} favourite={true}/>)).not.toContain('favourite-heart');
});
