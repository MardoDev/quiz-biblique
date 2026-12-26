package io.github.mardodev.quizbiblique;

import android.util.Log;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** Ce que l'application web peut demander : confirmer son démarrage, chercher une version, l'appliquer. */
@CapacitorPlugin(name = "Maj")
public class MajPlugin extends Plugin {

    private static final ExecutorService FILE = Executors.newSingleThreadExecutor();

    @PluginMethod
    public void demarree(PluginCall appel) {
        new Maj(getContext()).confirme();
        appel.resolve();
    }

    @PluginMethod
    public void cherche(PluginCall appel) {
        FILE.execute(() -> {
            try {
                String etat = new Maj(getContext()).cherche();
                Log.i("QuizMaj", "recherche : " + etat);
                appel.resolve(new JSObject().put("etat", etat));
            } catch (Exception e) {
                Log.i("QuizMaj", "recherche impossible : " + e.getMessage());
                appel.reject("indisponible");
            }
        });
    }

    @PluginMethod
    public void applique(PluginCall appel) {
        appel.resolve();
        getActivity().runOnUiThread(() -> ((MainActivity) getActivity()).lance());
    }
}
