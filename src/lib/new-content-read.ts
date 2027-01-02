import type { NewContentTab } from "./new-content-tabs";

export function latestContentRead(sectionReadAt: string | undefined, earlierTalkReadAt: string): string {
  return !sectionReadAt || Date.parse(earlierTalkReadAt) > Date.parse(sectionReadAt) ? earlierTalkReadAt : sectionReadAt;
}

export function contentIsUnread(createdAt: string, sectionReadAt?: string, itemReadAt?: string): boolean {
  const created = Date.parse(createdAt);
  return created > Math.max(Date.parse(sectionReadAt ?? "") || 0, Date.parse(itemReadAt ?? "") || 0);
}

export function readableContentSection(tab: NewContentTab): tab is Exclude<NewContentTab, "welcome"> {
  return tab !== "welcome";
}
