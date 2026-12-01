package uk.bmsupport.downloader;

import android.app.Activity;
import android.app.AlertDialog;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageInstaller;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.View;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputMethodManager;
import android.webkit.CookieManager;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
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
import java.util.Comparator;
import java.util.List;

/**
 * BM Browser: a plain web browser with an address bar. Links to files download with a progress bar and
 * app files (.apk) can be installed with Android's own installer after the user confirms. The store
 * listing and the About screen say so openly. No built-in links, adverts, sign-in or tracking.
 */
public class MainActivity extends Activity {
    private static final String ACTION = "uk.bmsupport.downloader.INSTALL_RESULT";
    private static final int BG = Color.rgb(18, 24, 38), BAR = Color.rgb(29, 37, 56), FG = Color.rgb(244, 246, 251),
            MUTED = Color.rgb(184, 192, 212), ACCENT = Color.rgb(226, 59, 74);
    private static final String HOME = "<html><head><meta name='viewport' content='width=device-width,initial-scale=1'>"
            + "<style>body{background:transparent;color:#f4f6fb;font-family:sans-serif;text-align:center;padding:12vh 24px}"
            + "h1{font-size:34px;margin:0 0 8px}p{color:#b8c0d4;font-size:18px;max-width:560px;margin:8px auto}</style></head>"
            + "<body><h1>BM Browser</h1><p>Type a web address or a file link in the address bar and press Go.</p>"
            + "<p>Links to files are downloaded; app files can then be installed on this device after you confirm.</p></body></html>";

    private final Handler ui = new Handler(Looper.getMainLooper());
    private WebView web;
    private EditText address;
    private ProgressBar pageProgress;
    private LinearLayout downloadStrip;
    private TextView downloadText;
    private ProgressBar downloadBar;
    private Button back, forward;
    private volatile boolean downloading;
    private volatile boolean cancel;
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

    private int dp(int v) { return Math.round(v * getResources().getDisplayMetrics().density); }

