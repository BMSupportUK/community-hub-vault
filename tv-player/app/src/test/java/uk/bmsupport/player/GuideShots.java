package uk.bmsupport.player;

import android.app.Activity;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.os.Looper;
import android.view.View;
import org.junit.Assume;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.annotation.Config;
import org.robolectric.annotation.GraphicsMode;

import java.io.File;
import java.io.FileOutputStream;
import java.lang.reflect.Method;
import java.lang.reflect.Field;
import org.robolectric.annotation.Implements;
import org.robolectric.annotation.Implementation;
import android.widget.*;
import android.view.ViewGroup;
import org.json.*;
import java.net.URL;
import java.net.URLConnection;
import java.net.URLStreamHandler;

import static org.robolectric.Shadows.shadowOf;

/**
 * Draws real BM Player screens to PNG files for the customer user guide. Not a test: it only runs
 * when BM_GUIDE_SHOTS names an output folder and a sample-data server is listening on 127.0.0.1:8899,
 * so the normal suite skips it.
 */
@RunWith(RobolectricTestRunner.class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = 34, qualifiers = "w960dp-h540dp-land-television-xhdpi", shadows = {GuideShots.NoVlc.class})
public class GuideShots {
    @Implements(VlcPreview.class)
    public static class NoVlc {
        @Implementation protected void __constructor__(android.content.Context c, ViewGroup host, int index, String[] urls, boolean radio, VlcPreview.Listener l, VlcPreview.Session carried) {}
        @Implementation protected void close() {}
        @Implementation protected void stop() {}
        @Implementation protected boolean isPlaying() { return false; }
    }
    static final String OUT = System.getenv("BM_GUIDE_SHOTS");
    static boolean routed;

    static void route() {
        if (routed) return; routed = true;
        URL.setURLStreamHandlerFactory(protocol -> !"https".equals(protocol) ? null : new URLStreamHandler() {
            @Override protected URLConnection openConnection(URL u) throws java.io.IOException {
                return new URL("http", "127.0.0.1", 8899, u.getFile()).openConnection();
            }
        });
    }

    static void settle(int rounds) throws Exception {
        for (int i = 0; i < rounds; i++) { shadowOf(Looper.getMainLooper()).idleFor(java.time.Duration.ofMillis(150)); Thread.sleep(100); }
        shadowOf(Looper.getMainLooper()).idle();
    }

    static void shot(View root, String name) throws Exception {
        int w = 1920, h = 1080;
        root.measure(View.MeasureSpec.makeMeasureSpec(w, View.MeasureSpec.EXACTLY), View.MeasureSpec.makeMeasureSpec(h, View.MeasureSpec.EXACTLY));
        root.layout(0, 0, w, h);
        Bitmap b = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
        root.draw(new Canvas(b));
        try (FileOutputStream o = new FileOutputStream(new File(OUT, name + ".png"))) { b.compress(Bitmap.CompressFormat.PNG, 100, o); }
    }

    static Object call(Object target, String name, Class<?>[] types, Object... args) throws Exception {
        Method m = MainActivity.class.getDeclaredMethod(name, types); m.setAccessible(true); return m.invoke(target, args);
    }

    static void dialog(String name) throws Exception {
        android.app.Dialog d = org.robolectric.shadows.ShadowDialog.getLatestDialog();
        if (d == null || !d.isShowing()) { System.out.println("NO DIALOG for " + name); return; }
        View v = d.getWindow().getDecorView();
        v.measure(View.MeasureSpec.makeMeasureSpec(1920, View.MeasureSpec.AT_MOST), View.MeasureSpec.makeMeasureSpec(1080, View.MeasureSpec.AT_MOST));
        v.layout(0, 0, v.getMeasuredWidth(), v.getMeasuredHeight());
        Bitmap b = Bitmap.createBitmap(Math.max(1, v.getMeasuredWidth()), Math.max(1, v.getMeasuredHeight()), Bitmap.Config.ARGB_8888);
        v.draw(new Canvas(b));
        try (FileOutputStream o = new FileOutputStream(new File(OUT, name + "@dlg.png"))) { b.compress(Bitmap.CompressFormat.PNG, 100, o); }
        d.dismiss(); settle(2);
    }
    interface Step { void run() throws Exception; }
    MainActivity a;
    void step(String name, Step s) {
        try { s.run(); settle(25); shot(a.getWindow().getDecorView(), name); System.out.println("SHOT " + name); }
        catch (Throwable t) { Throwable c = t.getCause() != null ? t.getCause() : t; System.out.println("FAIL " + name + ": " + c); c.printStackTrace(System.out); }
    }
    void run(String m) throws Exception { call(a, m, new Class<?>[0]); }
    void run(String m, String arg) throws Exception { call(a, m, new Class<?>[]{String.class}, arg); }

