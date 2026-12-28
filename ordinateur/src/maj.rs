//! Mise à jour des écrans et des contenus sans réinstaller le programme, comme Maj.java sur Android.
//! Une version n'est acceptée que si sa liste de fichiers est signée, si chaque fichier correspond à son empreinte
//! et si elle est plus récente que celle en place. Une version qui ne démarre pas est abandonnée.
//! La page télécharge ; ce module vérifie tout et écrit.
use base64::Engine;
use rsa::{pkcs1v15::{Signature, VerifyingKey}, pkcs8::DecodePublicKey, signature::Verifier, PublicKey};
use serde_json::{json, Value};
use sha2::{Digest, Sha256};
use std::{collections::BTreeMap, fs, io::Write, path::{Path, PathBuf}};

include!(concat!(env!("OUT_DIR"), "/site.rs"));

/// À augmenter, avec le champ « o » de maj.json, quand le programme gagne une fonction dont l'application web a besoin.
const NIVEAU: u64 = 1;
const ESSAIS: u64 = 2;
const TAILLE_MAX: u64 = 60 << 20;
static CLE: &[u8] = include_bytes!("../maj_cle.der");

type Rep<T> = Result<T, String>;

pub fn embarque(nom: &str) -> Option<&'static [u8]> {
    FICHIERS.binary_search_by(|x| x.0.cmp(nom)).ok().map(|i| FICHIERS[i].1)
}

/// Même règle que signe.py : lettres, chiffres, tirets, un seul point, jamais de remontée de dossier.
pub fn nom_valide(nom: &str) -> bool {
    let Some((base, ext)) = nom.rsplit_once('.') else { return false };
    !ext.is_empty()
        && ext.bytes().all(|c| c.is_ascii_lowercase() || c.is_ascii_digit())
        && base.split('/').all(|p| !p.is_empty() && p.bytes().all(|c| c.is_ascii_alphanumeric() || c == b'_' || c == b'-'))
}

fn hexa(b: &[u8]) -> String {
    Sha256::digest(b).iter().map(|x| format!("{x:02x}")).collect()
}

struct Neuf {
    n: u64,
    fichiers: BTreeMap<String, (String, u64)>,
}

pub struct Maj {
    racine: PathBuf,
    e: Value,
    neuf: Option<Neuf>,
}

impl Maj {
    pub fn new(racine: PathBuf) -> Maj {
        let e = fs::read(racine.join("etat.json")).ok().and_then(|b| serde_json::from_slice(&b).ok()).filter(Value::is_object);
        Maj { racine, e: e.unwrap_or_else(|| json!({})), neuf: None }
    }

    fn lu(&self, c: &str) -> u64 {
        self.e[c].as_u64().unwrap_or(0)
    }

    fn ecrit(&mut self, v: &[(&str, Value)]) -> Rep<()> {
        for (c, x) in v {
            self.e[*c] = x.clone();
        }
        fs::create_dir_all(&self.racine).map_err(|e| e.to_string())?;
        let t = self.racine.join("etat.tmp");
        pose(&t, self.e.to_string().as_bytes())?;
        fs::rename(t, self.racine.join("etat.json")).map_err(|e| e.to_string())
    }

    fn dossier(&self, n: u64) -> PathBuf {
        self.racine.join(n.to_string())
    }

    fn present(&self, n: u64) -> bool {
        n > 0 && self.dossier(n).join("index.html").is_file() && self.dossier(n).join("app.js").is_file()
    }

    fn base() -> u64 {
        (|| {
            let v: Value = serde_json::from_slice(embarque("maj.json")?).ok()?;
            let d: Value = serde_json::from_str(v["d"].as_str()?).ok()?;
            d["n"].as_u64()
        })()
        .unwrap_or(0)
    }

    pub fn a_confirmer(&self) -> bool {
        self.e["confirme"] == json!(false)
    }

