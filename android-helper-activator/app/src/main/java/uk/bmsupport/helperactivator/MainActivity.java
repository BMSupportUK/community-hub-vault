package uk.bmsupport.helperactivator;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.res.ColorStateList;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.wifi.WifiManager;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.text.InputType;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.EditText;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.ScrollView;
import android.widget.TextView;

import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** Separate, PIN-free Helper activation with one visible stage at a time. */
public class MainActivity extends Activity {
    private static final int BG = Color.parseColor("#10161B"), FG = Color.parseColor("#F5F7F8"), MUTED = Color.parseColor("#AEBBC4"),
            SURFACE = Color.parseColor("#1B252C"), BORDER = Color.parseColor("#3A4852"), ACCENT = Color.parseColor("#E33C54"),
            OK = Color.parseColor("#64DDB4"), WARN = Color.parseColor("#FFCC68");

    private final Handler ui = new Handler(Looper.getMainLooper());
    private final ExecutorService io = Executors.newSingleThreadExecutor();
    private final SetupWizard wizard = new SetupWizard();
    private LinearLayout choosePanel, debuggingPanel, connectPanel, donePanel;
    private TextView debuggingHelp, stepLabel, status, helperCode, codeCaption;
    private ProgressBar progress;
    private EditText address;
    private Button back, again, find, activate, debuggingNext, amazon, androidDevice;
    private boolean busy;
    private String code;

    @Override protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        LinearLayout content = new LinearLayout(this);
        content.setOrientation(LinearLayout.VERTICAL);
        content.setPadding(dp(22), dp(20), dp(22), dp(28));
        content.setBackgroundColor(BG);

