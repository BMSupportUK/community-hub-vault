import { refreshTvContent, cleanupAllNewContent } from '../../new-content-tv.server';
import { createWorkflow, defineSchedule, hourly } from '@lovable.dev/workflows-sdk';
import { refreshContentCatalog, episodeCheckBatches, checkEpisodeBatch, cleanupContentPosts } from '../../talk-new-content.server';
const v1 = createWorkflow({id:'talk-new-content',version:'v1',description:'Posts newly added films, series and episodes to staff/subscriber New Content tabs and removes automatic posts after seven days.'}).handler(async(ctx)=>{
  const cleanup = await ctx.step('expire-posters',()=>cleanupContentPosts(),{retry:{maxAttempts:3,baseMs:1000},meta:{title:'Remove expired posters',description:'Deletes only automatic film and series posts seven days after posting. Leaves ordinary messages and seen-content records untouched.'}});
  const films = await ctx.step('check-films',async()=>{
    try { return await refreshContentCatalog('film'); } catch { return {error:'Film catalogue check failed; baseline preserved'}; }
  },{meta:{title:'Check new films',description:`Checks the provider for newly added films.
- The initial catalogue is remembered without posting historical films.
- Adult content is excluded; existing titles and retries are not posted again.
- New film posters go only to the staff/subscriber New Content Movies tab.
- Failed or unexpectedly changed catalogues preserve the baseline.`}});
  const series = await ctx.step('check-series',async()=>{
    try { return await refreshContentCatalog('series'); } catch { return {error:'Series catalogue check failed; baseline preserved'}; }
  },{meta:{title:'Check new series',description:`Checks the provider for genuinely new series.
- Existing catalogue entries are remembered without historical posts.
- Adult content and metadata-only changes are not announced.
- New series posters go only to the staff/subscriber New Content Series tab.`}});
  const batches = await ctx.step('select-episode-checks',()=>episodeCheckBatches(undefined,'error' in series),{meta:{title:'Choose episode checks',description:'Prioritizes series with changed provider metadata and rotates through the oldest checks. Checks up to 400 series per hourly run; a complete catalogue sweep can take multiple runs.'}});
  for (const batch of batches) await ctx.step(`check-episodes-${batch.id}`,()=>checkEpisodeBatch(batch.seriesIds),{timeout:300000,meta:{title:'Check series episodes',description:`Checks actual episode details for series.
- Initial episodes form a quiet baseline.
- Newly appearing season/episode slots are grouped into one series-poster post.
- Changed titles or provider IDs for an existing episode slot are not new episodes.
- Failed or empty responses preserve known episodes.
- Automatic posts are visible only to staff and current subscribers for seven days.`,group:{id:'episode-batches',label:'Series episode checks'}}});
  return {cleanup,films,series,episodeBatches:batches.length};
});
export const talkNewContent = createWorkflow({id:'talk-new-content',version:'v2',description:'Posts newly added TV channels/categories, films, series and episodes to New Content and removes entries after seven days.'}).previousVersions([v1]).handler(async(ctx)=>{
  const cleanup = await ctx.step('expire-posters',()=>cleanupAllNewContent(),{retry:{maxAttempts:3,baseMs:1000},meta:{title:'Remove expired entries',description:'Deletes TV channel/category entries and automatic film/series posters seven days after posting. Leaves actual provider channels, ordinary messages and seen-content records untouched.'}});
  const tv = await ctx.step('check-tv',async()=>{try {return await refreshTvContent();} catch {return {error:'TV catalogue check failed; baseline preserved'};}},{retry:{maxAttempts:3,baseMs:1000},meta:{title:'Check TV additions',description:'Checks provider TV channels and categories hourly. Remembers the first catalogue quietly, posts genuinely new entries once in their own tabs, excludes adult content and preserves the baseline if the provider fails.'}});
  const films = await ctx.step('check-films',async()=>{
    try { return await refreshContentCatalog('film'); } catch { return {error:'Film catalogue check failed; baseline preserved'}; }
  },{meta:{title:'Check new films',description:`Checks the provider for newly added films.
- The initial catalogue is remembered without posting historical films.
- Adult content is excluded; existing titles and retries are not posted again.
- New film posters go only to the staff/subscriber New Content Movies tab.
- Failed or unexpectedly changed catalogues preserve the baseline.`}});
  const series = await ctx.step('check-series',async()=>{
    try { return await refreshContentCatalog('series'); } catch { return {error:'Series catalogue check failed; baseline preserved'}; }
  },{meta:{title:'Check new series',description:`Checks the provider for genuinely new series.
- Existing catalogue entries are remembered without historical posts.
- Adult content and metadata-only changes are not announced.
- New series posters go only to the staff/subscriber New Content Series tab.`}});
  const batches = await ctx.step('select-episode-checks',()=>episodeCheckBatches(undefined,'error' in series),{meta:{title:'Choose episode checks',description:'Prioritizes series with changed provider metadata and rotates through the oldest checks. Checks up to 400 series per hourly run; a complete catalogue sweep can take multiple runs.'}});
  for (const batch of batches) await ctx.step(`check-episodes-${batch.id}`,()=>checkEpisodeBatch(batch.seriesIds),{timeout:300000,meta:{title:'Check series episodes',description:`Checks actual episode details for series.
- Initial episodes form a quiet baseline.
- Newly appearing season/episode slots are grouped into one series-poster post.
- Changed titles or provider IDs for an existing episode slot are not new episodes.
- Failed or empty responses preserve known episodes.
- Automatic posts are visible only to staff and current subscribers for seven days.`,group:{id:'episode-batches',label:'Series episode checks'}}});
  return {cleanup,tv,films,series,episodeBatches:batches.length};
});
export const talkNewContentSchedule = defineSchedule({id:'talk-new-content-hourly',workflow:talkNewContent,cadence:hourly(),timeZone:'Europe/London',input:{},overlapPolicy:'skip'});
