package uk.bmsupport.player;

import android.animation.ObjectAnimator;
import android.animation.AnimatorSet;
import android.animation.StateListAnimator;
import android.view.View;

/** Customer-chosen selection highlight (Settings › Selection highlight): Standard, or Strong for a thicker bright outline and a slight lift. */
final class FocusStyle {
    static final String PREF = "focus_style";
    static final float LIFT = 1.04f;
    static volatile boolean strong;

    static void load(android.content.SharedPreferences prefs) { strong = "strong".equals(prefs.getString(PREF, "standard")); }
    /** Outline width in dp: Strong doubles it. */
    static int ring(int standardDp) { return ring(standardDp, strong); }
    static int ring(int standardDp, boolean strong) { return strong ? standardDp * 2 : standardDp; }
    /** Outline colour: Strong uses white so it stands out on every theme. */
    static int colour(int accent) { return colour(accent, strong); }
    static int colour(int accent, boolean strong) { return strong ? 0xFFFFFFFF : accent; }
    static String label() { return strong ? "Strong" : "Standard"; }

    /** Strong only: the focused view grows slightly. A state animator, so it never replaces a screen's own focus listener. */
    static void lift(View v) {
        if (!strong || v == null) return;
        StateListAnimator a = new StateListAnimator();
        a.addState(new int[]{android.R.attr.state_focused}, scale(v, LIFT));
        a.addState(new int[]{}, scale(v, 1f));
        v.setStateListAnimator(a);
    }
    private static AnimatorSet scale(View v, float to) {
        AnimatorSet s = new AnimatorSet();
        s.playTogether(ObjectAnimator.ofFloat(v, View.SCALE_X, to).setDuration(90), ObjectAnimator.ofFloat(v, View.SCALE_Y, to).setDuration(90));
        return s;
    }
    private FocusStyle() {}
}
