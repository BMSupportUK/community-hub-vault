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
    // Deliberately no APK picker, PackageInstaller, install action or install permission.
    // Wi-Fi transfers are saved in the public Download folder so other apps on the device can open them.
    private static final String FOLDER = "BM File Manager";
    private Thread download;

    @Override protected void addTransferButtons(List<Button> buttons) {
        Button receive = button("BM Support download", android.graphics.Color.rgb(30, 123, 230));
        receive.setOnClickListener(v -> showWebsiteDownload());
        buttons.add(receive);
    }

    @Override protected String websiteDescription() {
        return "BM Support download accepts only BM Support app-file links and saves the file to " + transferLabel()
                + ". Downloads begin only when you press Download. Other websites are not accepted. The app does not open web pages, install apps, stream media or convert media.";
    }

    private void showWebsiteDownload() {
        if (download != null && download.isAlive()) { toast("A download is already running."); return; }
        String permission = transferPermission();
        if (permission != null && Build.VERSION.SDK_INT >= 23 && checkSelfPermission(permission) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{permission}, 10); return;
        }
        EditText input = new EditText(this);
        input.setHint("bmsupport.uk/4839201"); input.setSingleLine(true);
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
                runOnUiThread(() -> { progress.dismiss(); if (!isFinishing()) toast(e.getMessage()); });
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
