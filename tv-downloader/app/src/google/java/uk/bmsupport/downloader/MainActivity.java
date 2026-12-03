package uk.bmsupport.downloader;

import android.app.AlertDialog;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageInstaller;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.OpenableColumns;
import android.provider.Settings;

import java.io.File;
import java.io.FileInputStream;
import java.io.InputStream;
import java.io.OutputStream;

/** Google Play: shared file manager plus the openly declared, user-confirmed APK installer. */
public class MainActivity extends FileManagerActivity {
    private static final String ACTION = "uk.bmsupport.downloader.INSTALL_RESULT";
    private static final int PICK = 7;
    private String pendingInstall;

    private final BroadcastReceiver receiver = new BroadcastReceiver() {
        @Override public void onReceive(Context c, Intent i) {
            int status = i.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
            if (status == PackageInstaller.STATUS_PENDING_USER_ACTION) {
                Intent confirm = i.getParcelableExtra(Intent.EXTRA_INTENT);
                if (confirm != null) { confirm.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); try { startActivity(confirm); return; } catch (Exception ignored) {} }
                toast("Could not open the installer.");
            } else if (status == PackageInstaller.STATUS_SUCCESS) {
                toast("Installed.");
            } else if (status != PackageInstaller.STATUS_FAILURE_ABORTED) {
                toast("Not installed: " + i.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE));
            }
        }
    };

    @Override protected boolean supportsInstall() { return true; }

    @Override protected String installDescription() {
        return "It installs app files (.apk) only when you press Install and confirm with Android's own installer. ";
    }

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        IntentFilter filter = new IntentFilter(ACTION);
        if (Build.VERSION.SDK_INT >= 33) registerReceiver(receiver, filter, Context.RECEIVER_NOT_EXPORTED); else registerReceiver(receiver, filter);
        pendingInstall = b == null ? null : b.getString("pending_install");
    }

    @Override protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        if (pendingInstall != null) out.putString("pending_install", pendingInstall);
    }

    @Override protected void onResume() {
        super.onResume();
        // Back from the "install unknown apps" screen: carry on with the app the user asked to install.
        if (pendingInstall != null && canInstall()) {
            String pending = pendingInstall;
            pendingInstall = null;
            if (pending.startsWith("content:")) installUri(Uri.parse(pending)); else install(new File(pending));
        }
    }

    @Override protected void onDestroy() {
        try { unregisterReceiver(receiver); } catch (Exception ignored) {}
        super.onDestroy();
    }

    @Override protected Runnable installAction(File file) {
        return FileNames.isApp(file.getName()) ? () -> install(file) : null;
    }

    @Override protected void pickFile() {
        Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/vnd.android.package-archive");
        try { startActivityForResult(intent, PICK); } catch (Exception e) { toast("This device has no file picker. Use the folders on the left instead."); }
    }

    @Override protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code, result, data);
        if (code == PICK && result == RESULT_OK && data != null && data.getData() != null) {
            Uri uri = data.getData();
            new AlertDialog.Builder(this).setTitle("Install this app?").setMessage(displayName(uri))
                    .setPositiveButton("Install", (d, w) -> installUri(uri)).setNegativeButton("Cancel", null).show();
        }
    }

    private String displayName(Uri uri) {
        try (Cursor cursor = getContentResolver().query(uri, new String[]{OpenableColumns.DISPLAY_NAME}, null, null, null)) {
            if (cursor != null && cursor.moveToFirst()) return cursor.getString(0);
        } catch (Exception ignored) {}
        return "Selected file";
    }

    private void installUri(Uri uri) {
        long length = -1;
        try (Cursor cursor = getContentResolver().query(uri, new String[]{OpenableColumns.SIZE}, null, null, null)) {
            if (cursor != null && cursor.moveToFirst() && !cursor.isNull(0)) length = cursor.getLong(0);
        } catch (Exception ignored) {}
        installFrom(uri.toString(), () -> getContentResolver().openInputStream(uri), length);
    }

    private boolean canInstall() { return Build.VERSION.SDK_INT < 26 || getPackageManager().canRequestPackageInstalls(); }

    private void install(File apk) { installFrom(apk.getAbsolutePath(), () -> new FileInputStream(apk), apk.length()); }

    private interface Src { InputStream open() throws Exception; }

    private void installFrom(String key, Src src, long length) {
        if (!canInstall()) {
            pendingInstall = key;
            new AlertDialog.Builder(this).setTitle("Allow installing apps")
                    .setMessage("Android needs your permission for BM Support File Manager to install apps. Turn on \"Allow from this source\", then come back.")
                    .setPositiveButton("Open settings", (d, w) -> {
                        try { startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getPackageName()))); }
                        catch (Exception e) { toast("Open Android Settings and allow installs for BM Support File Manager."); }
                    }).setNegativeButton("Cancel", (d, w) -> pendingInstall = null).show();
            return;
        }
        new Thread(() -> {
            try {
                PackageInstaller installer = getPackageManager().getPackageInstaller();
                int id = installer.createSession(new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL));
                try (PackageInstaller.Session session = installer.openSession(id)) {
                    try (InputStream in = src.open(); OutputStream out = session.openWrite("app", 0, length)) {
                        byte[] buffer = new byte[65536];
                        int count;
                        while ((count = in.read(buffer)) > 0) out.write(buffer, 0, count);
                        session.fsync(out);
                    }
                    Intent callback = new Intent(ACTION).setPackage(getPackageName());
                    int flags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
                    session.commit(PendingIntent.getBroadcast(this, id, callback, flags).getIntentSender());
                }
            } catch (Exception e) { runOnUiThread(() -> toast("Could not start the install: " + e.getMessage())); }
        }).start();
    }
}
