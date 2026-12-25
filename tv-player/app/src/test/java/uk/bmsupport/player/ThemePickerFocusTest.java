package uk.bmsupport.player;

import android.app.Dialog;
import android.content.SharedPreferences;
import android.view.View;
import android.view.ViewGroup;
import android.widget.ListView;
import java.lang.reflect.Field;
import java.lang.reflect.Method;
import org.json.JSONArray;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.Shadows;
import org.robolectric.annotation.Config;
import org.robolectric.shadows.ShadowDialog;
import static org.junit.Assert.*;

@RunWith(RobolectricTestRunner.class)
@Config(sdk = 34)
public class ThemePickerFocusTest {
    private ListView findList(View view) {
        if (view instanceof ListView) return (ListView) view;
        if (view instanceof ViewGroup) {
            ViewGroup group = (ViewGroup) view;
            for (int i = 0; i < group.getChildCount(); i++) {
                ListView list = findList(group.getChildAt(i));
                if (list != null) return list;
            }
        }
        return null;
    }

    private void opening(String selected, String expected, int position) throws Exception {
        MainActivity activity = Robolectric.buildActivity(MainActivity.class).get();
        SharedPreferences prefs = activity.getSharedPreferences("bmplayer", 0);
        prefs.edit().clear().putString(PlayerTheme.PREF, selected).commit();
        Field field = MainActivity.class.getDeclaredField("prefs");
        field.setAccessible(true); field.set(activity, prefs);
        JSONArray themes = new JSONArray("[{\"id\":\"cannon\",\"name\":\"Cannon Fodder\",\"group\":\"Gaming\"},{\"id\":\"soccer\",\"name\":\"Sensible Soccer\",\"group\":\"Gaming\"}]");
        Method method = MainActivity.class.getDeclaredMethod("themePicker", JSONArray.class);
        method.setAccessible(true); method.invoke(activity, themes);
        Dialog dialog = ShadowDialog.getLatestDialog();
        try {
            Shadows.shadowOf(android.os.Looper.getMainLooper()).idle();
            ListView list = findList(dialog.getWindow().getDecorView());
            assertNotNull(list);
            assertTrue("Theme list receives focus, not Close", list.hasFocus());
            assertEquals(position, list.getCheckedItemPosition());
            assertEquals(position, list.getSelectedItemPosition());
            assertEquals(expected, list.getSelectedItem().toString());
            assertEquals("Opening never changes the saved theme", selected, prefs.getString(PlayerTheme.PREF, ""));
        } finally { dialog.dismiss(); }
    }

    @Test public void opensOnCurrentlySetTheme() throws Exception {
        opening("soccer", "Sensible Soccer", 1);
    }

    @Test public void standardOpensOnStandard() throws Exception {
        opening("", "Standard (BM Player)", 0);
    }
}