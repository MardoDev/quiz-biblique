package io.github.mardodev.quizbiblique;

import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.view.WindowManager;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Lecture paisible : « Ne pas déranger » et écran allumé, seulement tant que l'application est à l'écran. */
@CapacitorPlugin(name = "Calme")
public class CalmePlugin extends Plugin {

    private boolean voulu;

    @Override
    public void load() {
        new Calme(getContext()).sort();
    }

    @PluginMethod
    public void etat(PluginCall appel) {
        repond(appel);
    }

    @PluginMethod
    public void entre(PluginCall appel) {
        voulu = true;
        new Calme(getContext()).entre();
        // Le système applique le réglage avec un léger retard : on répond avec l'état réel.
        new Handler(Looper.getMainLooper()).postDelayed(() -> repond(appel), 400);
    }

    @PluginMethod
    public void sort(PluginCall appel) {
        voulu = false;
        new Calme(getContext()).sort();
        appel.resolve();
    }

    @PluginMethod
    public void ecran(PluginCall appel) {
        boolean allume = Boolean.TRUE.equals(appel.getBoolean("allume", false));
        getActivity().runOnUiThread(() -> {
            if (allume) getActivity().getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            else getActivity().getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            appel.resolve();
        });
    }

    /** Ouvre la page d'Android où la personne donne elle-même l'accès. */
    @PluginMethod
    public void demande(PluginCall appel) {
        try {
            getActivity().startActivity(new Intent(Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS));
            appel.resolve();
        } catch (ActivityNotFoundException e) {
            appel.reject("indisponible");
        }
    }

    private void repond(PluginCall appel) {
        Calme c = new Calme(getContext());
        appel.resolve(new JSObject().put("droit", c.droit()).put("coupe", c.coupe()));
    }

    @Override
    protected void handleOnResume() {
        if (voulu) new Calme(getContext()).entre();
    }

    @Override
    protected void handleOnPause() {
        new Calme(getContext()).sort();
    }

    @Override
    protected void handleOnDestroy() {
        new Calme(getContext()).sort();
    }
}
