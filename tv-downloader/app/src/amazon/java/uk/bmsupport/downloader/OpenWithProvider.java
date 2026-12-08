package uk.bmsupport.downloader;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;

import java.io.File;
import java.io.FileNotFoundException;
import java.io.IOException;

/** Read-only hand-off of one file to the app the user picks in "Open with". Never installs anything. */
public class OpenWithProvider extends ContentProvider {
    static final String AUTHORITY = "uk.bmsupport.downloader.openwith";
    static final String APK = "application/vnd.android.package-archive";

    /** Content address for a file inside one of the app's own folders. */
    static Uri uriFor(String place, File root, File file) {
        String rel = root.toURI().relativize(file.toURI()).getPath();
        return new Uri.Builder().scheme("content").authority(AUTHORITY)
                .appendPath(place).appendEncodedPath(Uri.encode(rel, "/")).build();
    }

    /** Resolves a content address back to a file, refusing anything outside the allowed folders. */
    static File resolve(File app, File shared, Uri uri) throws FileNotFoundException {
        java.util.List<String> seg = uri.getPathSegments();
        if (seg.size() < 2) throw new FileNotFoundException();
        File root = "app".equals(seg.get(0)) ? app : "shared".equals(seg.get(0)) ? shared : null;
        if (root == null) throw new FileNotFoundException();
        try {
            File f = new File(root, String.join("/", seg.subList(1, seg.size()))).getCanonicalFile();
            String base = root.getCanonicalPath() + File.separator;
            if (!f.getPath().startsWith(base) || !f.isFile()) throw new FileNotFoundException();
            return f;
        } catch (IOException e) { throw new FileNotFoundException(); }
    }

    private File file(Uri uri) throws FileNotFoundException {
        File ext = getContext().getExternalFilesDir("Downloads");
        File app = ext != null ? ext : new File(getContext().getFilesDir(), "Downloads");
        File shared = new File(android.os.Environment.getExternalStoragePublicDirectory(android.os.Environment.DIRECTORY_DOWNLOADS), "BM File Manager");
        return resolve(app, shared, uri);
    }

    @Override public boolean onCreate() { return true; }
    /** Type used to find an app for the file; unknown kinds stay generic. */
    static String typeOf(String name) {
        String lower = name == null ? "" : name.toLowerCase(java.util.Locale.ROOT);
        if (lower.endsWith(".apk")) return APK;
        int dot = lower.lastIndexOf('.');
        String known = dot < 0 ? null : android.webkit.MimeTypeMap.getSingleton().getMimeTypeFromExtension(lower.substring(dot + 1));
        return known == null ? "application/octet-stream" : known;
    }
    @Override public String getType(Uri uri) { return typeOf(uri.getLastPathSegment()); }
    @Override public ParcelFileDescriptor openFile(Uri uri, String mode) throws FileNotFoundException {
        if (!"r".equals(mode)) throw new FileNotFoundException("Read only");
        return ParcelFileDescriptor.open(file(uri), ParcelFileDescriptor.MODE_READ_ONLY);
    }
    @Override public Cursor query(Uri uri, String[] p, String s, String[] a, String o) {
        try {
            File f = file(uri);
            MatrixCursor c = new MatrixCursor(new String[]{OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE});
            c.addRow(new Object[]{f.getName(), f.length()});
            return c;
        } catch (FileNotFoundException e) { return null; }
    }
    @Override public Uri insert(Uri uri, ContentValues v) { throw new UnsupportedOperationException(); }
    @Override public int delete(Uri uri, String s, String[] a) { throw new UnsupportedOperationException(); }
    @Override public int update(Uri uri, ContentValues v, String s, String[] a) { throw new UnsupportedOperationException(); }
}
