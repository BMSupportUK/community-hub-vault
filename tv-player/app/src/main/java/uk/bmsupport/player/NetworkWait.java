package uk.bmsupport.player;

import android.content.Context;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.os.Handler;

/** Whether the box has a network at all, and a watch that runs once when it comes back. */
final class NetworkWait {
    static final String NOTE = "Waiting for your internet…";
    static final long CHECK_MS = 2000;
    private NetworkWait() {}

    /** False only when the box certainly has no network (Wi-Fi off, cable out); unknown counts as connected. */
    static boolean connected(Context c) {
        try {
            ConnectivityManager cm = (ConnectivityManager) c.getSystemService(Context.CONNECTIVITY_SERVICE);
            if (cm == null) return true;
            // Android only names a default network while one is connected, so none means Wi-Fi off or cable out.
            return cm.getActiveNetwork() != null;
        } catch (Throwable t) { return true; }
    }

    /** True when Android has also confirmed the network reaches the internet. */
    static boolean validated(Context c) {
        try {
            ConnectivityManager cm = (ConnectivityManager) c.getSystemService(Context.CONNECTIVITY_SERVICE);
            if (cm == null) return true;
            Network n = cm.getActiveNetwork();
            if (n == null) return false;
            NetworkCapabilities nc = cm.getNetworkCapabilities(n);
            return nc == null || nc.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED);
        } catch (Throwable t) { return true; }
    }

    /** Checks every two seconds and runs once when the network is back; the returned runnable is the one to remove on exit. */
    static Runnable whenBack(Context c, Handler ui, Runnable back) {
        final Context app = c.getApplicationContext();
        Runnable watch = new Runnable() {
            @Override public void run() { if (connected(app)) back.run(); else ui.postDelayed(this, CHECK_MS); }
        };
        ui.postDelayed(watch, CHECK_MS);
        return watch;
    }
}
