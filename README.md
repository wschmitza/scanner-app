# Film-Scanner

Kamera-Scanner fürs iPhone: natürliches Kamerabild, grüne Anzeige im Nachtsicht-Stil. Erkennt Gegenstände und sucht belegte Angaben im Netz.

- **Vollbild-App** (`index.html`, GitHub Pages) mit Cloudflare Worker (`worker/`) und OpenRouter. Der API-Schlüssel liegt nur als Secret im Worker.
- **Artifact** (`artifact/index.html`): ältere Fassung über das Claude-Abo, ohne Server, ohne Vollbild.

## Einrichten
1. OpenRouter: Schlüssel mit Ausgabenlimit anlegen.
2. Cloudflare, Worker `film-scanner`, Settings, Variables and Secrets: `OPENROUTER_API_KEY` und `ACCESS_CODE` (mind. 10 Zeichen) als Secret.
3. GitHub, Settings, Pages: Branch `main`, Ordner `/ (root)`.
4. `https://wschmitza.github.io/scanner-app/` in Safari öffnen, Teilen, „Zum Home-Bildschirm“.
