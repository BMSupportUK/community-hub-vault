package uk.bmsupport.downloader;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

import java.io.File;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

/** Shared file browsing, deletion and local Wi-Fi transfer. Store versions supply their own MainActivity. */
public abstract class FileManagerActivity extends Activity {
    protected static final String NAME = "BM Support File Manager";
    private static final int FG = Color.rgb(244, 246, 251), MUTED = Color.rgb(184, 192, 212),
            BLUE = Color.rgb(30, 123, 230), GREEN = Color.rgb(34, 165, 89),
            CARD = Color.argb(40, 255, 255, 255), BTN = Color.argb(60, 255, 255, 255);
    private static final int READ = 8, WRITE = 9;

    private final Handler ui = new Handler(Looper.getMainLooper());
    private LinearLayout places, list;
    private TextView where;
    private File current;
    private File pendingFolder;
    private WifiTransferServer transfer;
    private AlertDialog transferDialog;

    /** Only the Google version overrides the installation hooks. Amazon contains no installer. */
    protected boolean supportsInstall() { return false; }
    protected void pickFile() {}
    protected Runnable installAction(File file) { return null; }
    protected String installDescription() { return ""; }
    /** Label for the per-file action button; Amazon uses it for "Open with" (hand-off, no install). */
    protected String installLabel() { return "Install"; }
    protected void addTransferButtons(List<Button> buttons) {}
    protected String websiteDescription() { return "The app does not open web pages, download from Internet links, stream media or convert media."; }

    /** Folder shared by Wi-Fi transfer; the Amazon version uses a folder inside the device Download folder. */
    protected File transferFolder() { return appDownloads(); }
    protected String transferLabel() { return "My downloads"; }
    /** Optional second folder whose files are also listed in My downloads (Amazon's public transfer folder). */
    protected File sharedDownloads() { return null; }
    /** Storage permission needed before writing the transfer folder (Amazon on Android 6–10 only). */
    protected String transferPermission() { return null; }

    protected int dp(int v) { return Math.round(v * getResources().getDisplayMetrics().density); }

    private GradientDrawable round(int c, int stroke) {
        GradientDrawable g = new GradientDrawable(); g.setColor(c); g.setCornerRadius(dp(10));
        if (stroke != 0) g.setStroke(dp(3), stroke);
        return g;
    }

    protected Button button(String label, int color) {
        Button b = new Button(this);
        b.setText(label); b.setAllCaps(false); b.setTextColor(FG); b.setTextSize(16); b.setMinWidth(0); b.setMinimumWidth(0);
        b.setPadding(dp(16), 0, dp(16), 0); b.setFocusable(true);
        b.setBackground(round(color, 0));
        b.setOnFocusChangeListener((v, f) -> v.setBackground(round(color, f ? Color.WHITE : 0)));
        return b;
    }

