package io.github.mardodev.quizbiblique;

import android.content.Context;
import android.content.SharedPreferences;
import android.util.Base64;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.DigestInputStream;
import java.security.KeyFactory;
import java.security.MessageDigest;
import java.security.Signature;
import java.security.spec.X509EncodedKeySpec;
import java.util.Iterator;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Mise à jour des écrans et des contenus sans réinstaller l'APK.
 * Une version n'est acceptée que si sa liste de fichiers est signée, si chaque fichier correspond à son empreinte
 * et si elle est plus récente que celle en place. Une version qui ne démarre pas est abandonnée.
 */
final class Maj {

    /** À augmenter quand la partie Android gagne une fonction dont l'application web a besoin. */
    static final int NIVEAU = 1;
    static final int ESSAIS = 2;
    static final long TAILLE_MAX = 60L * 1024 * 1024;
    static String site = "https://mardodev.github.io/quiz-biblique/";

    private final Context c;
    private final SharedPreferences p;
    private final File racine;

    Maj(Context contexte) {
        c = contexte.getApplicationContext();
        p = c.getSharedPreferences("maj", Context.MODE_PRIVATE);
        racine = new File(c.getFilesDir(), "maj");
    }

    long actif() {
        return p.getLong("actif", 0);
    }

    private File dossier(long n) {
        return new File(racine, String.valueOf(n));
    }

    private boolean present(long n) {
        return n > 0 && new File(dossier(n), "index.html").isFile() && new File(dossier(n), "app.js").isFile();
    }

    private long embarque() {
        try (InputStream e = c.getAssets().open("public/maj.json")) {
            return new JSONObject(new JSONObject(new String(lis(e, 1 << 20), StandardCharsets.UTF_8)).getString("d")).getLong("n");
        } catch (Exception e) {
            return 0;
        }
    }

    /** Choisit la version à lancer. Rend son dossier, ou null pour celle de l'APK. */
    String demarre() {
        long base = embarque(), actif = actif(), precedent = p.getLong("precedent", 0), pret = p.getLong("pret", 0);
        boolean confirme = p.getBoolean("confirme", true);
        int essais = p.getInt("essais", 0);
        if (pret > Math.max(base, actif) && present(pret)) {
            // Seule une version qui a déjà démarré peut servir de repli.
            if (confirme) precedent = actif;
            actif = pret;
            confirme = false;
            essais = 0;
        }
        if (!confirme && essais >= ESSAIS) {
            p.edit().putLong("refuse", actif).commit();
            actif = precedent;
            confirme = true;
        }
        if (actif <= base || !present(actif)) {
            actif = 0;
            confirme = true;
        }
        if (precedent <= base || !present(precedent)) precedent = 0;
        if (!confirme) essais++;
        p.edit().putLong("actif", actif).putLong("precedent", precedent).putLong("pret", 0).putBoolean("confirme", confirme).putInt("essais", essais).commit();
        File[] tous = racine.listFiles();
        if (tous != null) for (File f : tous) {
            if (!f.getName().equals(String.valueOf(actif)) && !f.getName().equals(String.valueOf(precedent))) efface(f);
        }
        return actif > 0 ? dossier(actif).getAbsolutePath() : null;
    }

    boolean aConfirmer() {
        return !p.getBoolean("confirme", true);
    }

    void confirme() {
        p.edit().putBoolean("confirme", true).putInt("essais", 0).commit();
    }

    /** La version en cours n'a pas répondu : le prochain démarrage revient à la précédente. */
    void abandonne() {
        p.edit().putInt("essais", ESSAIS).commit();
    }

    /** La liste des fichiers en ligne, refusée si sa signature n'est pas la nôtre. */
    private JSONObject liste() throws Exception {
        JSONObject enveloppe = new JSONObject(new String(telecharge("maj.json?t=" + System.currentTimeMillis(), 1 << 20), StandardCharsets.UTF_8));
        byte[] texte = enveloppe.getString("d").getBytes(StandardCharsets.UTF_8);
        if (!signe(texte, Base64.decode(enveloppe.getString("s"), Base64.DEFAULT))) throw new IOException("signature");
        return new JSONObject(new String(texte, StandardCharsets.UTF_8));
    }

    private boolean plusRecente(long n) {
        return n > Math.max(embarque(), actif()) && n > p.getLong("refuse", 0);
    }

    /** Numéro de la version plus récente en ligne, sans la télécharger, ou 0. */
    long nouvelle() throws Exception {
        long n = liste().getLong("n");
        return plusRecente(n) ? n : 0;
    }

