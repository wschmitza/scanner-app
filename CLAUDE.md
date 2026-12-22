# Projekt „Film-Scanner“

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
