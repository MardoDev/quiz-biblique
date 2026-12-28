//! Quiz biblique pour ordinateur : une fenêtre qui montre l'application web embarquée, sans Internet.
//! La page parle au programme par des adresses « __app/ » de sa propre origine ; aucun autre accès au système n'est ouvert.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod maj;

use maj::Maj;
use std::{path::PathBuf, sync::Mutex, time::Duration};
use tauri::{
    http::{Method, Request, Response, StatusCode},
    webview::{NewWindowResponse, WebviewWindowBuilder},
    AppHandle, Manager, Url, WebviewUrl,
};

const FENETRE: &str = "quiz";
const PONT: &str = include_str!("pont.js");

fn chez_nous(u: &Url) -> bool {
    matches!((u.scheme(), u.host_str()), ("quiz", Some("localhost")) | ("http", Some("quiz.localhost"))) || u.as_str() == "about:blank"
}

/// Les liens vers l'extérieur s'ouvrent dans le navigateur, la messagerie ou le téléphone de la personne.
fn dehors(u: &Url) {
    if ["https", "mailto", "tel"].contains(&u.scheme()) {
        let u = u.to_string();
        std::thread::spawn(move || { let _ = opener::open_browser(u); });
    }
}

fn genre(nom: &str) -> &'static str {
    match nom.rsplit('.').next().unwrap_or("") {
        "html" => "text/html; charset=utf-8",
        "js" => "text/javascript; charset=utf-8",
        "css" => "text/css; charset=utf-8",
        "json" | "webmanifest" => "application/json; charset=utf-8",
        "png" => "image/png",
        "svg" => "image/svg+xml",
        "mp3" => "audio/mpeg",
        "woff2" => "font/woff2",
        _ => "application/octet-stream",
    }
}

type Rep = Response<Vec<u8>>;

fn reponse(code: StatusCode, genre: &str, corps: Vec<u8>) -> Rep {
    Response::builder().status(code).header("content-type", genre).header("cache-control", "no-store").header("x-content-type-options", "nosniff").body(corps).unwrap()
}

fn json(r: Result<serde_json::Value, String>) -> Rep {
    match r {
        Ok(v) => reponse(StatusCode::OK, "application/json", v.to_string().into_bytes()),
        Err(e) => reponse(StatusCode::BAD_REQUEST, "application/json", serde_json::json!({ "erreur": e }).to_string().into_bytes()),
    }
}

/// « bytes=a-b », que les lecteurs de musique demandent.
fn portion(q: &Request<Vec<u8>>, total: usize) -> Option<(usize, usize)> {
    let (a, b) = q.headers().get("range")?.to_str().ok()?.strip_prefix("bytes=")?.split_once('-')?;
    let a: usize = a.parse().ok()?;
    let b = b.parse::<usize>().unwrap_or(usize::MAX).min(total.checked_sub(1)?);
    (a <= b).then_some((a, b))
}

fn sert(app: &AppHandle, q: &Request<Vec<u8>>, nom: &str) -> Rep {
    let nom = if nom.is_empty() { "index.html" } else { nom };
    let Some(b) = app.state::<Mutex<Maj>>().lock().unwrap().lis(nom) else {
        return reponse(StatusCode::NOT_FOUND, "text/plain", vec![]);
    };
    let Some((d, f)) = portion(q, b.len()) else { 
        let mut r = reponse(StatusCode::OK, genre(nom), b);
        r.headers_mut().insert("accept-ranges", "bytes".parse().unwrap());
        return r;
    };
    let mut r = reponse(StatusCode::PARTIAL_CONTENT, genre(nom), b[d..=f].to_vec());
    r.headers_mut().insert("content-range", format!("bytes {d}-{f}/{}", b.len()).parse().unwrap());
    r
}

/// Image ou sauvegarde, dans Documents/Quiz biblique. Un fichier existant n'est jamais remplacé.
fn enregistre(app: &AppHandle, nom: &str, b: &[u8]) -> Result<serde_json::Value, String> {
    let nom = nom.rsplit('/').next().unwrap_or("");
    let (base, ext) = nom.rsplit_once('.').ok_or("nom")?;
    if !["png", "json"].contains(&ext) || base.is_empty() || !base.chars().all(|c| c.is_alphanumeric() || " -_".contains(c)) {
        return Err("nom".into());
    }
    let d: PathBuf = app.path().document_dir().map_err(|e| e.to_string())?.join("Quiz biblique");
    let mut f = d.join(nom);
    for i in 2.. {
        if !f.exists() { break; }
        f = d.join(format!("{base} ({i}).{ext}"));
    }
    maj::pose(&f, b)?;
    Ok(serde_json::json!({ "uri": f.to_string_lossy() }))
}

