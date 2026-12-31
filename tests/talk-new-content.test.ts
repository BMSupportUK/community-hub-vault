import {describe,expect,test} from 'bun:test';
import {catalogTitles,episodeRows,healthyCatalog,newlyAddedEpisodes,safePoster,unexpiredPost} from '../src/lib/talk-new-content';
const categories=[{category_id:'1',category_name:'UK | Films'},{category_id:'2',category_name:'XXX | Adult'}];
describe('Talk new content rules',()=>{
  test('only usable non-adult films appear, with one entry per ID',()=>{
    const rows=[{stream_id:1,name:'Film',category_id:1,stream_icon:'https://example.com/poster.jpg',releaseDate:'2026-10-01'}, {stream_id:1,name:'Film HD',category_id:1},{stream_id:2,name:'Private',category_id:2},{stream_id:3,name:'Unknown',category_id:99}];
    expect(catalogTitles('film',rows,categories)).toEqual([{id:'1',title:'Film',category:'UK | Films',poster:'https://example.com/poster.jpg',year:'2026',modified:''}]);
  });
  test('series uses its own ID and ignores episode metadata for title identity',()=>{
    expect(catalogTitles('series',[{series_id:9,name:'Series',category_id:1,last_modified:'new'}],categories)[0]?.id).toBe('9');
  });
  test('missing categories and empty catalogues do not replace the baseline',()=>{
    expect(()=>catalogTitles('film',[],categories)).toThrow();expect(()=>catalogTitles('film',[{}],[])).toThrow();
    expect(healthyCatalog(0,0)).toBe(false);expect(healthyCatalog(70,100)).toBe(false);expect(healthyCatalog(130,100)).toBe(false);expect(healthyCatalog(99,100)).toBe(true);
  });
  test('poster addresses cannot expose credentials, streams or private hosts',()=>{
    for(const url of ['http://example.com/a.jpg','https://user:pass@example.com/a.jpg','https://example.com/a?username=u','https://example.com/movie/u/p/1.mp4','https://127.0.0.1/a','https://192.168.1.1/a'])expect(safePoster(url)).toBeNull();
    expect(safePoster('https://image.tmdb.org/t/p/w500/poster.jpg')).not.toBeNull();
    expect(safePoster('https://example.com/movie/12345/cover.jpg')).toBe('https://example.com/movie/12345/cover.jpg');
    expect(safePoster('https://example.com/movie/12345/password/cover.jpg')).toBeNull();
  });
  test('new episodes match stable season/episode slots despite ID or name changes',()=>{
    const before=episodeRows({episodes:{'01':[{id:10,episode_num:'01',title:'Old title'}]}});
    const after=episodeRows({episodes:{'1':[{id:999,episode_num:'1.0',title:'Changed title'},{id:11,episode_num:2,title:'Latest episode'}]}});
    expect(newlyAddedEpisodes(before.map(e=>e.key),after)).toEqual([{key:'slot:1:2',label:'Season 1 · Episode 2 — Latest episode'}]);
  });
  test('initial series episodes are a quiet baseline; multiple additions are kept together',()=>{
    const rows=episodeRows({episodes:{'2':[{id:1,episode_num:1,title:'One'},{id:2,episode_num:2,title:'Two'}]}});
    expect(newlyAddedEpisodes(null,rows)).toEqual([]);expect(newlyAddedEpisodes([],rows)).toHaveLength(2);
    expect(newlyAddedEpisodes(rows.map(e=>e.key),rows)).toEqual([]);
  });
  test('malformed or partial episode response cannot establish a baseline',()=>{
    expect(()=>episodeRows({})).toThrow();expect(()=>episodeRows({episodes:{1:null}})).toThrow();expect(episodeRows({episodes:{}})).toEqual([]);
  });
  test('seven-day expiry excludes the exact boundary, not one day earlier',()=>{
    const posted=Date.UTC(2026,11,31,12),expires=new Date(posted+7*86400000).toISOString();
    expect(unexpiredPost(expires,posted+86400000)).toBe(true);expect(unexpiredPost(expires,posted+7*86400000-1)).toBe(true);expect(unexpiredPost(expires,posted+7*86400000)).toBe(false);
  });
});
