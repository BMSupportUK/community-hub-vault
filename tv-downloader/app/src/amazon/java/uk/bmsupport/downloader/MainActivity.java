package uk.bmsupport.downloader;

import android.Manifest;
import android.os.Build;
import android.app.AlertDialog;
import android.content.pm.PackageManager;
import android.widget.Button;
import android.widget.EditText;
import android.widget.TextView;
import java.util.List;

import java.io.File;

/** Amazon Appstore: local file sharing and explicit BM Support file downloads; no installer. */
public class MainActivity extends FileManagerActivity {
    // Deliberately no APK picker, PackageInstaller or install permission; app files are only handed to an app the user picks.
    // Wi-Fi transfers are saved in the public Download folder so other apps on the device can open them.
    private static final String FOLDER = "BM File Manager";
    private Thread download;

    @Override protected void addTransferButtons(List<Button> buttons) {
        Button receive = button("BM Support download", android.graphics.Color.rgb(30, 123, 230));
        receive.setOnClickListener(v -> showWebsiteDownload());
        buttons.add(receive);
    }

    private File pendingOpen;

    @Override protected String installLabel() { return "Open with"; }

    /** Every file gets "Open with": the user's file is passed to another app. This app never installs. */
    @Override protected Runnable installAction(File file) { return () -> openWith(file); }

    @Override protected String installDescription() {
        return "Files show an \"Open with\" button that passes the file to another app on this device. App files go to an app you choose, such as Total Commander. That app needs permission to install unknown apps. This app does not install apps itself. ";
    }

    private static boolean isApk(File file) { return file.getName().toLowerCase(java.util.Locale.ROOT).endsWith(".apk"); }

    private android.content.Intent viewIntent(File file) {
        File app = appDownloads(), shared = new File(deviceDownloads(), FOLDER);
        String place = file.getAbsolutePath().startsWith(app.getAbsolutePath()) ? "app" : "shared";
        android.net.Uri uri = OpenWithProvider.uriFor(place, place.equals("app") ? app : shared, file);
        android.content.Intent i = new android.content.Intent(android.content.Intent.ACTION_VIEW);
        i.setDataAndType(uri, OpenWithProvider.typeOf(file.getName()));
        i.addFlags(android.content.Intent.FLAG_GRANT_READ_URI_PERMISSION);
        return i;
    }

    /**
     * Apps that can really open the file. The device's own package installer is left out for app files:
     * it silently refuses files from an app without install permission, which looked like nothing happening.
     */
    private List<android.content.pm.ResolveInfo> handlers(android.content.Intent i, boolean apk, List<android.content.ComponentName> skipped) {
        List<android.content.pm.ResolveInfo> out = new java.util.ArrayList<>();
        List<android.content.pm.ResolveInfo> all = getPackageManager().queryIntentActivities(i, PackageManager.MATCH_DEFAULT_ONLY);
        if (all == null) return out;
        for (android.content.pm.ResolveInfo r : all) {
            if (r.activityInfo == null) continue;
            String pkg = r.activityInfo.packageName;
            boolean system = r.activityInfo.applicationInfo != null
                    && (r.activityInfo.applicationInfo.flags & android.content.pm.ApplicationInfo.FLAG_SYSTEM) != 0;
            if (pkg.equals(getPackageName()) || (apk && (system || pkg.contains("packageinstaller")))) {
                skipped.add(new android.content.ComponentName(pkg, r.activityInfo.name));
                continue;
            }
            out.add(r);
        }
        return out;
    }

    private boolean installed(String pkg) {
        try { getPackageManager().getPackageInfo(pkg, 0); return true; } catch (Exception e) { return false; }
    }

