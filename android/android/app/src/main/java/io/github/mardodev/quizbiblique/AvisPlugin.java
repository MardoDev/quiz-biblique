package io.github.mardodev.quizbiblique;

import android.Manifest;
import android.os.Build;
import androidx.core.app.NotificationManagerCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

/** L'interrupteur « M'avertir des nouvelles versions ». */
@CapacitorPlugin(name = "Avis", permissions = @Permission(alias = "avis", strings = { Manifest.permission.POST_NOTIFICATIONS }))
public class AvisPlugin extends Plugin {

    private boolean permis() {
        return NotificationManagerCompat.from(getContext()).areNotificationsEnabled();
    }

    private void repond(PluginCall appel) {
        appel.resolve(new JSObject().put("actif", permis() && AvisService.actif(getContext())));
    }

    @PluginMethod
    public void etat(PluginCall appel) {
        repond(appel);
    }

    @PluginMethod
    public void active(PluginCall appel) {
        if (!permis() && Build.VERSION.SDK_INT >= 33) requestPermissionForAlias("avis", appel, "apres");
        else apres(appel);
    }

    @PermissionCallback
    private void apres(PluginCall appel) {
        if (permis()) AvisService.regle(getContext(), true);
        repond(appel);
    }

    @PluginMethod
    public void coupe(PluginCall appel) {
        AvisService.regle(getContext(), false);
        repond(appel);
    }
}
