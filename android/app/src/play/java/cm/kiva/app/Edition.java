package cm.kiva.app;

import com.getcapacitor.BridgeActivity;

/** Version Google Play : aucune installation en dehors du magasin (règle de Google). */
final class Edition {
    static final String NOM = "play";
    static void modules(BridgeActivity a) { }
    private Edition() {}
}
