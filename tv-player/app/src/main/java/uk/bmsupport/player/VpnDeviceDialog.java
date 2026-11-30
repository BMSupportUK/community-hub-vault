package uk.bmsupport.player;

import android.app.Activity;
import android.app.AlertDialog;
import org.json.JSONArray;
import org.json.JSONObject;

/** Switch one purchased connection to this verified linked player, never buy it again. */
final class VpnDeviceDialog {
    private VpnDeviceDialog() { }

    static void show(Activity a, String token, boolean phone, Runnable after) {
        new Thread(() -> {
            try {
                JSONObject data = request(token, "vpn_devices", null);
                if (data.has("error")) throw new Exception(data.optString("error"));
                if (data.optInt("slots") == 0) {
                    a.runOnUiThread(() -> VpnBuyDialog.show(a, token, phone, after));
                    return;
                }
                JSONArray devices = data.optJSONArray("devices");
                java.util.ArrayList<String> names = new java.util.ArrayList<>();
                java.util.ArrayList<String> sources = new java.util.ArrayList<>();
                int held = 0;
                if (devices != null) for (int i = 0; i < devices.length(); i++) {
                    JSONObject d = devices.optJSONObject(i);
                    if (d == null || !d.optBoolean("assigned")) continue;
                    held++;
                    if (d.optString("id").equals(data.optString("current"))) continue;
                    names.add("Move from " + d.optString("name", "BM Player") + " · " + ("on".equals(d.optString("status")) ? "On" : "Off"));
                    sources.add(d.optString("id"));
                }
                if (data.optInt("slots") > held) { names.add("Use an unassigned VPN"); sources.add(null); }
                a.runOnUiThread(() -> {
                    if (a.isFinishing()) return;
                    if (names.isEmpty()) {
                        new AlertDialog.Builder(a).setTitle("VPN assigned here").setMessage("Your VPN is already on this device. Switch it on from the home screen.").setPositiveButton("OK", (d, w) -> { if (after != null) after.run(); }).show();
                        return;
                    }
                    new AlertDialog.Builder(a).setTitle("Switch VPN to this BM Player")
                        .setItems(names.toArray(new String[0]), (d, which) -> new AlertDialog.Builder(a)
                            .setTitle("Move VPN and switch on here?")
                            .setMessage("The selected VPN is removed from its current device. Your purchase and expiry stay the same.")
                            .setPositiveButton("Move and switch on", (confirm, button) -> move(a, token, sources.get(which), after))
                            .setNegativeButton("Cancel", null).show())
                        .setNegativeButton("Cancel", null).show();
                });
            } catch (Exception e) { error(a, e.getMessage()); }
        }, "vpn-devices").start();
    }

    private static JSONObject request(String token, String action, String source) throws Exception {
        JSONObject body = new JSONObject().put("action", action).put("device_token", token);
        if (source != null) body.put("source_device_id", source);
        return new JSONObject(Net.postJson(Net.SITE + "/api/public/player", body.toString()));
    }

    private static void move(Activity a, String token, String source, Runnable after) {
        new Thread(() -> {
            try {
                JSONObject result = request(token, "vpn_transfer", source);
                if (!result.optBoolean("ok")) throw new Exception(result.optString("error", "Couldn't switch the VPN."));
                BoxVpn.sync(a, token);
                a.runOnUiThread(() -> BoxVpn.command(a, token, "on", after));
            } catch (Exception e) { error(a, e.getMessage()); }
        }, "vpn-transfer").start();
    }

    private static void error(Activity a, String message) {
        a.runOnUiThread(() -> {
            if (!a.isFinishing()) new AlertDialog.Builder(a).setTitle("Switch VPN")
                .setMessage(message == null ? "Couldn't load your devices. Try again shortly." : message)
                .setPositiveButton("OK", null).show();
        });
    }
}