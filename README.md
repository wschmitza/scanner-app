# Film-Scanner

Kamera-Scanner mit natürlichem Kamerabild und grüner Anzeige im Nachtsicht-Stil. Läuft als privates Claude-Artifact über das Claude-Abo: kein API-Schlüssel, kein Server.

- `artifact/index.html`: die ganze Seite (Quelle des Artifacts). Ohne claude.ai fehlt die Erkennung, GitHub Pages reicht also nicht.
- `tests/scanner.test.js`: lokaler Test mit Schein-Kamera und nachgebildetem Claude (`node tests/scanner.test.js`, braucht Playwright).

## Benutzung
Link in **Safari** öffnen (bei claude.ai angemeldet), „Kamera starten“, zielen, „Scannen“. In der Claude-App ist die Live-Kamera gesperrt; dort geht „Foto verwenden“.