    /** Cherche une version plus récente et la prépare. Rend « rien », « prete » ou « apk » (nouvel APK nécessaire). */
    String cherche() throws Exception {
        JSONObject d = liste();
        long n = d.getLong("n");
        if (!plusRecente(n)) return "rien";
        if (d.getInt("a") > NIVEAU) return "apk";
        if (n == p.getLong("pret", 0) && present(n)) return "prete";

        JSONObject fichiers = d.getJSONObject("f");
        long total = 0;
        for (Iterator<String> i = fichiers.keys(); i.hasNext();) total += fichiers.getJSONArray(i.next()).getLong(1);
        if (total > TAILLE_MAX || c.getFilesDir().getUsableSpace() < total + 20L * 1024 * 1024) throw new IOException("place");

        File neuf = new File(racine, n + ".tmp");
        efface(neuf);
        try {
            for (Iterator<String> i = fichiers.keys(); i.hasNext();) {
                String nom = i.next();
                if (!nom.matches("[A-Za-z0-9_-]+(/[A-Za-z0-9_-]+)*\\.[a-z0-9]+")) throw new IOException("nom");
                JSONArray x = fichiers.getJSONArray(nom);
                File f = new File(neuf, nom);
                File parent = f.getParentFile();
                if (parent == null || (!parent.isDirectory() && !parent.mkdirs())) throw new IOException("dossier");
                if (!reprend(nom, f, x.getString(0))) {
                    byte[] b = telecharge(nom + "?h=" + x.getString(0).substring(0, 16), x.getInt(1));
                    if (!hexa(MessageDigest.getInstance("SHA-256").digest(b)).equals(x.getString(0))) throw new IOException("empreinte " + nom);
                    try (FileOutputStream s = new FileOutputStream(f)) {
                        s.write(b);
                        s.getFD().sync();
                    }
                }
            }
            efface(dossier(n));
            if (!neuf.renameTo(dossier(n))) throw new IOException("renommage");
        } catch (Exception e) {
            efface(neuf);
            throw e;
        }
        p.edit().putLong("pret", n).commit();
        return "prete";
    }

    /** Un fichier inchangé est recopié depuis la version en place, sans le télécharger. */
    private boolean reprend(String nom, File vers, String empreinte) {
        long a = actif();
        try (
            InputStream e = a > 0 ? new FileInputStream(new File(dossier(a), nom)) : c.getAssets().open("public/" + nom);
            DigestInputStream de = new DigestInputStream(e, MessageDigest.getInstance("SHA-256"));
            FileOutputStream s = new FileOutputStream(vers)
        ) {
            copie(de, s, TAILLE_MAX);
            return hexa(de.getMessageDigest().digest()).equals(empreinte);
        } catch (Exception e) {
            return false;
        }
    }

    private boolean signe(byte[] texte, byte[] signature) throws Exception {
        byte[] cle;
        try (InputStream e = c.getResources().openRawResource(R.raw.maj_cle)) {
            cle = lis(e, 8192);
        }
        Signature s = Signature.getInstance("SHA256withRSA");
        s.initVerify(KeyFactory.getInstance("RSA").generatePublic(new X509EncodedKeySpec(cle)));
        s.update(texte);
        return s.verify(signature);
    }

    private byte[] telecharge(String nom, long max) throws IOException {
        HttpURLConnection h = (HttpURLConnection) new URL(site + nom).openConnection();
        try {
            h.setConnectTimeout(15000);
            h.setReadTimeout(20000);
            h.setUseCaches(false);
            if (h.getResponseCode() != 200) throw new IOException("reponse " + h.getResponseCode());
            try (InputStream e = h.getInputStream()) {
                return lis(e, max);
            }
        } finally {
            h.disconnect();
        }
    }

    private static byte[] lis(InputStream e, long max) throws IOException {
        ByteArrayOutputStream s = new ByteArrayOutputStream();
        copie(e, s, max);
        return s.toByteArray();
    }

    private static void copie(InputStream e, OutputStream s, long max) throws IOException {
        byte[] t = new byte[16384];
        long total = 0;
        for (int n; (n = e.read(t)) > 0;) {
            total += n;
            if (total > max) throw new IOException("taille");
            s.write(t, 0, n);
        }
    }

    private static String hexa(byte[] b) {
        StringBuilder s = new StringBuilder();
        for (byte x : b) s.append(String.format("%02x", x));
        return s.toString();
    }

    private static void efface(File f) {
        File[] l = f.listFiles();
        if (l != null) for (File x : l) efface(x);
        f.delete();
    }
}
