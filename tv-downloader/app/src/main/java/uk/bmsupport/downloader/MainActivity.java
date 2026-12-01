package uk.bmsupport.downloader;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageInstaller;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.provider.OpenableColumns;
import android.provider.Settings;
import android.text.InputType;
import android.view.Gravity;
import android.view.View;
import android.view.inputmethod.EditorInfo;
import android.widget.Button;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

/**
 * BM Support File Manager: browses this app's Downloads, the device Download folder and USB sticks,
 * installs app files (.apk) with Android's installer after the user presses Install, deletes files,
 * and can save a file from a link the user types. It never opens web pages. No built-in links,
 * adverts, sign-in or tracking. The store listing and the About screen say all of this openly.
 */
public class MainActivity extends Activity {
    private static final String ACTION = "uk.bmsupport.downloader.INSTALL_RESULT";
    private static final String NAME = "BM Support File Manager";
    private static final int FG = Color.rgb(244, 246, 251), MUTED = Color.rgb(184, 192, 212),
            BLUE = Color.rgb(30, 123, 230), LIGHT = Color.rgb(61, 169, 255), GREEN = Color.rgb(34, 165, 89),
            CARD = Color.argb(40, 255, 255, 255), BTN = Color.argb(60, 255, 255, 255);
    private static final int PICK = 7, READ = 8;

    private final Handler ui = new Handler(Looper.getMainLooper());
    private LinearLayout places, list, strip;
    private TextView where, stripText;
    private ProgressBar stripBar;
    private File current;
    private volatile boolean downloading, cancel;
    private String pendingInstall;
    private File pendingFolder;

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

    private int dp(int v) { return Math.round(v * getResources().getDisplayMetrics().density); }

    private GradientDrawable round(int c, int stroke) {
        GradientDrawable g = new GradientDrawable(); g.setColor(c); g.setCornerRadius(dp(10));
        if (stroke != 0) g.setStroke(dp(3), stroke);
        return g;
    }

    private Button button(String label, int color) {
        Button b = new Button(this);
        b.setText(label); b.setAllCaps(false); b.setTextColor(FG); b.setTextSize(16); b.setMinWidth(0); b.setMinimumWidth(0);
        b.setPadding(dp(16), 0, dp(16), 0); b.setFocusable(true);
        b.setBackground(round(color, 0));
        b.setOnFocusChangeListener((v, f) -> v.setBackground(round(color, f ? Color.WHITE : 0)));
        return b;
    }

    private TextView text(String s, int sp, int color, boolean bold) {
        TextView t = new TextView(this); t.setText(s); t.setTextSize(sp); t.setTextColor(color);
        if (bold) t.setTypeface(android.graphics.Typeface.DEFAULT_BOLD);
        return t;
    }

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        boolean narrow = getResources().getConfiguration().screenWidthDp < 600;
        LinearLayout root = new LinearLayout(this); root.setOrientation(LinearLayout.VERTICAL);
        root.setPadding(dp(narrow ? 14 : 36), dp(narrow ? 14 : 24), dp(narrow ? 14 : 36), dp(narrow ? 10 : 18));

        LinearLayout header = new LinearLayout(this); header.setGravity(Gravity.CENTER_VERTICAL);
        ImageView logo = new ImageView(this); logo.setImageResource(R.drawable.splash_logo);
        header.addView(logo, new LinearLayout.LayoutParams(dp(narrow ? 44 : 56), dp(narrow ? 44 : 56)));
        LinearLayout titles = new LinearLayout(this); titles.setOrientation(LinearLayout.VERTICAL); titles.setPadding(dp(14), 0, 0, 0);
        titles.addView(text(NAME, narrow ? 20 : 26, FG, true));
        titles.addView(text("Your files, with a built-in app installer", narrow ? 13 : 15, MUTED, false));
        header.addView(titles);
        root.addView(header);

        LinearLayout main = new LinearLayout(this); main.setOrientation(narrow ? LinearLayout.VERTICAL : LinearLayout.HORIZONTAL);
        LinearLayout.LayoutParams mlp = new LinearLayout.LayoutParams(-1, 0, 1f); mlp.topMargin = dp(18);
        root.addView(main, mlp);