    /// Choisit la version à lancer.
    pub fn demarre(&mut self) {
        let base = Self::base();
        let (mut actif, mut precedent, pret) = (self.lu("actif"), self.lu("precedent"), self.lu("pret"));
        let (mut confirme, mut essais, mut refuse) = (!self.a_confirmer(), self.lu("essais"), self.lu("refuse"));
        if pret > base.max(actif) && self.present(pret) {
            // Seule une version qui a déjà démarré peut servir de repli.
            if confirme {
                precedent = actif;
            }
            (actif, confirme, essais) = (pret, false, 0);
        }
        if !confirme && essais >= ESSAIS {
            refuse = actif;
            (actif, confirme) = (precedent, true);
        }
        if actif <= base || !self.present(actif) {
            (actif, confirme) = (0, true);
        }
        if precedent <= base || !self.present(precedent) {
            precedent = 0;
        }
        if !confirme {
            essais += 1;
        }
        let _ = self.ecrit(&[
            ("actif", json!(actif)), ("precedent", json!(precedent)), ("pret", json!(0)),
            ("confirme", json!(confirme)), ("essais", json!(essais)), ("refuse", json!(refuse)),
        ]);
        for f in fs::read_dir(&self.racine).into_iter().flatten().flatten() {
            let nom = f.file_name().to_string_lossy().into_owned();
            if f.path().is_dir() && nom != actif.to_string() && nom != precedent.to_string() {
                let _ = fs::remove_dir_all(f.path());
            }
        }
        self.neuf = None;
    }

    pub fn confirme(&mut self) -> Rep<()> {
        self.ecrit(&[("confirme", json!(true)), ("essais", json!(0))])
    }

    /// La version en cours n'a pas répondu : le prochain démarrage revient à la précédente.
    pub fn abandonne(&mut self) {
        let _ = self.ecrit(&[("essais", json!(ESSAIS))]);
    }

    /// Un fichier de la version en cours.
    pub fn lis(&self, nom: &str) -> Option<Vec<u8>> {
        if !nom_valide(nom) {
            return None;
        }
        match self.lu("actif") {
            0 => embarque(nom).map(<[u8]>::to_vec),
            n => fs::read(self.dossier(n).join(nom)).ok(),
        }
    }

    fn tmp(&self, n: u64) -> PathBuf {
        self.racine.join(format!("{n}.tmp"))
    }

    /// Lit la liste signée du site. Rend l'état et, s'il y a une version à prendre, les fichiers à télécharger.
    pub fn liste(&mut self, enveloppe: &[u8]) -> Rep<Value> {
        let v: Value = serde_json::from_slice(enveloppe).map_err(|_| "liste")?;
        let (d, s) = (v["d"].as_str().ok_or("liste")?, v["s"].as_str().ok_or("liste")?);
        let s = base64::engine::general_purpose::STANDARD.decode(s).map_err(|_| "signature")?;
        let cle = PublicKey::from_public_key_der(CLE).map_err(|_| "cle")?;
        VerifyingKey::<Sha256>::new(cle)
            .verify(d.as_bytes(), &Signature::try_from(&s[..]).map_err(|_| "signature")?)
            .map_err(|_| "signature")?;

        let d: Value = serde_json::from_str(d).map_err(|_| "liste")?;
        let n = d["n"].as_u64().ok_or("liste")?;
        if n <= Self::base().max(self.lu("actif")) || n <= self.lu("refuse") {
            return Ok(json!({ "etat": "rien" }));
        }
        if d["o"].as_u64().unwrap_or(1) > NIVEAU {
            return Ok(json!({ "etat": "apk" }));
        }
        if n == self.lu("pret") && self.present(n) {
            return Ok(json!({ "etat": "prete" }));
        }
        let mut fichiers = BTreeMap::new();
        let mut total = 0u64;
        for (nom, x) in d["f"].as_object().ok_or("liste")? {
            let (h, t) = (x[0].as_str().ok_or("liste")?, x[1].as_u64().ok_or("liste")?);
            if !nom_valide(nom) {
                return Err("nom".into());
            }
            total = total.saturating_add(t);
            fichiers.insert(nom.clone(), (h.to_string(), t));
        }
        if total > TAILLE_MAX {
            return Err("taille".into());
        }
        // Un fichier inchangé est recopié depuis la version en place, sans le télécharger.
        let tmp = self.tmp(n);
        let _ = fs::remove_dir_all(&tmp);
        let mut manque = vec![];
        for (nom, (h, _)) in &fichiers {
            match self.lis(nom).filter(|b| hexa(b) == *h) {
                Some(b) => pose(&tmp.join(nom), &b)?,
                None => manque.push(json!([nom, h])),
            }
        }
        self.neuf = Some(Neuf { n, fichiers });
        Ok(json!({ "etat": "manque", "n": n, "l": manque }))
    }

