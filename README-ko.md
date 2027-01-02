# dsh-doublecheck

**"완료했습니다"를 증거 기반 판정으로 바꾸세요: 요구사항을 먼저 검증하고, 테스트 Red→Green을 입증한 뒤, 인도 전 4단계 게이트로 deliverable / rework를 결정합니다.**

[简体中文](README.md) · [English](README-en.md) · [繁體中文](README-zh-TW.md) · [日本語](README-ja.md) · **한국어** · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

```sh
dsh plugin --profile web add dsh-doublecheck
```

![DSH Web UI 실제 스크린샷: 펼쳐진 doublecheck_skills 도구 결과 카드](docs/assets/dsh-doublecheck-tool-card-2026-12-13.png)

## 소개

`dsh-doublecheck`은 `doublecheck-grill`과 `doublecheck-guard` 두 플러그인 행으로 구성되어 동일한 영구 세션 로그를 재생·집계합니다. `grill → design → red → green → review → verify` 규율을 내장 스킬·도구·4단계 게이트로 구현하여 PR용 `gate-report.md`와 CI용 `gate-report.json`을 생성합니다.

## 빠른 시작

```sh
dsh plugin --profile web add dsh-doublecheck
```

설치 후 `intensity: 'remind'`로 자동 활성화됩니다. `/doublecheck status`, `/gate status`, `/gate run`으로 상태를 확인하세요(파이프 테스트 시 `set -o pipefail` 권장). 엄격 모드는 동봉된 `strict.patch.yml`을 오버레이합니다.

## 핵심 기능

- **요구사항 그릴(`doublecheck-grill`)**: 내장 4종 규율 스킬과 `doublecheck_skills`, `doublecheck_spec`, `doublecheck_report` 도구로 6차원 spec을 먼저 확정.
- **규율 가드(`doublecheck-guard`)**: `remind` / `warn` / `block` 3단계 강도로 요구사항 합의, Red/Green 증거 및 적대적 리뷰를 제어.
- **4단계 딜리버리 게이트(`/gate run`)**: 요구사항(모델 호출 0), 테스트 종료 코드 증거(모델 호출 0), 구현 정합성, 리뷰 판정을 집계하며 빨간 항목이 하나라도 있으면 `rework`로 판정.
- **120자 단일 행 프로젝션 및 CI 출력**: `stateVersion: 3` 프로젝션과 `doublecheck-gate` CLI(JSON / SARIF 2.1.0) 제공.

## 동작 방식

![dsh-doublecheck 워크플로](docs/assets/dsh-doublecheck-flow-v5-light.svg)

1. 모든 증거는 영구 세션 로그에서 재구성되므로 세션 복구·포크 후에도 동일합니다.
2. 구현 정합성 및 로컬 리뷰는 읽기 전용 프리셋 `dsh-doublecheck-readonly`(`read` / `glob` / `grep` 전용)으로 실행됩니다.
3. `gate-report.md` / `.json`에는 카운트, ID, 심각도, 판정만 기록합니다.

## 명령어, 도구 및 UI

| 진입점 | 유형 | 용도 |
| --- | --- | --- |
| `doublecheck_skills` | 모델 도구 | 내장 4종 규율 스킬 조회 및 로드 |
| `doublecheck_spec` | 모델 도구 | 6차원 spec을 세션에 기록하고 `doublecheck-spec.md` 저장 |
| `doublecheck_report` | 모델 도구 | 증거를 모아 `doublecheck-report.md` 생성 |
| `/doublecheck status\|report\|on\|off` | 슬래시 명령어 | 현재 단계 확인, 보고서 출력, 스위치 전환 |
| `/gate status\|run\|config` | 슬래시 명령어 | 체크리스트 확인, 4단계 게이트 실행, 설정 조회 |
| `doublecheck-gate` | CLI | `gate-report.json`을 JSON 또는 SARIF 2.1.0으로 변환 |

## 설정

핵심 설정 8개입니다. 전체 39개 키는 [docs/configuration.md](docs/configuration.md)를 참고하세요.

| 키 | 기본값 | 설명 |
| --- | --- | --- |
| `specFile` | `'doublecheck-spec.md'` | 커밋된 spec Markdown 파일명 |
| `reportFile` | `'doublecheck-report.md'` | 딜리버리 보고서 워크스페이스 파일명 |
| `intensity` | `'remind'` | 게이트 강도(`remind` / `warn` / `block`) |
| `enableByDefault` | `true` | `/doublecheck on\|off` 미지정 시 기본 스위치 |
| `language` | `'en'` | 주입 메시지 언어(`en` / `zh`) |
| `modules.adversary` | `false` | 테스트 통과 후 포크 적대적 리뷰 활성화 여부 |
| `gate.enabled` | `true` | 게이트 패널 및 턴 경계 알림 마스터 스위치 |
| `gate.review.engine` | `'auto'` | `auto`는 `dsh-auto-review` 우선 사용, 미설치 시 로컬 리뷰 |

## 보안 경계, 권한 및 알려진 제한 사항

- **외부 통신 없음**: `filesystem:read`, `filesystem:write`만 선언하며 보고서는 비밀정보 마스킹 후 저장됩니다([PRIVACY.md](PRIVACY.md)).
- **읽기 전용 리뷰 샌드박스**: `dsh-doublecheck-readonly`는 `read`, `glob`, `grep`만 허용합니다.
- **엄격한 종료 코드 검증**: 파이프 사용 시 `pipefail` 설정이 필요합니다.

## 호환성

DSH `>=0.3.0-rc.4 <0.5.0-0`(`0.4.1-alpha.1` 기본 PTC 검증) · Node `^24.22.3 || >=26.13.1` · 서브 익스포트 `./grill`, `./guard`, `./invariant`.

## 확장 및 고급 활용

- **CI 게이트 통합**: `doublecheck-gate --format sarif < gate-report.json`으로 GitHub Code Scanning 연동.
- **맞춤 체크리스트**: `gate.requirements.checklist`로 기본 6차원 질문 교체 가능.

## FAQ

**`gate-report.md`와 `doublecheck-report.md`의 차이는?**  
`gate-report.md` / `.json`은 PR/CI용 감사 안전 산출물이고, `doublecheck-report.md`는 세션 내부 요약입니다.

**`dsh-auto-review` 없이도 동작하나요?**  
네. `gate.review.engine: 'auto'`가 자동으로 로컬 읽기 전용 리뷰어로 전환합니다.

## 생태계 및 상호운용성

`dsh-auto-review` 및 `dsh-checkpoint-rewind`와 자연스럽게 연동됩니다. 전체 목록은 [docs/family.md](docs/family.md)를 참고하세요.

## 개발 및 라이선스

```sh
pnpm install
pnpm run check
pnpm run build
```

변경 이력은 [CHANGELOG.md](CHANGELOG.md), 라이선스는 [Apache-2.0](LICENSE)입니다.

## DSH 호환성

- **DeepSeek Harness `0.4.0-rc.1`** 대응 완료(Cordis 4.x, `engines.dsh`: `>=0.3.0-rc.4 <0.5.0-0`).