        places = new LinearLayout(this); places.setOrientation(narrow ? LinearLayout.HORIZONTAL : LinearLayout.VERTICAL);
        View placesHolder = places;
        if (narrow) { android.widget.HorizontalScrollView h = new android.widget.HorizontalScrollView(this); h.addView(places); placesHolder = h; }
        main.addView(placesHolder, narrow ? new LinearLayout.LayoutParams(-1, -2) : new LinearLayout.LayoutParams(dp(250), -1));

        LinearLayout right = new LinearLayout(this); right.setOrientation(LinearLayout.VERTICAL);
        right.setPadding(narrow ? 0 : dp(24), narrow ? dp(12) : 0, 0, 0);
        where = text("", narrow ? 16 : 20, FG, true); where.setSingleLine(true); where.setEllipsize(android.text.TextUtils.TruncateAt.START);
        right.addView(where);
        ScrollView sv = new ScrollView(this);
        list = new LinearLayout(this); list.setOrientation(LinearLayout.VERTICAL);
        sv.addView(list);
        LinearLayout.LayoutParams slp = new LinearLayout.LayoutParams(-1, 0, 1f); slp.topMargin = dp(10);
        right.addView(sv, slp);
        main.addView(right, narrow ? new LinearLayout.LayoutParams(-1, 0, 1f) : new LinearLayout.LayoutParams(0, -1, 1f));

