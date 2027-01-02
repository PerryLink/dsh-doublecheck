# dsh-doublecheck

**Verwandelt „fertig“ in ein belegtes Urteil: Anforderungen zuerst prüfen, Tests von Rot auf Grün beweisen und vor der Übergabe über ein vierstufiges Gate `deliverable` oder `rework` feststellen.**

[简体中文](README.md) · [English](README-en.md) · [繁體中文](README-zh-TW.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · **Deutsch** · [Русский](README-ru.md)

```sh
dsh plugin --profile web add dsh-doublecheck
```

![Echter DSH Web UI Screenshot der erweiterten doublecheck_skills-Ergebniskarte](docs/assets/dsh-doublecheck-tool-card-2026-12-13.png)

## Überblick

`dsh-doublecheck` besteht aus `doublecheck-grill` und `doublecheck-guard`, die dasselbe persistente Sitzungsprotokoll auswerten. Es übersetzt `grill → design → red → green → review → verify` in integrierte Skills, Modell-Tools und ein vierstufiges Delivery-Gate samt PR-tauglichem `gate-report.md` und CI-fähigem `gate-report.json`.

## Schnellstart

```sh
dsh plugin --profile web add dsh-doublecheck
```

Nach der Installation sind beide Zeilen mit `intensity: 'remind'` aktiv. Prüfen Sie den Stand mit `/doublecheck status`, `/gate status` und `/gate run` (bei Test-Pipelines `set -o pipefail` setzen). Für strikten Modus `strict.patch.yml` überlagern.

## Kernfunktionen

- **Anforderungs-Grill (`doublecheck-grill`)**: 4 integrierte Skills und 3 Tools (`doublecheck_skills`, `doublecheck_spec`, `doublecheck_report`) für eine 6D-Spezifikation vor dem Code.
- **Disziplin-Guard (`doublecheck-guard`)**: `remind` / `warn` / `block` für Anforderungsabgleich, Red/Green-Testbelege und optionales gegnerisches Review.
- **Vierstufiges Gate (`/gate run`)**: Wertet Anforderungen (0 Modellaufrufe), Test-Exit-Codes (0 Modellaufrufe), Implementierungsabgleich und Review-Urteil aus; jeder rote Punkt ergibt `rework`.
- **120-Zeichen-Projektion & CI-Ausgabe**: `stateVersion: 3`-Sitzungsprojektion und `doublecheck-gate` CLI (JSON / SARIF 2.1.0).

## Funktionsweise

![dsh-doublecheck Ablauf](docs/assets/dsh-doublecheck-flow-v5-light.svg)

1. Alle Nachweise werden deterministisch aus dem persistenten Sitzungsprotokoll gefaltet.
2. Abgleich und lokales Review laufen im schreibgeschützten Preset `dsh-doublecheck-readonly` (`read` / `glob` / `grep`).
3. `gate-report.md` / `.json` enthalten nur Zähler, IDs, Schweregrade und Urteile.

## Befehle, Werkzeuge & Oberfläche

| Einstieg | Typ | Zweck |
| --- | --- | --- |
| `doublecheck_skills` | Modell-Tool | Listet und lädt die 4 integrierten Disziplin-Skills |
| `doublecheck_spec` | Modell-Tool | Schreibt die 6D-Spec ins Protokoll und `doublecheck-spec.md` |
| `doublecheck_report` | Modell-Tool | Fasst Nachweise in `doublecheck-report.md` zusammen |
| `/doublecheck status\|report\|on\|off` | Slash-Befehl | Zeigt Status, Bericht oder schaltet das Plugin um |
| `/gate status\|run\|config` | Slash-Befehl | Zeigt Checkliste, startet das Gate oder zeigt die Konfiguration |
| `doublecheck-gate` | CLI | Wandelt `gate-report.json` in JSON oder SARIF 2.1.0 um |

## Konfiguration

Die 8 wichtigsten Schlüssel; alle 39 Parameter stehen in [docs/configuration.md](docs/configuration.md).

| Schlüssel | Standard | Beschreibung |
| --- | --- | --- |
| `specFile` | `'doublecheck-spec.md'` | Markdown-Dateiname der bestätigten Spec |
| `reportFile` | `'doublecheck-report.md'` | Workspace-Dateiname des Lieferberichts |
| `intensity` | `'remind'` | Durchsetzungsstufe (`remind` / `warn` / `block`) |
| `enableByDefault` | `true` | Standard-Hauptschalter ohne explizites `/doublecheck on\|off` |
| `language` | `'en'` | Sprache der injizierten Hinweise (`en` / `zh`) |
| `modules.adversary` | `false` | Aktiviert gegnerisches Review nach grünen Tests |
| `gate.enabled` | `true` | Hauptschalter für Gate-Panel und Runden-Warnungen |
| `gate.review.engine` | `'auto'` | `auto` nutzt bevorzugt `dsh-auto-review`, sonst lokales Review |

## Sicherheitsgrenzen, Berechtigungen & bekannte Einschränkungen

- **Kein Netzwerk**: Nur `filesystem:read` und `filesystem:write`; Berichte werden vor dem Speichern von Geheimnissen bereinigt ([PRIVACY.md](PRIVACY.md)).
- **Nur-Lese-Review**: `dsh-doublecheck-readonly` erlaubt ausschließlich `read`, `glob`, `grep`.
- **Strikte Exit-Code-Prüfung**: Pipes `|` erfordern `pipefail`.

## Kompatibilität

DSH `>=0.3.0-rc.4 <0.5.0-0` (verifiziert mit `0.4.1-alpha.1` Standard-PTC) · Node `^24.22.3 || >=26.13.1` · Sub-Exports `./grill`, `./guard`, `./invariant`.

## Erweitert & Erweiterbarkeit

- **CI-Integration**: `doublecheck-gate --format sarif < gate-report.json` für GitHub Code Scanning.
- **Eigene Checkliste**: Anpassbar über `gate.requirements.checklist`.

## FAQ

**Worin unterscheiden sich `gate-report.md` und `doublecheck-report.md`?**  
`gate-report.md` / `.json` ist PR-/CI-sicher (nur Zähler und Urteile), während `doublecheck-report.md` eine interne Sitzungszusammenfassung ist.

**Funktioniert das Gate ohne `dsh-auto-review`?**  
Ja, `gate.review.engine: 'auto'` fällt automatisch auf den lokalen Nur-Lese-Prüfer zurück.

## Ökosystem & Interoperabilität

Arbeitet mit `dsh-auto-review` und `dsh-checkpoint-rewind` zusammen. Übersicht: [docs/family.md](docs/family.md).

## Entwicklung & Lizenz

```sh
pnpm install
pnpm run check
pnpm run build
```

Änderungen siehe [CHANGELOG.md](CHANGELOG.md). Veröffentlicht unter [Apache-2.0](LICENSE).

## DSH-Kompatibilität

- Angepasst an **DeepSeek Harness `0.4.0-rc.1`** (Cordis 4.x, `engines.dsh`: `>=0.3.0-rc.4 <0.5.0-0`).
