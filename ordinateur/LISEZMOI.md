# Programme pour Windows

Une fenêtre qui montre l'application web du dossier `docs/`, embarquée en entier. Elle s'ouvre donc sans Internet.
Fait avec [Tauri 2](https://v2.tauri.app/) et WebView2, le moteur déjà présent dans Windows 10 et 11.

- `src/main.rs` : la fenêtre, les fichiers servis à la page, l'enregistrement dans Documents, le plein écran (F11).
- `src/maj.rs` : la mise à jour depuis le site. Mêmes règles que `Maj.java` sur Android : liste signée, empreintes, retour en arrière.
- `src/pont.js` : ce que la page peut demander au programme. Rien d'autre n'est ouvert.
- `maj_cle.der` : la clé publique qui vérifie les mises à jour. La clé privée n'est jamais dans le dépôt.

## Construire

Sur GitHub, Actions > « Windows, essai » > Run workflow, avec « ranger » coché : le programme est construit, essayé sur
une machine Windows, puis rangé dans `docs/telecharger/quiz-biblique-windows.exe`. Lancer ensuite la publication de Pages
(Actions > Actualités > Run workflow le fait aussi), car un envoi fait par la machine ne reconstruit pas le site seul.

Un changement du site n'oblige pas à reconstruire : les programmes installés le reçoivent seuls. Il faut un nouvel
installateur seulement si ce dossier change. Dans ce cas, augmenter `version` dans `tauri.conf.json` et `Cargo.toml`.
Si l'application web a besoin de la nouveauté, augmenter aussi `NIVEAU` dans `maj.rs` et ajouter le même numéro, champ
`o`, dans `sources/signe.py`.

L'installateur n'est pas signé par un certificat payant : Windows avertit à la première ouverture.
