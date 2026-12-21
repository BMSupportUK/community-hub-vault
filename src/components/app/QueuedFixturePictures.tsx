import { useState } from "react";
import { collectFixtureAttachments, isFixturePicturePost } from "@/lib/premier-league-fixture-cards";

export function queuedFixturePictures(attachments: unknown, rawText: string) {
  if (!isFixturePicturePost(rawText)) return [];
  return collectFixtureAttachments({ attachments }).filter((picture) => !/\b(?:logo|banner)\b/i.test(picture.filename.replace(/[_-]/g, " ")));
}

export function QueuedFixturePictures({ attachments, rawText }: { attachments: unknown; rawText: string }) {
  const pictures = queuedFixturePictures(attachments, rawText);
  if (!pictures.length) return null;
  return <div className="space-y-2">{pictures.map((picture) => <FixturePreview key={picture.url} picture={picture} />)}</div>;
}

function FixturePreview({ picture }: { picture: { url: string; filename: string } }) {
  const [failed, setFailed] = useState(false);
  return <figure className="overflow-hidden rounded-lg border border-border bg-muted/30">
    {failed ? <p className="p-3 text-xs text-muted-foreground">Discord picture unavailable — send this post to the bot again.</p>
      : <img src={picture.url} alt={`Fixture card: ${picture.filename}`} referrerPolicy="no-referrer" width={1672} height={941} className="h-auto w-full object-contain" onError={() => setFailed(true)} />}
    <figcaption className="break-words px-2 py-1 text-xs text-muted-foreground">{picture.filename}</figcaption>
  </figure>;
}