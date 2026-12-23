package uk.bmsupport.player;

import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.drawable.ColorDrawable;
import android.view.View;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import java.io.FileOutputStream;
import java.lang.reflect.Field;
import java.lang.reflect.Method;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.annotation.Config;
import static org.junit.Assert.*;

@RunWith(RobolectricTestRunner.class)
@Config(sdk = 34)
public class PhoneThemeFitTest {
    private FrameLayout home(boolean themed) throws Exception {
        MainActivity activity = Robolectric.buildActivity(MainActivity.class).get();
        SharedPreferences prefs = activity.getSharedPreferences("bmplayer", 0);
        prefs.edit().clear().putString(PlayerTheme.PREF, themed ? "test-theme" : "").commit();
        Field field = MainActivity.class.getDeclaredField("prefs");
        field.setAccessible(true); field.set(activity, prefs);
        if (themed) {
            Bitmap picture = Bitmap.createBitmap(192, 64, Bitmap.Config.ARGB_8888);
            try (FileOutputStream out = new FileOutputStream(PlayerTheme.file(activity))) {
                picture.compress(Bitmap.CompressFormat.PNG, 100, out);
            }
        }
        Method method = MainActivity.class.getDeclaredMethod("withHomeBackground", LinearLayout.class);
        method.setAccessible(true);
        return (FrameLayout) method.invoke(activity, new LinearLayout(activity));
    }

    @Test @Config(qualifiers = "sw540dp-w960dp-h540dp-land-mdpi")
    public void phoneFillsWholeScreenWithoutBordersOrCropping() throws Exception {
        FrameLayout frame = home(true);
        ImageView image = (ImageView) frame.getChildAt(0);
        assertEquals(ImageView.ScaleType.FIT_XY, image.getScaleType());
        frame.measure(View.MeasureSpec.makeMeasureSpec(1080, View.MeasureSpec.EXACTLY),
                View.MeasureSpec.makeMeasureSpec(540, View.MeasureSpec.EXACTLY));
        frame.layout(0, 0, 1080, 540);
        android.graphics.Rect bounds = image.getDrawable().getBounds();
        assertEquals("No left border", 0, bounds.left);
        assertEquals("No top border", 0, bounds.top);
        assertEquals("Picture fills full phone width", image.getWidth(), bounds.right);
        assertEquals("Picture fills full phone height", image.getHeight(), bounds.bottom);
    }

    @Test @Config(qualifiers = "sw540dp-w960dp-h540dp-land-mdpi")
    public void frameStillKeepsSubtleThemeColourBehindPicture() throws Exception {
        ThemePalette.Palette previous = ThemePalette.current;
        try {
            ThemePalette.current = ThemePalette.from("#D488A8");
            FrameLayout frame = home(true);
            assertEquals(0xFF3B2C38, ((ColorDrawable) frame.getBackground()).getColor());
        } finally { ThemePalette.current = previous; }
    }

    @Test @Config(qualifiers = "sw720dp-w960dp-h540dp-land-mdpi")
    public void tvBoxesKeepTheirExistingPictureFit() throws Exception {
        assertEquals(ImageView.ScaleType.CENTER_CROP, ((ImageView) home(true).getChildAt(0)).getScaleType());
    }

    @Test @Config(qualifiers = "sw540dp-w960dp-h540dp-land-television-xhdpi")
    public void tvBoxAt1080pNeverStretchesThemePicture() throws Exception {
        assertEquals(ImageView.ScaleType.CENTER_CROP, ((ImageView) home(true).getChildAt(0)).getScaleType());
    }

    @Test @Config(qualifiers = "sw540dp-w960dp-h540dp-land-mdpi")
    public void standardPhoneBackgroundIsUnchanged() throws Exception {
        assertEquals(ImageView.ScaleType.CENTER_CROP, ((ImageView) home(false).getChildAt(0)).getScaleType());
    }
}