    protected TextView text(String s, int sp, int color, boolean bold) {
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
        titles.addView(text(supportsInstall() ? "Your files, with a built-in app installer" : "Share files with your PC or Mac", narrow ? 13 : 15, MUTED, false));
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

        TextView foot = text(supportsInstall()
                ? "Wi-Fi transfer is local to your home network. Installing an app always asks you first."
                : "Share files between this device and your PC or Mac over your local home network.", 13, MUTED, false);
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
            TextView t = text(supportsInstall() ? "Your files. Install apps. Share over Wi-Fi." : "Your files. Share with your PC or Mac.", 16, MUTED, false); t.setGravity(Gravity.CENTER);
            splash.addView(n); splash.addView(t); splash.setClickable(true);
            frame.addView(splash, new FrameLayout.LayoutParams(-1, -1));
            ui.postDelayed(() -> splash.animate().alpha(0f).setDuration(350).withEndAction(() -> frame.removeView(splash)).start(), 1600);
        }
        setContentView(frame);
        buildPlaces();
        open(b == null || b.getString("current") == null ? appDownloads() : new File(b.getString("current")));
    }

    @Override protected void onSaveInstanceState(Bundle o) {
        super.onSaveInstanceState(o);
        if (current != null) o.putString("current", current.getAbsolutePath());
    }

    @Override protected void onResume() {
        super.onResume();
        buildPlaces();
    }

    @Override protected void onStop() {
        AlertDialog dialog = transferDialog;
        transferDialog = null;
        if (dialog != null) dialog.dismiss();
        stopWifiTransfer();
        super.onStop();
    }

    @Override protected void onDestroy() {
        stopWifiTransfer();
        super.onDestroy();
    }

    @Override public void onBackPressed() {
        File up = current == null ? null : current.getParentFile();
        if (up != null && !isRoot(current) && up.canRead()) open(up); else super.onBackPressed();
    }

    protected void toast(String m) { Toast.makeText(this, m, Toast.LENGTH_LONG).show(); }

    protected File appDownloads() {
        File d = getExternalFilesDir("Downloads");
        if (d == null) d = new File(getFilesDir(), "Downloads");
        d.mkdirs();
        return d;
    }

    protected File deviceDownloads() { return Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS); }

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
        if (f.equals(appDownloads()) || f.equals(deviceDownloads()) || f.equals(transferFolder())) return true;
        for (File r : usbRoots()) if (f.equals(r)) return true;
        return false;
    }

    private void buildPlaces() {
        if (places == null) return;
        places.removeAllViews();
        boolean narrow = places.getOrientation() == LinearLayout.HORIZONTAL;
        List<Button> bs = new ArrayList<>();
        Button dl = button("My downloads", BTN); dl.setOnClickListener(v -> open(appDownloads())); bs.add(dl);
        if (!transferFolder().equals(appDownloads()) && !transferFolder().equals(sharedDownloads())) {
            Button tf = button(transferLabel(), BTN); tf.setOnClickListener(v -> open(transferFolder())); bs.add(tf);
        }
        Button dev = button("Download folder", BTN); dev.setOnClickListener(v -> openShared(deviceDownloads())); bs.add(dev);
        List<File> usb = usbRoots();
        for (int i = 0; i < usb.size(); i++) {
            File r = usb.get(i);
            Button u = button(usb.size() == 1 ? "USB stick" : "USB stick " + (i + 1), BTN); u.setOnClickListener(v -> openShared(r)); bs.add(u);
        }
        if (usb.isEmpty()) { Button u = button("USB stick", BTN); u.setOnClickListener(v -> toast("No USB stick found. Plug one in and try again.")); bs.add(u); }
        if (supportsInstall()) {
            Button pick = button("Choose a file", BTN); pick.setOnClickListener(v -> pickFile()); bs.add(pick);
        }
        Button wifi = button("Wi-Fi transfer", BLUE); wifi.setOnClickListener(v -> showWifiTransfer()); bs.add(wifi);
        addTransferButtons(bs);
        Button about = button("About", BTN); about.setOnClickListener(v -> about()); bs.add(about);
        for (Button x : bs) {
            LinearLayout.LayoutParams lp = narrow ? new LinearLayout.LayoutParams(-2, dp(48)) : new LinearLayout.LayoutParams(-1, dp(56));
            lp.setMargins(0, 0, narrow ? dp(8) : 0, narrow ? 0 : dp(10));
            x.setGravity(narrow ? Gravity.CENTER : Gravity.CENTER_VERTICAL | Gravity.START);
            places.addView(x, lp);
        }
    }

    private void openShared(File f) {
        if (Build.VERSION.SDK_INT >= 23 && Build.VERSION.SDK_INT <= 32
                && checkSelfPermission(Manifest.permission.READ_EXTERNAL_STORAGE) != PackageManager.PERMISSION_GRANTED) {
            pendingFolder = f;
            requestPermissions(new String[]{Manifest.permission.READ_EXTERNAL_STORAGE}, READ);
            return;
        }
        if (!f.canRead() || f.listFiles() == null) {
            toast(supportsInstall()
                    ? "Android doesn't let this app list that folder here. Use \"Choose a file\" to pick an app file from it."
                    : "Android doesn't let this app list that folder here. You can still use My downloads, USB or Wi-Fi transfer.");
            return;
        }
        open(f);
    }

    @Override public void onRequestPermissionsResult(int code, String[] p, int[] r) {
        if (code == WRITE) {
            if (r.length > 0 && r[0] == PackageManager.PERMISSION_GRANTED) { buildPlaces(); showWifiTransfer(); }
            else toast("Wi-Fi transfer needs storage permission to save files in the Download folder.");
            return;
        }
        if (code != READ) return;
        File f = pendingFolder; pendingFolder = null;
        if (r.length > 0 && r[0] == PackageManager.PERMISSION_GRANTED && f != null) openShared(f);
        else toast(supportsInstall() ? "Without that permission, use \"Choose a file\" instead." : "That folder needs storage permission on this device.");
    }

    protected void open(File dir) {
        current = dir;
        String label = dir.equals(appDownloads()) ? "My downloads" : dir.equals(transferFolder()) ? transferLabel() + " — " + dir.getAbsolutePath() : dir.getAbsolutePath();
        where.setText(label);
        list.removeAllViews();
        File[] all = dir.listFiles();
        List<File> files = all == null ? new ArrayList<>() : new ArrayList<>(Arrays.asList(all));
        File extra = sharedDownloads();
        if (extra != null && dir.equals(appDownloads()) && !extra.equals(dir)) {
            File[] more = extra.listFiles();
            if (more != null) for (File m : more) if (m.isFile()) files.add(m);
        }
        for (int i = files.size() - 1; i >= 0; i--) if (files.get(i).getName().startsWith(".")) files.remove(i);
        java.util.Collections.sort(files, (a, c) -> a.isDirectory() != c.isDirectory() ? (a.isDirectory() ? -1 : 1) : a.getName().compareToIgnoreCase(c.getName()));
        if (!isRoot(dir) && dir.getParentFile() != null) list.addView(row("⬱  Up one folder", null, () -> open(dir.getParentFile()), null, null));
        if (files.isEmpty()) {
            TextView e = text(dir.equals(appDownloads()) || dir.equals(transferFolder()) ? "No files yet. Use Wi-Fi transfer to receive one here." : "This folder is empty.", 16, MUTED, false);
            e.setPadding(dp(4), dp(12), 0, 0); list.addView(e);
        }
        for (File x : files) {
            View r;
            if (x.isDirectory()) r = row("📁  " + x.getName(), "Folder", () -> open(x), null, null);
            else r = row(x.getName(), mb(x.length()), null, installAction(x), () -> confirmDelete(x));
            list.addView(r);
        }
    }

    private View row(String name, String detail, Runnable openIt, Runnable installIt, Runnable deleteIt) {
        LinearLayout r = new LinearLayout(this); r.setGravity(Gravity.CENTER_VERTICAL); r.setBackground(round(CARD, 0));
        r.setPadding(dp(16), dp(10), dp(10), dp(10));
        LinearLayout t = new LinearLayout(this); t.setOrientation(LinearLayout.VERTICAL);
        TextView n = text(name, 17, FG, false); n.setSingleLine(true); n.setEllipsize(android.text.TextUtils.TruncateAt.MIDDLE);
        t.addView(n);
        if (detail != null) t.addView(text(detail, 13, MUTED, false));
        r.addView(t, new LinearLayout.LayoutParams(0, -2, 1f));
        if (openIt != null) addAction(r, button("Open", BTN), openIt);
        if (installIt != null) addAction(r, button(installLabel(), GREEN), installIt);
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

    private void showWifiTransfer() {
        stopWifiTransfer();
        String perm = transferPermission();
        if (perm != null && Build.VERSION.SDK_INT >= 23 && checkSelfPermission(perm) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{perm}, WRITE);
            return;
        }
        File folder = transferFolder();
        String label = transferLabel();
        WifiTransferServer started = null;
        try {
            started = new WifiTransferServer(folder, label, file -> ui.post(() -> {
                toast("Received " + file.getName() + " in " + label + ".");
                if (current != null && (current.equals(folder) || current.equals(appDownloads()))) open(current);
            }));
            started.start();
            transfer = started;
            String message = "On a PC or Mac connected to the same home network:\n\n"
                    + "1. Open  " + started.url() + "\n\n"
                    + "2. Enter this six-digit code:  " + started.pin() + "\n\n"
                    + "You can send files to " + label + " and download them back to the computer. "
                    + "Only this folder is shared. Sharing stops when you close this screen.";
            TextView details = text(message, 17, FG, false);
            // Not selectable: selectable text traps the remote's focus so Stop sharing can't be reached.
            details.setFocusable(false);
            details.setPadding(dp(8), dp(8), dp(8), dp(8));
            ScrollView transferScroll = new ScrollView(this);
            transferScroll.addView(details);
            transferDialog = new AlertDialog.Builder(this).setTitle("Wi-Fi transfer — this device")
                    .setView(transferScroll).setPositiveButton("Stop sharing", null).create();
            transferDialog.setOnDismissListener(d -> stopWifiTransfer());
            transferScroll.setFocusable(false);
            transferDialog.show();
            // A screensaver or sleeping TV closes this screen and ends sharing, so keep it awake while open.
            if (transferDialog.getWindow() != null) transferDialog.getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            Button stop = transferDialog.getButton(AlertDialog.BUTTON_POSITIVE);
            if (stop != null) {
                final AlertDialog shown = transferDialog;
                stop.setFocusable(true); stop.setFocusableInTouchMode(true); stop.requestFocus();
                stop.setOnClickListener(v -> { stopWifiTransfer(); shown.dismiss(); toast("Sharing stopped."); });
            }
        } catch (Exception e) {
            if (started != null) started.close();
            toast(e.getMessage() == null ? "Wi-Fi transfer could not start." : e.getMessage());
        }
    }

    private void stopWifiTransfer() {
        WifiTransferServer active = transfer;
        transfer = null;
        if (active != null) active.close();
        transferDialog = null;
    }

    private void about() {
        new AlertDialog.Builder(this).setTitle("About " + NAME)
                .setMessage(NAME + " is a file manager from BM Support. It shows the files in its own downloads folder, the device Download folder and plugged-in USB sticks, and can delete them. "
                        + installDescription()
                        + "Wi-Fi transfer helps you share files between this device and a PC or Mac on the same local home network. Enter the six-digit code shown on this device to send files to " + transferLabel() + " or copy them to your computer. "
                        + "It runs only while the Wi-Fi transfer screen is open. " + websiteDescription() + "\n\n"
                        + "It has no adverts, no sign-in and no tracking. Your files are not sent to BM Support.\n\n"
                        + "Privacy policy: bmsupport.uk/privacy-policy")
                .setPositiveButton("OK", null).show();
    }
}
