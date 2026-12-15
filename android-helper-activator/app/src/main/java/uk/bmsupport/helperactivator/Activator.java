package uk.bmsupport.helperactivator;

import android.content.Context;
import android.content.pm.PackageInfo;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.KeyFactory;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.PrivateKey;
import java.security.PublicKey;
import java.security.interfaces.RSAPublicKey;
import java.security.spec.PKCS8EncodedKeySpec;
import java.security.spec.X509EncodedKeySpec;

/** Local, customer-approved activation only: no PIN, website report or staff-session claim. */
final class Activator {
    interface Progress { void update(String message); }

    static final class Checks {
        boolean adb, helper, control, accessibility;
        String type;
    }

    static final class Result {
        final Checks checks;
        final String code;
        Result(Checks checks, String code) { this.checks = checks; this.code = code; }
        boolean ready() { return ActivationFlow.ready(checks.adb, checks.helper, checks.control, checks.accessibility); }
    }

    static Result activate(Context ctx, String input, Progress progress) throws Exception {
        ActivationFlow.Address address = ActivationFlow.parseAddress(input);
        if (address == null) throw new IllegalStateException("Enter the Device’s private IP address and, if shown, its debugging port — for example 192.168.1.25 or 192.168.1.25:39123.");
        progress.update("Connecting to the Device — watch for its debugging Allow box.");
        KeyPair keys = keys(ctx);
        try (AdbClient adb = AdbClient.connect(address.host, address.port, keys, keyLine(keys))) {
            Checks checks = readChecks(adb);
            progress.update("Checking BM Remote Helper and remote control on the Device…");
            if (checks.helper && packageVersion(adb, ActivationFlow.HELPER) < 15) {
                progress.update("Replacing an older BM Remote Helper…");
                adb.shell("pm uninstall " + ActivationFlow.HELPER);
                checks.helper = false;
            }
            if (checks.control && packageVersion(adb, ActivationFlow.CONTROL) < 3) {
                progress.update("Replacing an older BM Remote Control…");
                adb.shell("pm uninstall " + ActivationFlow.CONTROL);
                checks.control = false;
            }

            File helperApk = null;
            try {
                if (!checks.helper || !checks.control) {
                    progress.update("Downloading the latest BM Remote Helper from BM Support…");
                    helperApk = downloadHelper(ctx);
                }
                if (!checks.helper) {
                    progress.update("Installing BM Remote Helper on the Device…");
                    installApk(adb, helperApk, ActivationFlow.HELPER, "/data/local/tmp/bm-helper.apk");
                    checks.helper = true;
                }
                if (!checks.control) {
                    if (helperApk == null) throw new IllegalStateException("The Helper download was not available. Try again.");
                    progress.update("Installing BM Remote Control on the Device…");
                    File controlApk = extractControl(ctx, helperApk);
                    try { installApk(adb, controlApk, ActivationFlow.CONTROL, "/data/local/tmp/bm-control.apk"); }
                    finally { controlApk.delete(); }
                    checks.control = true;
                }
            } finally { if (helperApk != null) helperApk.delete(); }

            progress.update("Switching on verified staff remote control…");
            String services = ActivationFlow.accessibilityList(adb.shell("settings get secure enabled_accessibility_services"));
            adb.shell("settings put secure enabled_accessibility_services " + services);
            adb.shell("settings put secure accessibility_enabled 0");
            Thread.sleep(300);
            adb.shell("settings put secure accessibility_enabled 1");

            checks = readChecks(adb);
            if (!ActivationFlow.ready(checks.adb, checks.helper, checks.control, checks.accessibility))
                throw new IllegalStateException("The Device has not confirmed full remote control. Nothing is ready to share yet. Try again and approve debugging on the Device.");
            progress.update("Remote control verified. Opening BM Remote Helper…");
            openHelper(adb);
            String code = readHelperCode(adb);
            progress.update("Remote control is ready. Read the Helper code to staff.");
            return new Result(checks, code);
        }
    }

