package uk.bmsupport.downloader;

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

    static String name(String pkg) {
        if (TOTAL_COMMANDER.equals(pkg)) return "Total Commander";
        if (X_PLORE.equals(pkg)) return "X-plore";
        return "File Commander";
    }
}