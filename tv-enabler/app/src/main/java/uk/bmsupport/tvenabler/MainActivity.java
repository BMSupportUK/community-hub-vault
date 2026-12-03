package uk.bmsupport.tvenabler;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.content.res.ColorStateList;
import android.widget.ProgressBar;
import android.net.wifi.WifiManager;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.text.InputType;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.EditText;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class MainActivity extends Activity {
    private static boolean pinOkThisRun = false;
    private static final int BG = Color.parseColor("#121416"), FG = Color.parseColor("#F6F7F8"), MUTED = Color.parseColor("#AFB7BF"),
            SURFACE = Color.parseColor("#1D2125"), BORDER = Color.parseColor("#394149"),
            ACCENT = Color.parseColor("#ED4055"), OK = Color.parseColor("#62DFB3"), WARN = Color.parseColor("#F5C04A");
    private final Handler ui = new Handler(Looper.getMainLooper());
    private final ExecutorService io = Executors.newSingleThreadExecutor();
    private final SetupWizard wizard = new SetupWizard();
    private EditText address, tvCodeInput;
    private Button showAgain;
    private final java.security.SecureRandom random = new java.security.SecureRandom();
    private TextView confirmCode;
    private long confirmExpiresAt;
    private String refreshToken, refreshHost;
    private boolean refreshBusy;
    private boolean confirmationUsed;
    private boolean sharingReferenceExpired;
    // Install references and PINs are independent of screen-share expiry.
    private TextView installCodeView;
    private String installCodeText = "";
    private long installExpiresAt;
    private String installRefreshToken;
    private boolean installUsed;
    // After installing: 0 = not asked yet, 1 = needs staff help (show code), 2 = self install (logged).
    private int installChoice;
    /** Asked before installing: 1 = staff help (show code), 2 = self install (log automatically). */
    private int helpPlan;
    /** Staff-help ticket after installing: 0 none, 1 opened + screen share sent to staff, 2 opened (share not linked), 3 failed. */
    private int helpTicket;
    private String helpTicketError = "";
    private Button helpYes, helpNo;
    private final Runnable refreshTick = new Runnable() {
        public void run() {
            if (isFinishing() || isDestroyed()) return;
            if (!busy && !refreshBusy && hasWindowFocus()) {
                if (refreshToken != null && refreshToken.length() == 64 && refreshHost != null && System.currentTimeMillis() < confirmExpiresAt) {
                    final String token = refreshToken, host = refreshHost;
                    refreshBusy = true;
                    io.execute(() -> {
                        try {
                            boolean done = Enabler.refreshConnection(MainActivity.this, host, token, used -> ui.post(() -> {
                                if (!token.equals(refreshToken) || !used) return;
                                confirmationUsed = true;
                                getSharedPreferences("tv", MODE_PRIVATE).edit().putBoolean("confirmationUsed", true).apply();
                                render();
                            }));
                            if (done) ui.post(() -> say("✓ New TV connection sent. Press Connect on your ticket or order.", OK));
                        } catch (Enabler.ReferenceExpired e) {
                            ui.post(() -> {
                                if (!token.equals(refreshToken)) return;
                                confirmCode.setText(""); confirmExpiresAt = 0; refreshToken = null; confirmationUsed = false;
                                sharingReferenceExpired = true;
                                getSharedPreferences("tv", MODE_PRIVATE).edit().remove("confirmation").remove("confirmationExpiry")
                                    .remove("confirmationToken").remove("confirmationHost").remove("confirmationUsed").apply();
                                say("Sharing reference expired. Press New code before sharing again.", WARN);
                                render();
                            });
                        } catch (Exception e) { ui.post(() -> say(Enabler.friendly(e), WARN)); }
                        finally { ui.post(() -> refreshBusy = false); }
                    });
                } else if (installRefreshToken != null && installRefreshToken.length() == 64 && !installUsed && System.currentTimeMillis() < installExpiresAt) {
                    // The install reference only needs its usage check — renewals never apply to it.
                    final String token = installRefreshToken, host = address.getText().toString().trim();
                    if (SetupWizard.validHost(host)) {
                        refreshBusy = true;
                        io.execute(() -> {
                            try {
                                Enabler.refreshConnection(MainActivity.this, host, token, used -> ui.post(() -> {
                                    if (!token.equals(installRefreshToken) || !used) return;
                                    installUsed = true;
                                    getSharedPreferences("tv", MODE_PRIVATE).edit().putBoolean("confirmationInstallUsed", true).apply();
                                    say("✓ Install reference used on your ticket or order. New code is now available.", OK);
                                    render();
                                }));
                            } catch (Exception ignored) { /* install usage check is best-effort */ }
                            finally { ui.post(() -> refreshBusy = false); }
                        });
                    }
                }
            }
            ui.postDelayed(this, 4000);
        }
    };
    private final Runnable expiryTick = new Runnable() {
        public void run() { if (isFinishing() || isDestroyed()) return; if (wizard.step == SetupWizard.Step.DONE && confirmCode.length() > 0 && !busy) render(); ui.postDelayed(this, 1000); }
    };
    private Button turnOn, find, amazonBtn, androidBtn, next, reset, startAgain;
    private TextView status, deviceHelp, heading, description, stepLabel;
    private ProgressBar stepProgress;
    private LinearLayout devicePick;
    private String device;
    private Enabler.Checks checks;
    private boolean busy;
    private String apps;
    private volatile java.util.List<Enabler.AppResult> appsResults = new java.util.ArrayList<>();
    private Button appsNew, appsHave, appsBack, appsCode, appsSend;
    /** Answers loaded from a bmsupport.uk code: chosen app paths (null = ask here) and the website's help ticket. */
    private java.util.Set<String> handoffApps; private String handoffTicket; private String handoffPurpose = "install";
    private LinearLayout appsList;
    private LinearLayout welcomeBox, contentBox;
    private boolean welcomeDone;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        SharedPreferences prefs = getSharedPreferences("tv", MODE_PRIVATE);
        LinearLayout col = new LinearLayout(this);
        contentBox = col;
        col.setOrientation(LinearLayout.VERTICAL);
        col.setPadding(dp(24), dp(24), dp(24), dp(24));
        contentBox.setBackgroundColor(BG);
        contentBox.addView(text("BM SUPPORT", 12, OK, true));
        contentBox.addView(text("BM Support Installer", 28, FG, true));
        contentBox.addView(text("TV setup · " + BuildConfig.VERSION_NAME, 12, MUTED, false));
        stepLabel = text("", 12, OK, true); col.addView(stepLabel, lp(dp(20)));
        stepProgress = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        stepProgress.setMax(4); stepProgress.setProgressTintList(ColorStateList.valueOf(ACCENT));
        stepProgress.setProgressBackgroundTintList(ColorStateList.valueOf(BORDER));
        col.addView(stepProgress, new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, dp(6)));
        // Welcome on open: logo, message and Get started before the wizard.
        welcomeBox = new LinearLayout(this);
        welcomeBox.setOrientation(LinearLayout.VERTICAL);
        welcomeBox.setGravity(Gravity.CENTER_HORIZONTAL);
        welcomeBox.setPadding(dp(24), dp(28), dp(24), dp(24));
        welcomeBox.setBackgroundColor(BG);
        ImageView logo = new ImageView(this);
        logo.setImageResource(R.drawable.family_tv);
        logo.setContentDescription("A family watching TV together");
        logo.setAdjustViewBounds(true); logo.setScaleType(ImageView.ScaleType.FIT_CENTER);
        LinearLayout.LayoutParams logoLp = new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        logoLp.gravity = Gravity.CENTER_HORIZONTAL;
        welcomeBox.addView(logo, logoLp);
        TextView welcomeTitle = text("Welcome to BM Support Installer", 24, FG, true);
        welcomeTitle.setGravity(Gravity.CENTER);
        welcomeBox.addView(welcomeTitle, lp(dp(10)));
        TextView welcomeText = text("Log in with your PIN, then enter the website code from your bmsupport.uk order or support ticket. The app knows what to do next: install your apps or connect your TV for staff help. Keep this phone and your TV on the same Wi-Fi.", 16, MUTED, false);
        welcomeText.setGravity(Gravity.CENTER);
        welcomeBox.addView(welcomeText, lp(dp(4)));
        // PIN login: customers get a 24-hour PIN on their ticket/order at bmsupport.uk.
        final boolean loggedIn = pinOkThisRun; // PIN is asked every time the app is opened
        final EditText pinInput = new EditText(this);
        pinInput.setHint("6-digit BM Support Installer PIN");
        pinInput.setInputType(android.text.InputType.TYPE_CLASS_NUMBER | android.text.InputType.TYPE_NUMBER_VARIATION_PASSWORD);
        pinInput.setFilters(new android.text.InputFilter[]{ new android.text.InputFilter.LengthFilter(6) });
        pinInput.setTextColor(FG); pinInput.setHintTextColor(MUTED); pinInput.setGravity(Gravity.CENTER); pinInput.setTextSize(20); styleInput(pinInput);
        // Phone keyboard covers the box: hide the big picture while typing and scroll the PIN box into view.
        pinInput.setOnFocusChangeListener((v, has) -> {
            logo.setVisibility(has ? View.GONE : View.VISIBLE);
            if (has) v.postDelayed(() -> { android.graphics.Rect r = new android.graphics.Rect(); v.getDrawingRect(r); r.bottom += dp(120); v.requestRectangleOnScreen(r, false); }, 350);
        });
        pinInput.setOnClickListener(v -> { logo.setVisibility(View.GONE); v.postDelayed(() -> { android.graphics.Rect r = new android.graphics.Rect(); v.getDrawingRect(r); r.bottom += dp(120); v.requestRectangleOnScreen(r, false); }, 350); });
        final TextView pinMsg = text(loggedIn ? "You're logged in." : "Type your BM Support Installer PIN to continue. Find it on the Install Guides page at bmsupport.uk (or your ticket/order Remote setup tab). It changes every 24 hours.", 14, MUTED, false);
        pinMsg.setGravity(Gravity.CENTER);
        if (!loggedIn) { welcomeBox.addView(pinMsg, lp(dp(14))); welcomeBox.addView(pinInput, lp(dp(6))); }
        Button startBtn = button(loggedIn ? "Get started" : "Log in", ACCENT);
        startBtn.setOnClickListener(v -> {
            if (pinOkThisRun) { startFresh(); return; }
            final String pin = pinInput.getText().toString().trim();
            if (!pin.matches("\\d{6}")) { pinMsg.setText("Type the 6-digit PIN."); return; }
            startBtn.setEnabled(false); pinMsg.setText("Checking your PIN…");
            new Thread(() -> {
                String err = null; long exp = 0;
                try {
                    java.net.HttpURLConnection h = (java.net.HttpURLConnection) new java.net.URL("https://bmsupport.uk/api/public/enabler-login").openConnection();
                    h.setRequestMethod("POST"); h.setDoOutput(true); h.setConnectTimeout(15000); h.setReadTimeout(15000);
                    h.setRequestProperty("content-type", "application/json");
                    h.getOutputStream().write(("{\"pin\":\"" + pin + "\",\"app\":\"phone-1.33\"}").getBytes("UTF-8"));
                    int code = h.getResponseCode();
                    java.io.InputStream in = code < 400 ? h.getInputStream() : h.getErrorStream();
                    String body = in == null ? "{}" : new String(readAll(in), "UTF-8");
                    org.json.JSONObject j = new org.json.JSONObject(body);
                    if (code >= 400 || !j.has("token")) err = j.optString("error", "PIN not recognised.");
                    else { exp = j.getLong("expiresAtMs"); Enabler.loginToken = j.getString("token"); prefs.edit().putString("pinToken", j.getString("token")).putLong("pinExpires", exp).apply(); pinOkThisRun = true; }
                } catch (Exception e) { err = "Couldn't reach bmsupport.uk. Check your internet and try again."; }
                final String fe = err;
                runOnUiThread(() -> {
                    startBtn.setEnabled(true);
                    if (fe != null) { pinMsg.setText(fe); return; }
                    startFresh();
                });
            }).start();
        });
        LinearLayout.LayoutParams startLp = new LinearLayout.LayoutParams(dp(240), LinearLayout.LayoutParams.WRAP_CONTENT);
        startLp.gravity = Gravity.CENTER_HORIZONTAL; startLp.topMargin = dp(12);
        welcomeBox.addView(startBtn, startLp);
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(BG);
        root.addView(welcomeBox);
        root.addView(contentBox);
        heading = text("", 22, FG, true); col.addView(heading, lp(dp(20)));
        description = text("", 16, MUTED, false); col.addView(description, lp(dp(8)));
        devicePick = new LinearLayout(this);
        devicePick.setOrientation(LinearLayout.VERTICAL);
        amazonBtn = button("Amazon Fire TV / Stick", SURFACE);
        androidBtn = button("Android / Google TV", SURFACE);
        LinearLayout.LayoutParams halfL = lp(0);
        LinearLayout.LayoutParams halfR = lp(dp(10));
        devicePick.addView(amazonBtn, halfL); devicePick.addView(androidBtn, halfR);
        col.addView(devicePick, lp(dp(12)));
        deviceHelp = text("", 15, MUTED, false); col.addView(deviceHelp, lp(dp(8)));
        appsNew = button("Install our apps", SURFACE);
        appsHave = button("Screen-share support", SURFACE);
        appsBack = button("Back", SURFACE);
        appsCode = button("I have a website code", ACCENT);
        appsCode.setOnClickListener(v -> askWebsiteCode());
        appsSend = button("Send installer to TV", ACCENT);
        appsSend.setOnClickListener(v -> sendInstallerStart());
        appsNew.setOnClickListener(v -> {
            if (busy || refreshBusy) return;
            new android.app.AlertDialog.Builder(this)
                    .setTitle("Do you need help from our staff?")
                    .setMessage("Yes: we set up screen sharing and open a support ticket. Our staff then connect to your TV and install the apps for you (office hours only).\n\nNo: you choose and install the apps yourself.")
                    .setPositiveButton("Yes — I need staff help", (d, w) -> askStaffHelp())
                    .setNegativeButton("No — I'll install myself", (d, w) -> { helpPlan = 2; getSharedPreferences("tv", MODE_PRIVATE).edit().putInt("helpPlan", 2).apply(); pickApps("new"); })
                    .show();
        });
        appsHave.setOnClickListener(v -> pickApps("have"));
        appsBack.setOnClickListener(v -> { if (!busy) { apps = null; getSharedPreferences("tv", MODE_PRIVATE).edit().remove("apps").apply(); render(); } });
        col.addView(appsSend, lp(dp(12))); col.addView(appsCode, lp(dp(8))); col.addView(appsNew, lp(dp(8))); col.addView(appsHave, lp(dp(8))); col.addView(appsBack, lp(dp(8)));
        amazonBtn.setOnClickListener(v -> pickDevice("amazon"));
        androidBtn.setOnClickListener(v -> pickDevice("android"));
        address = new EditText(this);
        address.setHint("TV address, e.g. 192.168.1.23");
        address.setHintTextColor(MUTED); address.setTextColor(FG); address.setTextSize(17); styleInput(address);
        address.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS);
        noAutofill(address);
        address.setKeyListener(android.text.method.DigitsKeyListener.getInstance("0123456789."));
        address.setText(prefs.getString("host", "")); col.addView(address, lp(dp(12)));
        tvCodeInput = new EditText(this);
        tvCodeInput.setHint("4-digit code on your TV");
        tvCodeInput.setHintTextColor(MUTED); tvCodeInput.setTextColor(FG); tvCodeInput.setTextSize(28); styleInput(tvCodeInput);
        tvCodeInput.setInputType(InputType.TYPE_CLASS_NUMBER);
        noAutofill(tvCodeInput);
        tvCodeInput.setFilters(new android.text.InputFilter[]{ new android.text.InputFilter.LengthFilter(4) });
        col.addView(tvCodeInput, lp(dp(12)));
        showAgain = button("Show code again on TV", SURFACE);
        showAgain.setOnClickListener(v -> { if (!busy && wizard.tvCode != null) showCode(address.getText().toString().trim(), wizard.tvCode); });
        col.addView(showAgain, lp(dp(8)));
        confirmCode = text("", 40, OK, true);
        confirmCode.setGravity(Gravity.CENTER); confirmCode.setTextIsSelectable(true); styleReference(confirmCode);
        col.addView(confirmCode, lp(dp(12)));
        installCodeView = text("", 40, OK, true);
        installCodeView.setGravity(Gravity.CENTER); installCodeView.setTextIsSelectable(true); styleReference(installCodeView);
        col.addView(installCodeView, lp(dp(4)));
        appsList = new LinearLayout(this);
        appsList.setOrientation(LinearLayout.VERTICAL);
        col.addView(appsList, lp(dp(8)));
        find = button("Find my Fire TV", SURFACE);
        find.setOnClickListener(v -> scan()); col.addView(find, lp(dp(8)));
        status = text("", 16, WARN, false); col.addView(status, lp(dp(12)));
        turnOn = button("", ACCENT); turnOn.setOnClickListener(v -> start()); col.addView(turnOn, lp(dp(12)));
        helpYes = button("Yes — I need staff help", ACCENT);
        helpYes.setOnClickListener(v -> { installChoice = 1; getSharedPreferences("tv", MODE_PRIVATE).edit().putInt("installChoice", 1).apply(); say("", MUTED); render(); });
        col.addView(helpYes, lp(dp(8)));
        helpNo = button("No — I'm all done", SURFACE);
        helpNo.setOnClickListener(v -> selfInstall()); col.addView(helpNo, lp(dp(8)));
        next = button("Done — next step", ACCENT);
        next.setOnClickListener(v -> newInstallCode()); col.addView(next, lp(dp(8)));
        reset = button("Reset setup", SURFACE);
        reset.setOnClickListener(v -> confirmReset());
        reset.setTextColor(MUTED); reset.setBackground(background(BG, BG));
        startAgain = button("Return to home", SURFACE);
        startAgain.setOnClickListener(v -> backToStart()); col.addView(startAgain, lp(dp(24)));
        col.addView(reset, lp(dp(8)));
        ScrollView sv = new ScrollView(this); sv.setBackgroundColor(BG); sv.setFillViewport(true); sv.addView(root); setContentView(sv);
        // A remembered platform/address is a convenience, never proof that a TV is ready.
        device = prefs.getString("device", null);
        if (!"amazon".equals(device) && !"android".equals(device)) device = null;
        apps = prefs.getString("apps", null);
        if (!"new".equals(apps) && !"have".equals(apps)) apps = null;
        restoreConfirmation();
        readLink(getIntent());
        render();
        ui.postDelayed(expiryTick, 1000);
        ui.postDelayed(refreshTick, 4000);
    }

    @Override protected void onNewIntent(android.content.Intent intent) { super.onNewIntent(intent); setIntent(intent); readLink(intent); render(); }

    /** A scanned website QR (bmtvenabler://link?code=12345678) links this app to the ticket/order. */
    private void readLink(android.content.Intent intent) {
        android.net.Uri u = intent == null ? null : intent.getData();
        String c = u == null ? null : u.getQueryParameter("code");
        if (c == null || !c.matches("\\d{8}")) return;
        getSharedPreferences("tv", MODE_PRIVATE).edit().putString("link", c).putLong("link_at", System.currentTimeMillis()).apply();
        say("✓ Linked to your ticket or order. Your TV checks and TV code will be sent there automatically.", OK);
    }

    private String linkCode() {
        SharedPreferences p = getSharedPreferences("tv", MODE_PRIVATE);
        String c = p.getString("link", null);
        if (c == null || System.currentTimeMillis() - p.getLong("link_at", 0) > 2 * 3600_000L) return null;
        return c;
    }

    /** Restore the original reference and its usage without restarting TV setup. */
    private boolean restoreConfirmation() {
        SharedPreferences prefs = getSharedPreferences("tv", MODE_PRIVATE);
        String savedCode = prefs.getString("confirmation", null);
        long savedExpiry = prefs.getLong("confirmationExpiry", 0);
        String savedHost = prefs.getString("confirmationHost", null);
        String savedDevice = prefs.getString("device", null);
        if (savedHost == null || !SetupWizard.validHost(savedHost) || savedDevice == null
                || !wizard.resumeConfirmation(savedCode, savedExpiry, System.currentTimeMillis())) return false;
        device = savedDevice; confirmExpiresAt = savedExpiry;
        confirmationUsed = prefs.getBoolean("confirmationUsed", false);
        refreshHost = savedHost; refreshToken = prefs.getString("confirmationToken", "");
        address.setText(savedHost); apps = "have";
        checks = new Enabler.Checks(); checks.adb = checks.helper = checks.control = checks.accessibility = true; checks.type = device;
        confirmCode.setText(savedCode.substring(0, 3) + "-" + savedCode.substring(3));
        return true;
    }

    private boolean confirmationValid() { return confirmCode.length() > 0 && System.currentTimeMillis() < confirmExpiresAt; }

    /** Restore the install reference: it has no expiry and is replaced once used or logged. */
    private boolean restoreInstallConfirmation() {
        SharedPreferences prefs = getSharedPreferences("tv", MODE_PRIVATE);
        String code = prefs.getString("confirmationInstall", null);
        long expiry = prefs.getLong("confirmationInstallExpiry", 0);
        String host = prefs.getString("confirmationInstallHost", null);
        if (code == null || host == null || !SetupWizard.validHost(host) || device == null
                || !wizard.resumeConfirmation(code, expiry, System.currentTimeMillis())) return false;
        installCodeText = code; installExpiresAt = expiry;
        installUsed = prefs.getBoolean("confirmationInstallUsed", false);
        installChoice = prefs.getInt("installChoice", 0);
        helpPlan = prefs.getInt("helpPlan", 0);
        installRefreshToken = prefs.getString("confirmationInstallToken", "");
        address.setText(host); apps = "new";
        appsResults = new java.util.ArrayList<>();
        return true;
    }

    /** Staff help needs the office open: check first, before anything installs. */
    private void askStaffHelp() {
        if (busy || refreshBusy) return;
        setBusy(true); say("Checking our office is open…", MUTED);
        io.execute(() -> {
            boolean open;
            try { open = Enabler.officeOpen(); } catch (Exception e) { ui.post(() -> { if (!isFinishing() && !isDestroyed()) { setBusy(false); say(Enabler.friendly(e), WARN); } }); return; }
            final boolean isOpen = open;
            ui.post(() -> {
                if (isFinishing() || isDestroyed()) return;
                setBusy(false); say("", MUTED);
                if (isOpen) { helpPlan = 1; getSharedPreferences("tv", MODE_PRIVATE).edit().putInt("helpPlan", 1).apply(); pickApps("new"); return; }
                new AlertDialog.Builder(this).setTitle("Our office is closed")
                        .setMessage("Staff help is only available during office hours. You can still install the apps yourself now, or come back when we're open.")
                        .setPositiveButton("Install myself", (d, w) -> { helpPlan = 2; getSharedPreferences("tv", MODE_PRIVATE).edit().putInt("helpPlan", 2).apply(); pickApps("new"); })
                        .setNegativeButton("Cancel", null).show();
            });
        });
    }

    /** Load the answers the customer gave on bmsupport.uk › Install Guides, then go straight to the TV steps. */
    private void askWebsiteCode() {
        if (busy || refreshBusy) return;
        EditText in = new EditText(this);
        in.setInputType(android.text.InputType.TYPE_CLASS_NUMBER); noAutofill(in); in.setHint("6-digit code"); in.setTextSize(22);
        new AlertDialog.Builder(this).setTitle("Code from bmsupport.uk")
                .setMessage("Type the code shown in Install Guides on the website. It holds your answers, so you won't be asked again here.")
                .setView(in)
                .setPositiveButton("Continue", (d, w) -> {
                    String code = in.getText().toString().replaceAll("\\D", "");
                    setBusy(true); say("Checking your code…", MUTED);
                    io.execute(() -> {
                        try {
                            Enabler.Handoff h = Enabler.redeemHandoff(code);
                            ui.post(() -> {
                                if (isFinishing() || isDestroyed()) return;
                                setBusy(false); say("✓ Code accepted. " + (h.helpPlan == 1 ? "We'll set up screen sharing for our staff." : "We'll install the apps you ticked."), OK);
                                // Apply a fresh handoff without restoring another ticket's reference.
                                apps = "support".equals(h.purpose) ? "have" : "new";
                                wizard.reset(); confirmCode.setText(""); refreshToken = null; confirmationUsed = false;
                                getSharedPreferences("tv", MODE_PRIVATE).edit().putString("apps", apps).apply();
                                handoffPurpose = h.purpose;
                                helpPlan = h.helpPlan; handoffApps = h.helpPlan == 2 ? h.apps : null; handoffTicket = h.ticketId;
                                getSharedPreferences("tv", MODE_PRIVATE).edit().putInt("helpPlan", h.helpPlan).apply();
                                pickDevice(h.device);
                            });
                        } catch (Exception e) {
                            ui.post(() -> { if (!isFinishing() && !isDestroyed()) { setBusy(false); say(Enabler.friendly(e), WARN); } });
                        }
                    });
                })
                .setNegativeButton("Cancel", null).show();
    }

    private void pickApps(String a) {
        if (busy || refreshBusy) return;
        handoffPurpose = "install"; handoffTicket = null; handoffApps = null;
        if ("have".equals(a) && restoreConfirmation()) { getSharedPreferences("tv", MODE_PRIVATE).edit().putString("apps", a).apply(); say("", MUTED); render(); return; }
        // Install our apps always runs a fresh install — an old install code never skips it.
        if ("new".equals(a)) { handoffApps = null; handoffTicket = null; installCodeText = ""; installExpiresAt = 0; installRefreshToken = null; installUsed = false; installChoice = 0; helpTicket = 0; appsResults = new java.util.ArrayList<>(); }
        apps = a;
        // The TV type is its own question straight after "What do you need?", asked every time.
        device = null;
        getSharedPreferences("tv", MODE_PRIVATE).edit().putString("apps", a).remove("device").apply();
        render();
    }

    private void pickDevice(String d) {
        if (busy || refreshBusy) return;
        device = d;
        getSharedPreferences("tv", MODE_PRIVATE).edit().putString("device", d).apply();
        // Debugging was already confirmed on this TV: go straight to Connect with the saved address.
        if (wizard.step == SetupWizard.Step.DEBUGGING && apps != null && SetupWizard.validHost(address.getText().toString().trim())) wizard.confirmDebugging();
        render();
    }

    private void render() {
        welcomeBox.setVisibility(welcomeDone ? View.GONE : View.VISIBLE);
        contentBox.setVisibility(welcomeDone ? View.VISIBLE : View.GONE);
        SetupWizard.Step s = wizard.step;
        boolean askApps = s == SetupWizard.Step.DEBUGGING && apps == null;
        boolean install = "new".equals(apps);
        boolean showSteps = !askApps && !(s == SetupWizard.Step.DEBUGGING && device == null);
        stepLabel.setVisibility(showSteps ? View.VISIBLE : View.GONE);
        stepProgress.setVisibility(showSteps ? View.VISIBLE : View.GONE);
        int stage = s == SetupWizard.Step.DEBUGGING ? 1 : s == SetupWizard.Step.CHECK || s == SetupWizard.Step.TV_CODE ? 2 : s == SetupWizard.Step.SETUP ? 3 : 4;
        stepLabel.setText(s == SetupWizard.Step.DONE ? "Setup complete" : "Step " + stage + " of 4");
        stepProgress.setProgress(stage);
        boolean installDone = SetupWizard.installFinished(s, apps);
        boolean supportDone = s == SetupWizard.Step.DONE && !install;
        reset.setVisibility(installDone ? View.GONE : View.VISIBLE);
        startAgain.setVisibility(askApps ? View.GONE : View.VISIBLE);
        appsCode.setVisibility(askApps ? View.VISIBLE : View.GONE); appsSend.setVisibility(askApps ? View.VISIBLE : View.GONE); appsNew.setVisibility(View.GONE); appsHave.setVisibility(View.GONE);
        appsBack.setVisibility(View.GONE); // Return to home already covers going back to the options.
        boolean pick = (s == SetupWizard.Step.DEBUGGING && !askApps && device == null) || (!install && s == SetupWizard.Step.DONE && device == null && confirmCode.length() == 0);
        devicePick.setVisibility(pick ? View.VISIBLE : View.GONE);
        deviceHelp.setVisibility(pick ? View.VISIBLE : View.GONE);
        address.setVisibility(s == SetupWizard.Step.CHECK ? View.VISIBLE : View.GONE);
        find.setVisibility(s == SetupWizard.Step.CHECK ? View.VISIBLE : View.GONE);
        tvCodeInput.setVisibility(s == SetupWizard.Step.TV_CODE ? View.VISIBLE : View.GONE);
        showAgain.setVisibility(s == SetupWizard.Step.TV_CODE ? View.VISIBLE : View.GONE);
        confirmCode.setVisibility(s == SetupWizard.Step.DONE && !install && confirmCode.length() > 0 ? View.VISIBLE : View.GONE);
        boolean installDoneCode = installDone && installCodeText.length() > 0;
        boolean asking = installDoneCode && installChoice == 0;
        helpYes.setVisibility(asking ? View.VISIBLE : View.GONE); helpNo.setVisibility(asking ? View.VISIBLE : View.GONE);
        installCodeView.setVisibility(installDoneCode && installChoice == 1 ? View.VISIBLE : View.GONE);
        if (installCodeView.getVisibility() == View.VISIBLE) installCodeView.setText(System.currentTimeMillis() >= installExpiresAt ? "Expired" : installCodeText.substring(0, 3) + "-" + installCodeText.substring(3));
        next.setVisibility(installDoneCode && !asking ? View.VISIBLE : View.GONE);
        if (installDoneCode) {
            boolean canNew = SetupWizard.canIssueConfirmation(true, installExpiresAt, installUsed, System.currentTimeMillis()) && !busy;
            next.setText(installUsed || System.currentTimeMillis() >= installExpiresAt ? "New code" : "New code — available once this one is used");
            next.setEnabled(canNew); next.setAlpha(canNew ? 1f : 0.4f);
        }
        turnOn.setVisibility((s == SetupWizard.Step.DEBUGGING && (device == null || apps == null)) || (s == SetupWizard.Step.DONE && install) ? View.GONE : View.VISIBLE);
        find.setText("android".equals(device) ? "Find my Android TV" : "Find my Fire TV");
        appsList.setVisibility(installDone && !appsResults.isEmpty() ? View.VISIBLE : View.GONE);
        if (appsList.getVisibility() == View.VISIBLE) {
            appsList.removeAllViews();
            for (Enabler.AppResult r : appsResults) {
                LinearLayout row = new LinearLayout(this);
                row.setOrientation(LinearLayout.VERTICAL);
                row.setPadding(0, dp(12), 0, dp(12));
                TextView name = text(r.name, 16, FG, true);
                LinearLayout.LayoutParams np = lp(0);
                row.addView(name, np);
                TextView state = text(r.status == Enabler.AppResult.INSTALLED ? "Installed"
                        : r.status == Enabler.AppResult.ALREADY ? "Already on your TV"
                        : "Didn't install — press Return to home to try again", 14,
                        r.status == Enabler.AppResult.FAILED ? WARN : OK, false);
                state.setGravity(Gravity.START);
                row.addView(state);
                appsList.addView(row);
            }
        }
        amazonBtn.setBackground(background(SURFACE, "amazon".equals(device) ? OK : BORDER));
        androidBtn.setBackground(background(SURFACE, "android".equals(device) ? OK : BORDER));
        switch (s) {
            case DEBUGGING:
                if (askApps) {
                    heading.setText("Enter your website code");
                    description.setText("Get your code from bmsupport.uk: your support ticket's Remote setup tab, or your order's install or staff-help option. Press I have a website code and type it in.");
                    break;
                }
                heading.setText(device == null ? "Which TV is your order or support for?" : "1. Enable TV debugging");
                deviceHelp.setText("Choose Amazon Fire TV or Android / Google TV to see the right steps.");
                if (device == null) description.setText("");
                else if ("amazon".equals(device)) description.setText("Put this phone and your Fire TV on the same Wi-Fi.\n\nOn the Fire TV: Settings › My Fire TV › About — press the device name 7 times. Go back to My Fire TV › Developer options and switch ADB debugging ON.");
                else description.setText("Put this phone and your TV on the same Wi-Fi.\n\nOn the TV: Settings › System › About — press Android TV OS build 7 times. Go back to System › Developer options and switch Network debugging ON, or Wireless debugging ON if your TV has that instead.");
                turnOn.setText("I've switched debugging on — next"); break;
            case CHECK:
                heading.setText("2. Connect to your TV");
                description.setText(("android".equals(device) ? "Press Find my Android TV and pick yours (Amazon devices are left out), or type the address from the TV's network settings." : "Press Find my Fire TV and pick yours — only Amazon Fire TVs are listed — or type the address from the TV's network settings.") + "\n\nWhen the TV asks, tick Always allow and press Allow. Setup then runs by itself.");
                turnOn.setText("Connect to this TV"); break;
            case TV_CODE:
                heading.setText("2. Confirm your TV");
                description.setText("Look at your TV — the 4-digit code is now on screen (on Android / Google TV it shows as the TV's device name on the About page). Type it below so we know this is your TV. After that, setup runs by itself.");
                turnOn.setText("Confirm code and set up my TV"); break;
            case SETUP:
                heading.setText(install ? "3. Installing our apps" : "3. Setting up your TV");
                if (install) { description.setText("We're putting our apps on your TV one by one. Keep both devices awake."); turnOn.setText("Try again"); break; }
                description.setText("We check what's already on the TV, install BM Remote Helper and remote control if needed, switch remote control on, then check everything again. Keep both devices awake.");
                turnOn.setText("Try again"); break;
            case DONE:
                if (install) {
                    heading.setText(helpPlan == 1 && helpTicket != 0 ? "Staff help is on the way" : "Your apps are installed");
                    if (helpPlan == 1 && helpTicket != 0) {
                        description.setText(helpTicket == 1
                            ? "✓ We've opened a support ticket for you and set up screen sharing. Our staff will connect to your TV shortly and install the apps for you — keep the TV switched on with BM Remote Helper on screen. You can follow your ticket at bmsupport.uk › Tickets."
                            : helpTicket == 2
                            ? "✓ We've opened a support ticket for you at bmsupport.uk › Tickets. Open its Remote setup tab and press Connect so our staff can see your TV."
                            : "We couldn't open a ticket for staff help: " + helpTicketError + "\n\nPress Return to home and choose Install our apps again, or open a ticket at bmsupport.uk.");
                        break;
                    }
                    description.setText(installCodeText.length() > 0 && System.currentTimeMillis() < installExpiresAt && installChoice == 0
                            ? "Each app is listed below with what happened.\n\nDo you need help from our staff with your apps?"
                            : installCodeText.length() > 0 && System.currentTimeMillis() < installExpiresAt && installChoice == 2
                            ? "Each app is listed below with what happened.\n\n✓ Your install has been recorded — no staff help needed. You can close this app. Press New code if you install again."
                            : installCodeText.length() > 0 && System.currentTimeMillis() < installExpiresAt
                            ? "Each app is listed below with what happened.\n\nType the code shown into the Remote setup tab on your ticket or order at bmsupport.uk so our staff can help. The code doesn't run out — once it's used, press New code for your next install."
                            : installCodeText.length() > 0
                            ? "Each app is listed below with what happened. Your install code has expired — press New code for a fresh one."
                            : "Each app is listed below with what happened. You can close this app, or press Return to home to do something else.");
                    break;
                }
                heading.setText("TV setup confirmed");
                deviceHelp.setText("Which TV is this? Choose the same type as your ticket or order.");
                boolean expired = sharingReferenceExpired || (confirmCode.length() > 0 && System.currentTimeMillis() >= confirmExpiresAt);
                heading.setText(expired ? "Confirmation code expired" : "TV setup confirmed");
                confirmCode.setVisibility(expired ? View.GONE : confirmCode.getVisibility());
                long minutes = Math.max(0, (confirmExpiresAt - System.currentTimeMillis() + 59999) / 60000);
                description.setText(expired ? "This sharing reference has expired. Press New code, then enter the new reference on your ticket or order to share again."
                        : confirmCode.length() > 0
                        ? "Type this code into the Remote setup tab on your ticket or order at bmsupport.uk. It expires when screen sharing ends or the ticket/order closes. You will need a new reference to share again.\n\nMaximum time remaining: " + (minutes / 60) + "h " + (minutes % 60) + "m.\n\nThen press Connect on that tab to request screen sharing."
                        : "Your TV is ready. Get your confirmation code, then type it on your ticket or order's Remote setup tab.");
                if (linkCode() != null) { description.setText("Your TV is ready and this app is linked to your ticket or order. Press the button to send everything to the website, then press Connect there."); turnOn.setText("Send to the website"); }
                else turnOn.setText(expired ? "New code" : confirmCode.length() > 0 ? (confirmationUsed ? "New code" : "New code — available after use or expiry") : "Get my confirmation code");
                if (!expired && confirmationUsed) description.setText(description.getText() + "\n\nThis reference has been used on a ticket or order. Press New code for your next ticket or order — each one needs its own code.");
                if (!expired && confirmCode.length() > 0) description.setText(description.getText() + "\n\nNeed apps installed too? Press Return to home — this code is kept until it expires.");
                break;
        }
        setBusy(busy);
        if (supportDone && !SetupWizard.canIssueConfirmation(confirmCode.length() > 0, confirmExpiresAt, confirmationUsed, System.currentTimeMillis()) && linkCode() == null) { turnOn.setEnabled(false); turnOn.setAlpha(0.4f); }
    }

    private void start() {
        if (busy || refreshBusy) return;
        if (wizard.step == SetupWizard.Step.DEBUGGING) { wizard.confirmDebugging(); say("", MUTED); render(); return; }
        final String host = address.getText().toString().trim();
        if (!SetupWizard.validHost(host)) { say("Type the TV's address exactly as it shows on the TV, e.g. 192.168.1.23.", WARN); return; }
        final SetupWizard.Step stage = wizard.step;
        if (stage == SetupWizard.Step.DONE && linkCode() == null && !SetupWizard.canIssueConfirmation(confirmCode.length() > 0, confirmExpiresAt, confirmationUsed, System.currentTimeMillis())) return;
        if (stage == SetupWizard.Step.CHECK) { showCode(host, null); return; }
        if (stage == SetupWizard.Step.TV_CODE) {
            SetupWizard.CodeResult r = wizard.enterCode(tvCodeInput.getText().toString());
            if (r == SetupWizard.CodeResult.WRONG) { say("That's not the code on this TV. Check the TV screen and try again.", WARN); return; }
            if (r == SetupWizard.CodeResult.RESET) { tvCodeInput.setText(""); say("That code didn't match 3 times, so we've disconnected. Check you've picked the right TV and connect again.", ACCENT); render(); return; }
            tvCodeInput.setText(""); render();
        }
        final String selectedDevice = device;
        if (wizard.step == SetupWizard.Step.DONE && device == null) { say("Choose which TV this is first.", WARN); return; }
        final SetupWizard.Step run = wizard.step;
        setBusy(true); say(run == SetupWizard.Step.DONE ? "Getting your confirmation code…" : "Checking your TV…", MUTED);
        io.execute(() -> {
            try {
                Enabler.Progress progress = (i, msg) -> ui.post(() -> { if (!isFinishing() && !isDestroyed()) say(msg, i == 1 ? WARN : MUTED); });
                final String link = linkCode();
                String sentTo = null;
                if (run == SetupWizard.Step.DONE && link != null) {
                    try { Enabler.reportLinked(link, checks, selectedDevice, Enabler.readHelperCode(this, host)); sentTo = link; }
                    catch (Enabler.LinkExpired e) { getSharedPreferences("tv", MODE_PRIVATE).edit().remove("link").apply(); throw e; }
                }
                final boolean linkedSent = sentTo != null;
                final Enabler.Confirmation issued = run == SetupWizard.Step.DONE && !linkedSent ? Enabler.requestConfirmCode(checks, selectedDevice, Enabler.readHelperCode(this, host)) : null;
                if (issued != null && "support".equals(handoffPurpose) && handoffTicket != null) Enabler.linkSupportTicket(handoffTicket, issued.refreshToken);
                final boolean installOnly = "new".equals(apps);
                final Enabler.Confirmation[] installIssued = new Enabler.Confirmation[1];
                final Enabler.Confirmation[] shareIssued = new Enabler.Confirmation[1];
                final int[] helpResult = new int[1];
                final String[] helpError = { "" };
                if (run == SetupWizard.Step.SETUP && installOnly) {
                    // Staff help: our staff install the apps themselves, so skip choosing/installing here.
                    if (helpPlan != 1) {
                        java.util.Set<String> only = handoffApps;
                        if (only == null) only = chooseApps(Enabler.listOurApps(this, host, progress));
                        if (only == null) throw new IllegalStateException("Installation cancelled. Press Try again to choose your apps.");
                        progress.step(0, "Installing your chosen apps…");
                        appsResults = Enabler.installOurApps(this, host, progress, only);
                    } else appsResults = new java.util.ArrayList<>();
                    boolean anyFailed = false;
                    for (Enabler.AppResult r : appsResults) if (r.status == Enabler.AppResult.FAILED) { anyFailed = true; break; }
                    if (helpPlan == 1) {
                        // Staff help: set up screen sharing first, then open the ticket with it attached.
                        try {
                            progress.step(0, "Setting up screen sharing so our staff can help…");
                            Enabler.Checks c = Enabler.checkExisting(this, host, progress);
                            if (!SetupWizard.ready(c.adb, c.helper, c.control, c.accessibility)) {
                                Enabler.enableUntil(this, host, 4, progress);
                                c = Enabler.checkExisting(this, host, progress);
                            }
                            if (!SetupWizard.ready(c.adb, c.helper, c.control, c.accessibility))
                                throw new IllegalStateException("Screen sharing couldn't be switched on for this TV.");
                            String type = c.type != null ? c.type : selectedDevice;
                            Enabler.Confirmation share = Enabler.requestConfirmCode(c, type, Enabler.readHelperCode(this, host));
                            progress.step(0, "Opening a support ticket for our staff…");
                            java.util.List<String> names = new java.util.ArrayList<>();
                            for (Enabler.AppResult r : appsResults) if (r.status != Enabler.AppResult.FAILED) names.add(r.name);
                            helpResult[0] = Enabler.openStaffTicket(share.refreshToken, type, names, handoffTicket) ? 1 : 2;
                            shareIssued[0] = share; checks = c;
                        } catch (Exception e) { helpResult[0] = 3; helpError[0] = Enabler.friendly(e); }
                    } else if (!anyFailed) {
                        try {
                            progress.step(0, "Confirming the installation…");
                            Enabler.Checks verify = Enabler.checkExisting(this, host, (i, t) -> {});
                            Enabler.Checks proof = new Enabler.Checks();
                            proof.adb = true; proof.helper = verify.helper; proof.control = verify.control; proof.accessibility = false;
                            installIssued[0] = Enabler.requestConfirmCode(proof, verify.type != null ? verify.type : selectedDevice, null, "install");
                        } catch (Exception ignored) { /* The apps are on the TV either way; the code is extra proof for the ticket or order. */ }
                    }
                }
                else if (run == SetupWizard.Step.SETUP) {
                    checks = Enabler.checkExisting(this, host, progress);
                    if (!SetupWizard.ready(checks.adb, checks.helper, checks.control, checks.accessibility)) {
                        Enabler.enableUntil(this, host, 4, progress);
                        progress.step(0, "Checking everything on the TV one last time…");
                        checks = Enabler.checkExisting(this, host, progress);
                    }
                }
                ui.post(() -> {
                    if (isFinishing() || isDestroyed()) return;
                    setBusy(false);
                    if (run == SetupWizard.Step.SETUP && installOnly) {
                        wizard.setupFinished(true);
                        if (helpPlan == 1) {
                            helpTicket = helpResult[0]; helpTicketError = helpError[0];
                            if (shareIssued[0] != null) {
                                // Keep the ticket's sharing reference so Helper renewals still reach staff.
                                refreshToken = shareIssued[0].refreshToken; refreshHost = host; confirmExpiresAt = shareIssued[0].expiresAt;
                                confirmationUsed = true; sharingReferenceExpired = false;
                                confirmCode.setText(shareIssued[0].code.substring(0, 3) + "-" + shareIssued[0].code.substring(3));
                                getSharedPreferences("tv", MODE_PRIVATE).edit().putString("confirmation", shareIssued[0].code)
                                    .putBoolean("confirmationUsed", true).putLong("confirmationExpiry", shareIssued[0].expiresAt)
                                    .putString("confirmationToken", shareIssued[0].refreshToken).putString("confirmationHost", host)
                                    .putString("device", checks != null && checks.type != null ? checks.type : selectedDevice).commit();
                            }
                        }
                        if (installIssued[0] == null && helpPlan == 2) ui.post(this::selfInstall);
                        if (installIssued[0] != null) {
                            installCodeText = installIssued[0].code; installExpiresAt = installIssued[0].expiresAt;
                            installRefreshToken = installIssued[0].refreshToken; installUsed = false;
                            getSharedPreferences("tv", MODE_PRIVATE).edit().putString("confirmationInstall", installIssued[0].code)
                                .putLong("confirmationInstallExpiry", installIssued[0].expiresAt).putString("confirmationInstallToken", installIssued[0].refreshToken)
                                .putBoolean("confirmationInstallUsed", false).putString("confirmationInstallHost", host).putInt("installChoice", helpPlan == 1 ? 1 : 0).commit();
                            installChoice = helpPlan == 1 ? 1 : 0;
                            if (helpPlan == 2) ui.post(this::selfInstall);
                        }
                        long failedCount = 0;
                        for (Enabler.AppResult r : appsResults) if (r.status == Enabler.AppResult.FAILED) failedCount++;
                        if (helpPlan == 1) say(helpTicket == 1 ? "✓ Screen sharing set up and a ticket opened. Our staff will install the apps for you." : helpTicket == 2 ? "✓ A ticket was opened for our staff. They will install the apps for you." : "We couldn't open the staff ticket: " + helpTicketError, helpTicket == 3 ? WARN : OK);
                        else if (failedCount == 0) say("✓ All done — " + appsResults.size() + " app" + (appsResults.size() == 1 ? "" : "s") + " on your TV. See the list below.", OK);
                        else say("Done, but " + failedCount + " app" + (failedCount == 1 ? "" : "s") + " didn't install — see the list below. Press Return to home to try again.", WARN);
                    } else if (run == SetupWizard.Step.SETUP) {
                        boolean ready = SetupWizard.ready(checks.adb, checks.helper, checks.control, checks.accessibility);
                        wizard.setupFinished(ready);
                        // The TV tells us its own make, so customers never pick Amazon or Android.
                        if (checks.type != null) { device = checks.type; getSharedPreferences("tv", MODE_PRIVATE).edit().putString("device", device).apply(); }
                        // Linked by the website QR: send straight there, no button or code needed.
                        if (ready && (linkCode() != null || ("support".equals(handoffPurpose) && handoffTicket != null)) && device != null) ui.post(this::start);
                        say(ready ? "✓ TV setup confirmed: both apps installed and remote control switched on." : "The TV is not fully ready yet. Press Try again.", ready ? OK : WARN);
                    } else {
                        if (linkedSent) say("✓ Sent to your ticket or order. On the website, press Connect.", OK);
                        else if (issued != null) {
                            refreshToken = issued.refreshToken; refreshHost = host; confirmExpiresAt = issued.expiresAt;
                            confirmationUsed = false; sharingReferenceExpired = false;
                            getSharedPreferences("tv", MODE_PRIVATE).edit().putString("confirmation", issued.code)
                                .putBoolean("confirmationUsed", false)
                                .putLong("confirmationExpiry", issued.expiresAt).putString("confirmationToken", issued.refreshToken)
                                .putString("confirmationHost", host).putString("device", selectedDevice).commit();
                            confirmCode.setText(issued.code.substring(0, 3) + "-" + issued.code.substring(3)); say("✓ Code ready. Type it on your ticket or order's Remote setup tab.", OK);
                        }
                    }
                    render();
                });
            } catch (Exception e) {
                String message = Enabler.friendly(e);
                ui.post(() -> { if (!isFinishing() && !isDestroyed()) { setBusy(false); say(message, ACCENT); render(); turnOn.setText("Try again"); } });
            }
        });
    }

    /** Connects and puts a fresh 4-digit code on the TV, or re-shows the current one. */
    private void showCode(String host, String existing) {
        final String code = existing != null ? existing : SetupWizard.newCode(random);
        getSharedPreferences("tv", MODE_PRIVATE).edit().putString("host", host).apply();
        setBusy(true); say("Connecting… keep this app open and watch your TV for an Allow box.", MUTED);
        io.execute(() -> {
            try {
                Enabler.showTvCode(this, host, code, (i, msg) -> ui.post(() -> { if (!isFinishing() && !isDestroyed()) say(msg, i == 1 ? WARN : MUTED); }));
                ui.post(() -> { if (isFinishing() || isDestroyed()) return; setBusy(false);
                    wizard.paired(); say("✓ Connected to your TV. Setting it up now…", OK); render(); turnOn.performClick(); });
            } catch (Exception e) {
                String message = Enabler.friendly(e);
                ui.post(() -> { if (!isFinishing() && !isDestroyed()) { setBusy(false); say(message, ACCENT); render(); turnOn.setText(existing == null ? "Try again" : turnOn.getText()); } });
            }
        });
    }


    /** After the welcome/PIN, always begin at "What do you need?" unless a setup is mid-way. */
    private void startFresh() {
        welcomeDone = true;
        boolean validConfirmation = wizard.step == SetupWizard.Step.DONE && confirmCode.length() > 0 && System.currentTimeMillis() < confirmExpiresAt;
        if (!validConfirmation && (wizard.step == SetupWizard.Step.DEBUGGING || wizard.step == SetupWizard.Step.DONE)) {
            if (wizard.step == SetupWizard.Step.DONE) { wizard.reset(); checks = null; confirmCode.setText(""); refreshToken = null; refreshHost = null; appsResults = new java.util.ArrayList<>(); }
            apps = null; getSharedPreferences("tv", MODE_PRIVATE).edit().remove("apps").apply();
        }
        render();
    }

    /** A finished app-install run goes back to "What do you need?" — the saved TV address,
     *  device choice and TV authorization are kept, so nothing restarts from scratch. */
    private void backToStart() {
        if (busy || refreshBusy) return;
        // Saved screen-share reference (code, expiry, refresh token, TV) is kept until it expires.
        wizard.reset(); apps = null; appsResults = new java.util.ArrayList<>();
        if (!confirmationValid()) checks = null;
        getSharedPreferences("tv", MODE_PRIVATE).edit().remove("apps").apply();
        say("", MUTED); render();
    }

    /** "No — I'm all done": log the code, installed apps and TV address, then New code unlocks. */
    private void selfInstall() {
        final boolean hasToken = installRefreshToken != null && installRefreshToken.length() == 64;
        if (busy || (!hasToken && helpPlan != 2)) return;
        final String token = hasToken ? installRefreshToken : null, host = address.getText().toString().trim();
        final java.util.List<String> names = new java.util.ArrayList<>();
        for (Enabler.AppResult r : appsResults) if (r.status != Enabler.AppResult.FAILED) names.add(r.name);
        setBusy(true); say("Recording your install…", MUTED);
        io.execute(() -> {
            try {
                Enabler.logSelfInstall(token, names, host);
                ui.post(() -> { if (isFinishing() || isDestroyed()) return;
                    installChoice = 2; installUsed = true;
                    getSharedPreferences("tv", MODE_PRIVATE).edit().putInt("installChoice", 2).putBoolean("confirmationInstallUsed", true).apply();
                    setBusy(false); say("✓ Install recorded. You're all set.", OK); render(); });
            } catch (Exception e) { ui.post(() -> { if (!isFinishing() && !isDestroyed()) { setBusy(false); say(Enabler.friendly(e), WARN); render(); } }); }
        });
    }

    /** A fresh install reference after the last one was used on a ticket/order or expired. */
    private void newInstallCode() {
        if (busy || refreshBusy || !SetupWizard.installFinished(wizard.step, apps)) return;
        if (!SetupWizard.canIssueConfirmation(installCodeText.length() > 0, installExpiresAt, installUsed, System.currentTimeMillis())) return;
        final String host = address.getText().toString().trim();
        if (!SetupWizard.validHost(host)) { say("Type the TV's address first.", WARN); return; }
        setBusy(true); say("Checking your TV…", MUTED);
        io.execute(() -> {
            try {
                Enabler.Checks verify = Enabler.checkExisting(this, host, (i, t) -> {});
                Enabler.Checks proof = new Enabler.Checks();
                proof.adb = true; proof.helper = verify.helper; proof.control = verify.control; proof.accessibility = false;
                final Enabler.Confirmation issued = Enabler.requestConfirmCode(proof, verify.type != null ? verify.type : device, null, "install");
                getSharedPreferences("tv", MODE_PRIVATE).edit().putString("confirmationInstall", issued.code)
                    .putLong("confirmationInstallExpiry", issued.expiresAt).putString("confirmationInstallToken", issued.refreshToken)
                    .putBoolean("confirmationInstallUsed", false).putString("confirmationInstallHost", host).putInt("installChoice", 0).commit();
                ui.post(() -> { if (isFinishing() || isDestroyed()) return; installChoice = 0; installCodeText = issued.code; installExpiresAt = issued.expiresAt; installRefreshToken = issued.refreshToken; installUsed = false; setBusy(false); say("✓ New install code ready.", OK); render(); });
            } catch (Exception e) { ui.post(() -> { if (!isFinishing() && !isDestroyed()) { setBusy(false); say(Enabler.friendly(e), WARN); render(); } }); }
        });
    }

    private void confirmReset() {
        if (busy || refreshBusy) return;
        new AlertDialog.Builder(this).setTitle("Reset setup?")
                .setMessage("This can't be undone. Your saved TV address, device choice and BM Support Installer reference codes will be cleared, and the new code you create next takes over from the old one. Installed TV apps and this phone's TV authorization are kept.")
                .setNegativeButton("Cancel", null).setPositiveButton("Confirm reset", (d, which) -> {
                    wizard.reset(); checks = null; device = null; apps = null; appsResults = new java.util.ArrayList<>();
                    installCodeText = ""; installExpiresAt = 0; installRefreshToken = null; installUsed = false; installChoice = 0; sharingReferenceExpired = false;
                    getSharedPreferences("tv", MODE_PRIVATE).edit().remove("host").remove("device").remove("apps")
                        .remove("confirmation").remove("confirmationExpiry").remove("confirmationToken").remove("confirmationHost")
                        .remove("confirmationInstall").remove("confirmationInstallExpiry").remove("confirmationInstallToken").remove("confirmationInstallHost").remove("confirmationInstallUsed").remove("installChoice").commit();
                    address.setText(""); confirmCode.setText(""); refreshToken = null; refreshHost = null; say("", MUTED); render();
                }).show();
    }

    /** Lists advertised Fire TVs, including those whose debugging port is closed. */
    private void scan() {
        if (busy || refreshBusy) return;
        WifiManager wm = (WifiManager) getApplicationContext().getSystemService(WIFI_SERVICE);
        int ip = wm == null ? 0 : wm.getConnectionInfo().getIpAddress();
        if (ip == 0) { say("Connect this phone to your home Wi-Fi first.", WARN); return; }
        String base = (ip & 0xff) + "." + ((ip >> 8) & 0xff) + "." + ((ip >> 16) & 0xff) + ".";
        setBusy(true);
        say("Looking for your TV on the Wi-Fi…", MUTED);
        io.execute(() -> {
            WifiManager.MulticastLock lock = wm.createMulticastLock("bm-fire-tv-discovery");
            lock.setReferenceCounted(false);
            try {
                lock.acquire();
                final boolean wantAndroid = "android".equals(device);
                // No type filter: list every device on the Wi-Fi with its name, Amazon first.
                List<DiscoveredDevice> found = DeviceDiscovery.scanAll(base);
                ui.post(() -> {
                    setBusy(false);
                    if (isFinishing() || isDestroyed()) return;
                    if (found.isEmpty()) {
                        say("Nothing answered on this Wi-Fi. Keep the TV awake on the same Wi-Fi, or type the TV's address.", WARN);
                    } else showDevices(found, false);
                    if (false) {
                        say((wantAndroid ? "No Android TV found." : "No Fire TV found.") + " Keep the TV awake on the same Wi-Fi, try Show all devices, or type the TV's address.", WARN);
                        new AlertDialog.Builder(this).setTitle(wantAndroid ? "No Android TV found" : "No Fire TV found")
                                .setMessage("Some TVs don't announce themselves. Show everything on this Wi-Fi? Only devices that can be set up can be picked.")
                                .setNegativeButton("Cancel", null).setPositiveButton("Show all devices", (d, w) -> scanAll()).show();
                    }
                });
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                ui.post(() -> { setBusy(false); say("Search stopped. Try again or type the TV address.", WARN); });
            } catch (Exception e) {
                ui.post(() -> { setBusy(false); say("Couldn't search this Wi-Fi. Try again or type the TV address.", WARN); });
            } finally { if (lock.isHeld()) lock.release(); }
        });
    }

    private void scanAll() {
        if (busy || refreshBusy) return;
        WifiManager wm = (WifiManager) getApplicationContext().getSystemService(WIFI_SERVICE);
        int ip = wm == null ? 0 : wm.getConnectionInfo().getIpAddress();
        if (ip == 0) { say("Connect this phone to your home Wi-Fi first.", WARN); return; }
        String base = (ip & 0xff) + "." + ((ip >> 8) & 0xff) + "." + ((ip >> 16) & 0xff) + ".";
        setBusy(true);
        say("Looking for every device on the Wi-Fi…", MUTED);
        io.execute(() -> {
            WifiManager.MulticastLock lock = wm.createMulticastLock("bm-all-discovery");
            lock.setReferenceCounted(false);
            try {
                lock.acquire();
                List<DiscoveredDevice> found = DeviceDiscovery.scanAll(base);
                ui.post(() -> {
                    setBusy(false);
                    if (isFinishing() || isDestroyed()) return;
                    if (found.isEmpty()) say("Nothing answered on this Wi-Fi. Check the phone and TV are on the same Wi-Fi, or type the TV's address.", WARN);
                    else showDevices(found, true);
                });
            } catch (Exception e) {
                ui.post(() -> { setBusy(false); say("Couldn't search this Wi-Fi. Try again or type the TV address.", WARN); });
            } finally { if (lock.isHeld()) lock.release(); }
        });
    }

    private void showDevices(List<DiscoveredDevice> devices, boolean all) {
        CharSequence[] labels = new CharSequence[devices.size()];
        for (int i = 0; i < devices.size(); i++) {
            DiscoveredDevice dv = devices.get(i);
            if (all && !dv.debuggingReachable) {
                android.text.SpannableString g = new android.text.SpannableString(dv.name + "\n" + dv.address + "\nCan't be set up — debugging is off or it isn't a TV");
                g.setSpan(new android.text.style.ForegroundColorSpan(Color.parseColor("#6B7280")), 0, g.length(), 0);
                labels[i] = g;
            } else labels[i] = dv.label();
        }
        final int[] selected = {-1};
        AlertDialog dialog = new AlertDialog.Builder(this)
                .setTitle("Choose your TV")
                .setSingleChoiceItems(labels, -1, (d, index) -> {
                    boolean ok = !all || devices.get(index).debuggingReachable;
                    selected[0] = ok ? index : -1;
                    ((AlertDialog) d).getButton(AlertDialog.BUTTON_POSITIVE).setEnabled(ok);
                })
                .setNegativeButton("Cancel", (d, which) -> say("No TV selected. You can search again or type its address.", MUTED))
            .setPositiveButton("Use this TV", (d, which) -> {
                    DiscoveredDevice dev = DiscoveredDevice.selected(devices, selected[0]);
                    address.setText(dev.address);
                    if (dev.debuggingReachable) {
                        say("Selected " + dev.name + " (" + dev.address + "). Now press Turn on remote control.", OK);
                    } else {
                        String how = "android".equals(device)
                            ? "Settings › System › Developer options › Network debugging (or Wireless debugging)"
                            : "Settings › My Fire TV › Developer options › ADB debugging";
                        say("Selected " + dev.name + " (" + dev.address + "). Debugging isn't reachable — on the TV open " + how + " and switch it on, then try again. Wi-Fi isolation can also block it. This app can't switch it on remotely.", WARN);
                    }
                }).create();
        dialog.setOnShowListener(d -> dialog.getButton(AlertDialog.BUTTON_POSITIVE).setEnabled(false));
        dialog.show();
    }

    /** Send installer to TV: pick the TV (search or type), then one run with progress. No website code needed. */
    private void sendInstallerStart() {
        if (busy || refreshBusy) return;
        WifiManager wm = (WifiManager) getApplicationContext().getSystemService(WIFI_SERVICE);
        int ip = wm == null ? 0 : wm.getConnectionInfo().getIpAddress();
        if (ip == 0) { say("Connect this phone to your home Wi-Fi first.", WARN); return; }
        String base = (ip & 0xff) + "." + ((ip >> 8) & 0xff) + "." + ((ip >> 16) & 0xff) + ".";
        setBusy(true);
        say("Looking for your TV on the Wi-Fi…", MUTED);
        io.execute(() -> {
            WifiManager.MulticastLock lock = wm.createMulticastLock("bm-send-installer");
            lock.setReferenceCounted(false);
            List<DiscoveredDevice> found = new java.util.ArrayList<>();
            try { lock.acquire(); found = DeviceDiscovery.scanAll(base); }
            catch (InterruptedException e) { Thread.currentThread().interrupt(); }
            catch (Exception ignored) {}
            finally { if (lock.isHeld()) lock.release(); }
            final List<DiscoveredDevice> list = found;
            ui.post(() -> {
                setBusy(false); say("", MUTED);
                if (isFinishing() || isDestroyed()) return;
                chooseInstallerTv(list);
            });
        });
    }

    private void chooseInstallerTv(List<DiscoveredDevice> devices) {
        CharSequence[] labels = new CharSequence[devices.size() + 1];
        for (int i = 0; i < devices.size(); i++) {
            DiscoveredDevice dv = devices.get(i);
            labels[i] = dv.name + "\n" + dv.address + "\n" + (dv.debuggingReachable ? "✓ Ready" : "⚠ Debugging off — switch it on first");
        }
        labels[devices.size()] = "Type my TV's address instead";
        new AlertDialog.Builder(this)
                .setTitle(devices.isEmpty() ? "No TV found — same Wi-Fi?" : "Choose your TV")
                .setItems(labels, (d, i) -> {
                    if (i == devices.size()) { typeInstallerTv(); return; }
                    DiscoveredDevice dv = devices.get(i);
                    if (!dv.debuggingReachable) {
                        new AlertDialog.Builder(this).setTitle("Switch on debugging first")
                                .setMessage("Fire TV: Settings › My Fire TV › Developer options › ADB debugging.\n\nAndroid / Google TV: Settings › System › Developer options › Network debugging (or Wireless debugging).\n\nThen press Search again.")
                                .setNegativeButton("Cancel", null).setPositiveButton("Search again", (x, y) -> sendInstallerStart()).show();
                        return;
                    }
                    runSendInstaller(dv.name, dv.address);
                })
                .setNegativeButton("Cancel", null)
                .setPositiveButton("Search again", (d, w) -> sendInstallerStart())
                .show();
    }

    private void typeInstallerTv() {
        final EditText in = new EditText(this);
        in.setHint("e.g. 192.168.1.23");
        in.setKeyListener(android.text.method.DigitsKeyListener.getInstance("0123456789."));
        in.setText(getSharedPreferences("tv", MODE_PRIVATE).getString("host", ""));
        new AlertDialog.Builder(this).setTitle("Your TV's address")
                .setMessage("Find it on the TV: Settings › My Fire TV › About › Network (Android TV: Settings › Network › your Wi-Fi).")
                .setView(in).setNegativeButton("Cancel", null)
                .setPositiveButton("Send", (d, w) -> {
                    String host = in.getText().toString().trim();
                    if (!SetupWizard.validHost(host)) { say("That address doesn't look right. It looks like 192.168.1.23.", WARN); return; }
                    runSendInstaller("Your TV", host);
                }).show();
    }

    private void runSendInstaller(String name, String host) {
        getSharedPreferences("tv", MODE_PRIVATE).edit().putString("host", host).apply();
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setPadding(dp(24), dp(16), dp(24), dp(8));
        TextView line = text("Starting…", 16, FG, false);
        ProgressBar bar = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        bar.setMax(100); bar.setProgressTintList(ColorStateList.valueOf(ACCENT));
        box.addView(line); box.addView(bar, lp(dp(12)));
        TextView hint = text("Keep this app open and the TV switched on.", 13, MUTED, false);
        box.addView(hint, lp(dp(10)));
        AlertDialog dlg = new AlertDialog.Builder(this).setTitle(name).setView(box).setCancelable(false).create();
        dlg.show();
        setBusy(true);
        io.execute(() -> {
            String outcome = null, err = null;
            try {
                outcome = Enabler.sendInstaller(this, host, (pct, t) -> ui.post(() -> { line.setText(t); bar.setProgress(pct); }));
            } catch (Exception e) { String f = Enabler.friendly(e); err = f.startsWith("Couldn't switch remote control on") ? "Couldn't send the installer. Check the TV is on and on the same Wi-Fi, then try again." : f; }
            final String fo = outcome, fe = err;
            ui.post(() -> {
                setBusy(false);
                if (isFinishing() || isDestroyed()) return;
                dlg.dismiss();
                if (fe != null) {
                    new AlertDialog.Builder(this).setTitle("Couldn't send the installer").setMessage(fe)
                            .setNegativeButton("Close", null).setPositiveButton("Try again", (d, w) -> runSendInstaller(name, host)).show();
                    return;
                }
                String msg = "current".equals(fo) ? "Your TV already has the latest installer. It's open on your TV now."
                        : "The installer is open on your TV. Enter your website code on the TV to carry on.";
                new AlertDialog.Builder(this).setTitle("✓ All done").setMessage(msg).setPositiveButton("Return to home", null).show();
            });
        });
    }

    private void setBusy(boolean b) {
        if (b && !busy) WorkService.start(this); else if (!b && busy) WorkService.stop(this);
        busy = b;
        for (Button button : new Button[]{turnOn, find, amazonBtn, androidBtn, next, reset, startAgain, showAgain, appsNew, appsHave, appsBack, appsCode, appsSend, helpYes, helpNo}) {
            button.setEnabled(!b); button.setAlpha(b ? .5f : 1f);
        }
        address.setEnabled(!b); tvCodeInput.setEnabled(!b);
    }
    private void say(String s, int color) { status.setText(s); status.setTextColor(color); status.setVisibility(s.isEmpty() ? View.GONE : View.VISIBLE); }

    private TextView text(String s, int sp, int color, boolean bold) {
        TextView t = new TextView(this); t.setText(s); t.setTextSize(sp); t.setTextColor(color);
        if (bold) t.setTypeface(Typeface.DEFAULT_BOLD);
        t.setPadding(0, dp(4), 0, dp(4)); t.setLineSpacing(dp(3), 1f); return t;
    }
    private Button button(String s, int color) {
        Button btn = new Button(this); btn.setText(s); btn.setAllCaps(false); btn.setTextSize(17); btn.setTextColor(FG);
        btn.setBackgroundTintList(null); btn.setBackground(background(color, color == ACCENT ? ACCENT : BORDER));
        btn.setTypeface(Typeface.DEFAULT, Typeface.BOLD); btn.setPadding(dp(16), dp(14), dp(16), dp(14));
        btn.setGravity(Gravity.CENTER); btn.setMinHeight(dp(56)); return btn;
    }
    private GradientDrawable background(int fill, int stroke) {
        GradientDrawable shape = new GradientDrawable(); shape.setColor(fill);
        shape.setCornerRadius(dp(8)); shape.setStroke(dp(1), stroke); return shape;
    }
    private void styleInput(EditText input) {
        input.setBackgroundTintList(null); input.setBackground(background(SURFACE, BORDER));
        input.setPadding(dp(14), dp(12), dp(14), dp(12)); input.setMinHeight(dp(56));
    }
    private void styleReference(TextView value) {
        value.setBackground(background(SURFACE, OK)); value.setPadding(dp(16), dp(20), dp(16), dp(20));
        value.setTypeface(Typeface.MONOSPACE, Typeface.BOLD);
    }
    private LinearLayout.LayoutParams lp(int top) {
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        p.topMargin = top; return p;
    }
    @Override public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if (focused && confirmCode != null) { ui.removeCallbacks(refreshTick); ui.post(refreshTick); }
    }
    @Override protected void onDestroy() { ui.removeCallbacks(expiryTick); ui.removeCallbacks(refreshTick); super.onDestroy(); }
    private int dp(int v) { return Math.round(v * getResources().getDisplayMetrics().density); }
    private static byte[] readAll(java.io.InputStream in) throws java.io.IOException {
        java.io.ByteArrayOutputStream o = new java.io.ByteArrayOutputStream(); byte[] b = new byte[4096]; int n;
        while ((n = in.read(b)) > 0) o.write(b, 0, n); return o.toByteArray();
    }

    /** Tick list of our apps (already-installed unticked and greyed out). Blocks the worker thread; returns ticked paths or null if cancelled. */
    private java.util.Set<String> chooseApps(java.util.List<Enabler.PickItem> items) throws InterruptedException {
        final java.util.concurrent.CountDownLatch latch = new java.util.concurrent.CountDownLatch(1);
        final java.util.Set<String>[] result = new java.util.Set[1];
        ui.post(() -> {
            if (isFinishing() || isDestroyed()) { latch.countDown(); return; }
            String[] labels = new String[items.size()];
            boolean[] ticked = new boolean[items.size()];
            for (int i = 0; i < items.size(); i++) {
                Enabler.PickItem it = items.get(i);
                labels[i] = it.installed ? it.name + "  (Already installed)" : it.name;
                ticked[i] = !it.installed;
            }
            android.app.AlertDialog d = new android.app.AlertDialog.Builder(this)
                    .setTitle("Choose apps to install")
                    .setMultiChoiceItems(labels, ticked, (dlg, which, on) -> ticked[which] = on)
                    .setPositiveButton("Install ticked apps", (dlg, w) -> {
                        java.util.Set<String> s = new java.util.HashSet<>();
                        for (int i = 0; i < items.size(); i++) if (ticked[i] && !items.get(i).installed) s.add(items.get(i).path);
                        result[0] = s;
                    })
                    .setNegativeButton("Cancel", null)
                    .create();
            d.setOnDismissListener(x -> latch.countDown());
            d.setOnShowListener(x -> {
                android.widget.ListView lv = d.getListView();
                // Already-installed apps stay unticked and greyed out; they can't be changed.
                lv.setOnHierarchyChangeListener(new android.view.ViewGroup.OnHierarchyChangeListener() {
                    public void onChildViewAdded(android.view.View parent, android.view.View child) {
                        int pos = lv.getPositionForView(child);
                        if (pos >= 0 && pos < items.size() && items.get(pos).installed) { child.setEnabled(false); child.setAlpha(0.5f); }
                    }
                    public void onChildViewRemoved(android.view.View parent, android.view.View child) {}
                });
                android.widget.Button go = d.getButton(android.app.AlertDialog.BUTTON_POSITIVE);
                Runnable sync = () -> {
                    int n = 0; boolean any = false;
                    for (int i = 0; i < items.size(); i++) if (!items.get(i).installed) { any = true; if (ticked[i]) n++; }
                    go.setEnabled(!any || n > 0);
                    go.setText(!any ? "Continue" : n == 0 ? "Tick at least one app" : "Install " + n + " ticked app" + (n == 1 ? "" : "s"));
                };
                lv.setOnItemClickListener((parent, view, pos, id) -> {
                    if (items.get(pos).installed) { lv.setItemChecked(pos, false); ticked[pos] = false; }
                    else ticked[pos] = lv.isItemChecked(pos);
                    sync.run();
                });
                sync.run();
            });
            d.show();
        });
        latch.await();
        return result[0];
    }

    /** Stops the phone's password manager offering a saved PIN in non-PIN boxes (TV address, codes). */
    private static void noAutofill(android.view.View v) {
        if (android.os.Build.VERSION.SDK_INT >= 26) v.setImportantForAutofill(android.view.View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS);
    }
}