    pub fn fichier(&mut self, nom: &str, b: &[u8]) -> Rep<()> {
        let neuf = self.neuf.as_ref().ok_or("ordre")?;
        let (h, t) = neuf.fichiers.get(nom).ok_or("nom")?;
        if b.len() as u64 != *t || hexa(b) != *h {
            return Err("empreinte".into());
        }
        pose(&self.tmp(neuf.n).join(nom), b)
    }

    /// Tous les fichiers sont là : la version sera lancée au prochain démarrage, ou tout de suite à la demande.
    pub fn fin(&mut self) -> Rep<Value> {
        let neuf = self.neuf.take().ok_or("ordre")?;
        let tmp = self.tmp(neuf.n);
        for (nom, (h, _)) in &neuf.fichiers {
            if !fs::read(tmp.join(nom)).is_ok_and(|b| hexa(&b) == *h) {
                let _ = fs::remove_dir_all(&tmp);
                return Err("incomplet".into());
            }
        }
        let _ = fs::remove_dir_all(self.dossier(neuf.n));
        fs::rename(&tmp, self.dossier(neuf.n)).map_err(|e| e.to_string())?;
        self.ecrit(&[("pret", json!(neuf.n))])?;
        Ok(json!({ "etat": "prete" }))
    }
}

pub fn pose(f: &Path, b: &[u8]) -> Rep<()> {
    let e = |e: std::io::Error| e.to_string();
    if let Some(d) = f.parent() {
        fs::create_dir_all(d).map_err(e)?;
    }
    let mut s = fs::File::create(f).map_err(e)?;
    s.write_all(b).map_err(e)?;
    s.sync_all().map_err(e)
}

#[cfg(test)]
mod essais {
    use super::*;

    fn version(q: &str) -> PathBuf {
        Path::new("../android/essai/versions").join(q)
    }

    /// Même déroulement que la page : liste, fichiers manquants, fin.
    fn cherche(m: &mut Maj, q: &str) -> Rep<String> {
        let r = m.liste(&fs::read(version(q).join("maj.json")).unwrap())?;
        if r["etat"] != "manque" {
            return Ok(r["etat"].as_str().unwrap().into());
        }
        for x in r["l"].as_array().unwrap() {
            let nom = x[0].as_str().unwrap();
            m.fichier(nom, &fs::read(version(q).join(nom)).map_err(|e| e.to_string())?)?;
        }
        Ok(m.fin()?["etat"].as_str().unwrap().into())
    }

    /// À lancer avec QUIZ_DOCS sur un site d'essai dont maj.json porte n = 1.
    #[test]
    fn parcours() {
        assert_eq!(Maj::base(), 1, "QUIZ_DOCS doit donner le site d'essai");
        let d = std::env::temp_dir().join(format!("quiz-maj-{}", std::process::id()));
        let _ = fs::remove_dir_all(&d);
        let mut m = Maj::new(d.clone());
        m.demarre();
        assert_eq!(m.lu("actif"), 0);
        assert!(cherche(&mut m, "malsignee").is_err());
        assert!(cherche(&mut m, "modifiee").is_err());
        assert_eq!(m.lu("pret"), 0);
        assert_eq!(cherche(&mut m, "bonne").unwrap(), "prete");
        let mut m = Maj::new(d.clone());
        m.demarre();
        assert!(m.lu("actif") > 1 && m.a_confirmer());
        let bonne = m.lu("actif");
        m.confirme().unwrap();
        assert_eq!(cherche(&mut m, "bonne").unwrap(), "rien");
        assert_eq!(cherche(&mut m, "cassee").unwrap(), "prete");
        m.demarre();
        assert!(m.lu("actif") > bonne);
        // Deux démarrages sans réponse, puis retour à la version précédente, et la cassée n'est plus reprise.
        let mut m = Maj::new(d.clone());
        m.demarre();
        m.demarre();
        assert_eq!(m.lu("actif"), bonne);
        assert_eq!(cherche(&mut m, "cassee").unwrap(), "rien");
        let _ = fs::remove_dir_all(&d);
    }

    #[test]
    fn noms() {
        assert!(nom_valide("bible/43.json") && nom_valide("manifest.webmanifest"));
        for n in ["", "a", "../a.js", "/a.js", "a//b.js", "a\\b.js", "C:/a.js", "a.b.js", ".js", "a/.js", "a.JS"] {
            assert!(!nom_valide(n), "{n}");
        }
    }
}
