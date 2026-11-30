package uk.bmsupport.player;

import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.annotation.Config;
import org.json.JSONArray;
import org.json.JSONObject;
import static org.junit.Assert.*;

@RunWith(RobolectricTestRunner.class)
@Config(sdk=34, application=PlayerApplication.class)
public class VpnDeviceChoicesTest {
    @Test public void singleUsesExistingDeviceFromOlderWebsiteReply() throws Exception {
        JSONObject reply = new JSONObject("{\"slots\":1,\"devices\":[{\"id\":\"tv\",\"name\":\"Android TV\",\"assigned\":true},{\"id\":\"phone\",\"assigned\":false}]}");
        JSONArray choices = VpnDeviceChoices.connections(reply);
        assertEquals(1, choices.length());
        assertEquals(1, choices.getJSONObject(0).getInt("number"));
        assertEquals("tv", choices.getJSONObject(0).getString("deviceId"));
    }
    @Test public void singleNeverOffersSurplusSavedConnections() throws Exception {
        JSONArray choices = VpnDeviceChoices.connections(new JSONObject("{\"slots\":1,\"connections\":[{\"number\":1,\"deviceId\":\"tv\"},{\"number\":2,\"deviceId\":\"phone\"},{\"number\":3,\"deviceId\":\"fire\"}]}"));
        assertEquals(1, choices.length());
        assertEquals("tv", choices.getJSONObject(0).getString("deviceId"));
    }
    @Test public void numberedUnassignedConnectionDoesNotReviveLegacyDevice() throws Exception {
        JSONArray choices = VpnDeviceChoices.connections(new JSONObject("{\"slots\":2,\"connections\":[{\"number\":1,\"deviceId\":\"tv\"},{\"number\":2,\"deviceId\":null}],\"devices\":[{\"id\":\"old\",\"assigned\":true}]}"));
        assertEquals(2, choices.length());
        assertTrue(choices.getJSONObject(1).isNull("deviceId"));
    }
}