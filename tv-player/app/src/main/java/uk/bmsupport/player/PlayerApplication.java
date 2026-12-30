package uk.bmsupport.player;

import android.app.Activity;
import android.app.AlertDialog;
import android.app.Application;
import android.content.Intent;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import java.util.ArrayList;
import java.util.List;

/** One inactivity timer across the app's menus, preview and built-in playback. */
public final class PlayerApplication extends Application implements Application.ActivityLifecycleCallbacks {
    private static PlayerApplication instance;
    private boolean revoking;
    /** Relinking ends the unlink, so a later unlink in the same session shows the unlinked screen again. */
    static void relinked() { PlayerApplication app = instance; if (app != null) app.ui.post(() -> app.revoking = false); }
    static void unlinked() {
        DeviceLock.revoke();
        PlayerApplication app = instance;
        if (app == null) return;
        pinPassed = false;
        app.ui.post(() -> {
            if (app.revoking) return; app.revoking = true;
            app.dismissPrompt(); app.annId = null; app.annMsg = null; app.majorItems = new org.json.JSONArray(); app.majorPics.evictAll();
            if (app.majorPage != null) { app.majorPage.dismiss(); app.majorPage = null; }
            for (Activity activity : new ArrayList<>(app.activities)) if (!(activity instanceof UnlinkedActivity)) activity.finish();
            PreviewHandoff.drop(); PreviewHandoff.dropBack(); VlcPreview.forward.drop(); VlcPreview.backward.drop();
            LiveDrawerData.set(new ArrayList<>(), new ArrayList<>()); LiveDrawerData.pendingPick = null;
            // A box that is asleep or in another app must not be woken: the next open shows the unlinked screen.
            if (onScreen()) app.startActivity(new Intent(app, UnlinkedActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK));
            app.annIo.execute(() -> { BoxVpn.revoke(app); DeviceLock.wipe(); });
        });
    }
    /** True once the customer has entered their PIN (or has none) since the app opened. */
    static volatile boolean pinPassed = false;