        strip = new LinearLayout(this); strip.setGravity(Gravity.CENTER_VERTICAL); strip.setBackground(round(CARD, 0));
        strip.setPadding(dp(14), dp(8), dp(14), dp(8)); strip.setVisibility(View.GONE);
        stripText = text("", 15, FG, false); stripText.setSingleLine(true);
        stripBar = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal); stripBar.setMax(100);
        Button stop = button("Cancel", BTN); stop.setOnClickListener(v -> cancel = true);
        strip.addView(stripText, new LinearLayout.LayoutParams(0, -2, 1f));
        LinearLayout.LayoutParams blp = new LinearLayout.LayoutParams(dp(narrow ? 90 : 220), -2); blp.setMargins(dp(10), 0, dp(10), 0);
        strip.addView(stripBar, blp); strip.addView(stop, new LinearLayout.LayoutParams(-2, dp(44)));
        LinearLayout.LayoutParams stl = new LinearLayout.LayoutParams(-1, -2); stl.topMargin = dp(10);
        root.addView(strip, stl);

        TextView foot = text("Installing an app always asks you first. This app does not open web pages.", 13, MUTED, false);
        foot.setPadding(0, dp(8), 0, 0); root.addView(foot);

        root.setOnApplyWindowInsetsListener((v, in) -> {
            v.setPadding(v.getPaddingLeft(), in.getSystemWindowInsetTop() + dp(narrow ? 14 : 24), v.getPaddingRight(), in.getSystemWindowInsetBottom() + dp(narrow ? 10 : 18));
            return in.consumeSystemWindowInsets();
        });
        FrameLayout frame = new FrameLayout(this); frame.setBackgroundResource(R.drawable.bm_background);
        View dim = new View(this); dim.setBackgroundColor(Color.argb(150, 5, 15, 35));
        frame.addView(dim, new FrameLayout.LayoutParams(-1, -1));
        frame.addView(root, new FrameLayout.LayoutParams(-1, -1));
        if (b == null) {
            LinearLayout splash = new LinearLayout(this);
            splash.setOrientation(LinearLayout.VERTICAL); splash.setGravity(Gravity.CENTER); splash.setBackgroundResource(R.drawable.bm_background);
            ImageView big = new ImageView(this); big.setImageResource(R.drawable.splash_logo);
            splash.addView(big, new LinearLayout.LayoutParams(dp(160), dp(160)));
            TextView n = text(NAME, 28, FG, true); n.setGravity(Gravity.CENTER); n.setPadding(dp(16), dp(16), dp(16), dp(4));
            TextView t = text("Your files. Install apps. Download from a link.", 16, MUTED, false); t.setGravity(Gravity.CENTER);
            splash.addView(n); splash.addView(t); splash.setClickable(true);
            frame.addView(splash, new FrameLayout.LayoutParams(-1, -1));
            ui.postDelayed(() -> splash.animate().alpha(0f).setDuration(350).withEndAction(() -> frame.removeView(splash)).start(), 1600);
        }
        setContentView(frame);
        IntentFilter f = new IntentFilter(ACTION);
        if (Build.VERSION.SDK_INT >= 33) registerReceiver(receiver, f, Context.RECEIVER_NOT_EXPORTED); else registerReceiver(receiver, f);
        pendingInstall = b == null ? null : b.getString("pending_install");
        String cur = b == null ? null : b.getString("current");
        buildPlaces();
        open(cur != null ? new File(cur) : appDownloads());
    }

    @Override protected void onSaveInstanceState(Bundle o) {
        super.onSaveInstanceState(o);
        if (pendingInstall != null) o.putString("pending_install", pendingInstall);
        if (current != null) o.putString("current", current.getAbsolutePath());
    }

    @Override protected void onResume() {
        super.onResume();
        buildPlaces();
        // Back from the "install unknown apps" screen: carry on with the app the user asked to install.
        if (pendingInstall != null && canInstall()) {
            String p = pendingInstall; pendingInstall = null;
            if (p.startsWith("content:")) installUri(Uri.parse(p)); else install(new File(p));
        }
    }

    @Override protected void onDestroy() { try { unregisterReceiver(receiver); } catch (Exception ignored) {} super.onDestroy(); }

    @Override public void onBackPressed() {
        File up = current == null ? null : current.getParentFile();
        if (up != null && !isRoot(current) && up.canRead()) open(up); else super.onBackPressed();
    }

    private void toast(String m) { Toast.makeText(this, m, Toast.LENGTH_LONG).show(); }

    // ---------------------------------------------------------------- places

    private File appDownloads() {
        File d = getExternalFilesDir("Downloads");
        if (d == null) d = new File(getFilesDir(), "Downloads");
        d.mkdirs();
        return d;
    }

    private File deviceDownloads() { return Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS); }

    /** Root folder of each plugged-in USB stick or SD card (not the device's own storage). */
    private List<File> usbRoots() {
        List<File> out = new ArrayList<>();
        File[] dirs = getExternalFilesDirs(null);
        for (int i = 1; dirs != null && i < dirs.length; i++) {
            if (dirs[i] == null) continue;
            String p = dirs[i].getAbsolutePath(); int k = p.indexOf("/Android/");
            if (k > 0) out.add(new File(p.substring(0, k)));
        }
        return out;
    }

    private boolean isRoot(File f) {
        if (f.equals(appDownloads()) || f.equals(deviceDownloads())) return true;
        for (File r : usbRoots()) if (f.equals(r)) return true;
        return false;
    }

    private void buildPlaces() {
        if (places == null) return;
        places.removeAllViews();
        boolean narrow = places.getOrientation() == LinearLayout.HORIZONTAL;
        List<Button> bs = new ArrayList<>();
        Button dl = button("My downloads", BTN); dl.setOnClickListener(v -> open(appDownloads())); bs.add(dl);
        Button dev = button("Download folder", BTN); dev.setOnClickListener(v -> openShared(deviceDownloads())); bs.add(dev);
        List<File> usb = usbRoots();
        for (int i = 0; i < usb.size(); i++) {
            File r = usb.get(i);
            Button u = button(usb.size() == 1 ? "USB stick" : "USB stick " + (i + 1), BTN); u.setOnClickListener(v -> openShared(r)); bs.add(u);
        }
        if (usb.isEmpty()) { Button u = button("USB stick", BTN); u.setOnClickListener(v -> toast("No USB stick found. Plug one in and try again.")); bs.add(u); }
        Button pick = button("Choose a file", BTN); pick.setOnClickListener(v -> pickFile()); bs.add(pick);
        Button link = button("Download from link", BLUE); link.setOnClickListener(v -> askLink()); bs.add(link);
        Button about = button("About", BTN); about.setOnClickListener(v -> about()); bs.add(about);
        for (Button x : bs) {
            LinearLayout.LayoutParams lp = narrow ? new LinearLayout.LayoutParams(-2, dp(48)) : new LinearLayout.LayoutParams(-1, dp(56));
            lp.setMargins(narrow ? 0 : 0, 0, narrow ? dp(8) : 0, narrow ? 0 : dp(10));
            x.setGravity(narrow ? Gravity.CENTER : Gravity.CENTER_VERTICAL | Gravity.START);
            places.addView(x, lp);
        }
    }

    /** Shared folders need Android's storage permission on older systems. */
    private void openShared(File f) {
        if (Build.VERSION.SDK_INT >= 23 && Build.VERSION.SDK_INT <= 32
                && checkSelfPermission(Manifest.permission.READ_EXTERNAL_STORAGE) != PackageManager.PERMISSION_GRANTED) {
            pendingFolder = f;
            requestPermissions(new String[]{Manifest.permission.READ_EXTERNAL_STORAGE}, READ);
            return;
        }
        if (!f.canRead() || f.listFiles() == null) {
            toast("Android doesn't let this app list that folder here. Use \"Choose a file\" to pick an app file from it.");
            return;
        }
        open(f);
    }

    @Override public void onRequestPermissionsResult(int code, String[] p, int[] r) {
        if (code != READ) return;
        File f = pendingFolder; pendingFolder = null;
        if (r.length > 0 && r[0] == PackageManager.PERMISSION_GRANTED && f != null) openShared(f);
        else toast("Without that permission, use \"Choose a file\" instead.");
    }

    // ---------------------------------------------------------------- file list

    private void open(File dir) {
        current = dir;
        String label = dir.equals(appDownloads()) ? "My downloads" : dir.getAbsolutePath();
        where.setText(label);
        list.removeAllViews();
        File[] all = dir.listFiles();
        List<File> files = all == null ? new ArrayList<>() : new ArrayList<>(Arrays.asList(all));
        files.removeIf(x -> x.getName().startsWith("."));
        files.sort((a, c) -> a.isDirectory() != c.isDirectory() ? (a.isDirectory() ? -1 : 1) : a.getName().compareToIgnoreCase(c.getName()));
        if (!isRoot(dir) && dir.getParentFile() != null) list.addView(row("\u2B11  Up one folder", null, () -> open(dir.getParentFile()), null, null));
        if (files.isEmpty()) {
            TextView e = text(dir.equals(appDownloads()) ? "No files yet. Press \"Download from link\" to save one here." : "This folder is empty.", 16, MUTED, false);
            e.setPadding(dp(4), dp(12), 0, 0); list.addView(e);
        }
        View first = null;
        for (File x : files) {
            View r;
            if (x.isDirectory()) r = row("\uD83D\uDCC1  " + x.getName(), "Folder", () -> open(x), null, null);
            else r = row(x.getName(), mb(x.length()), null, Address.isApp(x.getName()) ? () -> install(x) : null, () -> confirmDelete(x));
            list.addView(r);
            if (first == null) first = r;
        }
    }

    /** One card: name and detail, then Open (folders) or Install/Delete (files). */
    private View row(String name, String detail, Runnable openIt, Runnable installIt, Runnable deleteIt) {
        LinearLayout r = new LinearLayout(this); r.setGravity(Gravity.CENTER_VERTICAL); r.setBackground(round(CARD, 0));
        r.setPadding(dp(16), dp(10), dp(10), dp(10));
        LinearLayout t = new LinearLayout(this); t.setOrientation(LinearLayout.VERTICAL);
        TextView n = text(name, 17, FG, false); n.setSingleLine(true); n.setEllipsize(android.text.TextUtils.TruncateAt.MIDDLE);
        t.addView(n);
        if (detail != null) t.addView(text(detail, 13, MUTED, false));
        r.addView(t, new LinearLayout.LayoutParams(0, -2, 1f));
        if (openIt != null) addAction(r, button("Open", BTN), openIt);
        if (installIt != null) addAction(r, button("Install", GREEN), installIt);
        if (deleteIt != null) addAction(r, button("Delete", BTN), deleteIt);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, -2); lp.bottomMargin = dp(8);
        r.setLayoutParams(lp);
        return r;
    }

    private void addAction(LinearLayout r, Button b, Runnable run) {
        b.setOnClickListener(v -> run.run());
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-2, dp(46)); lp.leftMargin = dp(8);
        r.addView(b, lp);
    }

    private void confirmDelete(File f) {
        new AlertDialog.Builder(this).setTitle("Delete file?").setMessage(f.getName())
                .setPositiveButton("Delete", (d, w) -> { if (f.delete()) toast("Deleted."); else toast("Android didn't allow deleting this file."); open(current); })
                .setNegativeButton("Cancel", null).show();
    }

    private static String mb(long b) { return String.format(java.util.Locale.UK, "%.1f MB", b / 1048576.0); }

    // ---------------------------------------------------------------- choose a file (Android's own picker)

    private void pickFile() {
        Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/vnd.android.package-archive");
        try { startActivityForResult(i, PICK); } catch (Exception e) { toast("This device has no file picker. Use the folders on the left instead."); }
    }

    @Override protected void onActivityResult(int code, int res, Intent data) {
        super.onActivityResult(code, res, data);
        if (code == PICK && res == RESULT_OK && data != null && data.getData() != null) {
            Uri u = data.getData();
            new AlertDialog.Builder(this).setTitle("Install this app?").setMessage(displayName(u))
                    .setPositiveButton("Install", (d, w) -> installUri(u)).setNegativeButton("Cancel", null).show();
        }
    }

    private String displayName(Uri u) {
        try (Cursor c = getContentResolver().query(u, new String[]{OpenableColumns.DISPLAY_NAME}, null, null, null)) {
            if (c != null && c.moveToFirst()) return c.getString(0);
        } catch (Exception ignored) {}
        return "Selected file";
    }

    private void installUri(Uri u) {
        long len = -1;
        try (Cursor c = getContentResolver().query(u, new String[]{OpenableColumns.SIZE}, null, null, null)) {
            if (c != null && c.moveToFirst() && !c.isNull(0)) len = c.getLong(0);
        } catch (Exception ignored) {}
        installFrom(u.toString(), () -> getContentResolver().openInputStream(u), len);
    }

    // ---------------------------------------------------------------- download from a link

    private void askLink() {
        if (downloading) { toast("A download is already running."); return; }
        EditText box = new EditText(this);
        box.setSingleLine(true); box.setHint("https://\u2026/file.apk");
        box.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_URI);
        box.setImeOptions(EditorInfo.IME_ACTION_DONE | EditorInfo.IME_FLAG_NO_EXTRACT_UI);
        AlertDialog d = new AlertDialog.Builder(this).setTitle("Download from link")
                .setMessage("Type the full link to a file. It is saved in My downloads. Web pages are not opened.")
                .setView(box).setPositiveButton("Download", (x, w) -> {
                    String u = Address.resolve(box.getText().toString());
                    if (u == null) toast("That isn't a link. Type a full address like https://example.com/file.apk");
                    else download(u);
                }).setNegativeButton("Cancel", null).create();
        d.show(); box.requestFocus();
    }

    private void download(String url) {
        downloading = true; cancel = false;
        strip.setVisibility(View.VISIBLE); stripBar.setProgress(0); stripBar.setIndeterminate(true); stripText.setText("Starting download\u2026");
        new Thread(() -> {
            File out = null;
            try {
                HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
                c.setInstanceFollowRedirects(true); c.setConnectTimeout(20000); c.setReadTimeout(30000);
                int code = c.getResponseCode();
                if (code / 100 != 2) throw new Exception("the server answered " + code);
                String mime = c.getContentType() == null ? null : c.getContentType().split(";")[0].trim();
                if (Address.isWebPage(mime)) throw new Exception("that link is a web page, not a file");
                String name = Address.fileName(c.getURL().toString(), c.getHeaderField("Content-Disposition"), mime);
                long total = c.getContentLengthLong();
                out = unique(new File(appDownloads(), name));
                final String shown = out.getName();
                ui.post(() -> { stripText.setText("Downloading " + shown); stripBar.setIndeterminate(total <= 0); });
                long got = 0, lastUi = 0;
                try (InputStream in = c.getInputStream(); OutputStream os = new FileOutputStream(out)) {
                    byte[] buf = new byte[65536]; int r;
                    while ((r = in.read(buf)) > 0) {
                        if (cancel) throw new Exception("cancelled");
                        os.write(buf, 0, r); got += r;
                        long now = System.currentTimeMillis();
                        if (now - lastUi > 250) {
                            lastUi = now; final long g = got;
                            ui.post(() -> { if (total > 0) stripBar.setProgress((int) (g * 100 / total)); stripText.setText("Downloading " + shown + "  " + mb(g) + (total > 0 ? " / " + mb(total) : "")); });
                        }
                    }
                }
                final File done = out;
                ui.post(() -> { downloading = false; strip.setVisibility(View.GONE); open(appDownloads()); finished(done); });
            } catch (Exception e) {
                if (out != null) out.delete();
                final String m = e.getMessage() == null ? "download failed" : e.getMessage();
                ui.post(() -> { downloading = false; strip.setVisibility(View.GONE); toast("Download stopped: " + m); });
            }
        }).start();
    }

    private File unique(File f) {
        if (!f.exists()) return f;
        String n = f.getName(); int dot = n.lastIndexOf('.');
        String base = dot > 0 ? n.substring(0, dot) : n, ext = dot > 0 ? n.substring(dot) : "";
        for (int i = 1; ; i++) { File c = new File(f.getParentFile(), base + " (" + i + ")" + ext); if (!c.exists()) return c; }
    }

    private void finished(File f) {
        if (Address.isApp(f.getName())) {
            new AlertDialog.Builder(this).setTitle("Downloaded").setMessage(f.getName() + "\n\nInstall this app on this device?")
                    .setPositiveButton("Install", (d, w) -> install(f)).setNegativeButton("Not now", null).show();
        } else toast("Saved " + f.getName() + " in My downloads.");
    }

    // ---------------------------------------------------------------- installing

    private boolean canInstall() { return Build.VERSION.SDK_INT < 26 || getPackageManager().canRequestPackageInstalls(); }

    private void install(File apk) { installFrom(apk.getAbsolutePath(), () -> new FileInputStream(apk), apk.length()); }

    private interface Src { InputStream open() throws Exception; }

    private void installFrom(String key, Src src, long len) {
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
                PackageInstaller pi = getPackageManager().getPackageInstaller();
                int id = pi.createSession(new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL));
                try (PackageInstaller.Session s = pi.openSession(id)) {
                    try (InputStream in = src.open(); OutputStream out = s.openWrite("app", 0, len)) {
                        byte[] buf = new byte[65536]; int r;
                        while ((r = in.read(buf)) > 0) out.write(buf, 0, r);
                        s.fsync(out);
                    }
                    Intent cb = new Intent(ACTION).setPackage(getPackageName());
                    int flags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
                    s.commit(PendingIntent.getBroadcast(this, id, cb, flags).getIntentSender());
                }
            } catch (Exception e) { ui.post(() -> toast("Could not start the install: " + e.getMessage())); }
        }).start();
    }

    private void about() {
        new AlertDialog.Builder(this).setTitle("About " + NAME)
                .setMessage(NAME + " is a file manager from BM Support. It shows the files in its own downloads folder, the device Download folder and plugged-in USB sticks, and can delete them. "
                        + "It installs app files (.apk) on this device when you press Install and confirm with Android's own installer, and it can save a file from a link you type. It does not open web pages.\n\n"
                        + "It has no adverts, no sign-in, no tracking and no built-in links. Your files stay on this device.\n\n"
                        + "Privacy policy: bmsupport.uk/privacy-policy")
                .setPositiveButton("OK", null).show();
    }
}
