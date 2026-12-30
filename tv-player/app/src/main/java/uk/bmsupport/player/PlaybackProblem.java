package uk.bmsupport.player;

import android.content.Context;

/**
 * Works out why something would not play and says so plainly. Server addresses and logins never
 * reach the screen: every message here is fixed text.
 */
final class PlaybackProblem {
    static final int GENERAL = 0, OFFLINE = 1, LOGIN = 2, ITEM_DOWN = 3, SERVICE_DOWN = 4;
    static final String OFFLINE_TEXT = "Your internet isn't connected. Check your Wi-Fi or cable.";
    static final String LOGIN_TEXT = "Your service login wasn't accepted. It may have expired or be in use on too many devices.";
    static final String SERVICE_TEXT = "The TV service isn't answering right now. Please try again in a few minutes.";
    private PlaybackProblem() {}

    /** httpStatus: the provider's reply code, or -1 when there was none; unreachable: the provider could not be reached at all. */
    static int classify(boolean offline, int httpStatus, boolean unreachable) {
        if (offline) return OFFLINE;
        if (httpStatus == 401 || httpStatus == 403) return LOGIN;
        if (httpStatus == 404 || httpStatus == 410 || (httpStatus >= 500 && httpStatus < 600)) return ITEM_DOWN;
        if (unreachable) return SERVICE_DOWN;
        return GENERAL;
    }

    static String message(int cause, String kind) {
        switch (cause) {
            case OFFLINE: return OFFLINE_TEXT;
            case LOGIN: return LOGIN_TEXT;
            case SERVICE_DOWN: return SERVICE_TEXT;
            case ITEM_DOWN: return "This " + noun(kind) + " isn't working right now. Try another, or report it.";
            default: return SafeError.PLAYBACK;
        }
    }
    static String noun(String kind) {
        if ("film".equals(kind)) return "film";
        if ("episode".equals(kind) || "series".equals(kind)) return "episode";
        if ("catchup".equals(kind)) return "recording";
        return "channel";
    }

    /** Home tiles: a playlist update that failed. */
    static String updateFailed(boolean connected) { return connected ? "Couldn't update. Try again." : "No internet. Check your Wi-Fi or cable."; }

    /** The provider's reply code carried by a player error, or -1. */
    static int httpStatus(Throwable t) {
        for (int i = 0; t != null && i < 8; t = t.getCause(), i++)
            if (t instanceof androidx.media3.datasource.HttpDataSource.InvalidResponseCodeException)
                return ((androidx.media3.datasource.HttpDataSource.InvalidResponseCodeException) t).responseCode;
        return -1;
    }
    /** True when the error says the provider could not be reached (no address, refused, timed out). */
    static boolean unreachable(Throwable t) {
        for (int i = 0; t != null && i < 8; t = t.getCause(), i++)
            if (t instanceof java.net.UnknownHostException || t instanceof java.net.ConnectException
                    || t instanceof java.net.SocketTimeoutException || t instanceof java.net.NoRouteToHostException) return true;
        return false;
    }

    /** Message for an error raised by the built-in player (preview boxes and full screen). */
    static String forError(Context c, Throwable e, String kind) {
        boolean unreachable = unreachable(e);
        boolean offline = !NetworkWait.connected(c) || (unreachable && !NetworkWait.validated(c));
        return message(classify(offline, httpStatus(e), unreachable), kind);
    }

    /**
     * After both engines gave up: asks the provider for the stream once (closing it straight away)
     * to learn the real reason. Call off the main thread.
     */
    static int probe(Context c, String url) {
        if (!NetworkWait.connected(c)) return OFFLINE;
        int status = -1; boolean unreachable = false;
        java.net.HttpURLConnection h = null;
        try {
            h = (java.net.HttpURLConnection) new java.net.URL(url).openConnection();
            h.setConnectTimeout(6000); h.setReadTimeout(6000); h.setInstanceFollowRedirects(true);
            h.setRequestProperty("User-Agent", "VLC/3.0.20 LibVLC/3.0.20");
            status = h.getResponseCode();
        } catch (Exception e) { unreachable = true; }
        finally { if (h != null) try { h.disconnect(); } catch (Exception ignored) {} }
        if (unreachable && !siteReachable()) return OFFLINE;
        return classify(false, status, unreachable);
    }
    /** BM Support's own website answers: the box's internet is working. */
    static boolean siteReachable() {
        java.net.HttpURLConnection h = null;
        try {
            h = (java.net.HttpURLConnection) new java.net.URL(Net.SITE + "/favicon.ico").openConnection();
            h.setConnectTimeout(5000); h.setReadTimeout(5000); h.setRequestMethod("HEAD");
            h.getResponseCode();
            return true;
        } catch (Exception e) { return false; }
        finally { if (h != null) try { h.disconnect(); } catch (Exception ignored) {} }
    }
}
