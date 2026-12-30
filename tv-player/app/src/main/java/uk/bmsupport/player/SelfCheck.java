package uk.bmsupport.player;

import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Settings › Check my connection: one plain line per check and one verdict saying what to do.
 * Notes never hold the service address or login. Desktop self-check.cjs uses the same wording.
 */
final class SelfCheck {
    static final String OK = "ok", WARN = "warn", FAIL = "fail";
    static final String INTERNET = "internet", WEBSITE = "website", SERVICE = "service", SPEED = "speed", VPN = "vpn", DEVICE = "device";
    static final String[] ORDER = {INTERNET, WEBSITE, SERVICE, SPEED, VPN, DEVICE};
    /** Set by the "Couldn't play" panel so the main screen opens the check when the player closes. */
    static volatile boolean pending;

    static final class Row {
        final String id, status, note;
        Row(String id, String status, String note) { this.id = id; this.status = status; this.note = note; }
        String mark() { return OK.equals(status) ? "✓" : WARN.equals(status) ? "!" : "✗"; }
    }
    static String label(String id) {
        switch (id) {
            case INTERNET: return "Internet connection";
            case WEBSITE: return "BM Support website";
            case SERVICE: return "TV service and login";
            case SPEED: return "Speed";
            case VPN: return "VPN";
            default: return "Device";
        }
    }

    static Row internet(boolean connected) {
        return connected ? new Row(INTERNET, OK, "Connected") : new Row(INTERNET, FAIL, "Not connected");
    }
    static Row website(boolean reachable) {
        return reachable ? new Row(WEBSITE, OK, "Reachable") : new Row(WEBSITE, FAIL, "Can't be reached from this device");
    }
    /** expiryMs 0 = no expiry date. */
    static Row service(boolean answered, boolean accepted, long expiryMs, long now) {
        if (!answered) return new Row(SERVICE, FAIL, "The TV service isn't answering");
        if (!accepted) return new Row(SERVICE, FAIL, "Your login wasn't accepted");
        if (expiryMs <= 0) return new Row(SERVICE, OK, "Working · no expiry date");
        String date = new SimpleDateFormat("d MMM yyyy", Locale.UK).format(new Date(expiryMs));
        if (expiryMs <= now) return new Row(SERVICE, FAIL, "Your subscription ended on " + date);
        long days = (expiryMs - now) / 86_400_000L;
        if (days <= 7) return new Row(SERVICE, WARN, "Working · subscription ends on " + date);
        return new Row(SERVICE, OK, "Working · subscription runs to " + date);
    }
    /** downKbps below 0 = couldn't measure. */
    static Row speed(int pingMs, int downKbps) {
        if (downKbps <= 0) return new Row(SPEED, WARN, "Couldn't measure the speed");
        String mbps = String.format(Locale.UK, "%.1f Mbps download", downKbps / 1000.0) + (pingMs > 0 ? " · " + pingMs + " ms response" : "");
        if (downKbps < 3000) return new Row(SPEED, FAIL, mbps + " — too slow for TV");
        if (downKbps < 8000) return new Row(SPEED, WARN, mbps + " — HD channels may buffer");
        if (pingMs > 150) return new Row(SPEED, WARN, mbps + " — slow response");
        return new Row(SPEED, OK, mbps + (downKbps < 25000 ? " — fine for HD" : " — fine for HD and 4K"));
    }
    static Row vpn(boolean owned, boolean on) {
        return new Row(VPN, OK, !owned ? "Not on this account" : on ? "On" : "Off");
    }
    /** latest is the newest released version, or empty when it couldn't be read. */
    static Row device(long freeMemoryMb, long freeStorageMb, String version, String latest, boolean updateWaiting) {
        List<String> parts = new ArrayList<>();
        boolean warn = false;
        parts.add(freeMemoryMb + " MB memory free");
        parts.add(freeStorageMb + " MB storage free");
        parts.add("version " + version);
        if (freeMemoryMb < 150) warn = true;
        if (freeStorageMb < 200) warn = true;
        if (updateWaiting) { warn = true; parts.add("update " + latest + " waiting"); }
        return new Row(DEVICE, warn ? WARN : OK, join(parts));
    }
    private static String join(List<String> parts) {
        StringBuilder b = new StringBuilder();
        for (String p : parts) { if (b.length() > 0) b.append(" · "); b.append(p); }
        return b.toString();
    }

    private static Row find(List<Row> rows, String id) { for (Row r : rows) if (id.equals(r.id)) return r; return null; }
    private static boolean is(List<Row> rows, String id, String status) { Row r = find(rows, id); return r != null && status.equals(r.status); }

    /** The first thing that is wrong, in the order a customer should fix things. */
    static String verdict(List<Row> rows) {
        if (is(rows, INTERNET, FAIL)) return "Your internet isn't connected. Check your Wi-Fi or cable, then try again.";
        if (is(rows, WEBSITE, FAIL)) return "Your internet is on but BM Support can't be reached. Restart your router, and switch the VPN off if it is on.";
        Row service = find(rows, SERVICE);
        if (service != null && FAIL.equals(service.status)) {
            if (service.note.startsWith("Your subscription ended")) return service.note + ". Renew it at bmsupport.uk to carry on watching.";
            if (service.note.startsWith("Your login")) return "Your service login wasn't accepted. It may have expired or be in use on too many devices — send this to BM Support.";
            return "The TV service isn't answering right now. This is not your internet — please try again shortly.";
        }
        if (is(rows, SPEED, FAIL)) return "Your internet is too slow for TV. Move the box closer to the router or use a cable.";
        if (is(rows, SPEED, WARN)) {
            Row speed = find(rows, SPEED);
            if (speed.note.startsWith("Couldn't")) return "Everything answered, but the speed couldn't be measured. Try the check again.";
            return "Your internet is too slow for HD channels — move the box closer to the router or use a cable.";
        }
        Row device = find(rows, DEVICE);
        if (device != null && WARN.equals(device.status)) {
            if (device.note.contains("waiting")) return "Everything is working. A BM Player update is waiting — install it from Settings.";
            return "Everything is working, but this device is running low on space or memory. Restart it, and remove apps you don't use.";
        }
        if (is(rows, SERVICE, WARN)) return "Everything is working. Your subscription ends soon — renew at bmsupport.uk.";
        return "Everything looks fine. If something still won't play, use Report a problem on that channel, film or episode.";
    }

    static JSONObject report(List<Row> rows, String device, String version) {
        JSONObject o = new JSONObject();
        try {
            JSONArray a = new JSONArray();
            for (Row r : rows) a.put(new JSONObject().put("id", r.id).put("status", r.status).put("note", r.note.length() > 200 ? r.note.substring(0, 200) : r.note));
            o.put("action", "self_check").put("checks", a).put("verdict", verdict(rows))
                    .put("device", device == null ? "" : device.length() > 80 ? device.substring(0, 80) : device)
                    .put("version", version == null ? "" : version.length() > 20 ? version.substring(0, 20) : version);
        } catch (Exception ignored) {}
        return o;
    }
    private SelfCheck() {}
}
