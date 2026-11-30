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
                java.util.ArrayList<String> names = new java.util.ArrayList<>();
                java.util.ArrayList<String> sources = new java.util.ArrayList<>();
                java.util.ArrayList<Integer> numbers = new java.util.ArrayList<>();
                JSONArray connections = VpnDeviceChoices.connections(data);
                boolean single = data.optInt("slots") == 1;
                String currentLabel = "";
                if (connections != null) for (int i = 0; i < connections.length(); i++) {
                    JSONObject c = connections.optJSONObject(i);
                    if (c == null) continue;
                    String deviceId = c.isNull("deviceId") ? "" : c.optString("deviceId");
                    String label = single ? "VPN" : "VPN connection " + c.optInt("number");
                    if (deviceId.equals(data.optString("current"))) { currentLabel = label; continue; }
                    names.add(label + " · " + (deviceId.isEmpty() ? "Switch on here" : "Move from " + c.optString("name", "BM Player") + " · " + ("on".equals(c.optString("status")) ? "On" : "Off")));
                    sources.add(deviceId.isEmpty() ? null : deviceId);
                    numbers.add(c.optInt("number"));
                }
                final String assignedLabel = currentLabel;
                a.runOnUiThread(() -> {
                    if (a.isFinishing()) return;
                    if (!assignedLabel.isEmpty() || names.isEmpty()) {
                        new AlertDialog.Builder(a).setTitle(assignedLabel.isEmpty() ? "VPN connections" : assignedLabel + " on this device").setMessage("Switch your VPN on from the home screen.").setPositiveButton("OK", (d, w) -> { if (after != null) after.run(); }).show();
                        return;
                    }
                    if (single) {
                        confirmMove(a, token, sources.get(0), 1, true, after);
                        return;
                    }
                    new AlertDialog.Builder(a).setTitle("Switch VPN to this BM Player")
                        .setItems(names.toArray(new String[0]), (d, which) -> confirmMove(a, token, sources.get(which), numbers.get(which), false, after))
                        .setNegativeButton("Cancel", null).show();
                });
            } catch (Exception e) { error(a, e.getMessage()); }
        }, "vpn-devices").start();
    }

    private static void confirmMove(Activity a, String token, String source, int number, boolean single, Runnable after) {
        new AlertDialog.Builder(a)
            .setTitle(single ? "Switch VPN here?" : "VPN connection " + number + " · Switch on here?")
            .setMessage("Your existing VPN moves to this BM Player and switches off on the previous device. No new purchase; the expiry stays the same.")
            .setPositiveButton("Switch VPN here", (confirm, button) -> move(a, token, source, number, after))
            .setNegativeButton("Cancel", null).show();
    }

    private static JSONObject request(String token, String action, String source) throws Exception {
        JSONObject body = new JSONObject().put("action", action).put("device_token", token);
        if (source != null) body.put("source_device_id", source);
        return new JSONObject(Net.postJson(Net.SITE + "/api/public/player", body.toString()));
    }

    private static void move(Activity a, String token, String source, int number, Runnable after) {
        new Thread(() -> {
            try {
                JSONObject body = new JSONObject().put("action", "vpn_transfer").put("device_token", token).put("connection_number", number);
                if (source != null) body.put("source_device_id", source);
                JSONObject result = new JSONObject(Net.postJson(Net.SITE + "/api/public/player", body.toString()));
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