import {describe,expect,test} from 'bun:test';
import {readFileSync} from 'node:fs';
const sql=readFileSync(new URL('../drizzle/migrations/0449_talk_content_announcements.sql',import.meta.url),'utf8');
describe('Talk automatic poster access and retention',()=>{
 test('poster policy requires current allowed role, channel permission and unexpired state',()=>{
  const policy=sql.slice(sql.indexOf('CREATE POLICY "Staff and subscribers'),sql.indexOf('CREATE FUNCTION public.talk_content_ingest'));
  expect(policy).toContain('expires_at > now()');expect(policy).toContain("ARRAY['admin','management','staff','moderator','subscriber']");expect(policy).toContain("ARRAY['pending','banned']");expect(policy).toContain('public.can_in_channel');expect(policy).not.toContain("'member'");
 });
 test('ordinary one-day purge excludes only the existing protected and two new channels',()=>{
  expect(sql).toContain("c.slug NOT IN ('welcome','rules','new-films','new-series')");expect(sql).toContain("interval '24 hours'");expect(sql).toContain("interval '7 days'");
 });
 test('catalogue and episode mutation functions cannot be executed by app users',()=>{
  expect(sql).toContain('REVOKE ALL ON FUNCTION public.talk_content_ingest(text,jsonb,boolean) FROM PUBLIC,anon,authenticated');
  expect(sql).toContain('REVOKE ALL ON FUNCTION public.talk_content_episodes(text,jsonb) FROM PUBLIC,anon,authenticated');
  expect(sql).toContain('GRANT EXECUTE ON FUNCTION public.talk_content_ingest(text,jsonb,boolean) TO service_role');
 });
});
