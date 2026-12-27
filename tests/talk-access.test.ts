import { expect, test } from "bun:test";
import { isTalkUser } from "../src/lib/portal-home";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";

test("BM Support customers can open Talk with or without a subscription", () => {
  for (const role of ["member", "subscriber", "nonsubscriber"]) {
    expect(isTalkUser([role])).toBe(true);
  }
});

test("all staff roles retain Talk access", () => {
  for (const role of ["admin", "management", "staff", "moderator"]) {
    expect(isTalkUser([role])).toBe(true);
  }
});

test("unapproved, banned, guest and Fan Zone-only accounts do not gain Talk access", () => {
  for (const roles of [[], ["pending"], ["member", "pending"], ["member", "banned"], ["rejected"], ["guest"], ["boro_fan_zone_member"]]) {
    expect(isTalkUser(roles)).toBe(false);
  }
});

test("General rooms enforce subscription audience on reads and sends, including overlapping member roles", async () => {
  const db = new PGlite();
  const user = "11111111-1111-4111-8111-111111111111";
  const subscribers = "22222222-2222-4222-8222-222222222222";
  const nonSubscribers = "33333333-3333-4333-8333-333333333333";
  const welcome = "44444444-4444-4444-8444-444444444444";
  try {
    await db.exec(`
      CREATE TYPE public.app_role AS ENUM ('admin','management','staff','moderator','member','subscriber','nonsubscriber');
      CREATE TABLE public.user_roles(user_id uuid, role public.app_role);
      CREATE TABLE public.chat_channels(id uuid,slug text,requires_fan_zone boolean);
      CREATE TABLE public.channel_permissions(channel_id uuid,role public.app_role,can_view boolean,can_send boolean,can_delete boolean,can_mention boolean);
      CREATE FUNCTION public.has_role(_user uuid,_role public.app_role) RETURNS boolean LANGUAGE sql AS $$ SELECT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=_user AND role=_role) $$;
      CREATE FUNCTION public.has_any_role(_user uuid,_roles public.app_role[]) RETURNS boolean LANGUAGE sql AS $$ SELECT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=_user AND role=ANY(_roles)) $$;
      CREATE FUNCTION public.is_fan_zone_member(uuid) RETURNS boolean LANGUAGE sql AS $$ SELECT false $$;
      INSERT INTO public.chat_channels VALUES ('${subscribers}','general-subscribers',false),('${nonSubscribers}','general-nonsubscribers',false),('${welcome}','welcome',false);
      INSERT INTO public.channel_permissions
      SELECT c.id,r,true,c.slug <> 'welcome' OR r IN ('admin','management','staff','moderator'),r IN ('admin','management','moderator'),false
      FROM public.chat_channels c CROSS JOIN unnest(enum_range(NULL::public.app_role)) r;
    `);
    await db.exec(readFileSync(new URL("../drizzle/migrations/0441_separate_general_talk_audiences.sql", import.meta.url), "utf8"));
    const allowed = async (channel: string, action: string) => (await db.query<{ allowed: boolean }>("SELECT public.can_in_channel($1,$2,$3) allowed", [user,channel,action])).rows[0]?.allowed;
    for (const scenario of [
      { roles: ["member","subscriber"], subscriber: true, nonSubscriber: false },
      { roles: ["member","nonsubscriber"], subscriber: false, nonSubscriber: true },
      { roles: ["member"], subscriber: false, nonSubscriber: true },
      ...["admin","management","staff","moderator"].map(role => ({ roles: [role], subscriber: true, nonSubscriber: true })),
    ]) {
      await db.query("DELETE FROM public.user_roles WHERE user_id=$1", [user]);
      for (const role of scenario.roles) await db.query("INSERT INTO public.user_roles VALUES ($1,$2)", [user,role]);
      for (const action of ["view","send"]) {
        expect(await allowed(subscribers,action)).toBe(scenario.subscriber);
        expect(await allowed(nonSubscribers,action)).toBe(scenario.nonSubscriber);
      }
      expect(await allowed(welcome,"view")).toBe(true);
      expect(await allowed(welcome,"send")).toBe(!scenario.roles.includes("member"));
    }
  } finally { await db.close(); }
});