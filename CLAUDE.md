# Projekt „Film-Scanner“

Zwei Fassungen: **Vollbild-App** (`index.html` + `worker/`, OpenRouter, siehe unten) und älteres **Artifact** (`artifact/`, Claude-Abo).

## Artifact

- Veröffentlichung: Claude-Artifact, Quelle `artifact/index.html`. Nach jeder Änderung Test ausführen, Artifact neu veröffentlichen, committen.
- Benötigte Artifact-Fähigkeiten: `camera`, `sample` mit `images` und `webSearch`, `ui` (`claims: "all"`).
- Claude nur auf Fingertipp aufrufen: Die Artifact-Dokumentation untersagt Aufrufe aus Schleifen oder Timern. Dauer-Scan ginge nur mit API-Schlüssel und Cloudflare Worker.
- Modell: Haiku 5.5 (Wunsch des Nutzers). Eine Anfrage zur Zeit; Websuche nur bei neuem Objekt (Speicher `filmscanner.v1`).
- „Belegt“ nur, wenn die genannte URL in der Trefferliste der Websuche steht (`check()`); sonst „unbekannt“. Schätzungen sind gekennzeichnet. Personen werden nicht analysiert.
- Kamera stoppt nach 60 s ohne Scan und im Hintergrund.
- Antworten an den Nutzer auf Deutsch.
- Artifact: https://claude.ai/artifact/Vr6t3LoWMCASPHkFDBiV5y (Slug `e99af36d-ae91-4648-b009-77cad40cea98`, privat).
- Optik (Wunsch vom 22.12.2026): Kamerabild in natürlichen Farben, Anzeige grün wie Nachtsichtgerät, nur ein Zielrahmen, keine wandernden Marker. Scanlinie nur während eines Scans.
- Kamerabild wird per `paint()` auf ein Canvas gezeichnet (nicht das `<video>` zeigen): Safari zeigte es nach einem Kamera-Neustart verkleinert.

## Vollbild-App (seit 22.12.2026, Wunsch: OpenRouter-Guthaben nutzen, Modell wählbar)
- App: GitHub Pages `https://wschmitza.github.io/scanner-app/` (`index.html`, `sw.js`, `manifest.webmanifest`, `icons/`, `fonts/`), vom Home-Bildschirm im Vollbild.
- Worker `film-scanner` (`worker/worker.js`), `https://film-scanner.wschmitza.workers.dev`: `/login`, `/see`, `/facts`. Prompts liegen im Worker.
- Secrets nur im Cloudflare-Dashboard, trägt der Nutzer selbst ein: `OPENROUTER_API_KEY`, `ACCESS_CODE` (mind. 10 Zeichen). Nie ins Repo oder in den Chat. Beim erneuten Hochladen `keep_bindings: ["secret_text"]` setzen.
- Schutz: nur Herkunft wschmitza.github.io, Zugangscode (5 Fehlversuche = 15 Min. Sperre je Adresse), 60 Anfragen/Min., 1.500 Bilder und 60 Suchen je Tag (Durable Object `Guard`). Zusätzlich Ausgabenlimit am OpenRouter-Schlüssel.
- Modell-Liste steht doppelt: `MODELS` in `worker/worker.js` und `index.html`. Immer beide ändern.
- Dauer-Scan („Auto“): Bild etwa alle 1,5 s nach der letzten Antwort, nie parallel, nicht bei unverändertem Bild; neues Objekt erst nach zwei gleichen Erkennungen; Suche nur bei neuem Objekt; Auto-Stopp 60 s ohne neues Objekt oder Berührung.
- Websuche: Exa über `openrouter:web_search`, höchstens 2 Suchen zu je 0,007 $ (Stand 22.12.2026).
- Tests: `node tests/app.test.js`, `NODE_PATH=<miniflare@4>/node_modules node tests/worker.test.js`, `node tests/scanner.test.js` (Artifact).
- 25.12.2026: Secrets und Pages vom Nutzer eingerichtet, Scan mit echtem Schlüssel vom Nutzer bestätigt. Dauer-Scan und Kostenanzeige (45 Bilder: 0,117 $) vom Nutzer bestätigt.
- Balken unten in der App vom Home-Bildschirm (iOS startet 793 statt 852 pt hoch): Lösung aus `regen-app` übernommen, `html,body{height:100vh}` nur bei `display-mode: standalone`. Kein JS dafür. Vom Nutzer am 25.12.2026 auf dem iPhone bestätigt (Fassung 3).
- Bei jeder Änderung „Fassung N“ auf der Startseite hochzählen, damit der Nutzer sieht, ob die neue Version da ist.
