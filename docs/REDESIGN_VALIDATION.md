# Redesign 최종 검증

검증일: 2026-12-24 (Asia/Seoul). 요구사항: PROJECT.md / UI_REDESIGN.md. 범위는 현재 re-design 작업 트리의 UI와 기존 문서 처리 기능이다. 직전 썸네일 스크롤 수정도 포함한다.

## 대상과 환경

- 기준 HEAD: cd8ee6eb4c613a099892bb77c0085b0c2b210bf4. 미커밋 소스가 포함된 dirty 빌드다. 이 SHA만으로 검증 소스 전체를 식별하거나 공개 배포본과 동일하다고 해석하지 않는다.
- Windows / Node.js 24.12.0 / npm 11.6.2 / 프로젝트 package-lock.json. npm ls --depth=0으로 설치된 직접 의존성을 확인했다. 이번 작업에서 npm ci로 새로 설치하거나 의존성 버전을 변경하지 않았다.
- Chromium은 Playwright 설치 브라우저, Edge는 msedge 채널이다. 실제 브라우저 버전이 달라지면 결과도 재검증해야 한다.
- [서브경로 빌드 식별 정보](validation/redesign-subpath-build.json). [루트 경로 식별 정보](validation/redesign-root-build.json)도 보관했다.
- 로컬 production preview와 생성 fixture를 사용한다. GitHub 원격 CI 실행/공개 HTTPS 검증/배포/커밋/push는 이번 작업 범위에 포함하지 않는다.

## 실행 결과

| 검사             | 범위                                         | 결과                      |
| ---------------- | -------------------------------------------- | ------------------------- |
| 설치 확인        | npm ls --depth=0                             | 통과                      |
| 정적 검사        | 타입 / ESLint / Prettier / git diff --check  | 통과                      |
| 단위·컴포넌트    | Vitest 16파일 176개                          | 통과                      |
| production build | /MaskingViewer/                              | 통과                      |
| 전체 E2E         | /MaskingViewer/, Chromium 55개               | 통과                      |
| 전체 E2E         | /MaskingViewer/, Edge 55개                   | 통과                      |
| 루트 경로        | / 빌드 및 release.spec.ts 실제 파일 3개 흐름 | Chromium·Edge 각 3개 통과 |

별도의 integration 실행 스크립트를 만들지 않았다. 기존 Vitest의 상태/자원 조정 검사와 Playwright의 실제 파일 열기→편집→출력→재개방 흐름을 통합 검증 근거로 사용한다. 실패를 재시도나 기대값 완화로 숨기지 않는다.

## 최종 UI와 구조 요약

이전 릴리스의 [Light 편집 화면](screenshots/release/editor-light.png)과 이번 [최종 Light 편집 화면](screenshots/redesign-final/edit-light.png)을 비교할 수 있다. 이전 화면은 과거 릴리스 이력이며 리디자인 직전의 새 기준 캡처는 아니다. 헤더·세로 도구·문서/페이지 패널·중앙 작업 영역·탭형 Inspector·하단 상태줄로 작업 흐름을 정리했다. Light/Dark 토큰, 간격과 크기 규칙을 공유하며 좁은 화면에서는 패널을 접고 기존 기능으로 돌아오는 제어를 제공한다.

Edit/Result/Split은 같은 문서 및 편집 데이터와 좌표 변환을 공유한다. Split은 같은 Stage에서 보정된 원본과 불투명 마스킹 결과를 clip으로 나누며 별도 문서나 출력 엔진을 만들지 않는다. 슬라이더는 포인터·키보드·Esc를 지원하고 비교/결과에서는 편집을 차단한다. 표시 모드·테마·패널 상태는 Undo/Redo와 출력 데이터에 들어가지 않는다. 상세 구조는 [ARCHITECTURE](ARCHITECTURE.md), 단계별 구현은 [PROGRESS](PROGRESS.md), 결정 이유는 [DECISIONS](DECISIONS.md)에 기록했다.

이번 Phase 7에서는 엔진이나 라이브러리를 바꾸지 않고 기존 검사를 전체 실행했다. 캡처 helper에 출력 폴더 환경변수만 추가해 과거 증거를 보존했다. 직전 썸네일 수정의 DocumentPanel/App/styles와 thumbnail-scroll 검사도 함께 검증했다.

변경 파일: README.md, docs/ARCHITECTURE.md, docs/PROGRESS.md, docs/DECISIONS.md, e2e/redesign.spec.ts. 신규 근거: 이 문서, docs/validation/redesign-{subpath,root}-build.json, docs/performance/redesign-final/의 JSON 2개, docs/screenshots/redesign-final/의 PNG 19개. 직전 미커밋 썸네일 수정 파일과 캡처는 유지한다. PROJECT.md/AGENTS.md/UI_REDESIGN.md, 의존성과 GitHub Actions 설정은 변경하지 않았다.