    private Button pill(String label) {
        Button b = new Button(this);
        b.setText(label); b.setAllCaps(false); b.setTextColor(FG); b.setTextSize(15);
        b.setBackgroundColor(Color.rgb(48, 58, 84)); b.setPadding(dp(12), 0, dp(12), 0); b.setMinWidth(0); b.setMinimumWidth(0);
        b.setFocusable(true);
        b.setOnFocusChangeListener((v, f) -> v.setBackgroundColor(f ? ACCENT : Color.rgb(48, 58, 84)));
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-2, dp(44)); lp.setMargins(dp(3), 0, dp(3), 0);
        b.setLayoutParams(lp);
        return b;
    }

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);

        LinearLayout bar = new LinearLayout(this);
        bar.setOrientation(LinearLayout.HORIZONTAL); bar.setBackgroundColor(BAR); bar.setGravity(Gravity.CENTER_VERTICAL);
        bar.setPadding(dp(8), dp(6), dp(8), dp(6));
        back = pill("\u25C0"); forward = pill("\u25B6");
        Button refresh = pill("\u21BB");
        address = new EditText(this);
        address.setSingleLine(true); address.setTextColor(FG); address.setHintTextColor(MUTED); address.setHint("Type a web address or file link");
        address.setTextSize(17); address.setBackgroundColor(Color.rgb(12, 16, 26)); address.setPadding(dp(14), 0, dp(14), 0);
        address.setImeOptions(EditorInfo.IME_ACTION_GO | EditorInfo.IME_FLAG_NO_EXTRACT_UI);
        address.setInputType(android.text.InputType.TYPE_CLASS_TEXT | android.text.InputType.TYPE_TEXT_VARIATION_URI);
        LinearLayout.LayoutParams alp = new LinearLayout.LayoutParams(0, dp(44), 1f); alp.setMargins(dp(6), 0, dp(6), 0);
        address.setLayoutParams(alp);
        Button go = pill("Go"), files = pill("Files"), more = pill("\u22EE");
        boolean narrow = getResources().getConfiguration().screenWidthDp < 600;
        if (narrow) {
            // Phones: address on its own full-width row, buttons underneath, so the bar never squashes.
            bar.setOrientation(LinearLayout.VERTICAL);
            LinearLayout top = new LinearLayout(this); top.setGravity(Gravity.CENTER_VERTICAL);
            LinearLayout bottom = new LinearLayout(this); bottom.setGravity(Gravity.CENTER_VERTICAL); bottom.setPadding(0, dp(6), 0, 0);
            alp.setMargins(0, 0, dp(6), 0);
            top.addView(address); top.addView(go);
            for (View v : new View[]{back, forward, refresh, files, more}) {
                v.setLayoutParams(new LinearLayout.LayoutParams(0, dp(44), 1f));
                ((LinearLayout.LayoutParams) v.getLayoutParams()).setMargins(dp(3), 0, dp(3), 0);
                bottom.addView(v);
            }
            bar.addView(top, new LinearLayout.LayoutParams(-1, -2)); bar.addView(bottom, new LinearLayout.LayoutParams(-1, -2));
        } else {
            for (View v : new View[]{back, forward, refresh, address, go, files, more}) bar.addView(v);
        }
        root.addView(bar, new LinearLayout.LayoutParams(-1, -2));

        pageProgress = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        pageProgress.setMax(100); pageProgress.setVisibility(View.GONE);
        root.addView(pageProgress, new LinearLayout.LayoutParams(-1, dp(3)));

        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setBuiltInZoomControls(true); s.setDisplayZoomControls(false);
        s.setLoadWithOverviewMode(true); s.setUseWideViewPort(true); s.setAllowFileAccess(false); s.setAllowContentAccess(false);
        CookieManager.getInstance().setAcceptCookie(true);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                String u = r.getUrl().toString();
                if (u.startsWith("http://") || u.startsWith("https://")) {
                    if (Address.isFileLink(u)) { startDownload(u, null, null); return true; }
                    return false;
                }
                return true; // other schemes (intent:, file:) are never opened
            }
            @Override public void onPageStarted(WebView v, String url, Bitmap f) {
                // Home page shows the background picture; real websites get a normal white page behind them.
                boolean site = url != null && url.startsWith("http");
                v.setBackgroundColor(site ? Color.WHITE : Color.TRANSPARENT);
                if (site) address.setText(url); updateNav();
            }
            @Override public void onPageFinished(WebView v, String url) { updateNav(); }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public void onProgressChanged(WebView v, int p) {
                pageProgress.setProgress(p); pageProgress.setVisibility(p >= 100 ? View.GONE : View.VISIBLE);
            }
        });
        web.setDownloadListener((url, ua, disp, mime, len) -> startDownload(url, disp, mime));
        root.addView(web, new LinearLayout.LayoutParams(-1, 0, 1f));

        downloadStrip = new LinearLayout(this);
        downloadStrip.setOrientation(LinearLayout.HORIZONTAL); downloadStrip.setBackgroundColor(BAR); downloadStrip.setGravity(Gravity.CENTER_VERTICAL);
        downloadStrip.setPadding(dp(12), dp(6), dp(12), dp(6)); downloadStrip.setVisibility(View.GONE);
        downloadText = new TextView(this); downloadText.setTextColor(FG); downloadText.setTextSize(15); downloadText.setSingleLine(true);
        downloadText.setEllipsize(android.text.TextUtils.TruncateAt.MIDDLE);
        downloadBar = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal); downloadBar.setMax(100);
        Button stop = pill("Cancel");
        downloadStrip.addView(downloadText, new LinearLayout.LayoutParams(0, -2, 1f));
        LinearLayout.LayoutParams blp = new LinearLayout.LayoutParams(dp(200), -2); blp.setMargins(dp(10), 0, dp(10), 0);
        downloadStrip.addView(downloadBar, blp); downloadStrip.addView(stop);
        root.addView(downloadStrip, new LinearLayout.LayoutParams(-1, -2));
        stop.setOnClickListener(v -> cancel = true);

        back.setOnClickListener(v -> { if (web.canGoBack()) web.goBack(); });
        forward.setOnClickListener(v -> { if (web.canGoForward()) web.goForward(); });
        refresh.setOnClickListener(v -> web.reload());
        go.setOnClickListener(v -> submit());
        files.setOnClickListener(v -> showFiles());
        more.setOnClickListener(v -> showMore());
        address.setOnEditorActionListener((v, a, e) -> { submit(); return true; });
        address.setOnKeyListener((v, code, e) -> {
            if (code == KeyEvent.KEYCODE_ENTER && e.getAction() == KeyEvent.ACTION_UP) { submit(); return true; }
            return false;
        });

        // Android 15+ draws apps under the status bar; keep the bar and page clear of it.
        root.setOnApplyWindowInsetsListener((v, in) -> {
            int t = in.getSystemWindowInsetTop(), bt = in.getSystemWindowInsetBottom();
            v.setPadding(in.getSystemWindowInsetLeft(), t, in.getSystemWindowInsetRight(), bt);
            return in.consumeSystemWindowInsets();
        });
        android.widget.FrameLayout frame = new android.widget.FrameLayout(this);
        frame.setBackgroundResource(R.drawable.bm_background);
        frame.addView(root, new android.widget.FrameLayout.LayoutParams(-1, -1));
        if (b == null) {
            // Opening picture, shown briefly when the app starts.
            LinearLayout splash = new LinearLayout(this);
            splash.setOrientation(LinearLayout.VERTICAL); splash.setGravity(Gravity.CENTER); splash.setBackgroundResource(R.drawable.bm_background);
            android.widget.ImageView logo = new android.widget.ImageView(this);
            logo.setImageResource(R.drawable.splash_logo);
            splash.addView(logo, new LinearLayout.LayoutParams(dp(160), dp(160)));
            TextView name = new TextView(this); name.setText("BM Browser"); name.setTextColor(FG); name.setTextSize(28);
            name.setGravity(Gravity.CENTER); name.setPadding(0, dp(16), 0, dp(4));
            TextView tag = new TextView(this); tag.setText("Browse the web. Download files."); tag.setTextColor(MUTED); tag.setTextSize(16);
            tag.setGravity(Gravity.CENTER);
            splash.addView(name); splash.addView(tag);
            splash.setClickable(true);
            frame.addView(splash, new android.widget.FrameLayout.LayoutParams(-1, -1));
            ui.postDelayed(() -> splash.animate().alpha(0f).setDuration(350).withEndAction(() -> {
                frame.removeView(splash); address.requestFocus();
            }).start(), 1600);
        }
        setContentView(frame);
        IntentFilter f = new IntentFilter(ACTION);
        if (Build.VERSION.SDK_INT >= 33) registerReceiver(receiver, f, Context.RECEIVER_NOT_EXPORTED); else registerReceiver(receiver, f);
        pendingInstall = b == null ? null : b.getString("pending_install");
        if (b == null) loadHome(); else web.restoreState(b);
        updateNav();
        address.requestFocus();
    }

    @Override protected void onSaveInstanceState(Bundle o) { super.onSaveInstanceState(o); web.saveState(o); if (pendingInstall != null) o.putString("pending_install", pendingInstall); }

    @Override protected void onResume() {
        super.onResume();
        // Back from the "install unknown apps" screen: carry on with the app the user asked to install.
        if (pendingInstall != null && canInstall()) { String p = pendingInstall; pendingInstall = null; install(new File(p)); }
    }

    @Override protected void onDestroy() { try { unregisterReceiver(receiver); } catch (Exception ignored) {} web.destroy(); super.onDestroy(); }

    @Override public void onBackPressed() { if (web.canGoBack()) web.goBack(); else super.onBackPressed(); }

    private void loadHome() { web.setBackgroundColor(Color.TRANSPARENT); web.loadDataWithBaseURL(null, HOME, "text/html", "utf-8", null); address.setText(""); }

    private void updateNav() { back.setAlpha(web.canGoBack() ? 1f : 0.4f); forward.setAlpha(web.canGoForward() ? 1f : 0.4f); }

    private void submit() {
        String u = Address.resolve(address.getText().toString());
        InputMethodManager im = (InputMethodManager) getSystemService(INPUT_METHOD_SERVICE);
        if (im != null) im.hideSoftInputFromWindow(address.getWindowToken(), 0);
        if (u == null) return;
        if (Address.isFileLink(u)) { startDownload(u, null, null); return; }
        web.loadUrl(u); web.requestFocus();
    }

    private void toast(String m) { Toast.makeText(this, m, Toast.LENGTH_LONG).show(); }

    private File dir() {
        File d = getExternalFilesDir("Downloads");
        if (d == null) d = new File(getFilesDir(), "Downloads");
        d.mkdirs();
        return d;
    }

    // ---------------------------------------------------------------- downloads

    private void startDownload(String url, String disposition, String mime) {
        if (downloading) { toast("A download is already running."); return; }
        if (!(url.startsWith("http://") || url.startsWith("https://"))) return;
        downloading = true; cancel = false;
        downloadStrip.setVisibility(View.VISIBLE); downloadBar.setProgress(0); downloadBar.setIndeterminate(true);
        downloadText.setText("Starting download\u2026");
        final String cookie = CookieManager.getInstance().getCookie(url);
        final String ua = web.getSettings().getUserAgentString();
        new Thread(() -> {
            File out = null;
            try {
                HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
                c.setInstanceFollowRedirects(true); c.setConnectTimeout(20000); c.setReadTimeout(30000);
                c.setRequestProperty("User-Agent", ua);
                if (cookie != null) c.setRequestProperty("Cookie", cookie);
                int code = c.getResponseCode();
                if (code / 100 != 2) throw new Exception("The site answered " + code);
                String name = Address.fileName(c.getURL().toString(), c.getHeaderField("Content-Disposition"), c.getContentType() != null ? c.getContentType().split(";")[0].trim() : mime);
                long total = c.getContentLengthLong();
                out = unique(new File(dir(), name));
                final String shown = out.getName();
                ui.post(() -> { downloadText.setText("Downloading " + shown); downloadBar.setIndeterminate(total <= 0); });
                long got = 0; long lastUi = 0;
                try (InputStream in = c.getInputStream(); OutputStream os = new FileOutputStream(out)) {
                    byte[] buf = new byte[65536]; int r;
                    while ((r = in.read(buf)) > 0) {
                        if (cancel) throw new Exception("Cancelled");
                        os.write(buf, 0, r); got += r;
                        long now = System.currentTimeMillis();
                        if (now - lastUi > 250) {
                            lastUi = now; final long g = got;
                            ui.post(() -> { if (total > 0) downloadBar.setProgress((int) (g * 100 / total)); downloadText.setText("Downloading " + shown + "  " + mb(g) + (total > 0 ? " / " + mb(total) : "")); });
                        }
                    }
                }
                final File done = out;
                ui.post(() -> { downloading = false; downloadStrip.setVisibility(View.GONE); finished(done); });
            } catch (Exception e) {
                if (out != null) out.delete();
                final String m = e.getMessage() == null ? "Download failed" : e.getMessage();
                ui.post(() -> { downloading = false; downloadStrip.setVisibility(View.GONE); toast("Download stopped: " + m); });
            }
        }).start();
    }

    private static String mb(long b) { return String.format(java.util.Locale.UK, "%.1f MB", b / 1048576.0); }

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
        } else toast("Saved " + f.getName() + " in Files.");
    }

    // ---------------------------------------------------------------- installing

    private boolean canInstall() { return Build.VERSION.SDK_INT < 26 || getPackageManager().canRequestPackageInstalls(); }

    private void install(File apk) {
        if (!canInstall()) {
            pendingInstall = apk.getAbsolutePath();
            new AlertDialog.Builder(this).setTitle("Allow installing apps")
                    .setMessage("Android needs your permission for BM Browser to install apps. Turn on \"Allow from this source\", then come back.")
                    .setPositiveButton("Open settings", (d, w) -> {
                        try { startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getPackageName()))); }
                        catch (Exception e) { toast("Open Android Settings and allow installs for BM Browser."); }
                    }).setNegativeButton("Cancel", (d, w) -> pendingInstall = null).show();
            return;
        }
        new Thread(() -> {
            try {
                PackageInstaller pi = getPackageManager().getPackageInstaller();
                int id = pi.createSession(new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL));
                try (PackageInstaller.Session s = pi.openSession(id)) {
                    try (InputStream in = new FileInputStream(apk); OutputStream out = s.openWrite("app", 0, apk.length())) {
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

    // ---------------------------------------------------------------- Files and About

    private void showFiles() {
        File[] all = dir().listFiles();
        if (all == null || all.length == 0) { toast("No downloaded files yet."); return; }
        List<File> list = new ArrayList<>(Arrays.asList(all));
        list.sort(Comparator.comparingLong(File::lastModified).reversed());
        String[] names = new String[list.size()];
        for (int i = 0; i < names.length; i++) names[i] = list.get(i).getName() + "   (" + mb(list.get(i).length()) + ")";
        new AlertDialog.Builder(this).setTitle("Downloaded files").setItems(names, (d, i) -> fileActions(list.get(i))).setNegativeButton("Close", null).show();
    }

    private void fileActions(File f) {
        AlertDialog.Builder b = new AlertDialog.Builder(this).setTitle(f.getName());
        if (Address.isApp(f.getName())) b.setPositiveButton("Install", (d, w) -> install(f));
        b.setNeutralButton("Delete", (d, w) -> { if (f.delete()) toast("Deleted."); showFiles(); });
        b.setNegativeButton("Close", null).show();
    }

    private void showMore() {
        new AlertDialog.Builder(this).setItems(new String[]{"Home", "About BM Browser", "Clear cookies and history"}, (d, i) -> {
            if (i == 0) loadHome();
            else if (i == 1) about();
            else { CookieManager.getInstance().removeAllCookies(null); web.clearHistory(); web.clearCache(true); toast("Cleared."); updateNav(); }
        }).show();
    }

    private void about() {
        new AlertDialog.Builder(this).setTitle("About BM Browser")
                .setMessage("BM Browser is a web browser from BM Support. It can download files from the links you open, and install app files (.apk) on this device when you press Install and confirm with Android's own installer.\n\n"
                        + "It has no adverts, no sign-in, no tracking and no built-in links. Your downloads stay on this device in Files until you delete them.\n\n"
                        + "Privacy policy: bmsupport.uk/privacy-policy")
                .setPositiveButton("OK", null).show();
    }
}
