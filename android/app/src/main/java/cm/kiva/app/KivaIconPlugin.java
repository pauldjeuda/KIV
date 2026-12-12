package cm.kiva.app;

import android.content.ComponentName;
import android.content.pm.PackageManager;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Change l'icône et le nom de l'application sur l'écran d'accueil du téléphone (Kiva ou Notes). */
@CapacitorPlugin(name = "KivaIcon")
public class KivaIconPlugin extends Plugin {
    private ComponentName alias(String nom) {
        return new ComponentName(getContext().getPackageName(), "cm.kiva.app." + nom);
    }

    private boolean discretActif() {
        return getContext().getPackageManager().getComponentEnabledSetting(alias("AliasDiscret")) == PackageManager.COMPONENT_ENABLED_STATE_ENABLED;
    }

    @PluginMethod
    public void set(PluginCall call) {
        boolean discret = Boolean.TRUE.equals(call.getBoolean("discret", false));
        PackageManager pm = getContext().getPackageManager();
        // on active la nouvelle porte avant de fermer l'ancienne, pour que l'icône ne disparaisse jamais
        pm.setComponentEnabledSetting(alias(discret ? "AliasDiscret" : "AliasKiva"), PackageManager.COMPONENT_ENABLED_STATE_ENABLED, PackageManager.DONT_KILL_APP);
        pm.setComponentEnabledSetting(alias(discret ? "AliasKiva" : "AliasDiscret"), PackageManager.COMPONENT_ENABLED_STATE_DISABLED, PackageManager.DONT_KILL_APP);
        JSObject r = new JSObject();
        r.put("discret", discretActif());
        call.resolve(r);
    }

    @PluginMethod
    public void get(PluginCall call) {
        JSObject r = new JSObject();
        r.put("discret", discretActif());
        call.resolve(r);
    }
}
