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

    private static final String FILE_COMMANDER = "com.mobisystems.fileman";
    private File pendingOpen;

    @Override protected String installLabel() { return "Open with"; }

    /** App files get "Open with": the user picks an installer app such as File Commander. This app never installs. */
    @Override protected Runnable installAction(File file) {
        return file.getName().toLowerCase(java.util.Locale.ROOT).endsWith(".apk") ? () -> openWith(file) : null;
    }

    @Override protected String installDescription() {
        return "App files show an \"Open with\" button that passes the file to another app you choose, such as File Commander, which installs it. This app does not install apps itself. ";
    }

    private android.content.Intent viewIntent(File file) {
        File app = appDownloads(), shared = new File(deviceDownloads(), FOLDER);
        String place = file.getAbsolutePath().startsWith(app.getAbsolutePath()) ? "app" : "shared";
        android.net.Uri uri = OpenWithProvider.uriFor(place, place.equals("app") ? app : shared, file);
        android.content.Intent i = new android.content.Intent(android.content.Intent.ACTION_VIEW);
        i.setDataAndType(uri, OpenWithProvider.APK);
        i.addFlags(android.content.Intent.FLAG_GRANT_READ_URI_PERMISSION);
        return i;
    }

    private void openWith(File file) {
        android.content.Intent i = viewIntent(file);
        if (i.resolveActivity(getPackageManager()) != null) {
            pendingOpen = null;
            startActivity(android.content.Intent.createChooser(i, "Open " + file.getName() + " with"));
            return;
        }
        new AlertDialog.Builder(this).setTitle("Get File Commander")
                .setMessage("No app on this device can open " + file.getName() + ". Get File Commander from the Amazon Appstore, then press Back to return here and the file will open in it.")
                .setPositiveButton("Get File Commander", (d, w) -> { pendingOpen = file; openAppstore(); })
                .setNegativeButton("Cancel", null).show();
    }

    private void openAppstore() {
        try { startActivity(new android.content.Intent(android.content.Intent.ACTION_VIEW, android.net.Uri.parse("amzn://apps/android?p=" + FILE_COMMANDER))); }
        catch (Exception e) {
            try { startActivity(new android.content.Intent(android.content.Intent.ACTION_VIEW, android.net.Uri.parse("https://www.amazon.co.uk/gp/mas/dl/android?p=" + FILE_COMMANDER))); }
            catch (Exception e2) { pendingOpen = null; toast("Open the Amazon Appstore and search for File Commander."); }
        }
    }

    @Override protected void onResume() {
        super.onResume();
        File f = pendingOpen;
        if (f == null) return;
        if (!f.isFile()) { pendingOpen = null; return; }
        android.content.Intent i = viewIntent(f);
        if (i.resolveActivity(getPackageManager()) == null) return; // still not installed; keep waiting
        pendingOpen = null;
        try { i.setPackage(FILE_COMMANDER); startActivity(i); }
        catch (Exception e) { i.setPackage(null); startActivity(android.content.Intent.createChooser(i, "Open " + f.getName() + " with")); }
    }

    @Override protected String websiteDescription() {
        return "BM Support download accepts only BM Support app-file links and saves the file to " + transferLabel()
                + ". Downloads begin only when you press Download. Other websites are not accepted. The app does not open web pages, install apps itself, stream media or convert media.";
    }

    private void showWebsiteDownload() {
        if (download != null && download.isAlive()) { toast("A download is already running."); return; }
        String permission = transferPermission();
        if (permission != null && Build.VERSION.SDK_INT >= 23 && checkSelfPermission(permission) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{permission}, 10); return;
        }
        EditText input = new EditText(this);
        input.setHint("bmsupport.uk/di/ab23cd"); input.setSingleLine(true);
        input.setInputType(android.text.InputType.TYPE_CLASS_TEXT | android.text.InputType.TYPE_TEXT_VARIATION_URI);
        input.setPadding(dp(16), dp(12), dp(16), dp(12));
        AlertDialog dialog = new AlertDialog.Builder(this).setTitle("BM Support download")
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
                runOnUiThread(() -> { progress.dismiss(); if (!isFinishing()) { open(folder); toast("Saved " + result.getName() + " in " + transferLabel() + "."); } });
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
        super.onDestroy();
    }

    @Override protected File transferFolder() {
        File d = new File(deviceDownloads(), FOLDER);
        if (!d.isDirectory()) d.mkdirs();
        return d.isDirectory() && d.canWrite() ? d : appDownloads();
    }

    @Override protected String transferLabel() {
        return transferFolder().equals(appDownloads()) ? "My downloads" : "Download/" + FOLDER;
    }

    @Override protected String transferPermission() {
        return Build.VERSION.SDK_INT <= 29 ? Manifest.permission.WRITE_EXTERNAL_STORAGE : null;
    }
}
