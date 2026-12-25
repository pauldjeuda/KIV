package cm.kiva.app;

import android.view.WindowManager;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.firebase.messaging.FirebaseMessaging;

/** Édition installée, et écran masqué dans la liste des applications récentes. */
@CapacitorPlugin(name = "KivaApp")
public class KivaAppPlugin extends Plugin {
    @PluginMethod
    public void info(PluginCall call) {
        JSObject r = new JSObject();
        r.put("edition", Edition.NOM);
        call.resolve(r);
    }

    @PluginMethod
    public void arreterPush(PluginCall call) {
        FirebaseMessaging.getInstance().setAutoInitEnabled(false);
        call.resolve();
    }

    @PluginMethod
    public void masquer(PluginCall call) {
        boolean actif = Boolean.TRUE.equals(call.getBoolean("actif", false));
        getActivity().runOnUiThread(() -> {
            if (actif) getActivity().getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
            else getActivity().getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);
            call.resolve();
        });
    }
}
