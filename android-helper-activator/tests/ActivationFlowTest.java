package uk.bmsupport.helperactivator;

public final class ActivationFlowTest {
    private static void check(boolean value, String rule) { if (!value) throw new AssertionError(rule); }
    public static void main(String[] args) {
        ActivationFlow.Address classic = ActivationFlow.parseAddress("192.168.1.25");
        check(classic != null && classic.port == 5555, "Bare private Device address uses ADB port 5555");
        ActivationFlow.Address wireless = ActivationFlow.parseAddress("10.0.0.8:39123");
        check(wireless != null && wireless.port == 39123, "Wireless debugging port is retained");
        check(ActivationFlow.parseAddress("172.16.4.9:1") != null && ActivationFlow.parseAddress("172.31.255.255:65535") != null, "Private 172 range accepted");
        check(ActivationFlow.parseAddress("172.15.4.9") == null && ActivationFlow.parseAddress("172.32.4.9") == null, "Public 172 addresses rejected");
        check(ActivationFlow.parseAddress("8.8.8.8") == null && ActivationFlow.parseAddress("127.0.0.1") == null, "Public and loopback destinations rejected");
        check(ActivationFlow.parseAddress("192.168.1.25:0") == null && ActivationFlow.parseAddress("192.168.1.25:65536") == null, "Invalid ports rejected");
        check(ActivationFlow.parseAddress("192.168.1.25:5555:123") == null && ActivationFlow.parseAddress("example.com") == null, "Malformed destinations rejected");
        check(ActivationFlow.ready(true, true, true, true), "Every real check is required");
        check(!ActivationFlow.ready(true, true, true, false) && !ActivationFlow.ready(true, false, true, true), "Missing permission or Helper cannot finish");
        String existing = "com.example.access/com.example.access.Service:" + ActivationFlow.SERVICE;
        String list = ActivationFlow.accessibilityList(existing);
        check(list.contains("com.example.access/com.example.access.Service"), "Existing Accessibility service preserved");
        check(list.split(":").length == 2 && list.contains(ActivationFlow.SERVICE), "Control restored once without duplicates");
        check(ActivationFlow.accessibilityList("null").equals(ActivationFlow.SERVICE), "Null setting safely becomes Control only");
        try { ActivationFlow.accessibilityList("bad value"); throw new AssertionError("Malformed setting rejected"); }
        catch (IllegalStateException expected) { }
        String xml = "<node text=\"123 456\" package=\"uk.bmsupport.remote\"/><node text=\"999999\" package=\"other.app\"/>";
        check("123456".equals(ActivationFlow.helperCodeFrom(xml)), "Only Helper's six-digit code is read");
        check(ActivationFlow.helperCodeFrom("<node text=\"999999\" package=\"other.app\"/>") == null, "Another app's numbers are never used");
        check(ActivationFlow.helperCodeFrom("<node text=\"12345\" package=\"uk.bmsupport.remote\"/>") == null, "Short values are not codes");
        System.out.println("ActivationFlowTest: 16 checks passed");
    }
}
