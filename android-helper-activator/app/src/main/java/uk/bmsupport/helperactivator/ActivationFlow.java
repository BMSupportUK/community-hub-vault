package uk.bmsupport.helperactivator;

/** UI-independent validation for local, customer-approved Helper activation. */
final class ActivationFlow {
    static final String CONTROL = "uk.bmsupport.remote.control";
    static final String HELPER = "uk.bmsupport.remote";
    static final String SERVICE = CONTROL + "/" + CONTROL + ".ControlService";

    static final class Address {
        final String host;
        final int port;
        Address(String host, int port) { this.host = host; this.port = port; }
        @Override public String toString() { return host + ":" + port; }
    }

    /** Only explicit private IPv4 Devices are accepted; a bare address uses classic ADB port 5555. */
    static Address parseAddress(String input) {
        String value = input == null ? "" : input.trim();
        String[] pieces = value.split(":", -1);
        if (pieces.length < 1 || pieces.length > 2 || !privateAddress(pieces[0])) return null;
        int port = 5555;
        if (pieces.length == 2) {
            if (!pieces[1].matches("\\d{1,5}")) return null;
            try { port = Integer.parseInt(pieces[1]); } catch (NumberFormatException ignored) { return null; }
            if (port < 1 || port > 65535) return null;
        }
        return new Address(pieces[0], port);
    }

    static boolean privateAddress(String host) {
        if (host == null || !host.matches("^\\d{1,3}(\\.\\d{1,3}){3}$")) return false;
        String[] parts = host.split("\\.");
        int[] n = new int[4];
        for (int i = 0; i < 4; i++) {
            n[i] = Integer.parseInt(parts[i]);
            if (n[i] > 255) return false;
        }
        return n[0] == 10 || (n[0] == 172 && n[1] >= 16 && n[1] <= 31) || (n[0] == 192 && n[1] == 168);
    }

    static boolean ready(boolean adb, boolean helper, boolean control, boolean accessibility) {
        return adb && helper && control && accessibility;
    }

    /** Preserve other Accessibility services and reject a malformed setting rather than overwrite it. */
    static String accessibilityList(String current) {
        java.util.LinkedHashSet<String> entries = new java.util.LinkedHashSet<>();
        for (String entry : (current == null ? "" : current).trim().split(":")) {
            String value = entry.trim();
            if (value.isEmpty() || value.equals("null") || value.startsWith(CONTROL + "/")) continue;
            if (!value.matches("^[a-zA-Z0-9_.$]+/[a-zA-Z0-9_.$]+$"))
                throw new IllegalStateException("The Device returned an unexpected Accessibility setting. No settings were changed.");
            entries.add(value);
        }
        entries.add(SERVICE);
        return String.join(":", entries);
    }

    /** Finds a six-digit code only in a BM Remote Helper node of a uiautomator dump. */
    static String helperCodeFrom(String xml) {
        if (xml == null) return null;
        java.util.regex.Matcher nodes = java.util.regex.Pattern.compile("<node [^>]*>").matcher(xml);
        while (nodes.find()) {
            String node = nodes.group();
            if (!node.contains("package=\"" + HELPER + "\"")) continue;
            java.util.regex.Matcher text = java.util.regex.Pattern.compile("text=\"([0-9 \\-]{6,11})\"").matcher(node);
            if (!text.find()) continue;
            String digits = text.group(1).replaceAll("[^0-9]", "");
            if (digits.length() == 6) return digits;
        }
        return null;
    }

    static String friendly(Exception error) {
        if (error instanceof AdbClient.NotReachable)
            return "Nothing answered at that address. Check the address, switch debugging on, and keep this phone and Device on the same home Wi-Fi — not mobile data, guest Wi-Fi or VPN.";
        if (error instanceof AdbClient.NotAuthorized) {
            if (((AdbClient.NotAuthorized) error).keySent)
                return "The Device showed or tried to show its debugging Allow box, but access was not confirmed. Keep the Device awake, try again, then tick Always allow and press Allow.";
            return "The Device answered but did not ask to trust this phone. Switch debugging off and on again on the Device, check its address and port, then try again.";
        }
        if (error instanceof java.net.SocketTimeoutException)
            return "The Device stopped answering. Try again and watch for its debugging Allow box.";
        if (error instanceof java.net.ConnectException || error instanceof java.net.NoRouteToHostException)
            return "Could not reach the Device. Check its address and debugging port, and keep both devices on the same home Wi-Fi.";
        if (error instanceof IllegalStateException) return error.getMessage();
        return "Could not activate BM Remote Helper: " + error.getMessage();
    }
}
