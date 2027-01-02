# dsh-doublecheck

[![npm](https://img.shields.io/npm/v/dsh-doublecheck?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-doublecheck)
[![CI](https://img.shields.io/github/actions/workflow/status/PerryLink/dsh-doublecheck/ci.yml?branch=main&label=CI&style=flat-square&labelColor=2B3245)](https://github.com/PerryLink/dsh-doublecheck/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/license-Apache--2.0-3366CC?style=flat-square&labelColor=2B3245)](LICENSE)
[![npm downloads](https://img.shields.io/npm/dm/dsh-doublecheck?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-doublecheck)
[![dshfind](https://dshfind.com/api/badge/PerryLink/dsh-doublecheck?metric=downloads)](https://dshfind.com/plugins/PerryLink/dsh-doublecheck?ref=badge)

**Convierte "ya está listo" en un veredicto respaldado por evidencia: interroga primero los requisitos, demuestra la prueba en rojo y luego en verde, y deja que una puerta de cuatro fases decida entregable o retrabajo antes de la entrega.**
*Puerta de calidad de entrega para DeepSeek Harness: interroga los requisitos, prueba la implementación, demuestra la entrega y decide entre entregable o retrabajo antes del traspaso.*

<!-- automd:compat -->
DSH `>=0.3.0-rc.4 <0.5.0-0` (verificado `v0.3.0-rc.4`) · Node `>=24.9.0 <25 || >=26.13.1` · Apache-2.0 · Complemento comunitario, sin afiliación con DeepSeek · [简体中文](README.md) · [English](README-en.md) · [繁體中文](README-zh-TW.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · **Español** · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> Descargas acumuladas en npm: **27,714** (2026-08-14 a 2026-12-21, [API oficial](https://api.npmjs.org/downloads/point/2026-08-14:2026-12-21/dsh-doublecheck); conteo bruto de npm incl. CI/espejos/bots)
<!-- /automd:npm-downloads -->

```sh
dsh plugin --profile web add dsh-doublecheck
```

![Real DSH Web UI screenshot showing the expanded doublecheck_skills tool-result card](docs/assets/dsh-doublecheck-tool-card-2026-12-13.png)

## Descripción general

`dsh-doublecheck` incluye dos filas de complementos coordinadas —`doublecheck-grill` y `doublecheck-guard`— que leen el mismo registro de sesión persistente y reproducible. Convierte el ciclo de disciplina `grill → design → red → green → review → verify` en habilidades integradas, herramientas de modelo y una puerta de entrega de cuatro fases que genera `gate-report.md` listo para PR y `gate-report.json` listo para CI.

## Inicio rápido

### 1. Instala el complemento

```sh
dsh plugin --profile web add dsh-doublecheck
```

Tanto `doublecheck-grill` como `doublecheck-guard` se activan automáticamente con el perfil.

### 2. Inspecciona el estado en vivo y ejecuta la puerta

```text
> /doublecheck status
> /gate status
> /gate run
```

Para modo estricto sin configuración (intensidad `block` en cada puerta más cobertura obligatoria), aplica el parche superpuesto incluido:

```sh
dsh --profile web --patch ./node_modules/dsh-doublecheck/strict.patch.yml
```

## Capacidades principales

- **Interrogatorio de requisitos (`doublecheck-grill`)**: Incluye cuatro habilidades de disciplina (`grill-requirements`, `red-green-tdd`, `delivery-review`, `delivery-proof`) y tres herramientas (`doublecheck_skills`, `doublecheck_spec`, `doublecheck_report`) para fijar una especificación de seis dimensiones antes de programar.
- **Guardia de disciplina (`doublecheck-guard`)**: Hace cumplir el consenso de requisitos, la evidencia de pruebas rojo/verde y la revisión adversarial bifurcada opcional con intensidad `remind`, `warn` o `block`.
- **Puerta de entrega de cuatro fases (`/gate run`)**: Consolida la interrogación de requisitos (0 llamadas al modelo), la evidencia de pruebas (0 llamadas al modelo, código de salida + cobertura), la consistencia de implementación (revisor bifurcado de solo lectura) y la conclusión de revisión (`dsh-auto-review` o revisor local) en un veredicto determinista `deliverable` o `rework`.
- **Proyección de estado acotada a 120 caracteres**: Expone la proyección de sesión `doublecheck` (`stateVersion: 3`) como una sola línea acotada que se muestra intacta en puentes de chat y barras de estado compactas.
- **Serialización CI sin pérdidas**: Incluye la CLI `doublecheck-gate` para convertir `gate-report.json` en JSON o SARIF 2.1.0 (salida `0` entregable, `1` retrabajo, `2` error).

## Cómo funciona

![dsh-doublecheck architecture: persistent session log folding into four-phase checklist, verdict rail, and gate-report/SARIF output](docs/assets/dsh-doublecheck-flow-v5-light.svg)

1. Todos los hechos de disciplina (`doublecheck_spec`, `ask_user_question`, códigos de salida de pruebas en shell, `autoReview/verdict`) se derivan puramente del registro de sesión persistente, de modo que reanudar o bifurcar produce veredictos idénticos.
2. Los requisitos y la evidencia de pruebas no requieren llamadas al modelo; la consistencia y la revisión local lanzan subagentes bifurcados de solo lectura mediante el perfil preestablecido integrado `dsh-doublecheck-readonly` (solo `read`, `glob`, `grep`).
3. Los veredictos escriben `gate-report.md` y `gate-report.json` con únicamente recuentos, IDs, severidades y veredictos, nunca texto bruto de la sesión ni fragmentos de código fuente.

## Comandos, herramientas e interfaz

| Superficie | Tipo | Propósito |
|---|---|---|
| `doublecheck_skills` | Herramienta de modelo | Listar y cargar las cuatro habilidades de disciplina integradas |
| `doublecheck_spec` | Herramienta de modelo | Registrar la especificación de seis dimensiones en el registro de sesión y en `doublecheck-spec.md` |
| `doublecheck_report` | Herramienta de modelo | Consolidar la evidencia de disciplina en `doublecheck-report.md` |
| `/doublecheck status\|report\|on\|off` | Comando slash | Inspeccionar etapa/interruptores, generar informe consolidado o alternar la aplicación por sesión |
| `/gate status\|run\|config` | Comando slash | Inspeccionar la lista de control en vivo, ejecutar la puerta de cuatro fases o mostrar la configuración efectiva |
| `doublecheck-gate` | CLI | Serializar `gate-report.json` a JSON o SARIF 2.1.0 para pipelines de CI |

## Configuración

La tabla siguiente muestra los 8 ajustes más comunes. Consulta [docs/configuration.md](docs/configuration.md) para las 39 claves y valores predeterminados.

| Clave | Predeterminado | Descripción |
|---|---|---|
| `specFile` | `'doublecheck-spec.md'` | Nombre de archivo Markdown del espacio de trabajo para la especificación confirmada (fila grill) |
| `reportFile` | `'doublecheck-report.md'` | Nombre de archivo Markdown del espacio de trabajo para el resumen de entrega (fila grill) |
| `intensity` | `'remind'` | Intensidad de cumplimiento para las puertas de grill, rojo/verde y revisión (`remind` / `warn` / `block`) |
| `enableByDefault` | `true` | Interruptor predeterminado para sesiones sin una anulación explícita `/doublecheck on\|off` |
| `language` | `'en'` | Idioma para recordatorios inyectados, rechazos y textos de la puerta (`en` / `zh`) |
| `modules.adversary` | `false` | Lanzar un crítico adversarial bifurcado tras pruebas en verde |
| `gate.enabled` | `true` | Interruptor principal para el panel de puerta y avisos de elementos rojos al límite de turno |
| `gate.review.engine` | `'auto'` | `auto` consume veredictos de `dsh-auto-review` si existen, si no usa revisor local; `local` siempre usa local |

## Límites de seguridad, permisos y limitaciones conocidas

- **Cero red e informes aptos para auditoría**: Declara `filesystem:read` y `filesystem:write` sin llamadas de red salientes. `gate-report.md` y `gate-report.json` registran solo recuentos, IDs, severidades y veredictos con censura de secretos antes de guardar. Consulta [PRIVACY.md](PRIVACY.md).
- **Sandbox de revisor de solo lectura**: El preajuste integrado `dsh-doublecheck-readonly` expone únicamente `read`, `glob` y `grep`. Si no hay preajuste disponible en el host, los revisores concluyen como `unavailable` en lugar de fabricar un aprobado.
- **Reglas estrictas de código de salida de pruebas**: Solo los códigos de salida directos del ejecutor cuentan como verde (se aceptan `&&` y tuberías explícitas con `pipefail`; se ignoran `|`, `;`, `||` y `&` sin protección).
- **Recarga de ajustes volátiles**: El bloque `gate.*` está marcado como `.volatile()` para edición en la tarjeta de Configuración y se lee al cargar (los cambios se aplican en la siguiente carga).

## Compatibilidad

- **DeepSeek Harness**: `>=0.3.0-rc.4 <0.5.0-0` (preajuste `dsh-doublecheck-readonly` y proyección `stateVersion: 3` verificados).
- **Node.js**: `>=24.9.0 <25 || >=26.13.1`.
- **Cordis / Schemastery**: `@deepseek-ai/cordis ^4.0.5-alpha.1 || ^4.2.0-alpha.3`, `@deepseek-ai/schemastery ^3.18.5-alpha.1 || ^3.20.0-alpha.3`.
- **Exportaciones por subruta**: Admite `./grill`, `./guard` y `./invariant`.

## Extensiones y uso avanzado

- **Integración con puertas CI**: Ejecuta `doublecheck-gate --format sarif < gate-report.json` para subir resultados SARIF 2.1.0 a GitHub Code Scanning o filtrar pull requests por código de salida.
- **Lista de requisitos personalizada**: Anula `gate.requirements.checklist` y `gate.requirements.minConfirmed` para ajustarlos a los criterios obligatorios de aprobación de tu equipo.
- **Ingesta de informes de evaluación**: Habilita `gate.tests.evalReports.enabled` para incorporar `.eval-reports/report.json` de `dsh-eval` en la fase de evidencia de pruebas.

## Preguntas frecuentes

**¿En qué se diferencia `gate-report.md` de `doublecheck-report.md`?**
`gate-report.md` / `.json` es un artefacto apto para auditoría que contiene solo recuentos, IDs, severidades y veredictos, seguro para pegar en PRs y CI. `doublecheck-report.md` es un resumen orientado a la sesión que cita tu especificación y comandos de prueba, y debe permanecer dentro de la sesión.

**Mis pruebas pasaron, ¿por qué la fase de evidencia de pruebas sigue en rojo?**
Verifica que tu comando coincida con `testCommandPatterns` y no oculte el código de salida del ejecutor detrás de una tubería sin protección (`|`), `;` o `||` sin `pipefail`.

**¿Funciona `/gate run` sin tener instalado `dsh-auto-review`?**
Sí. Con `gate.review.engine: 'auto'`, consume veredictos de `dsh-auto-review` cuando está presente y, en caso contrario, recurre al revisor bifurcado local de solo lectura.

## Ecosistema e interoperabilidad

- Combínalo con **[dsh-auto-review](https://github.com/PerryLink/dsh-auto-review)** para ingerir automáticamente veredictos de revisión persistidos e informes de `dsh-eval`.
- Combínalo con **[dsh-checkpoint-rewind](https://github.com/PerryLink/dsh-checkpoint-rewind)** para revertir limpiamente cuando `/gate run` devuelva `rework`.
- Consulta [docs/family.md](docs/family.md) para ver el catálogo completo de 99 complementos PerryLink DSH.

## Desarrollo y licencia

```sh
pnpm install
pnpm run check
pnpm run build
```

Consulta [CHANGELOG.md](CHANGELOG.md) para el historial de versiones. Licenciado bajo [Apache-2.0](LICENSE).

<!-- automd:footer -->
<!-- /automd:footer -->

## Compatibilidad con DSH

- Verificado compatible con **DeepSeek Harness `0.4.0-rc.1`** (contrato de ciclo de vida y plugins de Cordis 4.x, `engines.dsh`: `>=0.3.0-rc.4 <0.5.0-0`).