    private void openWith(File file) {
        boolean apk = isApk(file);
        android.content.Intent i = viewIntent(file);
        List<android.content.ComponentName> skipped = new java.util.ArrayList<>();
        List<android.content.pm.ResolveInfo> found = handlers(i, apk, skipped);
        if (!found.isEmpty()) {
            pendingOpen = null;
            try {
                android.content.pm.ResolveInfo pick = found.size() == 1 ? found.get(0) : null;
                if (pick != null) {
                    i.setClassName(pick.activityInfo.packageName, pick.activityInfo.name);
                    startActivity(i);
                } else {
                    android.content.Intent chooser = android.content.Intent.createChooser(i, "Open " + file.getName() + " with");
                    if (Build.VERSION.SDK_INT >= 24 && !skipped.isEmpty())
                        chooser.putExtra(android.content.Intent.EXTRA_EXCLUDE_COMPONENTS, skipped.toArray(new android.content.ComponentName[0]));
                    startActivity(chooser);
                }
            } catch (Exception e) {
                if (apk) openSavedApp(file);
                else message("Couldn't open the file", "The other app refused " + file.getName() + ". Please try again.");
            }
            return;
        }
        if (!apk) {
            message("Nothing can open this file", "No app on this device can open " + file.getName() + ". Use Wi-Fi transfer to copy it to your computer, or install an app that opens this kind of file.");
            return;
        }
        openSavedApp(file);
    }

    private void openSavedApp(File file) {
        String manager = OpenWithApps.installedManager(this::installed);
        if (manager != null) {
            String name = OpenWithApps.name(manager);
            File shared = new File(deviceDownloads(), FOLDER);
            boolean reachable = OpenWithApps.folderReachable(file.getAbsolutePath(), shared.getAbsolutePath());
            String place = reachable ? "Download › " + FOLDER : "Android › data › uk.bmsupport.downloader › files › Downloads";
            String text = reachable
                    ? name + " is installed. Press Open and it should start at " + place + " — choose " + file.getName() + " there. If it starts somewhere else, go to " + place + " yourself. Allow that app to install unknown apps if asked."
                    : name + " is installed. Open it, go to " + place + " and choose " + file.getName() + ". Allow that app to install unknown apps if asked.";
            new AlertDialog.Builder(this).setTitle("Open it in " + name).setMessage(text)
                    .setPositiveButton("Open " + name, (d, w) -> { if (!reachable || !openFolder(manager, shared)) launch(manager); })
                    .setNegativeButton("Cancel", null).show();
            return;
        }
        new AlertDialog.Builder(this).setTitle("Choose a file manager")
                .setMessage("No installed app can open " + file.getName() + ". Choose Total Commander or X-plore in the Amazon Appstore. If one is unavailable for your device, try the other. When it has installed, this app reopens by itself; if it doesn't, press Back to return here. Your file stays saved at Download › " + FOLDER + ".")
                .setPositiveButton("Get Total Commander", (d, w) -> { pendingOpen = file; openAppstore(OpenWithApps.TOTAL_COMMANDER); })
                .setNeutralButton("Get X-plore", (d, w) -> { pendingOpen = file; openAppstore(OpenWithApps.X_PLORE); })
                .setNegativeButton("Cancel", null).show();
    }

