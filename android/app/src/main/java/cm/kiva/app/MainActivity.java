package cm.kiva.app;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(KivaIconPlugin.class);
        registerPlugin(KivaAppPlugin.class);
        Edition.modules(this);
        super.onCreate(savedInstanceState);
        // masqué dès l'ouverture : l'application lève ce masque elle-même si aucun code n'est choisi
        getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_SECURE);
    }
}