fn commande(app: &AppHandle, c: &str, param: &str, corps: &[u8]) -> Result<serde_json::Value, String> {
    let etat = app.state::<Mutex<Maj>>();
    let oui = serde_json::json!({});
    match c {
        "maj/liste" => etat.lock().unwrap().liste(corps),
        "maj/fichier" => etat.lock().unwrap().fichier(param, corps).map(|_| oui),
        "maj/fin" => etat.lock().unwrap().fin(),
        "maj/demarree" => etat.lock().unwrap().confirme().map(|_| oui),
        "maj/applique" => {
            etat.lock().unwrap().demarre();
            veille(app.clone());
            Ok(oui)
        }
        "enregistre" => enregistre(app, param, corps),
        "plein" => {
            let f = app.get_webview_window(FENETRE).ok_or("fenetre")?;
            let p = !f.is_fullscreen().map_err(|e| e.to_string())?;
            f.set_fullscreen(p).map_err(|e| e.to_string())?;
            Ok(serde_json::json!({ "plein": p }))
        }
        _ => Err("inconnu".into()),
    }
}

/// Une nouvelle version qui ne répond pas au bout de vingt secondes est abandonnée pour la précédente.
fn veille(app: AppHandle) {
    if !app.state::<Mutex<Maj>>().lock().unwrap().a_confirmer() { return; }
    std::thread::spawn(move || {
        std::thread::sleep(Duration::from_secs(20));
        {
            let etat = app.state::<Mutex<Maj>>();
            let mut m = etat.lock().unwrap();
            if !m.a_confirmer() { return; }
            m.abandonne();
            m.demarre();
        }
        if let Some(f) = app.get_webview_window(FENETRE) { let _ = f.navigate(accueil()); }
    });
}

fn accueil() -> Url {
    if cfg!(windows) { "http://quiz.localhost/" } else { "quiz://localhost/" }.parse().unwrap()
}

fn repond(app: &AppHandle, q: Request<Vec<u8>>) -> Rep {
    let chemin = q.uri().path().trim_start_matches('/');
    if let Some(c) = chemin.strip_prefix("__app/") {
        if q.method() != Method::POST || !q.headers().contains_key("x-quiz") {
            return json(Err("refus".into()));
        }
        let u = Url::parse(&format!("quiz://localhost/?{}", q.uri().query().unwrap_or(""))).ok();
        let param = u.and_then(|u| u.query_pairs().find(|x| x.0 == "c").map(|x| x.1.into_owned())).unwrap_or_default();
        return json(commande(app, c, &param, q.body()));
    }
    sert(app, &q, chemin)
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _, _| {
            if let Some(f) = app.get_webview_window(FENETRE) {
                let _ = f.unminimize();
                let _ = f.set_focus();
            }
        }))
        .plugin(tauri_plugin_window_state::Builder::default().build())
        .register_asynchronous_uri_scheme_protocol("quiz", |ctx, q, rep| {
            let app = ctx.app_handle().clone();
            std::thread::spawn(move || rep.respond(repond(&app, q)));
        })
        .setup(|app| {
            let mut m = Maj::new(app.path().app_local_data_dir()?.join("maj"));
            m.demarre();
            app.manage(Mutex::new(m));
            // Jamais plus grande que l'écran : beaucoup de portables n'ont que 768 points de haut.
            let (mut l, mut h) = (1180.0, 780.0);
            if let Some(m) = app.primary_monitor()? {
                let t = m.size().to_logical::<f64>(m.scale_factor());
                (l, h) = (f64::min(l, t.width * 0.94), f64::min(h, t.height * 0.86));
            }
            let mut f = WebviewWindowBuilder::new(app, FENETRE, WebviewUrl::CustomProtocol("quiz://localhost/".parse()?))
                .title("Quiz biblique")
                .inner_size(l, h)
                .min_inner_size(360.0, 520.0)
                .center()
                .background_color(tauri::window::Color(0, 0, 0, 255))
                .initialization_script(PONT.replace("__SYSTEME__", std::env::consts::OS))
                .on_navigation(|u| {
                    let ici = chez_nous(u);
                    if !ici { dehors(u); }
                    ici
                })
                .on_new_window(|u, _| {
                    dehors(&u);
                    NewWindowResponse::Deny
                });
            // Variable de WebView2 prévue pour les essais ; sans cette ligne, elle est ignorée.
            if let Ok(a) = std::env::var("WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS") {
                f = f.additional_browser_args(&a);
            }
            f.build()?;
            veille(app.handle().clone());
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("démarrage");
}
