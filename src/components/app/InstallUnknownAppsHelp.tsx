/** Shared visible help and copied customer instructions; permission is granted to the app opening the APK. */
export function unknownAppsHelp(source: string, amazonOnly = false) {
  const items = [
    { title: "Newer Android / Google TV", text: `Open Settings › Apps › Special app access › Install unknown apps. Choose ${source}, then switch on “Allow from this source”. Some Devices put this under Apps › Security & restrictions instead; menu names vary by manufacturer.` },
    { title: "Older Android menus", text: `Look under Settings › Apps › Security & restrictions › Unknown sources, or Settings › Security › Unknown sources. If there is an app list, switch on ${source}. Older Devices may have one “Unknown sources” switch instead.` },
    { title: "Amazon Fire TV", text: `Open Settings › My Fire TV › Developer options › Install unknown apps and switch on ${source}. Older Fire TV menus call this “Apps from Unknown Sources”.` },
    { title: "Missing or greyed out?", text: `Complete the developer-options step first and make sure ${source} is installed. Some newer Devices only offer this permission when you open an app file: continue to download BM Player, open it in ${source}, press “Settings” on the installation warning, switch on “Allow from this source”, then press Back and choose “Install” again. If the Device says an administrator blocks it, ask the Device owner; do not disable Play Protect.` },
  ];
  return amazonOnly ? items.filter(item => item.title === "Amazon Fire TV" || item.title === "Missing or greyed out?") : items;
}

export function InstallUnknownAppsHelp({ source, fileManager = false, amazonOnly = false }: { source: string; fileManager?: boolean; amazonOnly?: boolean }) {
  return <div className="space-y-3 text-sm text-muted-foreground">
    <p>Allow <strong className="text-foreground">{source}</strong> to install BM Player. This permission is separate from access to photos, media and files.</p>
    {unknownAppsHelp(source, amazonOnly).map(item => <div key={item.title} className="space-y-1">
      <h4 className="font-semibold text-foreground">{item.title}</h4>
      <p>{item.text}</p>
    </div>)}
    {fileManager && <p>Choose only the file manager you installed — <strong className="text-foreground">Total Commander</strong> or <strong className="text-foreground">X-plore</strong>. BM Support File Manager saves the download; it does not install it.</p>}
    <p className="text-xs">If permission only appears when opening the file, continue with the next step and allow it at that prompt. This website does not switch the permission on for you.</p>
  </div>;
}