    @Test public void walk() throws Exception {
        Assume.assumeTrue(OUT != null);
        route();
        SharedPreferences p = RuntimeEnvironment.getApplication().getSharedPreferences("bmplayer", 0);
        p.edit().clear().putString("token", "guide-token").putString("unlocked_for", "guide-token")
                .putString("user", "bmsample01").putString("pass", "sample").putString("dns", "http://127.0.0.1:8899")
                .putBoolean(InstallPin.PREF, true).commit();
        PlayerApplication.pinPassed = true;
        Field st = MainActivity.class.getDeclaredField("startupPlaylists"); st.setAccessible(true);
        Field started = StartupPlaylists.class.getDeclaredField("started"); started.setAccessible(true); started.setBoolean(st.get(null), true);
        a = Robolectric.buildActivity(MainActivity.class).setup().get();
        settle(30);
        p.edit().putString("fav", Net.get("http://127.0.0.1:8899/fixture/favs"))
           .putLong("refreshed_live", System.currentTimeMillis()).putLong("refreshed_film", System.currentTimeMillis()).putLong("refreshed_series", System.currentTimeMillis()).commit();
        run("showHome"); settle(5);
        step("home", () -> {});
        step("films", () -> run("browse", "film"));
        step("sort", () -> { clickText(a.getWindow().getDecorView(), "⇅"); }); dialog("sort");
        MainActivity.Item film = new MainActivity.Item("film", "5000", "The Last Lighthouse (2026)", "mp4", "Cinema");
        film.poster = "http://127.0.0.1:8899/img/poster/f0.jpg";
        MainActivity.Item ser = new MainActivity.Item("series", "7000", "Harbour Lights", "", "Drama");
        ser.poster = "http://127.0.0.1:8899/img/poster/s0.jpg"; ser.wide = "http://127.0.0.1:8899/img/wide/s0.jpg";
        step("film-detail", () -> call(a, "showFilm", new Class<?>[]{MainActivity.Item.class}, film));
        step("vote", () -> call(a, "showVote", new Class<?>[]{MainActivity.Item.class}, film)); dialog("vote");
        step("series", () -> run("browse", "series"));
        step("series-detail", () -> call(a, "showSeries", new Class<?>[]{MainActivity.Item.class}, ser));
        step("season", () -> { clickText(a.getWindow().getDecorView(), "Season 1 ▾"); }); dialog("season");
        step("settings", () -> run("showSettings"));
        step("text-size", () -> clickBox("Text size")); dialog("text-size");
        step("highlight", () -> clickBox("Selection highlight")); dialog("highlight");
        step("parental", () -> run("parentalControl")); dialog("parental");
        step("order", () -> run("editCategoryOrder", "film")); dialog("order");
        step("settings-lower", () -> { run("showSettings"); settle(2); ScrollView sc = scroll(a.getWindow().getDecorView()); if (sc != null) sc.scrollTo(0, 500); });
        step("settings-bottom", () -> { run("showSettings"); settle(2); ScrollView sc = scroll(a.getWindow().getDecorView()); if (sc != null) sc.fullScroll(View.FOCUS_DOWN); });
        step("time-format", () -> clickBox("Time format")); dialog("time-format");
        step("buffer", () -> clickBox("Buffer size")); dialog("buffer");
        step("decoder", () -> clickBox("Decoder")); dialog("decoder");
        step("format", () -> clickBox("Stream format")); dialog("format");
        step("agent", () -> clickBox("User agent")); dialog("agent");
        step("catchup-starts", () -> clickBox("Catch-up starts")); dialog("catchup-starts");
        step("account", () -> run("accountInfo")); dialog("account");
        step("search", () -> run("chooseHomeSearch")); dialog("search");
        step("search-results", () -> call(a, "runSearch", new Class<?>[]{String.class, String.class}, "all", "harbour")); dialog("search-results");
        step("favs", () -> call(a, "showSaved", new Class<?>[]{String.class, String.class}, "fav", "Favourites"));
        step("favs-films", () -> clickText(a.getWindow().getDecorView(), "🎬 Movies (6)"));
        step("favs-series", () -> clickText(a.getWindow().getDecorView(), "🎞 Series (4)"));
        JSONArray recent = new JSONArray(p.getString("fav", "[]"));
        p.edit().putString("recent", recent.toString()).commit();
        for(int i=0;i<recent.length();i++) {
            JSONObject it=recent.getJSONObject(i);
            if("film".equals(it.optString("kind"))) {
                String k = (String)call(a,"watchKey",new Class<?>[]{String.class,String.class},it.optString("kind"),it.optString("id"));
                p.edit().putLong(k+":position",1200000+i*150000).putLong(k+":duration",6720000).commit();
            }
        }
        step("recent", () -> call(a, "showSaved", new Class<?>[]{String.class, String.class}, "recent", "Recently watched"));
        step("continue", () -> run("showContinue"));
        step("sports", () -> run("showSports"));
        step("sports-categories", () -> run("showSportsCategories")); dialog("sports-categories");
        step("playlist", () -> {
            Field f = MainActivity.class.getDeclaredField("plRows"); f.setAccessible(true);
            java.util.Map<String, PlaylistBars.Row> rows = (java.util.Map<String, PlaylistBars.Row>) f.get(a);
            PlaylistBars.Row l = new PlaylistBars.Row("live", "Live TV", "channels", 8000); l.state=PlaylistBars.DONE; l.total=8000; rows.put("live",l);
            PlaylistBars.Row m = new PlaylistBars.Row("film", "Movies", "films", 12000); m.state=PlaylistBars.DOWNLOADING; m.received=6400; m.bytes=4600000; rows.put("film",m);
            PlaylistBars.Row s2 = new PlaylistBars.Row("series", "Series", "series", 8000); rows.put("series",s2);
            Field q= MainActivity.class.getDeclaredField("plQueued"); q.setAccessible(true); ((java.util.Set<String>)q.get(a)).addAll(java.util.Arrays.asList("live","film","series"));
            run("showPlaylistDialog");
        }); dialog("playlist");
        step("link", () -> run("showLink"));
        step("install-pin", () -> run("showInstallPin"));
        p.edit().putString("unlocked_for", "guide-token").commit(); PlayerApplication.pinPassed=true;
        step("live", () -> run("browse", "live"));
        step("live-categories", () -> { run("showPanel"); Field f = MainActivity.class.getDeclaredField("channelDrawer"); f.setAccessible(true); Object v = f.get(a); Method m = v.getClass().getDeclaredMethod("showCategories"); m.setAccessible(true); m.invoke(v); });

        step("catchup-pick", () -> { run("showHome"); settle(2); run("pickCatchupChannel"); }); dialog("catchup-pick");
        MainActivity.Item ch = new MainActivity.Item("live", "1001", "North One", "ts", "UK | Free to air"); ch.archiveDays=7;
        step("catchup", () -> call(a,"showCatchup",new Class<?>[]{MainActivity.Item.class,Runnable.class}, ch,(Runnable) () -> {}));
        step("reminder", () -> call(a,"confirmAddReminder",new Class<?>[]{MainActivity.Item.class,String.class,long.class,Runnable.class}, ch,"Evening News",System.currentTimeMillis()/1000+7200, (Runnable) () -> {})); dialog("reminder");
    }
    static boolean clickText(View v, String text) {
        if (v instanceof TextView && ((TextView)v).getText().toString().equals(text)) return v.performClick();
        if (v instanceof ViewGroup) for(int i=0;i<((ViewGroup)v).getChildCount();i++) if (clickText(((ViewGroup)v).getChildAt(i),text)) return true;
        return false;
    }
    void clickBox(String label) throws Exception {
        run("showSettings"); settle(2);
        TextView v = findText(a.getWindow().getDecorView(), label);
        if(v==null) {System.out.println("NO TEXT: " + label);return;}
        View p=v; while(p!=null&&!p.isClickable()) p=p.getParent() instanceof View ? (View)p.getParent() : null;
        if(p!=null)p.performClick();
    }
    static TextView findText(View v,String label) {
        if(v instanceof TextView && ((TextView)v).getText().toString().equals(label))return (TextView)v;
        if(v instanceof ViewGroup) for(int i=0;i<((ViewGroup)v).getChildCount();i++){TextView t=findText(((ViewGroup)v).getChildAt(i),label);if(t!=null)return t;}return null;
    }
    static ScrollView scroll(View v) {
        if(v instanceof ScrollView)return (ScrollView)v;
        if(v instanceof ViewGroup)for(int i=0;i<((ViewGroup)v).getChildCount();i++){ScrollView s=scroll(((ViewGroup)v).getChildAt(i));if(s!=null)return s;}return null;
    }
}
