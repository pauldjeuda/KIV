package cm.kiva.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.widget.RemoteViews;

/**
 * Widget de l'écran d'accueil : la date et un bouton « Noter ». Il ne montre aucune donnée de santé et ne lit pas la base :
 * n'importe qui peut voir cet écran. Le code de Kiva est demandé comme d'habitude à l'ouverture.
 */
public class KivaWidget extends AppWidgetProvider {
    private static PendingIntent ouvrir(Context c, String quoi, int n) {
        Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse("kiva://ouvrir/" + quoi), c, MainActivity.class);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        return PendingIntent.getActivity(c, n, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        for (int id : ids) {
            RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget);
            v.setOnClickPendingIntent(R.id.widget_fond, ouvrir(c, "accueil", 1));
            v.setOnClickPendingIntent(R.id.widget_noter, ouvrir(c, "saisie", 2));
            m.updateAppWidget(id, v);
        }
    }
}
