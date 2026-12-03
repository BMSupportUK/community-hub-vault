package uk.bmsupport.downloader;

import android.Manifest;
import android.os.Build;

import java.io.File;

/** Amazon Appstore: file browsing, deletion and local Wi-Fi transfer only. */
public class MainActivity extends FileManagerActivity {
    // Deliberately no APK picker, PackageInstaller, install action or install permission.
    // Wi-Fi transfers are saved in the public Download folder so other apps on the device can open them.
    private static final String FOLDER = "BM File Manager";

    @Override protected File transferFolder() {
        File d = new File(deviceDownloads(), FOLDER);
        if (!d.isDirectory()) d.mkdirs();
        return d.isDirectory() && d.canWrite() ? d : appDownloads();
    }

    @Override protected String transferLabel() {
        return transferFolder().equals(appDownloads()) ? "My downloads" : "Download/" + FOLDER;
    }

    @Override protected String transferPermission() {
        return Build.VERSION.SDK_INT <= 29 ? Manifest.permission.WRITE_EXTERNAL_STORAGE : null;
    }
}
