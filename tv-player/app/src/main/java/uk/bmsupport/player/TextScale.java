package uk.bmsupport.player;

/** Customer-chosen text size (Settings › Text size). Standard is the size the app has always used. */
final class TextScale {
    static final String PREF = "text_size";
    static final String[] IDS = {"standard", "large", "xlarge"};
    static final String[] LABELS = {"Standard", "Large", "Extra large"};
    /** Phones show the TV layout shrunk sideways, so their text stops at Large to stay on the screen. */
    static final float PHONE_MAX = 1.15f;

    static float factor(String id, boolean phone) {
        float f = "xlarge".equals(id) ? 1.3f : "large".equals(id) ? 1.15f : 1f;
        return phone ? Math.min(f, PHONE_MAX) : f;
    }
    static String label(String id) {
        for (int i = 0; i < IDS.length; i++) if (IDS[i].equals(id)) return LABELS[i];
        return LABELS[0];
    }
    static int index(String id) {
        for (int i = 0; i < IDS.length; i++) if (IDS[i].equals(id)) return i;
        return 0;
    }
    private TextScale() {}
}
