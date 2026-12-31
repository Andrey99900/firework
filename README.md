# firework

**Krawumm** ist eine Feuerwerk-Sandbox in 3D für den Browser: ein Dorf am Bergsee, im Sommer oder verschneit, bei Tag, Abendsonne oder Nacht, 59 Artikel von der Rakete bis zur Megabombe, eigene Physik, Zerstörung, Kettenreaktionen und eine Show zur Musik.

Ab 18: Das Spiel zeigt Blut und abgerissene Gliedmaßen. Beides lässt sich in den Einstellungen abschalten.

## Starten

```bash
node build.mjs
```

Das erzeugt `index.html`. Die Datei im Browser öffnen, fertig. Beim Start lädt die Seite three.js und die Schriften aus dem Internet. Die Steuerung steht im Spiel unter „So geht’s“.

## Aufbau

- `src/`: der Quelltext. `build.mjs` setzt `head.html` und die nummerierten Dateien der Reihe nach zu einer Seite zusammen. Alle Dateien teilen sich einen Modulbereich, jeder Name auf oberster Ebene darf deshalb nur einmal vorkommen.
- `test/`: Prüfskripte, immer aus dem Hauptordner starten.

## Prüfen

```bash
npm install
npm test
```

`npm test` prüft Syntax und doppelte Namen. Alles Weitere läuft in einem echten Browser und braucht Playwright mit Chromium:

```bash
npm install --no-save playwright && npx playwright install chromium
node test/build-game.mjs
node test/t.mjs werk
```

- `t.mjs werk`, `menue`, `show`, `ton`: Werkzeuge und Speichern, Menüs, Show, Klänge
- `b1.mjs 0 3`, `1 3`, `2 3`: zündet jeden Artikel einmal
- `k.mjs wurf`, `bluten`, `feuer`, `hand1`, `hand2`, `beide`: Verletzungen der Spielfigur
- `m.mjs 0 135`: rendert die Musik und misst den Pegel
- `last.mjs low` bis `ultra`: zählt Dreiecke, Eckpunkte und Zeichenaufrufe je Bild an fünf Orten, `liste` dahinter nennt die größten Posten
- `perf.mjs`: Rechenzeit des Prozessors je Bild

Die übrigen Skripte machen vor allem Bilder, um das Aussehen zu beurteilen.

## Lizenz

MIT, siehe [LICENSE](LICENSE).