## 요구사항별 검증 근거

| 대상            | 검증 내용                                                                                          | 주요 검사                                                                                                       |
| --------------- | -------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| 입력·문서 탐색  | PNG/JPEG/BMP/GIF 첫 프레임/WEBP/PDF/TIFF, 형식 위장·손상·암호 안내, 여러 파일·드롭·페이지 전환     | fileFormat/rasterDimensions/tiffValidation/documentActions 단위, documents.spec.ts                              |
| 좌표            | affine 왕복, zoom/회전/양축 반전, 음수 드래그·경계·HiDPI, 테마/패널/창 크기 변경                   | geometry.test.ts, editing.spec.ts, masking.spec.ts, redesign.spec.ts                                            |
| 편집·마스킹     | 이동/크기/색상/숨김/선택/삭제, 페이지별 이력, 취소 가능한 전체 삭제                                | MaskEngine/editStore/MaskPanel/maskActions 단위, masking.spec.ts, editor-controls.spec.ts, workspace-ux.spec.ts |
| 비교            | 0/25/50/75/100%, 포인터/키보드/Esc, 같은 변환, 숨긴 영역 포함, 읽기 전용, 모드 전환 중 드래그 취소 | presentation.test.tsx, redesign.spec.ts, split-view.spec.ts                                                     |
| 결과 파일       | PNG 전체 RGBA, TIFF 재디코딩, JPEG 허용 오차, ZIP 항목/순서, PDF 추출 이미지/페이지                | export/exportWorker 단위, export.spec.ts, release.spec.ts                                                       |
| PDF 데이터 제거 | 생성 PDF의 원본 텍스트·주석·첨부·metadata/숨김 객체 재사용 여부, 추출 RGB 픽셀                     | export.spec.ts, release.spec.ts                                                                                 |
| 표시·출력 분리  | 결과/비교·숨김·테마·zoom/pan·clip 변경 후 실제 출력 픽셀 동일                                      | redesign.spec.ts 및 export.spec.ts                                                                              |
| 사용성·접근성   | 오류 ARIA/포커스·Esc·입력과 단축키 격리, 모달 Tab/닫기/취소, 접힌 Inspector 복구, 대비/axe         | design-system.spec.ts, layout.spec.ts, editor-controls.spec.ts, workspace-ux.spec.ts                            |
| 썸네일 스크롤   | 7/20페이지 PDF의 6→7 클릭 위치·동일 DOM 유지, 번호 이동 시 노출, 최대 7개                          | thumbnail-scroll.spec.ts                                                                                        |
| 대용량·취소     | 120페이지 PDF/TIFF 이동·전체 출력, 400만 픽셀 PNG, 8회 닫기, Worker 오류/취소·URL 정리             | PageRenderer/exportWorker 단위, optimization.spec.ts                                                            |
| 콘솔·로컬 처리  | 정상 비교 흐름 console/pageerror, served-site HTTP 오류·업로드 쓰기 요청, 실패 시나리오 복구       | redesign.spec.ts, release.spec.ts, editing.spec.ts                                                              |
| 배포 경로       | build identity, PDF/TIFF Worker 및 lazy 출력 chunk, 파일 다운로드·재열기                           | release.spec.ts를 /MaskingViewer/ 전체 suite와 / 전용 실행에 사용                                               |

입력/출력의 선언한 지원 범위에 대한 검사다. fixture가 통과했다는 이유로 모든 PDF/TIFF 변형이나 모든 복구 공격에 대한 절대적 보안을 주장하지 않는다. 의도적인 Worker 차단·손상 파일 검사는 예상 오류와 복구를 검사하며, 정상 흐름의 콘솔 오류와 구분한다.

## 성능·메모리

최신 표본은 [Chromium](performance/redesign-final/phase-6-chromium.json), [Edge](performance/redesign-final/phase-6-msedge.json)에 보관했다. 파일명은 기존 측정 코드의 phase-6 이름을 유지하지만 이번 Phase 7 실행에서 새로 생성한 별도 경로다. 과거 보고서를 덮어쓰지 않는다.

| 표본     | PDF 120페이지 출력 | TIFF 120페이지 출력 | GC 후 JS heap 증가 |
| -------- | ------------------ | ------------------- | ------------------ |
| Chromium | 13.687초           | 1.071초             | 약 4.86MiB         |
| Edge     | 13.942초           | 1.339초             | 약 4.85MiB         |

