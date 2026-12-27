package io.github.mardodev.quizbiblique;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.util.Log;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;

/** Deux fois par jour environ, regarde si une nouvelle version existe, sans la télécharger, et prévient une seule fois. */
public class AvisService extends JobService {

    private static final int TACHE = 41;
    private static final String CANAL = "versions";

    private static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences("avis", Context.MODE_PRIVATE);
    }

    static boolean actif(Context c) {
        return prefs(c).getBoolean("actif", false);
    }

    static void regle(Context c, boolean actif) {
        prefs(c).edit().putBoolean("actif", actif).apply();
        JobScheduler j = (JobScheduler) c.getSystemService(Context.JOB_SCHEDULER_SERVICE);
        if (!actif) {
            j.cancel(TACHE);
            return;
        }
        j.schedule(
            new JobInfo.Builder(TACHE, new ComponentName(c, AvisService.class))
                .setPeriodic(12L * 3600 * 1000)
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                .setPersisted(true)
                .build()
        );
    }

    @Override
    public boolean onStartJob(JobParameters param) {
        new Thread(() -> {
            boolean encore = false;
            try {
                long n = new Maj(this).nouvelle();
                Log.i("QuizMaj", "avis : " + n);
                if (n > prefs(this).getLong("dit", 0) && previent()) prefs(this).edit().putLong("dit", n).apply();
            } catch (Exception e) {
                Log.i("QuizMaj", "avis impossible : " + e.getMessage());
                encore = true;
            }
            jobFinished(param, encore);
        }).start();
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters param) {
        return true;
    }

    private boolean previent() {
        NotificationManagerCompat m = NotificationManagerCompat.from(this);
        if (!m.areNotificationsEnabled()) return false;
        if (Build.VERSION.SDK_INT >= 26) getSystemService(NotificationManager.class).createNotificationChannel(new NotificationChannel(CANAL, "Nouvelles versions", NotificationManager.IMPORTANCE_DEFAULT));
        Intent ouvre = new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            m.notify(
                TACHE,
                new NotificationCompat.Builder(this, CANAL)
                    .setSmallIcon(R.drawable.ic_avis)
                    .setContentTitle("Nouvelle version du Quiz biblique")
                    .setContentText("Ouvrez l’application pour la mettre à jour.")
                    .setContentIntent(PendingIntent.getActivity(this, 0, ouvre, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT))
                    .setAutoCancel(true)
                    .build()
            );
            return true;
        } catch (SecurityException e) {
            return false;
        }
    }
}
