package io.github.mardodev.quizbiblique;

import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.ServerPath;

public class MainActivity extends BridgeActivity {

    private static final long DELAI = 20000;
    private final Handler veille = new Handler(Looper.getMainLooper());
    private boolean visible;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        if (BuildConfig.DEBUG && getIntent().hasExtra("site")) Maj.site = getIntent().getStringExtra("site");
        registerPlugin(MajPlugin.class);
        registerPlugin(CalmePlugin.class);
        registerPlugin(AvisPlugin.class);
        String dossier = new Maj(this).demarre();
        if (dossier != null) bridgeBuilder.setServerPath(new ServerPath(ServerPath.PathType.BASE_PATH, dossier));
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        surveille();
    }

    /** Recharge l'application avec la version choisie par Maj. */
    void lance() {
        String dossier = new Maj(this).demarre();
        Log.i("QuizMaj", "version lancée : " + (dossier == null ? "celle de l'APK" : dossier));
        if (dossier != null) bridge.setServerBasePath(dossier);
        else bridge.setServerAssetPath("public");
        surveille();
    }

    /** Une nouvelle version qui n'a rien affiché au bout de 20 secondes est remplacée par la précédente. */
    private void surveille() {
        veille.removeCallbacksAndMessages(null);
        if (!new Maj(this).aConfirmer()) return;
        veille.postDelayed(() -> {
            Maj m = new Maj(this);
            if (!visible || !m.aConfirmer()) return;
            m.abandonne();
            lance();
        }, DELAI);
    }

    @Override
    public void onResume() {
        super.onResume();
        visible = true;
        surveille();
    }

    @Override
    public void onPause() {
        super.onPause();
        visible = false;
    }

    @Override
    public void onDestroy() {
        veille.removeCallbacksAndMessages(null);
        super.onDestroy();
    }
}