    private static Checks readChecks(AdbClient adb) throws IOException {
        Checks checks = new Checks();
        checks.adb = true;
        checks.type = adb.shell("getprop ro.product.manufacturer").trim().equalsIgnoreCase("Amazon") ? "amazon" : "android";
        checks.helper = adb.shell("pm path " + ActivationFlow.HELPER).contains("package:");
        checks.control = adb.shell("pm path " + ActivationFlow.CONTROL).contains("package:");
        checks.accessibility = adb.shell("settings get secure enabled_accessibility_services").contains(ActivationFlow.SERVICE)
                && adb.shell("settings get secure accessibility_enabled").trim().equals("1");
        return checks;
    }

    private static int packageVersion(AdbClient adb, String packageName) {
        try {
            java.util.regex.Matcher match = java.util.regex.Pattern.compile("versionCode=(\\d+)")
                    .matcher(adb.shell("dumpsys package " + packageName + " | grep versionCode"));
            if (match.find()) return Integer.parseInt(match.group(1));
        } catch (Exception ignored) { }
        return 0;
    }

    private static void installApk(AdbClient adb, File apk, String packageName, String destination) throws Exception {
        adb.push(apk, destination);
        String result;
        try {
            result = adb.shell("pm install -r -d " + destination);
            if (result.contains("UPDATE_INCOMPATIBLE") || result.contains("signatures do not match")) {
                adb.shell("pm uninstall " + packageName);
                result = adb.shell("pm install -r -d " + destination);
            }
        } catch (IOException error) {
            if (!adb.shell("pm path " + packageName).contains("package:")) throw error;
            result = "Success (confirmed after a lost reply)";
        } finally {
            try { adb.shell("rm -f " + destination); } catch (Exception ignored) { }
        }
        if (!result.contains("Success") && !adb.shell("pm path " + packageName).contains("package:"))
            throw new IllegalStateException("The Device could not install " + (ActivationFlow.HELPER.equals(packageName) ? "BM Remote Helper" : "BM Remote Control") + ": " + result.trim());
        if (!adb.shell("pm path " + packageName).contains("package:"))
            throw new IllegalStateException("The Device did not confirm the installation. Try again.");
    }

    private static File downloadHelper(Context ctx) throws IOException {
        File out = new File(ctx.getCacheDir(), "bm-helper.apk");
        java.net.HttpURLConnection connection = (java.net.HttpURLConnection) new java.net.URL("https://bmsupport.uk/api/public/remote-helper-apk").openConnection();
        connection.setConnectTimeout(15000);
        connection.setReadTimeout(90000);
        connection.setInstanceFollowRedirects(true);
        try {
            if (connection.getResponseCode() != 200) throw new IOException("BM Remote Helper is not available right now. Try again shortly.");
            try (java.io.InputStream in = connection.getInputStream(); FileOutputStream output = new FileOutputStream(out)) {
                byte[] buffer = new byte[65536];
                int read;
                long total = 0;
                while ((read = in.read(buffer)) > 0) {
                    total += read;
                    if (total > 100 * 1024 * 1024) throw new IOException("The Helper download was larger than expected. Nothing was installed.");
                    output.write(buffer, 0, read);
                }
            }
        } finally { connection.disconnect(); }
        if (out.length() < 100_000) { out.delete(); throw new IOException("The Helper download was incomplete. Check the internet and try again."); }
        PackageInfo info = ctx.getPackageManager().getPackageArchiveInfo(out.getAbsolutePath(), 0);
        if (info == null || !ActivationFlow.HELPER.equals(info.packageName)) {
            out.delete();
            throw new IOException("The download was not BM Remote Helper. Nothing was installed.");
        }
        return out;
    }

