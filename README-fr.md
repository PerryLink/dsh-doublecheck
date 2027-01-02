# dsh-doublecheck

**Transformez « c'est terminé » en un verdict étayé par des preuves : questionnez les exigences, prouvez le test rouge puis vert, et laissez une porte en quatre phases décider `deliverable` ou `rework`.**

[简体中文](README.md) · [English](README-en.md) · [繁體中文](README-zh-TW.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · **Français** · [Deutsch](README-de.md) · [Русский](README-ru.md)

```sh
dsh plugin --profile web add dsh-doublecheck
```

![Capture réelle de DSH Web UI montrant la carte d'outil doublecheck_skills](docs/assets/dsh-doublecheck-tool-card-2026-12-13.png)

## Présentation

`dsh-doublecheck` combine deux lignes de plugin (`doublecheck-grill` et `doublecheck-guard`) observant le même journal de session persistant. Il traduit la discipline `grill → design → red → green → review → verify` en compétences intégrées, outils modèle et porte de livraison en quatre phases produisant `gate-report.md` (PR) et `gate-report.json` (CI).

## Démarrage rapide

```sh
dsh plugin --profile web add dsh-doublecheck
```

Les deux lignes s'activent automatiquement (`intensity: 'remind'`). Lancez `/doublecheck status`, `/gate status` et `/gate run` (activez `set -o pipefail` pour les pipelines de test). Pour le mode strict, ajoutez `strict.patch.yml`.

## Capacités clés

- **Gril d'exigences (`doublecheck-grill`)** : 4 compétences intégrées et 3 outils (`doublecheck_skills`, `doublecheck_spec`, `doublecheck_report`) pour verrouiller la spec avant de coder.
- **Garde de discipline (`doublecheck-guard`)** : niveaux `remind` / `warn` / `block` sur les exigences, les preuves Red/Green et la critique contradictoire forkée.
- **Porte de livraison en 4 phases (`/gate run`)** : vérifie exigences (0 appel modèle), preuves de code retour de test (0 appel modèle), alignement d'implémentation et revue ; tout voyant rouge impose `rework`.
- **Projection 120 caractères et sortie CI** : projection `stateVersion: 3` et CLI `doublecheck-gate` (JSON / SARIF 2.1.0).

## Fonctionnement

![Flux de dsh-doublecheck](docs/assets/dsh-doublecheck-flow-v5-light.svg)

1. Toutes les preuves sont rejouées depuis le journal de session persistant.
2. L'alignement et la revue locale tournent dans le preset en lecture seule `dsh-doublecheck-readonly` (`read` / `glob` / `grep`).
3. `gate-report.md` / `.json` ne contiennent que des compteurs, identifiants, sévérités et verdicts.

## Commandes, outils et interface

| Entrée | Type | Usage |
| --- | --- | --- |
| `doublecheck_skills` | Outil modèle | Liste et charge les 4 compétences de discipline |
| `doublecheck_spec` | Outil modèle | Enregistre la spec 6D et écrit `doublecheck-spec.md` |
| `doublecheck_report` | Outil modèle | Agrège les preuves dans `doublecheck-report.md` |
| `/doublecheck status\|report\|on\|off` | Commande slash | Affiche l'état, le rapport ou bascule le plugin |
| `/gate status\|run\|config` | Commande slash | Consulte la checklist, lance la porte ou lit la config |
| `doublecheck-gate` | CLI | Convertit `gate-report.json` en JSON ou SARIF 2.1.0 |

## Configuration

Les 8 clés principales ; les 39 options complètes figurent dans [docs/configuration.md](docs/configuration.md).

| Clé | Défaut | Description |
| --- | --- | --- |
| `specFile` | `'doublecheck-spec.md'` | Fichier Markdown de la spec validée |
| `reportFile` | `'doublecheck-report.md'` | Fichier de rapport de livraison dans l'espace de travail |
| `intensity` | `'remind'` | Niveau d'application (`remind` / `warn` / `block`) |
| `enableByDefault` | `true` | Activation par défaut sans bascule explicite |
| `language` | `'en'` | Langue des messages injectés (`en` / `zh`) |
| `modules.adversary` | `false` | Active la revue contradictoire forkée après tests verts |
| `gate.enabled` | `true` | Interrupteur principal du panneau et des alertes de porte |
| `gate.review.engine` | `'auto'` | `auto` réutilise `dsh-auto-review` si présent, sinon revue locale |

## Limites de sécurité, permissions et restrictions connues

- **Zéro réseau** : déclare uniquement `filesystem:read` et `filesystem:write` ; secrets masqués avant écriture ([PRIVACY.md](PRIVACY.md)).
- **Sandbox de revue lecture seule** : `dsh-doublecheck-readonly` autorise seulement `read`, `glob`, `grep`.
- **Codes retour stricts** : les pipes `|` exigent `pipefail`.

## Compatibilité

DSH `>=0.3.0-rc.4 <0.5.0-0` (vérifié `0.4.1-alpha.1` PTC par défaut) · Node `^24.22.3 || >=26.13.1` · sous-exports `./grill`, `./guard`, `./invariant`.

## Avancé et extensibilité

- **Intégration CI** : `doublecheck-gate --format sarif < gate-report.json` pour GitHub Code Scanning.
- **Checklist personnalisée** : surchargeable via `gate.requirements.checklist`.

## FAQ

**Quelle différence entre `gate-report.md` et `doublecheck-report.md` ?**  
`gate-report.md` / `.json` est sûr pour les PR et la CI (compteurs et verdicts uniquement) ; `doublecheck-report.md` reste un résumé interne de session.

**La porte fonctionne-t-elle sans `dsh-auto-review` ?**  
Oui, `gate.review.engine: 'auto'` bascule automatiquement sur le réviseur local en lecture seule.

## Écosystème et interopérabilité

S'intègre avec `dsh-auto-review` et `dsh-checkpoint-rewind`. Catalogue complet : [docs/family.md](docs/family.md).

## Développement et licence

```sh
pnpm install
pnpm run check
pnpm run build
```

Journal des changements : [CHANGELOG.md](CHANGELOG.md). Licence [Apache-2.0](LICENSE).

## Compatibilité DSH

- Adapté à **DeepSeek Harness `0.4.0-rc.1`** (Cordis 4.x, `engines.dsh`: `>=0.3.0-rc.4 <0.5.0-0`).