        ImageView logo = new ImageView(this);
        logo.setImageResource(R.drawable.bm_logo);
        logo.setContentDescription("BM Support");
        LinearLayout.LayoutParams logoParams = new LinearLayout.LayoutParams(dp(72), dp(72));
        logoParams.gravity = Gravity.CENTER_HORIZONTAL;
        content.addView(logo, logoParams);
        TextView brand = text("BM SUPPORT", 12, OK, true);
        brand.setGravity(Gravity.CENTER);
        content.addView(brand, top(8));
        TextView title = text("BM Helper Activator", 28, FG, true);
        title.setGravity(Gravity.CENTER);
        content.addView(title, top(2));
        TextView subtitle = text("Get your Device ready for staff remote control", 15, MUTED, false);
        subtitle.setGravity(Gravity.CENTER);
        content.addView(subtitle, top(2));
        TextView version = text("ANDROID · VERSION " + BuildConfig.VERSION_NAME, 11, MUTED, true);
        version.setGravity(Gravity.CENTER);
        content.addView(version, top(2));
        stepLabel = text("", 12, OK, true);
        content.addView(stepLabel, top(20));
        progress = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        progress.setMax(3);
        progress.setProgressTintList(ColorStateList.valueOf(ACCENT));
        progress.setProgressBackgroundTintList(ColorStateList.valueOf(BORDER));
        content.addView(progress, new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, dp(6)));

        choosePanel = panel();
        choosePanel.addView(text("1 · CHOOSE YOUR DEVICE", 12, OK, true), top(24));
        choosePanel.addView(text("Activate Helper. No Installer PIN.", 23, FG, true), top(8));
        choosePanel.addView(text("This separate app installs BM Remote Helper if needed and turns on its remote control. Keep this phone and your Device on the same home Wi-Fi.", 16, MUTED, false), top(8));
        amazon = button("Amazon Fire TV / Stick", SURFACE);
        amazon.setOnClickListener(v -> choose("amazon"));
        choosePanel.addView(amazon, top(18));
        androidDevice = button("Android / Google TV", SURFACE);
        androidDevice.setOnClickListener(v -> choose("android"));
        choosePanel.addView(androidDevice, top(10));
        choosePanel.addView(text("Staff cannot connect until you give them the Helper code and approve screen sharing on your Device.", 14, MUTED, false), top(16));
        content.addView(choosePanel);

        debuggingPanel = panel();
        debuggingPanel.addView(text("2 · ALLOW DEVICE DEBUGGING", 12, OK, true), top(24));
        debuggingPanel.addView(text("Switch on debugging on your Device", 23, FG, true), top(8));
        debuggingHelp = text("", 16, MUTED, false);
        debuggingPanel.addView(debuggingHelp, top(10));
        debuggingPanel.addView(text("Keep both devices on the same home Wi-Fi. Avoid guest Wi-Fi and disconnect VPN while setting up.", 15, MUTED, false), top(12));
        debuggingNext = button("Debugging is on — continue", ACCENT);
        debuggingNext.setOnClickListener(v -> { wizard.debuggingConfirmed(); say("", MUTED); render(); });
        debuggingPanel.addView(debuggingNext, top(18));
        content.addView(debuggingPanel);

        connectPanel = panel();
        connectPanel.addView(text("3 · CONNECT AND ACTIVATE", 12, OK, true), top(24));
        connectPanel.addView(text("Choose your Device", 23, FG, true), top(8));
        connectPanel.addView(text("Find your Device, or enter its private IP address. Add the debugging port after a colon when your Device shows one.", 15, MUTED, false), top(8));
        address = new EditText(this);
        address.setHint("192.168.1.25 or 192.168.1.25:39123");
        address.setHintTextColor(MUTED);
        address.setTextColor(FG);
        address.setTextSize(17);
        address.setSingleLine(true);
        address.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS);
        address.setKeyListener(android.text.method.DigitsKeyListener.getInstance("0123456789.:"));
        if (android.os.Build.VERSION.SDK_INT >= 26) address.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO);
        styleInput(address);
        address.setText(getSharedPreferences("activator", MODE_PRIVATE).getString("host", ""));
        connectPanel.addView(address, top(14));
        find = button("Find my Device", SURFACE);
        find.setOnClickListener(v -> scan());
        connectPanel.addView(find, top(10));
        connectPanel.addView(text("When your Device asks Allow USB debugging?, choose Allow. Only select Always allow if this is your trusted phone.", 14, WARN, false), top(14));
        activate = button("Activate BM Remote Helper", ACCENT);
        activate.setOnClickListener(v -> activate());
        connectPanel.addView(activate, top(12));
        content.addView(connectPanel);

        donePanel = panel();
        donePanel.addView(text("REMOTE CONTROL VERIFIED", 12, OK, true), top(24));
        donePanel.addView(text("Helper is ready on your Device", 23, FG, true), top(8));
        donePanel.addView(text("BM Remote Helper is open on your Device. Read its six-digit code to BM Support staff, then approve the screen-sharing prompt on the Device.", 16, MUTED, false), top(10));
        codeCaption = text("HELPER CODE FOR STAFF", 12, MUTED, true);
        codeCaption.setGravity(Gravity.CENTER);
        donePanel.addView(codeCaption, top(18));
        helperCode = text("", 42, OK, true);
        helperCode.setGravity(Gravity.CENTER);
        helperCode.setTextIsSelectable(true);
        helperCode.setTypeface(Typeface.MONOSPACE, Typeface.BOLD);
        helperCode.setBackground(background(SURFACE, OK));
        helperCode.setPadding(dp(16), dp(20), dp(16), dp(20));
        donePanel.addView(helperCode, top(6));
        donePanel.addView(text("The code lasts 10 minutes. If it expires, choose New code in Helper on the Device. This app does not start a staff session.", 14, MUTED, false), top(14));
        content.addView(donePanel);

        status = text("", 15, WARN, false);
        status.setVisibility(View.GONE);
        content.addView(status, top(14));
        back = button("Back", SURFACE);
        back.setOnClickListener(v -> { if (!busy) { wizard.back(); say("", MUTED); render(); } });
        content.addView(back, top(16));
        again = button("Set up another Device", SURFACE);
        again.setOnClickListener(v -> reset());
        content.addView(again, top(16));
        TextView footer = text("No Installer PIN · No website code · Customer approval still required", 12, MUTED, false);
        footer.setGravity(Gravity.CENTER);
        content.addView(footer, top(24));

        ScrollView scroll = new ScrollView(this);
        scroll.setFillViewport(true);
        scroll.setBackgroundColor(BG);
        scroll.addView(content);
        setContentView(scroll);
        render();
    }

    private LinearLayout panel() {
        LinearLayout panel = new LinearLayout(this);
        panel.setOrientation(LinearLayout.VERTICAL);
        return panel;
    }

    private void choose(String device) {
        if (busy) return;
        wizard.choose(device);
        say("", MUTED);
        render();
    }

    private void render() {
        SetupWizard.Step step = wizard.step;
        choosePanel.setVisibility(step == SetupWizard.Step.CHOOSE ? View.VISIBLE : View.GONE);
        debuggingPanel.setVisibility(step == SetupWizard.Step.DEBUGGING ? View.VISIBLE : View.GONE);
        connectPanel.setVisibility(step == SetupWizard.Step.CONNECT ? View.VISIBLE : View.GONE);
        donePanel.setVisibility(step == SetupWizard.Step.DONE ? View.VISIBLE : View.GONE);
        back.setVisibility(step == SetupWizard.Step.DEBUGGING || step == SetupWizard.Step.CONNECT ? View.VISIBLE : View.GONE);
        again.setVisibility(step == SetupWizard.Step.DONE ? View.VISIBLE : View.GONE);
        progress.setProgress(step == SetupWizard.Step.CHOOSE ? 1 : step == SetupWizard.Step.DEBUGGING ? 2 : 3);
        stepLabel.setText(step == SetupWizard.Step.DONE ? "Setup complete" : step == SetupWizard.Step.CHOOSE ? "Step 1 of 3" : step == SetupWizard.Step.DEBUGGING ? "Step 2 of 3" : "Step 3 of 3");
        debuggingHelp.setText("amazon".equals(wizard.device)
                ? "On the Device: Settings › My Fire TV › Developer options › ADB debugging — switch it on.\n\nIf Developer options is missing, open My Fire TV › About, press the Device name seven times, then go back. Find the IP address under About › Network."
                : "On the Device: Settings › System › About — press Android TV OS build seven times if Developer options is missing.\n\nOpen Developer options and switch on Network debugging or Wireless debugging. For Wireless debugging, use the address and port on its main screen, not the pairing port. If pairing is required, pair first with the Windows or Mac Helper Activator in your ticket.");
        helperCode.setVisibility(code == null ? View.GONE : View.VISIBLE);
        codeCaption.setVisibility(code == null ? View.GONE : View.VISIBLE);
        helperCode.setText(code == null ? "" : code.substring(0, 3) + " " + code.substring(3));
        setBusy(busy);
    }

    private void activate() {
        if (busy || wizard.step != SetupWizard.Step.CONNECT) return;
        final String host = address.getText().toString().trim();
        if (ActivationFlow.parseAddress(host) == null) {
            say("Enter a private Device address such as 192.168.1.25. Add its debugging port after a colon if shown.", WARN);
            return;
        }
        getSharedPreferences("activator", MODE_PRIVATE).edit().putString("host", host).apply();
        setBusy(true);
        say("Connecting — approve debugging on your Device.", WARN);
        io.execute(() -> {
            try {
                Activator.Result result = Activator.activate(this, host, message -> ui.post(() -> {
                    if (!isFinishing() && !isDestroyed()) say(message, WARN);
                }));
                if (!result.ready()) throw new IllegalStateException("Remote control was not verified. Try again.");
                code = result.code;
                ui.post(() -> {
                    if (isFinishing() || isDestroyed()) return;
                    wizard.completed(true);
                    setBusy(false);
                    say("Remote control is ready. Give staff the code shown on your Device.", OK);
                    render();
                });
            } catch (Exception error) {
                String message = ActivationFlow.friendly(error);
                ui.post(() -> {
                    if (isFinishing() || isDestroyed()) return;
                    code = null;
                    setBusy(false);
                    say(message, WARN);
                    render();
                });
            }
        });
    }

    private void scan() {
        if (busy) return;
        WifiManager wifi = (WifiManager) getApplicationContext().getSystemService(WIFI_SERVICE);
        int ip = wifi == null ? 0 : wifi.getConnectionInfo().getIpAddress();
        if (ip == 0) { say("Connect this phone to your home Wi-Fi first.", WARN); return; }
        String base = (ip & 0xff) + "." + ((ip >> 8) & 0xff) + "." + ((ip >> 16) & 0xff) + ".";
        setBusy(true);
        say("Looking for Devices on your home Wi-Fi…", MUTED);
        io.execute(() -> {
            WifiManager.MulticastLock lock = wifi.createMulticastLock("bm-helper-activator-discovery");
            lock.setReferenceCounted(false);
            try {
                lock.acquire();
                List<DiscoveredDevice> found = DeviceDiscovery.scanAll(base);
                ui.post(() -> {
                    if (isFinishing() || isDestroyed()) return;
                    setBusy(false);
                    if (found.isEmpty()) say("No Devices found. Enter the address shown in your Device’s settings.", WARN);
                    else { say("Select your Device. Nothing has been activated yet.", MUTED); showDevices(found); }
                });
            } catch (InterruptedException error) {
                Thread.currentThread().interrupt();
                ui.post(() -> { if (!isFinishing() && !isDestroyed()) { setBusy(false); say("Search stopped. Try again or enter the Device address.", WARN); } });
            } catch (Exception error) {
                ui.post(() -> { if (!isFinishing() && !isDestroyed()) { setBusy(false); say("Could not search this Wi-Fi. Enter the Device address instead.", WARN); } });
            } finally { if (lock.isHeld()) lock.release(); }
        });
    }

    private void showDevices(List<DiscoveredDevice> devices) {
        CharSequence[] labels = new CharSequence[devices.size()];
        for (int i = 0; i < devices.size(); i++) {
            DiscoveredDevice device = devices.get(i);
            labels[i] = device.name + "\n" + device.address + "\n" + (device.debuggingReachable ? "Debugging reachable" : "Debugging off or unreachable");
        }
        final int[] selected = {-1};
        AlertDialog dialog = new AlertDialog.Builder(this)
                .setTitle("Choose your Device")
                .setSingleChoiceItems(labels, -1, (d, index) -> {
                    selected[0] = devices.get(index).debuggingReachable ? index : -1;
                    ((AlertDialog) d).getButton(AlertDialog.BUTTON_POSITIVE).setEnabled(selected[0] >= 0);
                })
                .setNegativeButton("Cancel", null)
                .setPositiveButton("Use this Device", (d, which) -> {
                    DiscoveredDevice device = DiscoveredDevice.selected(devices, selected[0]);
                    address.setText(device.address);
                    say(device.name + " selected. Press Activate BM Remote Helper and approve debugging on its screen.", OK);
                }).create();
        dialog.setOnShowListener(d -> dialog.getButton(AlertDialog.BUTTON_POSITIVE).setEnabled(false));
        dialog.show();
    }

    private void reset() {
        if (busy) return;
        wizard.reset();
        code = null;
        address.setText("");
        getSharedPreferences("activator", MODE_PRIVATE).edit().remove("host").apply();
        say("", MUTED);
        render();
    }

    private void setBusy(boolean value) {
        busy = value;
        for (Button button : new Button[]{back, again, find, activate, debuggingNext, amazon, androidDevice}) {
            button.setEnabled(!value);
            button.setAlpha(value ? .5f : 1f);
        }
        address.setEnabled(!value);
        if (value) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    }

    private void say(String message, int color) {
        status.setText(message);
        status.setTextColor(color);
        status.setVisibility(message.isEmpty() ? View.GONE : View.VISIBLE);
    }

    private TextView text(String value, int sp, int color, boolean bold) {
        TextView view = new TextView(this);
        view.setText(value);
        view.setTextSize(sp);
        view.setTextColor(color);
        view.setLineSpacing(dp(3), 1f);
        view.setPadding(0, dp(4), 0, dp(4));
        if (bold) view.setTypeface(Typeface.DEFAULT_BOLD);
        return view;
    }

    private Button button(String value, int color) {
        Button button = new Button(this);
        button.setText(value);
        button.setAllCaps(false);
        button.setTextSize(16);
        button.setTextColor(FG);
        button.setBackgroundTintList(null);
        button.setBackground(background(color, color == ACCENT ? ACCENT : BORDER));
        button.setTypeface(Typeface.DEFAULT, Typeface.BOLD);
        button.setPadding(dp(16), dp(14), dp(16), dp(14));
        button.setGravity(Gravity.CENTER);
        button.setMinHeight(dp(56));
        return button;
    }

    private GradientDrawable background(int fill, int stroke) {
        GradientDrawable shape = new GradientDrawable();
        shape.setColor(fill);
        shape.setCornerRadius(dp(10));
        shape.setStroke(dp(1), stroke);
        return shape;
    }

    private void styleInput(EditText input) {
        input.setBackgroundTintList(null);
        input.setBackground(background(SURFACE, BORDER));
        input.setPadding(dp(14), dp(12), dp(14), dp(12));
        input.setMinHeight(dp(56));
    }

    private LinearLayout.LayoutParams top(int margin) {
        LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        params.topMargin = dp(margin);
        return params;
    }

    private int dp(int value) { return Math.round(value * getResources().getDisplayMetrics().density); }

    @Override public void onBackPressed() {
        if (!busy && (wizard.step == SetupWizard.Step.DEBUGGING || wizard.step == SetupWizard.Step.CONNECT)) {
            wizard.back(); say("", MUTED); render(); return;
        }
        if (!busy) super.onBackPressed();
    }

    @Override protected void onDestroy() {
        io.shutdownNow();
        ui.removeCallbacksAndMessages(null);
        getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        super.onDestroy();
    }
}
