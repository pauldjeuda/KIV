package cm.kiva.app;

import com.getcapacitor.BridgeActivity;

/** Version donnée directement (site, GitHub) : elle peut proposer ses mises à jour. */
final class Edition {
    static final String NOM = "direct";
    static void modules(BridgeActivity a) { a.registerPlugin(KivaUpdatePlugin.class); }
    private Edition() {}
}