측정은 120페이지 PDF/TIFF 전체 출력, 400만 픽셀 PNG와 8회 닫기 후 강제 GC의 JS heap 표본이다. heap 증가 32MiB 이하 관문을 유지한다. observedPeak는 샘플 중 최대값이며 모든 순간 peak 또는 native Canvas/decoder/GPU/전체 Worker 메모리를 포함하지 않는다. 128MiB 출력 작업 예산과 48MiB LRU는 브라우저 전체 프로세스 메모리의 절대 상한이 아니다.

반복 split 조작의 별도 [생성 횟수 표본](screenshots/phase-5-comparison/resources.json)은 Canvas/Worker/Image 추가 생성과 같은 Stage 재사용을 검사한 Phase 5 이력이다. 새 Phase 7 heap 표본과 합치거나 같은 메모리 지표로 해석하지 않는다.

## 최종 화면

[Light 편집](screenshots/redesign-final/edit-light.png) · [Light 비교](screenshots/redesign-final/split-light.png) · [Dark 비교](screenshots/redesign-final/split-dark.png) · [결과](screenshots/redesign-final/result-dark.png) · [내보내기](screenshots/redesign-final/export-light.png) · [모바일](screenshots/redesign-final/layout-390.png).

빈 화면/보정/문서 정보/접힌 패널/긴 이름/TIFF/로딩/오류와 2560/1920/1600/1366/1280/390px 화면도 같은 final 폴더에 생성했다. 1100/900px 자동 패널 접기와 390×568 작은 높이는 별도 기존 E2E를 유지한다. 스크롤 문제의 [7페이지](screenshots/thumbnail-scroll/7-pages.png), [20페이지](screenshots/thumbnail-scroll/20-pages.png)도 보존한다. 최종 19개 화면을 촬영했고 Light 비교·Dark 비교·내보내기·모바일·로딩·긴 이름 화면을 직접 확인했다. 확인한 화면에서 주요 조작의 잘림, 비교 경계의 어긋남, 모달 버튼의 가림은 발견하지 않았다. 긴 파일명은 작업 도구를 밀어내지 않고 말줄임 처리되며 로딩 안내와 취소 제어가 표시된다.

## 재현

새 checkout에서는 npm ci와 npx playwright install chromium으로 도구를 준비한다. 설치 완료 후 다음을 실행한다.

```powershell
npm run typecheck
npm run lint
npm run format:check
npm test
$env:VITE_BASE_PATH = '/MaskingViewer/'
$env:PLAYWRIGHT_CHANNEL = 'chromium'
$env:CAPTURE_REDESIGN = '1'
$env:REDESIGN_SCREENSHOT_DIR = 'docs/screenshots/redesign-final'
$env:CAPTURE_PHASE6 = '1'
$env:PHASE6_REPORT_DIR = 'docs/performance/redesign-final'
npm run build
npm run test:e2e
Remove-Item Env:CAPTURE_REDESIGN
$env:PLAYWRIGHT_CHANNEL = 'msedge'
npm run test:e2e
Remove-Item Env:CAPTURE_PHASE6
Remove-Item Env:PHASE6_REPORT_DIR
Remove-Item Env:REDESIGN_SCREENSHOT_DIR
```

Edge 실행에는 msedge 설치가 필요하다. 루트 경로는 VITE_BASE_PATH='/'로 다시 빌드한 뒤 release.spec.ts만 실행한다. 이후 /MaskingViewer/로 다시 빌드해 기본 산출물을 복원한다. 공개 배포 검증은 별도 승인된 실제 배포 후 README의 test:deployment와 정확한 EXPECTED_REVISION으로 수행한다.

## 남은 확인

- Linux GitHub Actions와 실제 배포본은 이번 작업에서 실행하지 않는다. 작업 트리 dirty=true인 로컬 결과를 공개 배포 성공으로 보고하지 않는다.
- Firefox의 이전 좌표 오차 이력, Safari, 실제 터치/멀티터치 기기, 모든 스크린리더는 검증 완료로 표시하지 않는다.
- GIF 첫 프레임, 암호 PDF 안내/중단, BigTIFF/tiled/16bit/JPEG-in-TIFF 및 SVG/HEIC/AVIF/ICO 미지원 범위는 유지한다.
- PDF 결과 미리보기는 150 DPI 기준이다. 300 DPI/JPEG 출력과 모든 경계 픽셀이 같다는 보장은 하지 않는다.
- 출시는 별도의 commit/push→PR CI 확인→병합/배포 요청→실제 공개 사이트 검증 순서로 진행한다. 자동 승인이나 미검증 병합을 하지 않는다.
