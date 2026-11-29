package uk.bmsupport.player;

import android.content.Context;

/** Film/episode picture size: starts on Stretch (full screen, nothing cut off); the player's Picture button cycles Stretch → Fit → Zoom, remembered per device. */
final class FilmPicture {
    private FilmPicture() {}
    static final String[] IDS = {"stretch", "fit", "zoom"};
    static final String[] LABELS = {"Stretch", "Fit", "Zoom"};
    interface Target { void applyPicture(); }
    static String next(String id) { for (int i = 0; i < IDS.length; i++) if (IDS[i].equals(id)) return IDS[(i + 1) % IDS.length]; return IDS[0]; }
    static String norm(String id) { for (String s : IDS) if (s.equals(id)) return s; return "stretch"; }
    static String label(String id) { String n = norm(id); for (int i = 0; i < IDS.length; i++) if (IDS[i].equals(n)) return LABELS[i]; return LABELS[0]; }
    static String current(Context c) { return norm(PlayerActivity.prefs(c).getString("film_picture", "stretch")); }
    static void set(Context c, String id) { PlayerActivity.prefs(c).edit().putString("film_picture", norm(id)).apply(); }
}
