# dsh-doublecheck

**Превратите «готово» в доказательный вердикт: сначала проверьте требования, докажите переход тестов Red→Green и пропустите сдачу через четырёхфазный шлюз `deliverable` / `rework`.**

[简体中文](README.md) · [English](README-en.md) · [繁體中文](README-zh-TW.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · **Русский**

```sh
dsh plugin --profile web add dsh-doublecheck
```

![Реальный скриншот DSH Web UI с раскрытой карточкой doublecheck_skills](docs/assets/dsh-doublecheck-tool-card-2026-12-13.png)

## Обзор

`dsh-doublecheck` состоит из двух строк плагина (`doublecheck-grill` и `doublecheck-guard`), читающих единый постоянный журнал сессии. Он воплощает дисциплину `grill → design → red → green → review → verify` в виде встроенных навыков, инструментов модели и четырёхфазного шлюза, формирующего `gate-report.md` для PR и `gate-report.json` для CI.

## Быстрый старт

```sh
dsh plugin --profile web add dsh-doublecheck
```

После установки обе строки активируются в мягком режиме (`intensity: 'remind'`). Запустите `/doublecheck status`, `/gate status` и `/gate run` (для конвейеров тестов включите `set -o pipefail`). Для строгого режима подключите `strict.patch.yml`.

## Ключевые возможности

- **Разбор требований (`doublecheck-grill`)**: 4 встроенных навыка и 3 инструмента (`doublecheck_skills`, `doublecheck_spec`, `doublecheck_report`) для фиксации 6-мерной спецификации.
- **Страж дисциплины (`doublecheck-guard`)**: режимы `remind` / `warn` / `block` для требований, доказательств Red/Green и опционального состязательного ревью.
- **Четырёхфазный шлюз (`/gate run`)**: проверяет требования (0 вызовов модели), коды возврата тестов (0 вызовов модели), соответствие реализации и вердикт ревью; любой красный пункт даёт `rework`.
- **Однострочная проекция и вывод для CI**: проекция `stateVersion: 3` и CLI `doublecheck-gate` (JSON / SARIF 2.1.0).

## Как это работает

![Схема работы dsh-doublecheck](docs/assets/dsh-doublecheck-flow-v5-light.svg)

1. Все факты дисциплины воспроизводятся из постоянного журнала сессии.
2. Проверка реализации и локальное ревью работают в пресете только для чтения `dsh-doublecheck-readonly` (`read` / `glob` / `grep`).
3. `gate-report.md` / `.json` содержат только счётчики, ID, серьёзность и вердикт.

## Команды, инструменты и интерфейс

| Вход | Тип | Назначение |
| --- | --- | --- |
| `doublecheck_skills` | Инструмент модели | Список и загрузка 4 встроенных навыков дисциплины |
| `doublecheck_spec` | Инструмент модели | Запись 6D-спецификации в журнал и `doublecheck-spec.md` |
| `doublecheck_report` | Инструмент модели | Сводка доказательств в `doublecheck-report.md` |
| `/doublecheck status\|report\|on\|off` | Слэш-команда | Статус, отчёт или переключение плагина |
| `/gate status\|run\|config` | Слэш-команда | Прогресс чек-листа, запуск шлюза или просмотр настроек |
| `doublecheck-gate` | CLI | Преобразование `gate-report.json` в JSON или SARIF 2.1.0 |

## Конфигурация

8 ключевых параметров; все 39 опций приведены в [docs/configuration.md](docs/configuration.md).

| Ключ | По умолчанию | Описание |
| --- | --- | --- |
| `specFile` | `'doublecheck-spec.md'` | Имя Markdown-файла зафиксированной спецификации |
| `reportFile` | `'doublecheck-report.md'` | Имя файла отчёта о поставке в рабочей области |
| `intensity` | `'remind'` | Строгость шлюзов (`remind` / `warn` / `block`) |
| `enableByDefault` | `true` | Включение по умолчанию без `/doublecheck on\|off` |
| `language` | `'en'` | Язык внедряемых сообщений (`en` / `zh`) |
| `modules.adversary` | `false` | Включать ли состязательное ревью после зелёных тестов |
| `gate.enabled` | `true` | Главный переключатель панели шлюза и уведомлений |
| `gate.review.engine` | `'auto'` | `auto` использует `dsh-auto-review` при наличии, иначе локальное ревью |

## Границы безопасности, права и известные ограничения

- **Без сетевого доступа**: объявлены только `filesystem:read` и `filesystem:write`; отчёты очищаются от секретов перед записью ([PRIVACY.md](PRIVACY.md)).
- **Песочница ревью только для чтения**: `dsh-doublecheck-readonly` открывает лишь `read`, `glob`, `grep`.
- **Строгие коды возврата**: для пайпов `|` требуется `pipefail`.

## Совместимость

DSH `>=0.3.0-rc.4 <0.5.0-0` (проверено `0.4.1-alpha.1` PTC по умолчанию) · Node `^24.22.3 || >=26.13.1` · подэкспорты `./grill`, `./guard`, `./invariant`.

## Расширение и продвинутое использование

- **Интеграция с CI**: `doublecheck-gate --format sarif < gate-report.json` для GitHub Code Scanning.
- **Свой чек-лист**: настраивается через `gate.requirements.checklist`.

## FAQ

**Чем отличаются `gate-report.md` и `doublecheck-report.md`?**  
`gate-report.md` / `.json` безопасен для PR и CI (только счётчики и вердикты), а `doublecheck-report.md` предназначен для сводки внутри сессии.

**Работает ли шлюз без `dsh-auto-review`?**  
Да, `gate.review.engine: 'auto'` автоматически переходит на локального ревьюера только для чтения.

## Экосистема и совместимость

Совместим с `dsh-auto-review` и `dsh-checkpoint-rewind`. Полный каталог: [docs/family.md](docs/family.md).

## Разработка и лицензия

```sh
pnpm install
pnpm run check
pnpm run build
```

История изменений: [CHANGELOG.md](CHANGELOG.md). Лицензия [Apache-2.0](LICENSE).

## Совместимость с DSH

- Адаптировано под **DeepSeek Harness `0.4.0-rc.1`** (Cordis 4.x, `engines.dsh`: `>=0.3.0-rc.4 <0.5.0-0`).
