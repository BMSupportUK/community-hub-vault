package uk.bmsupport.player;

import java.util.ArrayList;
import org.json.JSONArray;
import org.json.JSONObject;

/** Purchase-scoped choices, including older website replies with device labels only. */
final class VpnDeviceChoices {
    static JSONArray connections(JSONObject data) throws Exception {
        int slots = Math.max(0, data.optInt("slots"));
        JSONArray result = new JSONArray();
        JSONArray stored = data.optJSONArray("connections");
        JSONArray devices = data.optJSONArray("devices");
        ArrayList<JSONObject> assigned = new ArrayList<>();
        if (devices != null) for (int i = 0; i < devices.length(); i++) {
            JSONObject device = devices.optJSONObject(i);
            if (device != null && device.optBoolean("assigned")) assigned.add(device);
        }
        for (int number = 1; number <= slots; number++) {
            JSONObject choice = null;
            if (stored != null) for (int i = 0; i < stored.length(); i++) {
                JSONObject row = stored.optJSONObject(i);
                if (row != null && row.optInt("number") == number) { choice = row; break; }
            }
            if (choice == null && stored == null && assigned.size() >= number) {
                JSONObject device = assigned.get(number - 1);
                choice = new JSONObject().put("number", number).put("deviceId", device.optString("id"))
                    .put("name", device.optString("name", "BM Player")).put("status", device.optString("status", "off"));
            }
            result.put(choice != null ? choice : new JSONObject().put("number", number).put("deviceId", JSONObject.NULL));
        }
        return result;
    }
}