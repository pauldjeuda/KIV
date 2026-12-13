package cm.kiva.app;

import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileInputStream;
import java.security.MessageDigest;

/** Installation d'une nouvelle version téléchargée dans le cache de l'application (jamais ailleurs). */
@CapacitorPlugin(name = "KivaUpdate")
public class KivaUpdatePlugin extends Plugin {
    /** Seul le fichier du cache portant ce nom est accepté : aucun chemin fourni par le web n'est suivi. */
    private static final String NOM = "kiva-update.apk";

    private File fichier() { return new File(getContext().getCacheDir(), NOM); }

    @PluginMethod
    public void peutInstaller(PluginCall call) {
        boolean ok = Build.VERSION.SDK_INT < Build.VERSION_CODES.O || getContext().getPackageManager().canRequestPackageInstalls();
        JSObject r = new JSObject(); r.put("autorise", ok); call.resolve(r);
    }

    @PluginMethod
    public void ouvrirReglages(PluginCall call) {
        try {
            Intent i = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getContext().getPackageName()));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
            call.resolve();
        } catch (Exception e) { call.reject("reglages"); }
    }

    @PluginMethod
    public void sha256(PluginCall call) {
        File f = fichier();
        if (!f.exists()) { call.reject("absent"); return; }
        try (FileInputStream in = new FileInputStream(f)) {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] buf = new byte[65536]; int n;
            while ((n = in.read(buf)) > 0) md.update(buf, 0, n);
            StringBuilder sb = new StringBuilder();
            for (byte b : md.digest()) sb.append(String.format("%02x", b));
            JSObject r = new JSObject(); r.put("sha256", sb.toString()); r.put("taille", f.length()); call.resolve(r);
        } catch (Exception e) { call.reject("lecture"); }
    }

    @PluginMethod
    public void installer(PluginCall call) {
        File f = fichier();
        if (!f.exists()) { call.reject("absent"); return; }
        try {
            Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", f);
            Intent i = new Intent(Intent.ACTION_VIEW);
            i.setDataAndType(uri, "application/vnd.android.package-archive");
            i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
            call.resolve();
        } catch (Exception e) { call.reject("installation"); }
    }

    @PluginMethod
    public void nettoyer(PluginCall call) {
        File f = fichier();
        if (f.exists()) f.delete();
        call.resolve();
    }
}
