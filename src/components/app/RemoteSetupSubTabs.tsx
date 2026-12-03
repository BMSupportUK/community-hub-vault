import { useState, type ReactNode } from "react";

type SubTab = "setup" | "connection" | "code";

/** Remote setup / Connect Screen / BM Support Installer Connection Status tabs. All panels stay mounted so code status keeps reporting. */
export function RemoteSetupSubTabs({ setup, connection, code }: { setup: ReactNode; connection: ReactNode; code: ReactNode }) {
  const [tab, setTab] = useState<SubTab>("setup");
  const btn = (t: SubTab, label: string) => (
    <button type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
      className={`w-full whitespace-nowrap rounded-lg px-3 py-1.5 text-center text-sm font-semibold ${tab === t ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>{label}</button>
  );
  return <div className="space-y-4">
    <div className="grid grid-cols-1 gap-1 rounded-xl border border-border bg-card/85 p-1" role="tablist">
      {btn("setup", "Remote setup")}{btn("connection", "Connect Screen")}{btn("code", "BM Support Installer Connection Status")}
    </div>
    <div className={tab === "setup" ? "" : "hidden"}>{setup}</div>
    <div className={tab === "connection" ? "" : "hidden"}>{connection}</div>
    <div className={tab === "code" ? "" : "hidden"}>{code}</div>
  </div>;
}
