# dsh-doublecheck

[![npm](https://img.shields.io/npm/v/dsh-doublecheck?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-doublecheck)
[![CI](https://img.shields.io/github/actions/workflow/status/PerryLink/dsh-doublecheck/ci.yml?branch=main&label=CI&style=flat-square&labelColor=2B3245)](https://github.com/PerryLink/dsh-doublecheck/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/license-Apache--2.0-3366CC?style=flat-square&labelColor=2B3245)](LICENSE)
[![npm downloads](https://img.shields.io/npm/dm/dsh-doublecheck?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-doublecheck)
[![dshfind](https://dshfind.com/api/badge/PerryLink/dsh-doublecheck?metric=downloads)](https://dshfind.com/plugins/PerryLink/dsh-doublecheck?ref=badge)

**Transforme "está pronto" em um veredito respaldado por evidências: interrogue os requisitos primeiro, prove o teste vermelho e depois verde, e deixe um gate de quatro fases decidir entregável ou retrabalho antes da entrega.**
*Gate de qualidade de entrega para o DeepSeek Harness: interrogue os requisitos, teste a implementação, prove a entrega e controle o handoff com decisão entregável/retrabalho.*

<!-- automd:compat -->
DSH `>=0.3.0-rc.4 <0.5.0-0` (verificado `v0.3.0-rc.4`) · Node `>=24.9.0 <25 || >=26.13.1` · Apache-2.0 · Plugin comunitário, sem afiliação com a DeepSeek · [简体中文](README.md) · [English](README-en.md) · [繁體中文](README-zh-TW.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · **Português** · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> Downloads acumulados no npm: **27,714** (2026-08-14 a 2026-12-21, [API oficial](https://api.npmjs.org/downloads/point/2026-08-14:2026-12-21/dsh-doublecheck); contagem bruta do npm incl. CI/espelhos/bots)
<!-- /automd:npm-downloads -->

```sh
dsh plugin --profile web add dsh-doublecheck
```

![Real DSH Web UI screenshot showing the expanded doublecheck_skills tool-result card](docs/assets/dsh-doublecheck-tool-card-2026-12-13.png)

## Visão geral

`dsh-doublecheck` inclui duas linhas coordenadas de plugins — `doublecheck-grill` e `doublecheck-guard` — lendo o mesmo log de sessão persistente e reproduzível. Ele transforma o ciclo de disciplina `grill → design → red → green → review → verify` em habilidades integradas, ferramentas de modelo e um gate de entrega de quatro fases que emite `gate-report.md` pronto para PR e `gate-report.json` pronto para CI.

## Início rápido

### 1. Instale o plugin

```sh
dsh plugin --profile web add dsh-doublecheck
```

Tanto `doublecheck-grill` quanto `doublecheck-guard` são ativados automaticamente com o perfil.

### 2. Inspecione o estado ao vivo e execute o gate

```text
> /doublecheck status
> /gate status
> /gate run
```

Para modo estrito sem configuração (intensidade `block` em cada gate mais cobertura obrigatória), aplique o patch sobreposto incluído:

```sh
dsh --profile web --patch ./node_modules/dsh-doublecheck/strict.patch.yml
```

## Capacidades principais

- **Interrogatório de requisitos (`doublecheck-grill`)**: Inclui quatro habilidades de disciplina (`grill-requirements`, `red-green-tdd`, `delivery-review`, `delivery-proof`) e três ferramentas (`doublecheck_skills`, `doublecheck_spec`, `doublecheck_report`) para travar uma especificação em seis dimensões antes de codificar.
- **Guarda de disciplina (`doublecheck-guard`)**: Impõe consenso de requisitos, evidência de testes vermelho/verde e revisão adversarial bifurcada opcional em intensidade `remind`, `warn` ou `block`.
- **Gate de entrega em quatro fases (`/gate run`)**: Consolida interrogatório de requisitos (0 chamadas ao modelo), evidência de testes (0 chamadas ao modelo, código de saída + cobertura), consistência de implementação (revisor bifurcado somente leitura) e conclusão de revisão (`dsh-auto-review` ou revisor local) em um veredito determinístico `deliverable` ou `rework`.
- **Projeção de status limitada a 120 caracteres**: Expõe a projeção de sessão `doublecheck` (`stateVersion: 3`) em uma única linha limitada que renderiza intacta em pontes de chat e barras de status compactas.
- **Serialização CI sem perdas**: Inclui a CLI `doublecheck-gate` para converter `gate-report.json` em JSON ou SARIF 2.1.0 (saída `0` entregável, `1` retrabalho, `2` erro).

## Como funciona

![dsh-doublecheck architecture: persistent session log folding into four-phase checklist, verdict rail, and gate-report/SARIF output](docs/assets/dsh-doublecheck-flow-v5-light.svg)

1. Todos os fatos de disciplina (`doublecheck_spec`, `ask_user_question`, códigos de saída de testes shell, `autoReview/verdict`) são dobrados puramente a partir do log de sessão persistente, garantindo vereditos idênticos ao retomar ou fazer fork.
2. Requisitos e evidências de teste exigem zero chamadas ao modelo; consistência e revisão local disparam subagentes bifurcados somente leitura via predefinição integrada `dsh-doublecheck-readonly` (apenas `read`, `glob`, `grep`).
3. Os vereditos gravam `gate-report.md` e `gate-report.json` contendo apenas contagens, IDs, severidades e vereditos — nunca texto bruto da sessão ou trechos de código-fonte.

## Comandos, ferramentas e interface

| Superfície | Tipo | Finalidade |
|---|---|---|
| `doublecheck_skills` | Ferramenta de modelo | Listar e carregar as quatro habilidades de disciplina integradas |
| `doublecheck_spec` | Ferramenta de modelo | Gravar a especificação de seis dimensões no log de sessão e em `doublecheck-spec.md` |
| `doublecheck_report` | Ferramenta de modelo | Consolidar evidências de disciplina em `doublecheck-report.md` |
| `/doublecheck status\|report\|on\|off` | Comando slash | Inspecionar estágio/chaves, renderizar relatório consolidado ou alternar aplicação por sessão |
| `/gate status\|run\|config` | Comando slash | Inspecionar checklist ao vivo, executar gate de quatro fases ou exibir configuração efetiva |
| `doublecheck-gate` | CLI | Serializar `gate-report.json` para JSON ou SARIF 2.1.0 em pipelines de CI |

## Configuração

A tabela abaixo lista as 8 configurações mais comuns. Consulte [docs/configuration.md](docs/configuration.md) para todas as 39 chaves e padrões.

| Chave | Padrão | Descrição |
|---|---|---|
| `specFile` | `'doublecheck-spec.md'` | Nome do arquivo Markdown no workspace para a especificação confirmada (linha grill) |
| `reportFile` | `'doublecheck-report.md'` | Nome do arquivo Markdown no workspace para o resumo de entrega (linha grill) |
| `intensity` | `'remind'` | Intensidade de aplicação para gates de grill, vermelho/verde e revisão (`remind` / `warn` / `block`) |
| `enableByDefault` | `true` | Alternância padrão para sessões sem substituição explícita `/doublecheck on\|off` |
| `language` | `'en'` | Idioma para lembretes injetados, rejeições e textos do gate (`en` / `zh`) |
| `modules.adversary` | `false` | Iniciar um crítico adversarial bifurcado após testes verdes |
| `gate.enabled` | `true` | Chave principal para o painel do gate e dicas de itens vermelhos no limite de turno |
| `gate.review.engine` | `'auto'` | `auto` consome vereditos do `dsh-auto-review` quando presentes, senão revisor local; `local` sempre usa local |

## Limites de segurança, permissões e limitações conhecidas

- **Zero rede, relatórios prontos para auditoria**: Declara `filesystem:read` e `filesystem:write` com zero chamadas de rede de saída. `gate-report.md` e `gate-report.json` registram apenas contagens, IDs, severidades e vereditos com censura de segredos antes do armazenamento. Consulte [PRIVACY.md](PRIVACY.md).
- **Sandbox de revisor somente leitura**: A predefinição integrada `dsh-doublecheck-readonly` expõe apenas `read`, `glob` e `grep`. Se nenhuma predefinição estiver disponível no host, os revisores concluem como `unavailable` em vez de fabricar aprovação.
- **Regras estritas de código de saída de teste**: Apenas códigos de saída diretos do executor contam como verde (`&&` e pipelines explícitos com `pipefail` são aceitos; `|`, `;`, `||` e `&` sem proteção são ignorados).
- **Recarga de configurações voláteis**: O bloco `gate.*` é marcado como `.volatile()` para edição no cartão de Configurações e é lido no carregamento (edições entram em vigor no próximo carregamento).

## Compatibilidade

- **DeepSeek Harness**: `>=0.3.0-rc.4 <0.5.0-0` (predefinição `dsh-doublecheck-readonly` e projeção `stateVersion: 3` verificadas).
- **Node.js**: `>=24.9.0 <25 || >=26.13.1`.
- **Cordis / Schemastery**: `@deepseek-ai/cordis ^4.0.5-alpha.1 || ^4.2.0-alpha.3`, `@deepseek-ai/schemastery ^3.18.5-alpha.1 || ^3.20.0-alpha.3`.
- **Exportações de subcaminho**: Suporta `./grill`, `./guard` e `./invariant`.

## Extensões e uso avançado

- **Integração com gate de CI**: Execute `doublecheck-gate --format sarif < gate-report.json` para enviar resultados SARIF 2.1.0 ao GitHub Code Scanning ou controlar pull requests pelo código de saída.
- **Checklist de requisitos personalizada**: Substitua `gate.requirements.checklist` e `gate.requirements.minConfirmed` para corresponder aos critérios obrigatórios de aprovação da sua equipe.
- **Ingestão de relatórios de avaliação**: Habilite `gate.tests.evalReports.enabled` para incorporar `.eval-reports/report.json` do `dsh-eval` na fase de evidência de testes.

## Perguntas frequentes

**Como `gate-report.md` difere de `doublecheck-report.md`?**
`gate-report.md` / `.json` é um artefato seguro para auditoria contendo apenas contagens, IDs, severidades e vereditos — seguro para colar em PRs e CI. `doublecheck-report.md` é um resumo voltado à sessão que cita sua especificação e comandos de teste e deve permanecer na sessão.

**Meus testes passaram — por que a fase de evidência de testes continua vermelha?**
Verifique se o comando corresponde a `testCommandPatterns` e não mascara o código de saída do executor atrás de um pipe sem proteção (`|`), `;` ou `||` sem `pipefail`.

**`/gate run` funciona sem `dsh-auto-review` instalado?**
Sim. Com `gate.review.engine: 'auto'`, ele consome vereditos do `dsh-auto-review` quando presente e recorre ao revisor bifurcado local somente leitura caso contrário.

## Ecossistema e interoperabilidade

- Combine com **[dsh-auto-review](https://github.com/PerryLink/dsh-auto-review)** para ingerir automaticamente vereditos de revisão persistidos e relatórios do `dsh-eval`.
- Combine com **[dsh-checkpoint-rewind](https://github.com/PerryLink/dsh-checkpoint-rewind)** para reverter com segurança sempre que `/gate run` retornar `rework`.
- Veja [docs/family.md](docs/family.md) para o catálogo completo de 99 plugins PerryLink DSH.

## Desenvolvimento e licença

```sh
pnpm install
pnpm run check
pnpm run build
```

Consulte [CHANGELOG.md](CHANGELOG.md) para o histórico de versões. Licenciado sob [Apache-2.0](LICENSE).

<!-- automd:footer -->
<!-- /automd:footer -->

## Compatibilidade com DSH

- Verificado compatível com **DeepSeek Harness `0.4.0-rc.1`** (contrato de ciclo de vida e plugins do Cordis 4.x, `engines.dsh`: `>=0.3.0-rc.4 <0.5.0-0`).
