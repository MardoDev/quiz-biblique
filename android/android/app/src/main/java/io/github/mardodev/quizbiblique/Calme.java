package io.github.mardodev.quizbiblique;

import android.app.NotificationManager;
import android.content.Context;
import android.content.SharedPreferences;

/**
 * Met le téléphone en « Ne pas déranger » pendant la lecture, puis lui rend son réglage.
 * Si la personne avait déjà coupé ses notifications, rien n'est touché, ni à l'entrée ni à la sortie.
 */
final class Calme {

    private static final int VOULU = NotificationManager.INTERRUPTION_FILTER_PRIORITY;
    private final NotificationManager n;
    private final SharedPreferences p;

    Calme(Context c) {
        n = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        p = c.getSharedPreferences("calme", Context.MODE_PRIVATE);
    }

    boolean droit() {
        return n.isNotificationPolicyAccessGranted();
    }

    /** Vrai si les notifications sont coupées en ce moment, par nous ou par la personne. */
    boolean coupe() {
        int f = n.getCurrentInterruptionFilter();
        return f == VOULU || f == NotificationManager.INTERRUPTION_FILTER_ALARMS || f == NotificationManager.INTERRUPTION_FILTER_NONE;
    }

    void entre() {
        if (!droit() || coupe()) return;
        // Noté avant d'agir : après un arrêt brutal, le prochain démarrage rend le réglage.
        p.edit().putBoolean("pose", true).commit();
        n.setInterruptionFilter(VOULU);
    }

    void sort() {
        if (!p.getBoolean("pose", false)) return;
        // Si la personne a changé le réglage entre-temps, le sien est gardé.
        if (droit() && n.getCurrentInterruptionFilter() == VOULU) n.setInterruptionFilter(NotificationManager.INTERRUPTION_FILTER_ALL);
        p.edit().putBoolean("pose", false).commit();
    }
}
