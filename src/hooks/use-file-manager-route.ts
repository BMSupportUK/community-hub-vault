import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { EMPTY_FILE_MANAGER_ROUTE, FILE_MANAGER_ROUTE_KEY, parseFileManagerRoute, type FileManagerRoute } from "@/lib/file-manager-route";

let cache: FileManagerRoute = EMPTY_FILE_MANAGER_ROUTE;
let loaded = false;
const listeners = new Set<(v: FileManagerRoute) => void>();

async function load() {
  const { data } = await supabase.from("app_settings").select("value").eq("key", FILE_MANAGER_ROUTE_KEY).maybeSingle();
  cache = parseFileManagerRoute(data?.value);
  loaded = true;
  listeners.forEach((l) => l(cache));
}

/** The File Commander route setting (hidden from customers until switched on in Owner Tools). */
export function useFileManagerRoute() {
  const [v, setV] = useState(cache);
  useEffect(() => {
    listeners.add(setV);
    if (!loaded) void load();
    return () => { listeners.delete(setV); };
  }, []);
  return v;
}

export async function saveFileManagerRoute(next: FileManagerRoute) {
  const { error } = await supabase.from("app_settings").upsert({ key: FILE_MANAGER_ROUTE_KEY, value: next as never }, { onConflict: "key" });
  if (error) throw error;
  cache = next;
  listeners.forEach((l) => l(cache));
}
