import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { parseGateScreenshot } from "@/lib/gate-screenshot";
import { MentionText } from "@/components/app/mentions";

export function GateMessageContent({ content }: { content: string }) {
  const { text, path } = parseGateScreenshot(content);
  const [image, setImage] = useState<{ path: string; url: string } | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!path) return;
    let active = true;
    setFailed(false);
    void supabase.storage.from("gate-screenshots").createSignedUrl(path, 600).then(({ data, error }) => {
      if (!active) return;
      if (error || !data) setFailed(true);
      else setImage({ path, url: data.signedUrl });
    });
    return () => { active = false; };
  }, [path]);
  const url = image?.path === path ? image.url : null;
  return <>
    {text && <MentionText content={text} className="block" />}
    {path && (url ? (
      <a href={url} target="_blank" rel="noopener noreferrer" aria-label="Open shared screenshot" className="mt-2 block">
        <img src={url} alt="Shared screenshot" className="max-h-56 w-full max-w-72 rounded-md border border-border object-contain" />
      </a>
    ) : <p className="mt-2 text-xs opacity-70">{failed ? "Screenshot unavailable. Reopen the chat to try again." : "Loading screenshot…"}</p>)}
  </>;
}