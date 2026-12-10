package uk.bmsupport.downloader;

import java.util.ArrayList;
import java.util.List;
import java.util.function.Predicate;

/** Installed file managers can be opened even when they reject a content-URI handoff. */
final class OpenWithApps {
    static final String TOTAL_COMMANDER = "com.ghisler.android.TotalCommander";
    static final String X_PLORE = "com.lonelycatgames.Xplore";
    private static final String FILE_COMMANDER = "com.mobisystems.fileman";

    static String installedManager(Predicate<String> installed) {
        for (String pkg : new String[]{TOTAL_COMMANDER, X_PLORE, FILE_COMMANDER}) {
            if (installed.test(pkg)) return pkg;
        }
        return null;
    }

    static String storeUrl(String pkg, boolean webFallback) {
        if (!TOTAL_COMMANDER.equals(pkg) && !X_PLORE.equals(pkg)) {
            throw new IllegalArgumentException("Unsupported file manager store target");
        }
        return (webFallback ? "https://www.amazon.co.uk/gp/mas/dl/android?p=" : "amzn://apps/android?p=") + pkg;
    }

    /** One way of asking a file manager to start at a folder. Either a named screen with a text extra, or a typed VIEW request. */
    static final class FolderRequest {
        final String activity, extra, data, type;
        FolderRequest(String activity, String extra, String data, String type) {
            this.activity = activity; this.extra = extra; this.data = data; this.type = type;
        }
    }

    /** True for apps this build may be reopened for after an Appstore install. */
    static boolean returnsAfterInstall(String pkg) { return TOTAL_COMMANDER.equals(pkg) || X_PLORE.equals(pkg); }

    /** Only the shared Download folder can be reached by another app; private app storage keeps the written instructions. */
    static boolean folderReachable(String filePath, String sharedFolderPath) {
        if (filePath == null || sharedFolderPath == null || sharedFolderPath.isEmpty()) return false;
        String root = sharedFolderPath.endsWith("/") ? sharedFolderPath : sharedFolderPath + "/";
        return filePath.startsWith(root);
    }

    /** Storage Access Framework id ("primary:Download/BM File Manager") for a folder under the main storage root, or null. */
    static String documentId(String storageRoot, String folderPath) {
        if (storageRoot == null || folderPath == null) return null;
        String root = storageRoot.endsWith("/") ? storageRoot : storageRoot + "/";
        if (!folderPath.startsWith(root) || folderPath.contains("/../")) return null;
        String rel = folderPath.substring(root.length());
        while (rel.endsWith("/")) rel = rel.substring(0, rel.length() - 1);
        return rel.isEmpty() ? null : "primary:" + rel;
    }

    /**
     * Folder-opening requests to try in order; the caller checks each really resolves and otherwise just starts the app.
     * Total Commander documents its main screen plus the "ghisler_fileName" text extra. X-plore publishes nothing, so it
     * gets the common folder types. Never a file:// address, which Android refuses to pass between apps.
     */
    static List<FolderRequest> folderRequests(String pkg, String folderPath, String documentUri) {
        List<FolderRequest> out = new ArrayList<>();
        if (folderPath == null || folderPath.isEmpty()) return out;
        if (TOTAL_COMMANDER.equals(pkg)) {
            out.add(new FolderRequest(TOTAL_COMMANDER + ".TotalCommander", "ghisler_fileName", folderPath, null));
        } else if (X_PLORE.equals(pkg)) {
            out.add(new FolderRequest(null, null, folderPath, "resource/folder"));
            if (documentUri != null) out.add(new FolderRequest(null, null, documentUri, "vnd.android.document/directory"));
            out.add(new FolderRequest(null, null, folderPath, "inode/directory"));
        }
        return out;
    }

    static String name(String pkg) {
        if (TOTAL_COMMANDER.equals(pkg)) return "Total Commander";
        if (X_PLORE.equals(pkg)) return "X-plore";
        return "File Commander";
    }
}