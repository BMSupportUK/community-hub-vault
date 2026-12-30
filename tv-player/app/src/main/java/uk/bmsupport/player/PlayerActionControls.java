package uk.bmsupport.player;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.View;
import android.widget.*;
import org.json.JSONArray;
import org.json.JSONObject;

/** Both playback engines use the same action row, report dialog and channel-switch flow. */
final class PlayerActionControls {
    private PlayerActionControls() {}
    static String kind(Activity a) { String k = a.getIntent().getStringExtra("content_kind"); return k == null ? "live" : k; }
    static LinearLayout add(Activity a, FrameLayout root, Runnable boostChanged, Runnable report, Runnable swap) {
        return add(a, root, boostChanged, report, swap, null);
    }
    /** Films and episodes get a Subtitles button so viewers can switch them off or pick another track at any time. */
    static LinearLayout add(Activity a, FrameLayout root, Runnable boostChanged, Runnable report, Runnable swap, Runnable subtitles) {
        LinearLayout row = new LinearLayout(a); row.setOrientation(LinearLayout.HORIZONTAL);
        Button boost = button(a, "🔊 Sound booster: " + SoundBoost.label(a));
        boost.setOnClickListener(v -> {
            String id = SoundBoost.next(SoundBoost.current(a)); SoundBoost.set(a, id); boostChanged.run();
            boost.setText("🔊 Sound booster: " + SoundBoost.label(a));
            Toast.makeText(a, "Sound booster: " + SoundBoost.label(a) + ("high".equals(id) ? "\n" + SoundBoost.HIGH_NOTE : ""), Toast.LENGTH_SHORT).show();
        });
        if (!SoundBoost.fixed()) row.addView(boost);
        Button reportButton = button(a, "⚠ Report a problem"); reportButton.setOnClickListener(v -> report.run());
        Button swapButton = button(a, "⇄ Swap channel"); swapButton.setOnClickListener(v -> swap.run());
        Button subsButton = button(a, "💬 Subtitles"); subsButton.setOnClickListener(v -> { if (subtitles != null) subtitles.run(); });
        Button picButton = button(a, "⛶ Picture: " + FilmPicture.label(FilmPicture.current(a)));
        picButton.setOnClickListener(v -> {
            String id = FilmPicture.next(FilmPicture.current(a)); FilmPicture.set(a, id);
            picButton.setText("⛶ Picture: " + FilmPicture.label(id));
            if (a instanceof FilmPicture.Target) ((FilmPicture.Target) a).applyPicture();
        });
        for (Button b : new Button[]{reportButton, swapButton, subsButton, picButton}) {
            LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-2, -2); p.leftMargin = (int)(12 * a.getResources().getDisplayMetrics().density); row.addView(b, p);
        }
        picButton.setVisibility(PlayerControls.canSkip(kind(a)) && a instanceof FilmPicture.Target ? View.VISIBLE : View.GONE);
        subsButton.setVisibility(subtitles != null && !"live".equals(kind(a)) ? View.VISIBLE : View.GONE);
        reportButton.setVisibility(PlayerControls.canReport(kind(a)) ? View.VISIBLE : View.GONE);
        swapButton.setVisibility("live".equals(kind(a)) && !a.getIntent().hasExtra("catchup_prefix") ? View.VISIBLE : View.GONE);
        if (BoxVpn.present) {
            Button location = button(a, "🌐");
            location.setContentDescription("Change VPN location");
            if (android.os.Build.VERSION.SDK_INT >= 26) location.setTooltipText("Change VPN location");
            float density = a.getResources().getDisplayMetrics().density;
            LinearLayout.LayoutParams icon = new LinearLayout.LayoutParams((int)(48 * density), (int)(48 * density));
            icon.leftMargin = (int)(12 * density);
            location.setMinimumWidth(0); location.setMinimumHeight(0);
            location.setPadding(0, 0, 0, 0);
            location.setOnClickListener(v -> VpnLocationDialog.show(a));
            row.addView(location, icon);
        }
        FrameLayout.LayoutParams p = new FrameLayout.LayoutParams(-2, -2, Gravity.BOTTOM | Gravity.START);
        p.bottomMargin = (int)(84 * a.getResources().getDisplayMetrics().density); p.leftMargin = 24;
        root.addView(row, p); return row;
    }
    /** names = available subtitle tracks; selected = index in names, or -1 when off; choose gets -1 for Off. */
    static void pickSubtitles(Activity a, java.util.List<String> names, int selected, java.util.function.IntConsumer choose) {
        if (names.isEmpty()) { Toast.makeText(a, "This film or episode has no subtitles from your provider", Toast.LENGTH_LONG).show(); return; }
        String[] items = new String[names.size() + 1]; items[0] = "Off";
        for (int i = 0; i < names.size(); i++) items[i + 1] = names.get(i);
        new ThemeDialog.Builder(a).setTitle("Subtitles").setSingleChoiceItems(items, selected + 1, (d, which) -> { choose.accept(which - 1); d.dismiss(); })
            .setNegativeButton("Close", null).show();
    }
    static String trackName(String label, String lang, int n) {
        String l = label != null && !label.trim().isEmpty() ? label.trim() : null;
        String g = lang != null && !lang.isEmpty() && !"und".equals(lang) ? new java.util.Locale(lang).getDisplayLanguage(java.util.Locale.UK) : null;
        if (l != null && g != null && !l.toLowerCase(java.util.Locale.ROOT).contains(g.toLowerCase(java.util.Locale.ROOT))) return l + " (" + g + ")";
        if (l != null) return l; if (g != null) return g; return "Subtitles " + n;
    }
    static Button button(Activity a, String text) {
        Button b = new Button(a); b.setAllCaps(false); b.setText(text);
        float d = a.getResources().getDisplayMetrics().density;
        android.graphics.drawable.GradientDrawable normal = new android.graphics.drawable.GradientDrawable();
        normal.setColor((ThemePalette.surface() & 0xFFFFFF) | 0xB3000000); normal.setCornerRadius(12*d);
        android.graphics.drawable.GradientDrawable focused = new android.graphics.drawable.GradientDrawable();
        focused.setColor((ThemePalette.surface() & 0xFFFFFF) | 0xB3000000); focused.setCornerRadius(12*d); focused.setStroke((int)(FocusStyle.ring(3)*d), FocusStyle.colour(ThemePalette.accent()));
        b.setBackground(normal); b.setTextColor(0xFFFFFFFF); b.setOnFocusChangeListener((v, has) -> v.setBackground(has ? focused : normal)); return b;
    }
    static void report(Activity a) {
        String title = a.getIntent().getStringExtra("content_name"); if (title == null) title = "";
        String rk = a.getIntent().getStringExtra("report_kind");
        String kind = rk != null ? rk : "live".equals(kind(a)) ? "live" : "film".equals(kind(a)) ? "film" : "series";
        String cat = a.getIntent().getStringExtra("report_category");
        PlayerActivity.ReportBox rb = PlayerActivity.buildReportBox(a, title, kind, cat);
        AlertDialog dialog = new ThemeDialog.Builder(a).setView(rb.box).create();
        rb.cancel.setOnClickListener(v -> dialog.dismiss());
        rb.issue.setOnEditorActionListener((tv, action, e) -> { if (action == android.view.inputmethod.EditorInfo.IME_ACTION_SEND) { rb.send.performClick(); return true; } return false; });
        final String finalTitle = title;
        rb.send.setOnClickListener(v -> {
            String msg = rb.issue.getText().toString().trim();
            if (msg.length() < 3) { rb.issue.setError("Please type a short description"); return; }
            v.setEnabled(false);
            String token = PlayerActivity.prefs(a).getString("token", "");
            new Thread(() -> {
                String error = null;
                try {
                    JSONObject body = new JSONObject().put("action", "report").put("device_token", token).put("kind", kind)
                        .put("title", finalTitle).put("issue", msg).put("device", String.valueOf(a.getIntent().getStringExtra("report_device")))
                        .put("version", String.valueOf(a.getIntent().getStringExtra("report_version")));
                    if (cat != null && !cat.isEmpty()) body.put("category", cat);
                    Net.postJson(Net.SITE + "/api/public/player", body.toString());
                } catch (Exception e) {
                    String m = String.valueOf(e.getMessage()); int i = m.indexOf("\"error\":\"");
                    error = i >= 0 ? m.substring(i + 9, Math.max(i + 9, m.indexOf('"', i + 9))) : "Couldn't send your report. Check your internet and try again.";
                }
                String result = error;
                new Handler(Looper.getMainLooper()).post(() -> {
                    if (a.isFinishing()) return;
                    if (result != null) { rb.send.setEnabled(true); Toast.makeText(a, result, Toast.LENGTH_LONG).show(); return; }
                    dialog.dismiss(); Toast.makeText(a, "Thanks – a support ticket has been opened. You'll find replies at bmsupport.uk/tickets", Toast.LENGTH_LONG).show();
                });
            }).start();
        });
        dialog.show(); if (dialog.getWindow() != null) dialog.getWindow().setSoftInputMode(PlayerActivity.reportInputMode());
    }
    /** Opens the first working backup version of this channel by itself; false when there is none. */
    static boolean autoBackup(Activity a, Runnable release) {
        try {
            String raw = a.getIntent().getStringExtra("swap_options");
            JSONArray options = new JSONArray(raw == null ? "[]" : raw);
            for (int i = 0; i < options.length(); i++) {
                JSONObject o = options.getJSONObject(i);
                if (o.optBoolean("down")) continue;
                JSONArray urls = o.getJSONArray("urls"); if (urls.length() == 0) continue;
                String[] next = new String[urls.length()]; for (int j=0;j<next.length;j++) next[j]=urls.getString(j);
                BufferReporter.swap(a, a.getIntent().getStringExtra("content_id"), a.getIntent().getStringExtra("content_name"), o.getString("name"), "auto_backup", a.getIntent().getStringExtra("event_name"));
                Intent intent = new Intent(a.getIntent()).setClass(a, PlayerActivity.class); intent.removeExtra("carried"); intent.removeExtra("backup_first");
                if (!a.getIntent().hasExtra("return_urls")) {
                    // Remember the original channel so the backup tries it again after 10 minutes.
                    intent.putExtra("return_id", a.getIntent().getStringExtra("content_id")).putExtra("return_name", a.getIntent().getStringExtra("content_name"))
                        .putExtra("return_recovery", a.getIntent().getStringExtra("recovery_name"));
                    String[] orig = a.getIntent().getStringArrayExtra("urls");
                    intent.putExtra("return_urls", orig != null ? orig : new String[]{a.getIntent().getStringExtra("url")});
                }
                intent.putExtra("content_id", o.getString("id")).putExtra("content_name", o.getString("name"))
                    .putExtra("recovery_name", o.optString("recovery_name", o.getString("name"))).putExtra("urls", next).putExtra("url", next[0]);
                intent.removeExtra("sd_urls"); intent.removeExtra("sd_name");
                Toast.makeText(a, "Channel kept dropping – switched to backup: " + o.getString("name"), Toast.LENGTH_LONG).show();
                release.run(); a.startActivity(intent); a.finish();
                return true;
            }
        } catch (Exception ignored) {}
        return false;
    }

    /** True when Swap channel has at least one other version that is not marked Not working. */
    static boolean hasSwap(Activity a) {
        try {
            String raw = a.getIntent().getStringExtra("swap_options");
            JSONArray options = new JSONArray(raw == null ? "[]" : raw);
            for (int i = 0; i < options.length(); i++) { JSONObject o = options.optJSONObject(i); if (o != null && !o.optBoolean("down")) return true; }
        } catch (Exception ignored) {}
        return false;
    }

    static final long RETURN_MS = 600_000;
    /** On a backup channel: reopen the original channel (ready to fall back again if it still fails). */
    static void returnToOriginal(Activity a, Runnable release) {
        String[] urls = a.getIntent().getStringArrayExtra("return_urls");
        if (urls == null || urls.length == 0 || urls[0] == null || a.isFinishing()) return;
        String name = a.getIntent().getStringExtra("return_name");
        Intent intent = new Intent(a.getIntent()).setClass(a, PlayerActivity.class); intent.removeExtra("carried");
        intent.putExtra("content_id", a.getIntent().getStringExtra("return_id")).putExtra("content_name", name)
            .putExtra("recovery_name", a.getIntent().getStringExtra("return_recovery")).putExtra("urls", urls).putExtra("url", urls[0]);
        intent.removeExtra("return_urls"); intent.removeExtra("return_id"); intent.removeExtra("return_name"); intent.removeExtra("return_recovery");
        Toast.makeText(a, "Trying " + (name == null ? "the original channel" : name) + " again", Toast.LENGTH_SHORT).show();
        release.run(); a.startActivity(intent); a.finish();
    }

    static void swap(Activity a, boolean auto, Runnable release) {
        JSONArray options;
        try { String raw = a.getIntent().getStringExtra("swap_options"); options = new JSONArray(raw == null ? "[]" : raw); } catch (Exception e) { options = new JSONArray(); }
        if (options.length() == 0) { if (!auto) Toast.makeText(a, "No other versions of this channel found", Toast.LENGTH_SHORT).show(); return; }
        final JSONArray choices = options;
        String[] names = new String[options.length()];
        for (int i=0;i<names.length;i++) names[i] = options.optJSONObject(i).optString("label", options.optJSONObject(i).optString("name"));
        new ThemeDialog.Builder(a).setTitle(auto ? "This channel is struggling — swap to another?" : "Swap channel")
            .setItems(names, (dialog, index) -> {
                try {
                    JSONObject selected = choices.getJSONObject(index);
                    if (selected.optBoolean("down")) { Toast.makeText(a, "That channel is marked Not working — try another", Toast.LENGTH_SHORT).show(); return; }
                    JSONArray urls = selected.getJSONArray("urls"); if (urls.length() == 0) return;
                    String[] next = new String[urls.length()]; for (int j=0;j<next.length;j++) next[j]=urls.getString(j);
                    BufferReporter.swap(a, a.getIntent().getStringExtra("content_id"), a.getIntent().getStringExtra("content_name"), selected.getString("name"), auto ? "auto" : "manual", a.getIntent().getStringExtra("event_name"));
                    Intent intent = new Intent(a.getIntent()).setClass(a, PlayerActivity.class); intent.removeExtra("carried");
                    intent.putExtra("content_id", selected.getString("id")).putExtra("content_name", selected.getString("name"))
                        .putExtra("recovery_name", selected.getString("recovery_name")).putExtra("urls", next).putExtra("url", next[0]);
                    intent.removeExtra("sd_urls"); intent.removeExtra("sd_name"); release.run(); a.startActivity(intent); a.finish();
                } catch (Exception ignored) {}
            }).setNegativeButton("Keep watching", null).show();
    }
}