package uk.bmsupport.player;

import android.app.AlertDialog;
import android.content.Context;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.StateListDrawable;
import android.view.View;
import android.view.ViewGroup;
import android.widget.TextView;

/** Native dialogs keep their actions and focus behaviour, with the same soft menu palette. */
final class ThemeDialog {
    private ThemeDialog() {}
    static final class Builder extends AlertDialog.Builder {
        Builder(Context context) { super(context); }
        @Override public AlertDialog create() {
            AlertDialog dialog=super.create();
            dialog.setOnShowListener(ignored -> style(dialog));
            return dialog;
        }
    }
    private static void style(AlertDialog dialog) {
        if(dialog.getWindow()==null)return;
        GradientDrawable background=new GradientDrawable();background.setColor(ThemePalette.surface());background.setCornerRadius(14*dialog.getContext().getResources().getDisplayMetrics().density);
        dialog.getWindow().setBackgroundDrawable(background);
        widgets(dialog.getWindow().getDecorView());
        for(int which:new int[]{AlertDialog.BUTTON_POSITIVE,AlertDialog.BUTTON_NEGATIVE,AlertDialog.BUTTON_NEUTRAL}) {
            android.widget.Button button=dialog.getButton(which);
            if(button!=null)button.setTextColor(0xFFF1F5F9);
        }
        if(dialog.getListView()!=null) {
            GradientDrawable selected=new GradientDrawable();selected.setColor(ThemePalette.current.raised);selected.setStroke((int)(3*dialog.getContext().getResources().getDisplayMetrics().density),ThemePalette.accent());
            StateListDrawable selector=new StateListDrawable();selector.addState(new int[]{android.R.attr.state_pressed},selected);selector.addState(new int[]{android.R.attr.state_focused},selected);selector.addState(new int[]{android.R.attr.state_selected},selected);selector.addState(new int[]{},new android.graphics.drawable.ColorDrawable(android.graphics.Color.TRANSPARENT));
            dialog.getListView().setSelector(selector);
        }
    }
    static void widgets(View view){
        android.content.res.ColorStateList accent=android.content.res.ColorStateList.valueOf(ThemePalette.accent());
        if(view instanceof android.widget.CompoundButton){
            android.widget.CompoundButton button=(android.widget.CompoundButton)view;
            android.content.res.ColorStateList choice=new android.content.res.ColorStateList(new int[][]{new int[]{android.R.attr.state_checked},new int[]{}},new int[]{ThemePalette.accent(),ThemePalette.current.track});
            button.setButtonTintList(choice);
            if(button instanceof android.widget.Switch){((android.widget.Switch)button).setThumbTintList(choice);((android.widget.Switch)button).setTrackTintList(choice);}
        }
        if(view instanceof android.widget.ProgressBar){android.widget.ProgressBar bar=(android.widget.ProgressBar)view;bar.setProgressTintList(accent);bar.setIndeterminateTintList(accent);bar.setProgressBackgroundTintList(android.content.res.ColorStateList.valueOf(ThemePalette.current.track));}
        if(view instanceof android.widget.SeekBar)((android.widget.SeekBar)view).setThumbTintList(accent);
        if(view instanceof ViewGroup){ViewGroup group=(ViewGroup)view;for(int i=0;i<group.getChildCount();i++)widgets(group.getChildAt(i));}
    }
}