    private static File extractControl(Context ctx, File helperApk) throws IOException {
        File out = new File(ctx.getCacheDir(), "bm-control.apk");
        try (java.util.zip.ZipFile zip = new java.util.zip.ZipFile(helperApk)) {
            java.util.zip.ZipEntry entry = zip.getEntry("assets/control.apk");
            if (entry == null) throw new IOException("The Helper download is missing BM Remote Control. Tell BM Support.");
            try (java.io.InputStream in = zip.getInputStream(entry); FileOutputStream output = new FileOutputStream(out)) {
                byte[] buffer = new byte[65536];
                int read;
                while ((read = in.read(buffer)) > 0) output.write(buffer, 0, read);
            }
        }
        if (out.length() < 10_000) { out.delete(); throw new IOException("BM Remote Control could not be unpacked. Try again."); }
        PackageInfo info = ctx.getPackageManager().getPackageArchiveInfo(out.getAbsolutePath(), 0);
        if (info == null || !ActivationFlow.CONTROL.equals(info.packageName)) {
            out.delete();
            throw new IOException("The bundled app was not BM Remote Control. Nothing was installed.");
        }
        return out;
    }

    private static void openHelper(AdbClient adb) throws IOException {
        String result = adb.shell("monkey -p " + ActivationFlow.HELPER + " -c android.intent.category.LAUNCHER 1");
        if (!result.contains("Events injected: 1"))
            throw new IllegalStateException("Could not open BM Remote Helper. Open it on the Device, then try again.");
    }

    private static String readHelperCode(AdbClient adb) {
        try {
            Thread.sleep(2500);
            for (int attempt = 0; attempt < 6; attempt++) {
                String xml = adb.shell("uiautomator dump /data/local/tmp/bm-ui.xml >/dev/null 2>&1; cat /data/local/tmp/bm-ui.xml; rm -f /data/local/tmp/bm-ui.xml");
                String code = ActivationFlow.helperCodeFrom(xml);
                if (code != null) return code;
                Thread.sleep(1500);
            }
        } catch (InterruptedException error) { Thread.currentThread().interrupt(); }
        catch (Exception ignored) { }
        return null;
    }

    private static KeyPair keys(Context ctx) throws Exception {
        File directory = new File(ctx.getFilesDir(), "activator-adb");
        directory.mkdirs();
        File privateFile = new File(directory, "key.pk8"), publicFile = new File(directory, "key.x509");
        KeyFactory factory = KeyFactory.getInstance("RSA");
        if (privateFile.exists() && publicFile.exists()) {
            PrivateKey privateKey = factory.generatePrivate(new PKCS8EncodedKeySpec(readAll(privateFile)));
            PublicKey publicKey = factory.generatePublic(new X509EncodedKeySpec(readAll(publicFile)));
            return new KeyPair(publicKey, privateKey);
        }
        KeyPairGenerator generator = KeyPairGenerator.getInstance("RSA");
        generator.initialize(2048);
        KeyPair pair = generator.generateKeyPair();
        writeAll(privateFile, pair.getPrivate().getEncoded());
        writeAll(publicFile, pair.getPublic().getEncoded());
        return pair;
    }

    private static byte[] keyLine(KeyPair pair) {
        String encoded = android.util.Base64.encodeToString(AdbClient.publicKey((RSAPublicKey) pair.getPublic()), android.util.Base64.NO_WRAP);
        return (encoded + " bm-helper-activator\0").getBytes(StandardCharsets.UTF_8);
    }

    private static byte[] readAll(File file) throws Exception {
        try (FileInputStream in = new FileInputStream(file)) {
            byte[] bytes = new byte[(int) file.length()];
            int offset = 0, read;
            while (offset < bytes.length && (read = in.read(bytes, offset, bytes.length - offset)) > 0) offset += read;
            return bytes;
        }
    }

    private static void writeAll(File file, byte[] bytes) throws Exception {
        try (FileOutputStream out = new FileOutputStream(file)) { out.write(bytes); }
    }
}