    /** Starts the file manager at the shared folder when it accepts one of the known folder requests. */
    private boolean openFolder(String pkg, File folder) {
        String path = folder.getAbsolutePath();
        String docId = OpenWithApps.documentId(android.os.Environment.getExternalStorageDirectory().getAbsolutePath(), path);
        String docUri = docId == null ? null : "content://com.android.externalstorage.documents/document/" + android.net.Uri.encode(docId);
        for (OpenWithApps.FolderRequest r : OpenWithApps.folderRequests(pkg, path, docUri)) {
            try {
                android.content.Intent i;
                if (r.activity != null) {
                    i = new android.content.Intent(android.content.Intent.ACTION_MAIN).setClassName(pkg, r.activity).putExtra(r.extra, r.data);
                } else {
                    i = new android.content.Intent(android.content.Intent.ACTION_VIEW).setPackage(pkg)
                            .setDataAndType(android.net.Uri.parse(r.data), r.type);
                }
                i.addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK | android.content.Intent.FLAG_ACTIVITY_CLEAR_TOP);
                if (getPackageManager().resolveActivity(i, 0) == null) continue;
                startActivity(i);
                return true;
            } catch (Exception ignored) { }
        }
        return false;
    }

    private android.content.BroadcastReceiver installWatch;

    /** While the Appstore is open from a Get button, reopen this app once Total Commander or X-plore has installed. */
    private void watchForInstall() {
        stopInstallWatch();
        android.content.IntentFilter f = new android.content.IntentFilter(android.content.Intent.ACTION_PACKAGE_ADDED);
        f.addDataScheme("package");
        installWatch = new android.content.BroadcastReceiver() {
            @Override public void onReceive(android.content.Context c, android.content.Intent in) {
                String pkg = in.getData() == null ? null : in.getData().getSchemeSpecificPart();
                if (!OpenWithApps.returnsAfterInstall(pkg)) return;
                stopInstallWatch();
                if (pendingOpen == null || hasWindowFocus()) return;
                // Newer Fire OS may refuse an app reopening itself over another; onResume then continues when the user returns.
                try {
                    startActivity(new android.content.Intent(MainActivity.this, MainActivity.class)
                            .addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK | android.content.Intent.FLAG_ACTIVITY_REORDER_TO_FRONT | android.content.Intent.FLAG_ACTIVITY_SINGLE_TOP));
                } catch (Exception ignored) { }
            }
        };
        try {
            if (Build.VERSION.SDK_INT >= 33) registerReceiver(installWatch, f, android.content.Context.RECEIVER_NOT_EXPORTED);
            else registerReceiver(installWatch, f);
        } catch (Exception e) { installWatch = null; }
    }

    private void stopInstallWatch() {
        android.content.BroadcastReceiver r = installWatch;
        installWatch = null;
        if (r != null) try { unregisterReceiver(r); } catch (Exception ignored) { }
    }

    private void message(String title, String text) {
        new AlertDialog.Builder(this).setTitle(title).setMessage(text).setPositiveButton("OK", null).show();
    }

    private void launch(String pkg) {
        android.content.Intent i = getPackageManager().getLeanbackLaunchIntentForPackage(pkg);
        if (i == null) i = getPackageManager().getLaunchIntentForPackage(pkg);
        try { if (i == null) throw new IllegalStateException(); startActivity(i); }
        catch (Exception e) { toast("Open " + OpenWithApps.name(pkg) + " from your apps."); }
    }

    private void openAppstore(String pkg) {
        watchForInstall();
        try { startActivity(new android.content.Intent(android.content.Intent.ACTION_VIEW, android.net.Uri.parse(OpenWithApps.storeUrl(pkg, false)))); }
        catch (Exception e) {
            try { startActivity(new android.content.Intent(android.content.Intent.ACTION_VIEW, android.net.Uri.parse(OpenWithApps.storeUrl(pkg, true)))); }
            catch (Exception e2) { pendingOpen = null; stopInstallWatch(); toast("Open the Amazon Appstore and search for " + OpenWithApps.name(pkg) + "."); }
        }
    }

    @Override protected void onResume() {
        super.onResume();
        File f = pendingOpen;
        if (f == null) { stopInstallWatch(); return; }
        if (!f.isFile()) { pendingOpen = null; stopInstallWatch(); return; }
        if (OpenWithApps.installedManager(this::installed) == null) return;
        pendingOpen = null;
        stopInstallWatch();
        openWith(f);
    }

    @Override protected String websiteDescription() {
        return "BM Support download accepts only a download code from the BM Support website and saves the file to " + transferLabel()
                + ". Downloads begin only when you press Download. Other websites are not accepted. The app does not open web pages, install apps itself, stream media or convert media.";
    }

    private void showWebsiteDownload() {
        if (download != null && download.isAlive()) { toast("A download is already running."); return; }
        String permission = transferPermission();
        if (permission != null && Build.VERSION.SDK_INT >= 23 && checkSelfPermission(permission) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{permission}, 10); return;
        }
        EditText input = new EditText(this);
        input.setHint("Download code, e.g. AB23CD"); input.setSingleLine(true);
        input.setInputType(android.text.InputType.TYPE_CLASS_TEXT | android.text.InputType.TYPE_TEXT_FLAG_CAP_CHARACTERS | android.text.InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS);
        input.setPadding(dp(16), dp(12), dp(16), dp(12));
        AlertDialog dialog = new AlertDialog.Builder(this).setTitle("BM Support download")
                .setMessage("Enter the download code shown on the BM Support website. The file is fetched for you — no address to type.")
                .setView(input).setPositiveButton("Download", null).setNegativeButton("Cancel", null).create();
        dialog.setOnShowListener(d -> dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(v -> {
            String link = input.getText().toString();
            try { BmDownload.approvedUrl(link); } catch (Exception e) { input.setError(e.getMessage()); return; }
            dialog.dismiss(); beginDownload(link);
        }));
        dialog.getWindow();
        dialog.show();
        if (dialog.getWindow() != null) dialog.getWindow().setSoftInputMode(android.view.WindowManager.LayoutParams.SOFT_INPUT_ADJUST_PAN);
    }

    private void beginDownload(String link) {
        File folder = transferFolder();
        TextView status = new TextView(this); status.setPadding(dp(20), dp(16), dp(20), dp(16)); status.setText("Downloading…");
        AlertDialog progress = new AlertDialog.Builder(this).setTitle("BM Support download").setView(status)
                .setNegativeButton("Cancel", (d, w) -> { if (download != null) download.interrupt(); }).create();
        progress.setCancelable(false); progress.show();
        download = new Thread(() -> {
            try {
                final long[] last = {0};
                File result = BmDownload.receive(link, folder, (bytes, total) -> {
                    long now = System.currentTimeMillis();
                    if (now - last[0] < 250 && bytes != total) return;
                    last[0] = now;
                    runOnUiThread(() -> status.setText(total > 0 ? "Downloading… " + Math.min(100, bytes * 100 / total) + "%" : "Downloading… " + bytes / 1024 + " KB"));
                });
                runOnUiThread(() -> { progress.dismiss(); if (!isFinishing()) { open(appDownloads()); toast("Saved " + result.getName() + " in " + transferLabel() + "."); } });
            } catch (Exception e) {
                String reason = e instanceof java.net.UnknownHostException || e instanceof java.net.ConnectException || e instanceof java.net.SocketTimeoutException
                        ? "This device could not reach BM Support. Check its internet connection and try again."
                        : e instanceof javax.net.ssl.SSLException ? "This device could not make a secure connection to BM Support. Check its date and time are right, then try again."
                        : e.getMessage() == null ? "The download failed. Please try again." : e.getMessage();
                runOnUiThread(() -> { progress.dismiss(); if (!isFinishing()) new AlertDialog.Builder(this).setTitle("Download didn't work").setMessage(reason).setPositiveButton("OK", null).show(); });
            }
        }, "bm-file-download");
        download.start();
    }

    @Override public void onRequestPermissionsResult(int code, String[] permissions, int[] results) {
        if (code != 10) { super.onRequestPermissionsResult(code, permissions, results); return; }
        if (results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED) showWebsiteDownload();
        else toast("Storage permission is needed to save the download.");
    }

    @Override protected void onDestroy() {
        if (download != null) download.interrupt();
        stopInstallWatch();
        super.onDestroy();
    }

    @Override protected File transferFolder() {
        File d = new File(deviceDownloads(), FOLDER);
        if (!d.isDirectory()) d.mkdirs();
        return d.isDirectory() && d.canWrite() ? d : appDownloads();
    }

    /** Transfers are stored in Download/BM File Manager so other apps can reach them, and listed in My downloads. */
    @Override protected String transferLabel() { return "My downloads"; }

    @Override protected File sharedDownloads() { return new File(deviceDownloads(), FOLDER); }

    @Override protected String transferPermission() {
        return Build.VERSION.SDK_INT <= 29 ? Manifest.permission.WRITE_EXTERNAL_STORAGE : null;
    }
}