    private final Handler ui = new Handler(Looper.getMainLooper());
    private final List<Activity> activities = new ArrayList<>();
    private Activity foreground;
    private AlertDialog prompt;
    private Activity promptOwner;
    private final InactivityWatchdog inactivityExit = new InactivityWatchdog();
    private long lastInput = SystemClock.elapsedRealtime(), promptedAt = -1;
    private boolean exiting;
    /** Set once per close: whether BM Player was actually on the picture when it closed. */
    private volatile Boolean homeOnExit;
    private volatile boolean dreaming;
    private boolean inactivityStarted;
    // Admin announcement shown along the bottom of whichever screen is open, refreshed every 15s.
    private final java.util.concurrent.ExecutorService annIo = java.util.concurrent.Executors.newSingleThreadExecutor();
    private String annId, annMsg;
    private android.view.View banner;
    private int annTicks = (int) (Math.random() * 15);
    private int annEvery = 15;
    private boolean annBusy;
    private final long startedAt = SystemClock.elapsedRealtime();
    // Longer "major" announcements behind a top-right icon with an unread counter, refreshed every 60s.
    private org.json.JSONArray majorItems = new org.json.JSONArray();
    private int majorTicks = 45 + (int) (Math.random() * 15);
    private int majorEvery = 60;
    private boolean majorBusy;
    private android.widget.TextView majorIcon;
    private android.widget.FrameLayout majorBox;
    /** Width every header keeps free on its right for the 📣 icon. */
    static final int MAJOR_ICON_SLOT_DP = 64;
    static void interaction(Activity activity) {
        PlayerApplication app = (PlayerApplication) activity.getApplication();
        // The wake-up key is not Continue viewing and cannot erase time spent asleep.
        app.tick();
        if (app.promptedAt < 0 && !app.exiting) {
            app.lastInput = SystemClock.elapsedRealtime();
            InactivityAlarm.arm(app, InactivityPolicy.closeAt(app.lastInput));
        }
    }
    @Override public void onCreate() {
        super.onCreate(); registerActivityLifecycleCallbacks(this);
        instance = this; DeviceLock.init(this);
        PlayerTheme.refresh(getSharedPreferences("bmplayer", MODE_PRIVATE));
        try {
            android.app.ActivityManager.MemoryInfo mi = new android.app.ActivityManager.MemoryInfo();
            ((android.app.ActivityManager) getSystemService(ACTIVITY_SERVICE)).getMemoryInfo(mi);
            PictureMemory.deviceMemory(mi.totalMem);
        } catch (Throwable ignored) {}
        try {
            android.content.IntentFilter f = new android.content.IntentFilter(Intent.ACTION_DREAMING_STARTED);
            f.addAction(Intent.ACTION_DREAMING_STOPPED); f.addAction(Intent.ACTION_SCREEN_ON);
            registerReceiver(new android.content.BroadcastReceiver() {
                @Override public void onReceive(android.content.Context c, Intent i) { dreaming = Intent.ACTION_DREAMING_STARTED.equals(i.getAction()); }
            }, f);
        } catch (Throwable ignored) {}
        // Keep the last crash so the next open can send it to BM Support as a ticket.
        final Thread.UncaughtExceptionHandler prev = Thread.getDefaultUncaughtExceptionHandler();
        Thread.setDefaultUncaughtExceptionHandler((t, e) -> {
            try {
                java.io.StringWriter w = new java.io.StringWriter(); e.printStackTrace(new java.io.PrintWriter(w));
                String screen = foreground == null ? "?" : foreground.getClass().getSimpleName();
                getSharedPreferences("bmplayer", MODE_PRIVATE).edit().putString("last_crash", "App closed unexpectedly on " + screen + " (thread " + t.getName() + "): " + w).commit();
            } catch (Throwable ignored) {}
            if (prev != null) prev.uncaughtException(t, e);
        });
        ui.post(new Runnable() {
            @Override public void run() { if (!exiting) { tick(); if (++annTicks >= annEvery) { annTicks = 0; annEvery = (int) (Checkin.delay(15000) / 1000); fetchAnnouncement(); } if (++majorTicks >= majorEvery) { majorTicks = 0; majorEvery = (int) (Checkin.delay(60000) / 1000); fetchMajor(); } } ui.postDelayed(this, 1000); }
        });
    }
    private void tick() {
        if (DeviceLock.locked()) return;
        if (exiting) return;
        long now = SystemClock.elapsedRealtime();
        // The deadline belongs to the app, not a dialog/activity that Fire OS can destroy.
        if (InactivityPolicy.overdue(lastInput, now)
                || (promptedAt >= 0 && InactivityPolicy.exit(promptedAt, now))) { exitToHome(); return; }
        if (prompt != null) {
            prompt.setMessage("No activity for 3 hours. Continue viewing?\n\nThe app will close in "
                    + Math.max(0, (InactivityPolicy.RESPONSE_MS - (now - promptedAt) + 999) / 1000) + " seconds.");
            return;
        }
        if (!InactivityPolicy.prompt(lastInput, now)) return;
        Activity a = foreground;
        boolean visible = a != null && !(a instanceof IntroActivity) && !a.isFinishing() && !a.isDestroyed();
        // A screensaver or locked phone pauses every screen, so nobody can answer: count down anyway.
        if (!visible && (promptedAt >= 0 || activities.isEmpty() || (activities.size() == 1 && activities.get(0) instanceof IntroActivity))) return;
        if (promptedAt < 0) {
            promptedAt = InactivityPolicy.promptAt(lastInput);
            inactivityExit.arm(Math.max(0, promptedAt + InactivityPolicy.RESPONSE_MS - now),
                    () -> ui.post(this::exitToHome),
                    this::hardStop);
        }
        if (!visible) return;
        promptOwner = a;
        prompt = new ThemeDialog.Builder(a).setTitle("Still watching?")
                .setMessage("Continue viewing?")
                .setPositiveButton("Continue viewing", (d, w) -> {
                    long answeredAt = SystemClock.elapsedRealtime();
                    if (exiting || InactivityPolicy.exit(promptedAt, answeredAt)) { exitToHome(); return; }
                    inactivityExit.cancel(); prompt = null; promptOwner = null; promptedAt = -1; lastInput = answeredAt;
                    InactivityAlarm.arm(this, InactivityPolicy.closeAt(lastInput));
                })
                .setNegativeButton("Close app", (d, w) -> exitToHome())
                .setCancelable(false).create();
        prompt.setOnShowListener(d -> { if (prompt != null) prompt.getButton(AlertDialog.BUTTON_POSITIVE).requestFocus(); });
        prompt.show();
    }
    /** Brings the app's home screen forward (closing any playback above it) and opens the title sent from the website. */
    private void openWatch(org.json.JSONObject w) {
        if (DeviceLock.locked()) return;
        String kind = w.optString("kind");
        if (!"film".equals(kind) && !"series".equals(kind)) return;
        android.content.Intent i = new android.content.Intent(this, MainActivity.class)
                .addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK | android.content.Intent.FLAG_ACTIVITY_CLEAR_TOP | android.content.Intent.FLAG_ACTIVITY_SINGLE_TOP)
                .putExtra("watch_kind", kind).putExtra("watch_id", w.isNull("id") ? null : w.optString("id")).putExtra("watch_title", w.optString("title"));
        startActivity(i);
    }
    private void fetchAnnouncement() {
        if (DeviceLock.locked()) return;
        if (annBusy) return;
        final String token = getSharedPreferences("bmplayer", MODE_PRIVATE).getString("token", "");
        if (token.isEmpty()) return;
        annBusy = true;
        annIo.execute(() -> {
            String id = annId, msg = annMsg; boolean ok = false;
            try {
                org.json.JSONObject r = new org.json.JSONObject(Net.postJson(Net.SITE + "/api/public/player",
                        new org.json.JSONObject().put("action", "announcement").put("device_token", token).toString()));
                org.json.JSONObject w = r.optJSONObject("watch");
                if (w != null) { final org.json.JSONObject fw = w; ui.post(() -> openWatch(fw)); }
                if (r.optBoolean("stop_stream", false)) ui.post(StreamClaim::taken);
                org.json.JSONObject a = r.optJSONObject("announcement");
                // Only apps already open when it was sent show it; anyone opening later never sees it.
                if (a != null && SystemClock.elapsedRealtime() - a.optLong("age_ms", 0) < startedAt) a = null;
                id = a == null ? null : a.optString("id", null); msg = a == null ? null : a.optString("message", "");
                ok = true;
            } catch (Throwable ignored) {}
            final boolean got = ok; final String fid = id, fmsg = msg;
            ui.post(() -> { annBusy = false; if (got && !DeviceLock.locked()) { annId = fid; annMsg = fmsg; showAnnouncement(); } });
        });
    }
    /** Called right after the account number unlocks the app, so members see the icon straight away. */
    void refreshMajor() { fetchMajor(); showMajorIcon(); }
    private void fetchMajor() {
        if (majorBusy) return;
        // Major announcements are for signed-in viewers only: a logged-out app keeps no list and shows no icon.
        if (!MainActivity.isUnlocked() || SecureLogin.field(getSharedPreferences("bmplayer", MODE_PRIVATE), "user").isEmpty()) {
            if (majorItems.length() > 0) { majorItems = new org.json.JSONArray(); showMajorIcon(); }
            return;
        }
        final String token = getSharedPreferences("bmplayer", MODE_PRIVATE).getString("token", "");
        if (token.isEmpty()) return;
        majorBusy = true;
        annIo.execute(() -> {
            org.json.JSONArray items = null;
            try {
                org.json.JSONObject r = new org.json.JSONObject(Net.postJson(Net.SITE + "/api/public/player",
                        new org.json.JSONObject().put("action", "major_announcements").put("device_token", token).toString()));
                items = r.optJSONArray("items");
            } catch (Throwable ignored) {}
            final org.json.JSONArray got = items;
            ui.post(() -> { majorBusy = false; if (got != null && !DeviceLock.locked()) majorItems = got; showMajorIcon(); });
        });
    }
    private java.util.Set<String> majorSeen() {
        return new java.util.HashSet<>(getSharedPreferences("bmplayer", MODE_PRIVATE).getStringSet("major_seen", new java.util.HashSet<>()));
    }
    private int majorUnread() {
        java.util.Set<String> seen = majorSeen(); int n = 0;
        for (int i = 0; i < majorItems.length(); i++) if (!seen.contains(majorItems.optJSONObject(i).optString("id"))) n++;
        return n;
    }
    /** Top-right announcement icon on the app's own screens (never over full-screen video). */
    void refreshMajorIcon() { showMajorIcon(); showAnnouncement(); }
    private void showMajorIcon() {
        Activity a = foreground;
        boolean want = !DeviceLock.locked() && a instanceof MainActivity && ((MainActivity) a).showsAnnouncementIcon() && !a.isFinishing() && MainActivity.isUnlocked()
                && !SecureLogin.field(getSharedPreferences("bmplayer", MODE_PRIVATE), "user").isEmpty();
        if (majorIcon != null && (!want || majorIcon.getContext() != a)) {
            if (majorBox != null && majorBox.getParent() instanceof android.view.ViewGroup) ((android.view.ViewGroup) majorBox.getParent()).removeView(majorBox);
            majorIcon = null; majorBox = null;
        }
        if (!want) return;
        int n = majorUnread();
        if (majorIcon == null) {
            float d = a.getResources().getDisplayMetrics().density;
            // Round 44dp button in the app's card/accent colours with a small red count bubble;
            // every header leaves MAJOR_ICON_SLOT_DP free on the right so it never covers a button.
            android.widget.FrameLayout box = new android.widget.FrameLayout(a);
            android.widget.TextView b = new android.widget.TextView(a);
            b.setText("📣"); b.setTextSize(18); b.setGravity(android.view.Gravity.CENTER);
            b.setContentDescription("Announcements");
            android.graphics.drawable.GradientDrawable bg = new android.graphics.drawable.GradientDrawable();
            bg.setShape(android.graphics.drawable.GradientDrawable.OVAL); bg.setColor(ThemePalette.colour(0xFF16213A));
            android.graphics.drawable.GradientDrawable fb = new android.graphics.drawable.GradientDrawable();
            fb.setShape(android.graphics.drawable.GradientDrawable.OVAL); fb.setColor(ThemePalette.colour(0xFF16213A)); fb.setStroke((int) (3 * d), ThemePalette.colour(0xFFE11D48));
            android.graphics.drawable.StateListDrawable sl = new android.graphics.drawable.StateListDrawable();
            sl.addState(new int[]{android.R.attr.state_focused}, fb); sl.addState(new int[]{}, bg);
            b.setBackground(sl);
            b.setFocusable(true); b.setClickable(true);
            b.setOnClickListener(v -> openMajorList());
            int size = (int) (44 * d);
            box.addView(b, new android.widget.FrameLayout.LayoutParams(size, size, android.view.Gravity.BOTTOM | android.view.Gravity.START));
            android.widget.TextView badge = new android.widget.TextView(a);
            badge.setTextColor(0xFFFFFFFF); badge.setTextSize(11); badge.setGravity(android.view.Gravity.CENTER);
            badge.setTypeface(android.graphics.Typeface.DEFAULT_BOLD);
            android.graphics.drawable.GradientDrawable rb = new android.graphics.drawable.GradientDrawable();
            rb.setShape(android.graphics.drawable.GradientDrawable.OVAL); rb.setColor(ThemePalette.colour(0xFFE11D48));
            badge.setBackground(rb);
            int bs = (int) (20 * d);
            box.addView(badge, new android.widget.FrameLayout.LayoutParams(bs, bs, android.view.Gravity.TOP | android.view.Gravity.END));
            box.setElevation(20 * d);
            box.setTag(badge);
            final android.widget.FrameLayout.LayoutParams lp = new android.widget.FrameLayout.LayoutParams(
                    (int) (52 * d), (int) (52 * d), android.view.Gravity.TOP | android.view.Gravity.END);
            final int m = (int) (10 * d);
            android.view.WindowInsets in = a.getWindow().getDecorView().getRootWindowInsets();
            // Top 18dp puts the 44dp button's centre at 48dp: the middle of the 48dp header pills under the 24dp screen padding.
            lp.setMargins(0, (int) (18 * d) + (in == null ? 0 : in.getSystemWindowInsetTop()), m + (in == null ? 0 : in.getSystemWindowInsetRight()), 0);
            ((android.view.ViewGroup) a.getWindow().getDecorView()).addView(box, lp);
            majorIcon = b;
            majorBox = box;
        }
        android.widget.TextView badge = (android.widget.TextView) majorBox.getTag();
        badge.setText(n > 9 ? "9+" : String.valueOf(n));
        badge.setVisibility(n > 0 ? android.view.View.VISIBLE : android.view.View.GONE);
    }
    private android.app.Dialog majorPage;
    /** Full-screen "News & Announcements" page: picture cards with the title underneath; a card opens the full text. */
    private void openMajorList() {
        final Activity a = foreground;
        if (a == null) return;
        if (majorPage != null && majorPage.isShowing()) majorPage.dismiss();
        float d = a.getResources().getDisplayMetrics().density;
        android.widget.LinearLayout page = new android.widget.LinearLayout(a);
        page.setOrientation(android.widget.LinearLayout.VERTICAL);
        page.setBackgroundColor(0xF20B0F1A);
        page.setPadding((int) (28 * d), (int) (24 * d), (int) (28 * d), (int) (16 * d));
        android.widget.LinearLayout head = new android.widget.LinearLayout(a);
        head.setGravity(android.view.Gravity.CENTER_VERTICAL);
        android.widget.TextView h = new android.widget.TextView(a);
        h.setText("News & Announcements"); h.setTextColor(0xFFFFFFFF); h.setTextSize(26); h.setTypeface(android.graphics.Typeface.DEFAULT_BOLD);
        head.addView(h, new android.widget.LinearLayout.LayoutParams(0, -2, 1));
        android.widget.Button close = new android.widget.Button(a);
        close.setText("Close"); close.setFocusable(true);
        head.addView(close);
        page.addView(head);
        android.widget.ScrollView sv = new android.widget.ScrollView(a);
        android.widget.LinearLayout grid = new android.widget.LinearLayout(a);
        grid.setOrientation(android.widget.LinearLayout.VERTICAL);
        sv.addView(grid);
        page.addView(sv, new android.widget.LinearLayout.LayoutParams(-1, 0, 1));
        if (majorItems.length() == 0) {
            android.widget.TextView t = new android.widget.TextView(a);
            t.setText("There are no announcements right now."); t.setTextColor(0xFFDDDDDD); t.setTextSize(18);
            t.setPadding(0, (int) (24 * d), 0, 0);
            grid.addView(t);
        }
        int widthDp = (int) (a.getResources().getDisplayMetrics().widthPixels / d);
        int cols = widthDp >= 900 ? 3 : widthDp >= 560 ? 2 : 1;
        java.util.Set<String> seen = majorSeen();
        android.widget.LinearLayout row = null;
        android.view.View first = null;
        for (int i = 0; i < majorItems.length(); i++) {
            final int idx = i;
            org.json.JSONObject o = majorItems.optJSONObject(i);
            if (i % cols == 0) {
                row = new android.widget.LinearLayout(a);
                row.setPadding(0, (int) (18 * d), 0, 0);
                grid.addView(row);
            }
            android.widget.LinearLayout card = new android.widget.LinearLayout(a);
            card.setOrientation(android.widget.LinearLayout.VERTICAL);
            card.setPadding((int) (4 * d), (int) (4 * d), (int) (4 * d), (int) (4 * d));
            android.graphics.drawable.GradientDrawable fb = new android.graphics.drawable.GradientDrawable();
            fb.setCornerRadius(10 * d); fb.setStroke((int) (3 * d), ThemePalette.colour(0xFFE11D48)); fb.setColor(0x22FFFFFF);
            android.graphics.drawable.StateListDrawable sl = new android.graphics.drawable.StateListDrawable();
            sl.addState(new int[]{android.R.attr.state_focused}, fb); sl.addState(new int[]{}, new android.graphics.drawable.ColorDrawable(0));
            card.setBackground(sl);
            card.setFocusable(true); card.setClickable(true);
            card.setOnClickListener(v -> openMajor(idx));
            final android.widget.ImageView img = new android.widget.ImageView(a);
            img.setScaleType(android.widget.ImageView.ScaleType.CENTER_CROP);
            img.setBackgroundColor(ThemePalette.colour(0xFF16213A));
            android.widget.FrameLayout pic = new android.widget.FrameLayout(a) {
                @Override protected void onMeasure(int w, int hh) { int pw = MeasureSpec.getSize(w); super.onMeasure(w, MeasureSpec.makeMeasureSpec(pw * 9 / 16, MeasureSpec.EXACTLY)); }
            };
            pic.addView(img, new android.widget.FrameLayout.LayoutParams(-1, -1));
            String url = o.optString("image_url", "");
            if (o.isNull("image_url") || url.isEmpty()) {
                android.widget.TextView ph = new android.widget.TextView(a);
                ph.setText("📣"); ph.setTextSize(40); ph.setGravity(android.view.Gravity.CENTER);
                pic.addView(ph, new android.widget.FrameLayout.LayoutParams(-1, -1));
            } else loadMajorPicture(url, img);
            card.addView(pic, new android.widget.LinearLayout.LayoutParams(-1, -2));
            android.widget.TextView t = new android.widget.TextView(a);
            t.setText((seen.contains(o.optString("id")) ? "" : "● ") + o.optString("title"));
            t.setTextColor(0xFFFFFFFF); t.setTextSize(19); t.setTypeface(android.graphics.Typeface.DEFAULT_BOLD);
            t.setGravity(android.view.Gravity.CENTER); t.setSingleLine(true); t.setEllipsize(android.text.TextUtils.TruncateAt.END);
            t.setPadding(0, (int) (8 * d), 0, (int) (4 * d));
            card.addView(t);
            android.widget.LinearLayout.LayoutParams lp = new android.widget.LinearLayout.LayoutParams(0, -2, 1);
            lp.setMargins((int) (8 * d), 0, (int) (8 * d), 0);
            row.addView(card, lp);
            if (first == null) first = card;
        }
        if (row != null) for (int k = majorItems.length() % cols; k > 0 && k < cols; k++) row.addView(new android.view.View(a), new android.widget.LinearLayout.LayoutParams(0, 1, 1));
        android.app.Dialog dlg = new android.app.Dialog(a, android.R.style.Theme_Black_NoTitleBar_Fullscreen);
        dlg.setContentView(page);
        close.setOnClickListener(v -> dlg.dismiss());
        majorPage = dlg;
        dlg.show();
        if (first != null) first.requestFocus();
    }
    // Bounded, and emptied with the other picture caches when memory runs low (it used to grow without limit).
    private final android.util.LruCache<String, android.graphics.Bitmap> majorPics = PictureMemory.track(new android.util.LruCache<String, android.graphics.Bitmap>(PictureMemory.budget(8 * 1024 * 1024)) {
        @Override protected int sizeOf(String k, android.graphics.Bitmap b) { return b.getByteCount(); }
    });
    /** Android's low-memory warnings: give pictures back before the system closes the app mid-programme. */
    /** Remembers Android's last warning while BM Player was running, so a later closure report can say how short the box was. */
    private void noteMemoryWarning(int level) {
        try {
            android.app.ActivityManager.MemoryInfo mi = new android.app.ActivityManager.MemoryInfo();
            ((android.app.ActivityManager) getSystemService(ACTIVITY_SERVICE)).getMemoryInfo(mi);
            getSharedPreferences("bmplayer", MODE_PRIVATE).edit().putInt("mem_warn_level", level).putLong("mem_warn_free", mi.availMem)
                    .putLong("mem_warn_at", System.currentTimeMillis()).apply();
        } catch (Throwable ignored) {}
        noteMemorySplit("memory warning");
    }
    /** Saves how BM Player's own memory is split (app data, video and sound, pictures) for a later closure report. */
    private void noteMemorySplit(String when) {
        new Thread(() -> {
            try {
                android.os.Debug.MemoryInfo mi = new android.os.Debug.MemoryInfo();
                android.os.Debug.getMemoryInfo(mi);
                getSharedPreferences("bmplayer", MODE_PRIVATE).edit()
                        .putLong("mem_split_app", Long.parseLong(mi.getMemoryStat("summary.java-heap")))
                        .putLong("mem_split_video", Long.parseLong(mi.getMemoryStat("summary.native-heap")))
                        .putLong("mem_split_pictures", Long.parseLong(mi.getMemoryStat("summary.graphics")))
                        .putLong("mem_split_at", System.currentTimeMillis()).putString("mem_split_when", when).apply();
            } catch (Throwable ignored) {}
        }).start();
    }
    private final Runnable playingSplit = new Runnable() {
        @Override public void run() {
            if (!(foreground instanceof PlayerActivity || foreground instanceof BackupPlayerActivity)) return;
            noteMemorySplit("while playing"); ui.postDelayed(this, 120000);
        }
    };
    @Override public void onTrimMemory(int level) { super.onTrimMemory(level); if (level > 0 && level < PictureMemory.UI_HIDDEN) noteMemoryWarning(level); PictureMemory.trim(level); if (PictureMemory.dropLists(level)) MainActivity.releaseLists(); }
    @Override public void onLowMemory() { super.onLowMemory(); PictureMemory.release(0); MainActivity.releaseLists(); }
    private void loadMajorPicture(String url, android.widget.ImageView into) {
        String key = url.contains("?") ? url.substring(0, url.indexOf('?')) : url;
        android.graphics.Bitmap have = majorPics.get(key);
        if (have != null) { into.setImageBitmap(have); return; }
        if (!url.startsWith("https://")) return;
        annIo.execute(() -> {
            try {
                java.net.HttpURLConnection c = (java.net.HttpURLConnection) new java.net.URL(url).openConnection();
                c.setConnectTimeout(8000); c.setReadTimeout(10000);
                android.graphics.BitmapFactory.Options op = new android.graphics.BitmapFactory.Options();
                op.inSampleSize = 2;
                final android.graphics.Bitmap bm;
                try (java.io.InputStream in = c.getInputStream()) { bm = android.graphics.BitmapFactory.decodeStream(in, null, op); }
                if (bm != null) ui.post(() -> { majorPics.put(key, bm); into.setImageBitmap(bm); });
            } catch (Throwable ignored) {}
        });
    }
    private void openMajor(int i) {
        final Activity a = foreground;
        org.json.JSONObject o = majorItems.optJSONObject(i);
        if (a == null || o == null) return;
        java.util.Set<String> seen = majorSeen(); seen.add(o.optString("id"));
        getSharedPreferences("bmplayer", MODE_PRIVATE).edit().putStringSet("major_seen", seen).apply();
        showMajorIcon();
        android.widget.ScrollView sv = new android.widget.ScrollView(a);
        android.widget.TextView t = new android.widget.TextView(a);
        float d = a.getResources().getDisplayMetrics().density;
        t.setPadding((int) (24 * d), (int) (12 * d), (int) (24 * d), (int) (12 * d));
        t.setTextSize(17); t.setText(o.optString("body")); t.setFocusable(true);
        android.widget.LinearLayout col = new android.widget.LinearLayout(a);
        col.setOrientation(android.widget.LinearLayout.VERTICAL);
        String url = o.optString("image_url", "");
        if (!o.isNull("image_url") && !url.isEmpty()) {
            android.widget.ImageView img = new android.widget.ImageView(a);
            img.setAdjustViewBounds(true);
            img.setPadding((int) (24 * d), (int) (8 * d), (int) (24 * d), 0);
            loadMajorPicture(url, img);
            col.addView(img, new android.widget.LinearLayout.LayoutParams(-1, -2));
        }
        col.addView(t);
        sv.addView(col);
        new ThemeDialog.Builder(a).setTitle(o.optString("title")).setView(sv)
                .setPositiveButton("Close", (dd, w) -> { if (majorPage != null && majorPage.isShowing()) openMajorList(); })
                .show();
    }
    private void showAnnouncement() {
        Activity a = foreground;
        String closed = getSharedPreferences("bmplayer", MODE_PRIVATE).getString("ann_closed", "");
        boolean want = !DeviceLock.locked() && annId != null && !annId.equals(closed) && a != null && !a.isFinishing()
                && (!(a instanceof MainActivity) || ((MainActivity) a).signedInScreen())
                && PlayerApplication.pinPassed && MainActivity.isUnlocked();
        if (banner != null && (!want || banner.getContext() != a || !banner.getTag().equals(annId + annMsg))) {
            if (banner.getParent() instanceof android.view.ViewGroup) ((android.view.ViewGroup) banner.getParent()).removeView(banner);
            banner = null;
        }
        if (!want || banner != null) return;
        float d = a.getResources().getDisplayMetrics().density;
        android.widget.LinearLayout bar = new android.widget.LinearLayout(a);
        bar.setOrientation(android.widget.LinearLayout.HORIZONTAL);
        bar.setGravity(android.view.Gravity.CENTER_VERTICAL);
        bar.setPadding((int) (20 * d), (int) (10 * d), (int) (10 * d), (int) (10 * d));
        android.graphics.drawable.GradientDrawable bg = new android.graphics.drawable.GradientDrawable();
        bg.setColor(0xF0151A24); bg.setStroke((int) (2 * d), 0xFFE50914); bg.setCornerRadius(12 * d);
        bar.setBackground(bg); bar.setElevation(24 * d);
        android.widget.TextView t = new android.widget.TextView(a);
        t.setText("📢  " + annMsg); t.setTextColor(0xFFFFFFFF); t.setTextSize(17); t.setMaxLines(3);
        bar.addView(t, new android.widget.LinearLayout.LayoutParams(0, android.view.ViewGroup.LayoutParams.WRAP_CONTENT, 1));
        android.widget.Button x = new android.widget.Button(a);
        x.setText("✕"); x.setTextSize(18); x.setContentDescription("Close announcement");
        x.setFocusable(true);
        final String id = annId;
        Runnable close = () -> { getSharedPreferences("bmplayer", MODE_PRIVATE).edit().putString("ann_closed", id).apply(); annId = null; showAnnouncement(); };
        x.setOnClickListener(v -> close.run());
        // Remotes: OK or Back on the cross closes it.
        x.setOnKeyListener((v, code, e) -> {
            if (e.getAction() != android.view.KeyEvent.ACTION_UP) return code == android.view.KeyEvent.KEYCODE_BACK;
            if (code == android.view.KeyEvent.KEYCODE_BACK || code == android.view.KeyEvent.KEYCODE_DPAD_CENTER || code == android.view.KeyEvent.KEYCODE_ENTER) { close.run(); return true; }
            return false;
        });
        x.setFocusableInTouchMode(false);
        bar.addView(x, new android.widget.LinearLayout.LayoutParams((int) (56 * d), (int) (48 * d)));
        // Tapping anywhere on the bar closes it too, so a phone never needs to hit the small cross.
        bar.setClickable(true); bar.setOnClickListener(v -> close.run());
        final android.widget.FrameLayout.LayoutParams lp = new android.widget.FrameLayout.LayoutParams(
                android.view.ViewGroup.LayoutParams.MATCH_PARENT, android.view.ViewGroup.LayoutParams.WRAP_CONTENT, android.view.Gravity.BOTTOM);
        final int side = (int) (24 * d), bottom = (int) (16 * d);
        lp.setMargins(side, 0, side, bottom);
        // The decor reaches under the phone's navigation bar (on the right when sideways), so keep the bar clear of it.
        bar.setOnApplyWindowInsetsListener((v, in) -> {
            lp.setMargins(side + in.getSystemWindowInsetLeft(), 0, side + in.getSystemWindowInsetRight(), bottom + in.getSystemWindowInsetBottom());
            v.setLayoutParams(lp);
            return in;
        });
        android.view.WindowInsets now = a.getWindow().getDecorView().getRootWindowInsets();
        if (now != null) lp.setMargins(side + now.getSystemWindowInsetLeft(), 0, side + now.getSystemWindowInsetRight(), bottom + now.getSystemWindowInsetBottom());
        bar.setTag(annId + annMsg);
        // The window's decor survives setContentView, so the bar stays put while screens change underneath.
        ((android.view.ViewGroup) a.getWindow().getDecorView()).addView(bar, lp);
        banner = bar;
        // TV remotes can't always reach a bar added over the screen, so put focus on the cross straight away.
        if (!a.getPackageManager().hasSystemFeature("android.hardware.touchscreen")) x.post(x::requestFocus);
    }
    /** Back closes an open announcement first, wherever focus is, before the screen's own Back runs. */
    static boolean closeAnnouncementOnBack(Activity activity, android.view.KeyEvent e) {
        if (e.getKeyCode() != android.view.KeyEvent.KEYCODE_BACK) return false;
        PlayerApplication app = (PlayerApplication) activity.getApplication();
        if (app.banner == null || app.banner.getContext() != activity || app.annId == null) return false;
        if (e.getAction() == android.view.KeyEvent.ACTION_UP) {
            app.getSharedPreferences("bmplayer", MODE_PRIVATE).edit().putString("ann_closed", app.annId).apply();
            app.annId = null; app.showAnnouncement();
        }
        return true;
    }
    /** Exit BM Player, Close app and the Still watching? countdown all close the app the same, complete way. */
    static void closeApp(Activity activity) { ((PlayerApplication) activity.getApplication()).exitToHome(); }
    /**
     * Backup stop, run off the main thread so frozen video can't hold it up. The task is removed before the
     * process ends: if a still-visible app is simply killed, Android (and Fire OS) relaunches its top screen.
     */
    void hardStop() {
        try {
            android.app.ActivityManager am = (android.app.ActivityManager) getSystemService(ACTIVITY_SERVICE);
            if (am != null) for (android.app.ActivityManager.AppTask t : am.getAppTasks()) { try { t.finishAndRemoveTask(); } catch (Throwable ignored) {} }
        } catch (Throwable ignored) {}
        if (mayOpenHome()) try { startActivity(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); }
        catch (Throwable ignored) {}
        try { Thread.sleep(300); } catch (InterruptedException ignored) {}
        // Our own full close ends in a kill signal; note it so the next start doesn't report it as a crash.
        getSharedPreferences("bmplayer", MODE_PRIVATE).edit().putLong("self_close_at", System.currentTimeMillis()).commit();
        android.os.Process.killProcess(android.os.Process.myPid());
    }
    /**
     * Opening the home screen wakes a sleeping box, and its HDMI then takes the TV over from whatever
     * else is being watched. Only a BM Player that is on the picture may open it; a box that is asleep,
     * on its screensaver or in another app closes silently.
     */
    private boolean mayOpenHome() {
        Boolean decided = homeOnExit;
        if (decided != null) return decided;
        boolean awake = true;
        try { android.os.PowerManager pm = (android.os.PowerManager) getSystemService(POWER_SERVICE); awake = pm == null || pm.isInteractive(); }
        catch (Throwable ignored) {}
        boolean on = InactivityPolicy.showHome(foreground != null, awake, dreaming);
        homeOnExit = on;
        return on;
    }
    void exitToHome() {
        if (exiting) return;
        exiting = true;
        boolean home = mayOpenHome();
        InactivityAlarm.cancel(this);
        // Arm before touching activities: native video cleanup can block the main thread.
        inactivityExit.cancel();
        inactivityExit.arm(0, () -> {}, this::hardStop);
        pinPassed = false;
        promptedAt = -1;
        dismissPrompt();
        for (Activity activity : new ArrayList<>(activities)) activity.finishAndRemoveTask();
        getSharedPreferences("bmplayer", MODE_PRIVATE).edit().putLong("np_since", 0).apply();
        if (home) try { startActivity(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); }
        catch (Exception ignored) {}
    }
    @Override public void onActivityCreated(Activity a, Bundle b) {
        if (exiting) { a.finishAndRemoveTask(); return; }
        if (!inactivityStarted) {
            inactivityStarted = true;
            InactivityAlarm.arm(this, InactivityPolicy.closeAt(lastInput));
        }
        activities.add(a);
        if (DeviceLock.locked() && !(a instanceof UnlinkedActivity)) { a.finish(); return; }
        if (!(a instanceof IntroActivity)) FrameRateMatch.prefer50(a);
        // Full-screen playback needs the memory more than the pictures of the lists behind it.
        if (a instanceof PlayerActivity || a instanceof BackupPlayerActivity || a instanceof PlayerStageActivity || a instanceof BackupStageActivity) {
            PictureMemory.release(PictureMemory.PLAYER_OPEN_KEEP);
            // Measured two minutes into playback and every two minutes after, so a closure report can say where the memory went.
            ui.removeCallbacks(playingSplit); ui.postDelayed(playingSplit, 120000);
        }
    }
    @Override public void onActivityResumed(Activity a) {
        foreground = a;
        ThemeDialog.widgets(a.getWindow().getDecorView());
        if (DeviceLock.locked()) {
            if (!(a instanceof UnlinkedActivity)) { a.startActivity(new Intent(a, UnlinkedActivity.class).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP)); a.finish(); }
            showAnnouncement(); showMajorIcon(); return;
        }
        tick();
        if (exiting) return;
        showAnnouncement(); showMajorIcon();
    }
    /** True while the Still watching? question is pending: screens must stay where they are until it is answered. */
    static boolean inactivityPromptPending() {
        PlayerApplication app = instance;
        return app != null && !app.exiting && (app.promptedAt >= 0 || app.prompt != null);
    }
    @Override public void onActivityPaused(Activity a) { if (foreground == a) foreground = null; }
    /** Android may already have removed a finishing activity's dialog window. */
    private void dismissPrompt() {
        AlertDialog old = prompt;
        prompt = null;
        promptOwner = null;
        if (old == null) return;
        try { old.dismiss(); }
        catch (IllegalArgumentException ignored) { /* Window already detached; still finish exit/cleanup. */ }
    }
    @Override public void onActivityDestroyed(Activity a) {
        activities.remove(a);
        if (DeviceLock.locked()) annIo.execute(DeviceLock::wipe);
        if (banner != null && banner.getContext() == a) banner = null;
        if (foreground == a) foreground = null;
        if (prompt != null && promptOwner == a) dismissPrompt();
    }
    private static int startedCount;
    /** True while any BM Player screen is on the display (not just alive in the background). */
    static boolean onScreen() { return startedCount > 0; }
    // Defer one UI turn so moving between our own activities never counts as leaving the app.
    // Backgrounding is not exiting: the linked-device check stays passed until the app really closes (process ends / exit).
    private final Runnable lockBackground = () -> { };
    @Override public void onActivityStarted(Activity a) {
        ui.removeCallbacks(lockBackground);
        startedCount++;
    }
    @Override public void onActivityStopped(Activity a) { if (startedCount > 0 && --startedCount == 0) ui.post(lockBackground); }
    @Override public void onActivitySaveInstanceState(Activity a, Bundle b) {}
}