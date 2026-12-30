package uk.bmsupport.player;

import android.app.Activity;
import android.graphics.Typeface;
import android.os.Handler;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import java.util.ArrayList;
import java.util.List;

/**
 * Shown when every reconnect and both engines have failed: the player stays open with a plain
 * reason and what to do next, instead of dropping the customer back to the menu.
 */
final class PlaybackFailedPanel {
    static final String RETRY = "retry", SWAP = "swap", REPORT = "report", CHECK = "check", CLOSE = "close";
    static final long ONLINE_CHECK_MS = 10000;
    interface Handle { void act(String id); }

    /** Buttons per kind: Swap channel only on live with another version; no Report on catch up; Check my connection closes the player and opens the check. */
    static List<String> actions(String kind, boolean canSwap, boolean canReport) {
        List<String> l = new ArrayList<>();
        l.add(RETRY);
        if ("live".equals(kind) && canSwap) l.add(SWAP);
        if (canReport) l.add(REPORT);
        l.add(CHECK);
        l.add(CLOSE);
        return l;
    }
    static String label(String id) {
        if (RETRY.equals(id)) return "↻ Try again";
        if (SWAP.equals(id)) return "⇄ Swap channel";
        if (REPORT.equals(id)) return "⚠ Report a problem";
        if (CHECK.equals(id)) return "📶 Check my connection";
        return "✕ Close";
    }

    private final FrameLayout view;
    private final TextView message;
    private final Handler ui;
    private Runnable onlineCheck;
    private boolean shown = true;

    private PlaybackFailedPanel(Activity a, FrameLayout root, Handler ui, String name, String text, List<String> actions, Handle handle) {
        this.ui = ui;
        float d = a.getResources().getDisplayMetrics().density;
        view = new FrameLayout(a);
        view.setBackgroundColor(0xE6000000);
        view.setClickable(true);
        LinearLayout box = new LinearLayout(a); box.setOrientation(LinearLayout.VERTICAL); box.setGravity(Gravity.CENTER_HORIZONTAL);
        TextView title = new TextView(a);
        title.setText(name == null || name.trim().isEmpty() ? "Couldn't play this" : "Couldn't play " + name.trim());
        title.setTextSize(24); title.setTypeface(Typeface.DEFAULT_BOLD); title.setTextColor(0xFFFFFFFF); title.setGravity(Gravity.CENTER);
        title.setMaxLines(2); title.setEllipsize(android.text.TextUtils.TruncateAt.END);
        box.addView(title, new LinearLayout.LayoutParams(-1, -2));
        message = new TextView(a);
        message.setText(text); message.setTextSize(18); message.setTextColor(0xFFE5E7EB); message.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams mp = new LinearLayout.LayoutParams(-1, -2); mp.topMargin = (int) (12 * d); mp.bottomMargin = (int) (18 * d);
        box.addView(message, mp);
        Button first = null;
        for (String id : actions) {
            Button b = PlayerActionControls.button(a, label(id));
            b.setTextSize(18); b.setFocusable(true);
            b.setOnClickListener(v -> handle.act(id));
            LinearLayout.LayoutParams bp = new LinearLayout.LayoutParams((int) (320 * d), -2); bp.topMargin = (int) (8 * d);
            box.addView(b, bp);
            if (first == null) first = b;
        }
        FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams((int) (560 * d), -2, Gravity.CENTER);
        view.addView(box, lp);
        root.addView(view, new FrameLayout.LayoutParams(-1, -1));
        if (first != null) { final Button f = first; f.post(f::requestFocus); }
    }

    static PlaybackFailedPanel show(Activity a, FrameLayout root, Handler ui, String name, String text, List<String> actions, Handle handle) {
        return new PlaybackFailedPanel(a, root, ui, name, text, actions, handle);
    }

    boolean shown() { return shown; }
    void message(String text) { if (shown) message.setText(text); }
    void hide() {
        shown = false;
        if (onlineCheck != null) ui.removeCallbacks(onlineCheck);
        onlineCheck = null;
        if (view.getParent() instanceof android.view.ViewGroup) ((android.view.ViewGroup) view.getParent()).removeView(view);
    }

    /** No internet was the reason: look every ten seconds and try again by itself once it is back. */
    void retryWhenOnline(Runnable retry) {
        if (!shown || onlineCheck != null) return;
        onlineCheck = new Runnable() {
            @Override public void run() {
                if (!shown) return;
                final Runnable self = this;
                new Thread(() -> {
                    boolean back = NetworkWait.connected(view.getContext()) && PlaybackProblem.siteReachable();
                    ui.post(() -> { if (!shown) return; if (back) retry.run(); else ui.postDelayed(self, ONLINE_CHECK_MS); });
                }).start();
            }
        };
        ui.postDelayed(onlineCheck, ONLINE_CHECK_MS);
    }
}
