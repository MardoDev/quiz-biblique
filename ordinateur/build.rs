//! Embarque les fichiers du site (dossier docs/, ou QUIZ_DOCS pour un essai) dans le programme.
use std::{env, fs, path::{Path, PathBuf}};

fn parcourt(d: &Path, racine: &Path, l: &mut Vec<(String, PathBuf)>) {
    for e in fs::read_dir(d).expect("dossier du site").flatten() {
        let p = e.path();
        let nom = p.strip_prefix(racine).unwrap().to_string_lossy().replace('\\', "/");
        if ["telecharger", "sw.js", ".nojekyll", "icones/partage.png", "actualites.json"].contains(&nom.as_str()) {
            continue;
        }
        if p.is_dir() { parcourt(&p, racine, l) } else { l.push((nom, p)) }
    }
}

fn main() {
    println!("cargo:rerun-if-env-changed=QUIZ_DOCS");
    let docs = env::var("QUIZ_DOCS").unwrap_or_else(|_| "../docs".into());
    let docs = fs::canonicalize(&docs).expect("dossier du site");
    println!("cargo:rerun-if-changed={}", docs.display());
    let mut l = vec![];
    parcourt(&docs, &docs, &mut l);
    l.sort();
    assert!(["index.html", "app.js", "maj.json"].iter().all(|n| l.iter().any(|x| x.0 == *n)), "site incomplet");
    let mut s = String::from("pub static FICHIERS: &[(&str, &[u8])] = &[\n");
    for (nom, p) in l {
        s += &format!("({nom:?}, include_bytes!({:?})),\n", p.display().to_string());
    }
    s += "];\n";
    fs::write(Path::new(&env::var("OUT_DIR").unwrap()).join("site.rs"), s).unwrap();
    tauri_build::build();
}
