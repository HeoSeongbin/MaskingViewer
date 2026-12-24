# 개발 진행 상태

최종 갱신: 2026-12-24 (Asia/Seoul). 기준 문서: PROJECT.md / AGENTS.md / UI_REDESIGN.md.

## 현재 작업 — README 사용자 안내 정리

- 사용자 요청에 따라 origin/main의 40f689a README 수정(상단 단계·브랜치 안내 삭제)을 기준으로 반영했다. 후속 사용자 요청에 따라 최신 origin/main으로 로컬 main을 fast-forward한 뒤 이 문서 변경만 main에 커밋한다. 원격 push는 수행하지 않는다.
- README의 단계별 구현·검증 이력, 단계 완료 보고, 과거 날짜별 테스트 수치와 커밋/push 예정 문구를 제거했다. 사용법·화면·기술 스택 선택 이유·지원 한도·실행/검사/배포 방법은 유지했다. 성능 설명과 검증 링크는 간결한 현재 안내로 정리했다. 기존 개발·검증 이력과 증거 파일은 보존한다.
- 검증: 문서 포맷·README 상대 링크·단계별 서술 제거·git diff --check와 타입 검사/production build가 통과했다. 앱 소스 변경이 없어 단위/E2E는 재실행하지 않는다.

## 이전 작업 — Redesign Phase 7: 최종 회귀 검증 및 문서화 완료 (2026-12-24)

- 범위: UI_REDESIGN Phase 7과 회귀 체크리스트를 기준으로 기존 코드·문서·설정을 대조했다. re-design / cd8ee6e에서 직전 미커밋 썸네일 스크롤 수정과 검사를 보존한 채 검증했다. 기존 Redesign 1~6을 중복 구현하지 않고 1~7의 로컬 검증을 마무리했다.
- 실행 결과: 설치 직접 의존성 확인(npm ls --depth=0), 타입/ESLint/Prettier/git diff --check, production build, Vitest 16파일 176개가 통과했다. /MaskingViewer/ 전체 E2E Chromium 55개(2.0분), Edge 55개(1.9분)가 통과했다. / 경로로 별도 빌드하여 release.spec.ts Chromium 3개(7.5초)·Edge 3개(7.8초)를 통과한 뒤 기본 /MaskingViewer/ 빌드를 복원했다. npm ci 재설치·원격 Linux CI·공개 사이트 배포 검증은 실행하지 않았다.
- 검증 근거: 입력/다중 페이지·변환/HiDPI·마스킹/Undo/Redo·단축키·Split 읽기 전용/제스처·출력 재디코딩/재열기·PDF 객체 제거·Worker/취소·포커스/접근성·썸네일 유지와 대용량 회귀를 포함한다. 독립 integration 스크립트 대신 기존 Vitest 조정 검사와 실제 파일 E2E를 사용했다. 기존 기대 픽셀/좌표/메모리 관문은 완화하지 않았으며 새 회귀 실패는 발견하지 않았다.
- 성능: 120페이지 PDF/TIFF 출력, 400만 픽셀 PNG, 8회 닫기 및 GC 검사를 새로 실행했다. Chromium/Edge PDF 출력 13.687/13.942초, TIFF 1.071/1.339초, JS heap 증가 약 4.86/4.85MiB로 기존 32MiB 관문을 통과했다. Canvas/native/GPU/전체 Worker 메모리 상한이나 보편적 성능 수치로 해석하지 않는다. 원본 측정 JSON 2개를 docs/performance/redesign-final/에 보관한다.
- 화면 검토: docs/screenshots/redesign-final/에 실제 브라우저 최종 화면 19개를 새로 촬영했다. Light/Dark 비교·내보내기·390px 모바일·로딩·긴 이름 화면을 직접 열어 잘림/정렬/조작 접근을 확인했고 추가 수정이 필요한 문제는 발견하지 않았다. 2560/1920/1600/1366/1280/390px 캡처와 기존 1100/900px·작은 모바일 높이 자동 검사를 유지한다. 과거 캡처는 보존했다.
- 변경: e2e/redesign.spec.ts에 REDESIGN_SCREENSHOT_DIR 선택을 추가했다. README 현재 화면/검증 안내, ARCHITECTURE의 작업 UI 수명주기, DECISIONS 026, 이 진행 문서를 갱신했다. docs/REDESIGN_VALIDATION.md에 요구별 검사·변경 목록·재현·제약을 종합하고 docs/validation/에 두 경로 빌드 정보를 보관했다. 빌드는 dirty=true로 직전 스크롤 수정도 포함하며 기록된 HEAD만으로 미커밋 소스를 식별할 수 없다. PDF/TIFF/좌표/영구 마스킹/출력 엔진·의존성·배포 설정은 변경하지 않았다.
- 남은 확인: 사용자 최종 Light/Dark 및 실제 문서 사용성 검토, 요청 시 커밋/push 후 PR Linux CI, 별도 병합/배포 요청 이후 공개 사이트 검증. Firefox 이전 좌표 오차 이력·Safari·실제 터치/스크린리더 및 기존 포맷/150 DPI 미리보기 제약은 유지한다. 이번 작업에서 커밋·push·main 병합·실제 배포는 하지 않았다.

## 이전 작업 — 썸네일 페이지 선택 시 스크롤 위치 유지 수정 완료 (2026-12-24)

- 사용자 증상: 아래로 스크롤해 6페이지를 선택하면 목록이 맨 위로 돌아가 선택 정보와 7페이지를 다시 찾아야 했다. 기준 re-design / cd8ee6e, 시작 시 작업 트리 깨끗함. PROJECT/AGENTS/진행·결정 문서와 기존 Sidebar/렌더링 hook/지연 로딩·페이지 탐색 요구를 확인했다. Phase 7 신규 작업·커밋·push·배포는 진행하지 않는다.
- 재현: e2e/thumbnail-scroll.spec.ts에 생성 PDF 7페이지/20페이지 사례를 추가했다. 수정 전 두 검사가 실패했고, 6페이지 top이 각각 708px/373px 이동했다. 목록이 activePreview 대기 중 제거되고 주변 7페이지 창도 재배치되는 것이 원인이었다.
- 구현: 파일별 썸네일 목록을 첫 preview 준비 후 유지하고, 기존 썸네일 DOM/Canvas와 저해상도 요청을 유지한다. 새 썸네일은 활성 preview를 기다린 뒤 요청한다. 선택 직전/직후 위치 차이만 패널 scrollTop에 반영해 주변 범위가 바뀌어도 선택 위치를 보존한다. 외부 페이지 이동은 패널 안에서 선택 항목을 최소한으로 드러내며 본문 스크롤을 강제로 바꾸지 않는다. 브라우저 자동 anchoring 중복은 해제했다.
- 추가 원인: 첫 수정 후 Chromium 관련 17개 중 16개 통과/1개 실패했다. 목록 맨 아래에서 6px가 움직였으며, 페이지 전환 중 확대 도구 portal이 잠시 사라져 상태줄/패널 높이가 바뀌는 현상이었다. 활성 문서의 zoom slot 높이를 유지해 최대 scrollTop의 일시적인 축소를 방지했다. 기대값을 느슨하게 바꾸지 않는다.
- 검사: 6→7 선택 시 화면 높이/선택 node 유지, 7페이지 문서의 scrollTop 동일, 다음 페이지 노출, 페이지 번호로 마지막 페이지 이동, 최대 7개 썸네일 제한을 검사한다. 타입/ESLint/build와 Vitest 16파일 176개는 통과했다. 최종 타입/ESLint/Prettier/git diff --check 및 /MaskingViewer/ production build, Vitest 16파일 176개, Chromium 관련 21개(45.5초)·Edge 관련 21개(48.6초)가 모두 통과했다. 실제 생성 PDF에서 6→7 클릭 후 위치와 다음 페이지 노출을 확인하고 7/20페이지 문서 화면을 직접 검토했다. 기존 120페이지 PDF/TIFF 지연 렌더링·자원 회수와 페이지/오류/접근성 검사를 포함한다. 전체 55개 suite 또는 Linux CI를 새로 실행했다고 보고하지 않는다.
- 범위/다음: src/components/sidebar/DocumentPanel.tsx, src/app/App.tsx, src/app/styles.css, e2e/thumbnail-scroll.spec.ts(신규), docs/PROGRESS.md, docs/DECISIONS.md와 새 캡처. PDF/TIFF Adapter·렌더링 엔진·마스킹 좌표·출력·의존성·배포 설정은 변경하지 않는다. 실제 Linux CI/Firefox/Safari/모바일 실기기 검증은 하지 않았다. 다음 순차 단계는 Redesign Phase 7이며 원격 push와 배포는 별도 요청 전 수행하지 않는다.

## 이전 작업 — Redesign Phase 6: UX 및 디자인 완성도 개선 완료 (2026-12-23)

- 기준: re-design / 2019f19, 시작 시 작업 트리 깨끗함. PROJECT/AGENTS/진행·결정 문서, UI_REDESIGN 18절·Phase 6 및 현재 UI/상태/회귀 검사를 대조했다. 기존 구조와 기능을 재사용하고 Phase 7 이후의 별도 작업은 시작하지 않는다. 후속 사용자 요청에 따라 검증한 Phase 6 변경을 re-design에 커밋하고 origin/re-design으로 push한다. main 병합과 실제 배포는 수행하지 않는다.
- 구현: 좁은 화면에서도 Inspector의 기존 보정/문서 정보 탭을 직접 여는 도구; 패널 local state 콜백 context; 페이지 입력 오류의 ARIA 연결/입력 포커스/Esc 복원/외부 페이지 전환 시 오류 해제; 경계 이전·다음 disabled와 번호 입력 포커스; 오류 말풍선으로 footer/Viewer 높이 유지; 헤더·파일·페이지 도구 title 보완.
- 안전한 작업 흐름: 마스킹 전체 삭제 두 진입점을 같은 native confirm+단일 Undo 동작으로 통합했다. 취소 시 영역·선택·history를 유지한다. 행 삭제/키보드 삭제/비교·결과에서의 수정 차단은 유지한다. 오류 안내 닫기 후 Stage 또는 빈 화면 main으로 포커스를 복원한다. 색상 실패에는 기존 보정 탭의 복원 제어로 이동하는 동선을 제공하고 렌더링 실패에는 페이지/문서 재열기 안내를 추가했다.
- 상태/디자인: 기존 Light/Dark 토큰·간격·본문 크기를 재사용한다. 실제 작업의 aria-busy와 Loading/Processing 안내를 구조화하고 새 애니메이션·진행률·Toast를 만들지 않는다. Phase 4의 간결한 Empty, 실제 Export 성공/실패/취소, Phase 5의 읽기 전용 비교/복원 상태를 유지한다. 데이터 처리/마스킹 좌표/색상/출력/캐시/Worker와 의존성/배포 설정은 변경하지 않는다.
- 기준 검사: 타입/ESLint/production build, Vitest 15파일 174개, 관련 Chromium 편집/비교 12개 통과. 초기 UX/문서/마스킹 19개도 통과했다. 추가 경계 포커스 검사에서 UX 4개 중 3개 통과/1개 실패했고, 페이지마다 PageNavigation을 재생성하던 key가 원인이었다. 파일 ID 단위로 유지하고 페이지 변경 구독으로 입력/오류를 초기화해 수정 후 관련 19개를 다시 통과했다. 신규 검사 파일들의 Prettier 줄바꿈 경고도 수정해 전체 포맷 검사를 통과했다.
- 신규 검사: src/tests/maskActions.test.ts 2개(취소 불변성/한 단계 삭제 및 Undo), e2e/workspace-ux.spec.ts 4개(오류 ARIA·Esc·외부/경계 페이지·footer 불변, 두 삭제 확인, 좁은 화면/색상 복구/업로드 오류 포커스, 실제 Worker 처리 상태). axe를 빈 화면·입력 오류·Light/Dark 처리 실패·복구 상태·모바일에서 실행한다. 최종 타입/ESLint/Prettier/git diff --check 및 /MaskingViewer/ production build, 단위 16파일 176개, Chromium 전체 53개(1.8분)와 Edge 전체 53개(1.8분)가 모두 통과했다. 원본 좌표·회전/반전/색상·Undo/Redo·파일 출력 픽셀/PDF 구조·재개방·대용량/Worker·기존 viewport/대비/포커스 관문을 포함하며 운영 배포 검사는 아니다.
- 실제 브라우저 검토: docs/screenshots/phase-6-ux/에 빈 화면 Light/Dark, 페이지 오류 Light/Dark/모바일, 900px Inspector, 색상 실패 Light/Dark, 업로드 오류, 처리 중 Light/Dark 11개를 새로 보관한다. 모바일 오류 말풍선, 좁은 화면의 복구 동선, 처리 중 Dark 화면을 직접 열어 잘림/정렬/포커스/정보 밀도와 한국어 문구를 확인했다. 전체 suite의 기존 viewport 검사는 2560/1920/1600/1366/1280/1100/900px 및 390px를 유지한다. 캡처는 CAPTURE_REDESIGN_PHASE6을 사용해 과거 개발 Phase 6과 분리한다.
- 변경 파일: src/components/layout/WorkspacePanelsContext.ts(신규), WorkspaceLayout.tsx; src/features/masking/maskActions.ts(신규); src/components/toolbar/PageNavigation.tsx, EditToolbar.tsx; src/components/masking/MaskPanel.tsx, sidebar/DocumentPanel.tsx, viewer/DocumentViewer.tsx; src/app/App.tsx, styles.css; src/tests/maskActions.test.ts(신규), e2e/workspace-ux.spec.ts(신규), e2e/masking.spec.ts; README.md, docs/PROGRESS.md, docs/DECISIONS.md 및 새 캡처. PROJECT.md/AGENTS.md/UI_REDESIGN.md와 기존 사용자 변경은 보존한다.
- 알려진 제약: 실제 Safari/Firefox·스크린리더·터치 기기 및 Linux 원격 CI의 신규 검증은 하지 않았다. 이전 포맷/미리보기 DPI/브라우저 native 메모리 제약은 유지한다. 이번 단계에서 이전 원격 CI 결과를 새 성공 결과로 바꾸어 보고하지 않는다.
- 다음 단계: Redesign Phase 7 회귀 테스트 및 문서화. 원격 push와 실제 배포는 별도 요청 전 진행하지 않는다.

## 이전 작업 — PR #2 CI 실패 분석 및 테스트 동기화 보완 (2026-12-22)

- 원격 조회: origin/main=450ba82는 PR #1의 병합 커밋이며 re-design의 d3c75c0/567a7ee가 이후 2개 커밋이다. 따라서 GitHub의 2 ahead / 1 behind는 정상적인 분기 이력이다. git fetch만 수행했고 main 병합/rebase나 브랜치 재작성은 하지 않았다.
- 실패 증거: [Actions 50954289613](https://github.com/HeoSeongbin/MaskingViewer/actions/runs/50954289613), build job 157301084656. npm ci·타입·ESLint·포맷·단위·production build·Chromium 설치는 성공했고 E2E 48개 통과/1개 실패였다. PR의 deploy skipped는 workflow 조건에 따른 정상 동작이다. Node 20 action 경고는 이번 실패 원인이 아니다.
- 원인/수정: e2e/redesign.spec.ts의 비교/이동 검사에서 900px 리사이즈 직후 React/matchMedia 상태 갱신을 기다리지 않고 aria-expanded를 한 번 읽어 토글 여부를 결정했다. CI에서 한쪽 패널만 열려 Stage 폭이 576px로 남아 기존 <500px 관문에 실패했다. 두 패널 각각 자동 접기(false)를 기다린 뒤 열기(true)를 확인하도록 바꿨다. 폭·pan 30/20·좌표·출력 기대값과 timeout은 완화하지 않는다. 앱의 반응형 동작은 변경하지 않는다.
- 별도 발견/수정: 수정 검사를 단독 반복할 때 Chromium은 3회 통과했으나 Edge 3회가 콘솔 오류 관문에서 실패했다. trace에서 URL이 /favicon.ico인 404를 확인해 public/favicon.svg와 BASE_URL 기반 link를 추가했다. 콘솔 오류를 무시하거나 테스트에서 필터링하지 않는다. /MaskingViewer/favicon.svg로 빌드되고 실제 dist 파일도 생성됨을 확인했다.
- 최종 로컬 검증: 타입/ESLint/Prettier/git diff --check 및 /MaskingViewer/ production build, Vitest 15파일 174개 통과. 대상 비교 E2E를 Chromium과 Edge 각각 3회 반복해 모두 통과했다. 이번 수정 후 전체 49개 suite와 Linux GitHub Actions를 새로 실행했다고 보고하지 않는다.
- 변경 파일: e2e/redesign.spec.ts, index.html, public/favicon.svg(신규), docs/PROGRESS.md. 원본 좌표·렌더링·출력 엔진·패널 정책·workflow 변경 없음. 후속 사용자 요청에 따라 수정 사항을 re-design에 커밋·push한다. main 병합과 실제 배포는 수행하지 않는다. 새 CI 결과는 별도로 확인한다. 순차 개발의 다음 단계는 Redesign Phase 6이다.

## 이전 작업 — Redesign Phase 5: Split-View 보완 완료 (2026-12-22)

- 기준: re-design / d3c75c0, 시작 시 작업 트리 깨끗함. PROJECT/AGENTS/진행·결정 문서, UI_REDESIGN 12절과 Phase 5, Viewer/SplitHandle/색상·마스킹 hook/캐시/출력 및 기존 비교 검사를 대조했다. Phase 5만 진행하며 Phase 6 이후 새 작업은 시작하지 않는다. 후속 사용자 요청에 따라 검증한 변경을 re-design에 커밋하고 origin/re-design으로 push한다. main 병합과 운영 배포는 수행하지 않는다.
- 기존 구현 재사용: Edit/Result/Split, 기본 50%·0–100%, 단일 Canvas와 화면 clip, 공유 회전/반전/색상·zoom/pan, 페이지별 상태와 UI 전용 split, 모든 저장 마스킹의 결과 표시, 기존 안전 경계 및 독립된 Export Pipeline. 이 기능을 다시 구축하지 않는다. 런타임 패키지·Adapter·엔진·Worker·배포 설정은 유지한다.
- 구현: 두 Group의 표시 변환 객체 공유; 모드 전환 시 미완료 영역·이동 드래그와 포인터 캡처 정리; SplitHandle 기본 버튼/주 포인터·pointerId별 종료 처리와 Esc 복원; 50% 복원·보정 유지/PDF 기준 안내·끝점 라벨을 overlay로 제공한다. Stage 크기와 원본 좌표·완료된 편집·history는 그대로 유지한다.
- 결과 표시 일치: Result/비교 Inspector는 모든 저장 마스킹이 보인다고 안내하며 편집 전용 숨김 안내와 토글은 표시하지 않는다. Edit로 돌아가면 저장된 숨김 설정을 그대로 사용한다. 기존 disabled fieldset, 캔버스 수정/삭제 차단과 출력 시 숨김 무시 정책은 유지한다.
- 기준 검증: 타입/ESLint/production build, Vitest 15파일 170개 및 관련 Chromium 7개 통과. 수정 전 회귀 2개는 예상대로 실패했다. 모드 전환 후 미완료 영역이 저장되어 영역 2가 생겼고, 우클릭 이동으로 split이 50→60이 됐다. 이를 수정한 후 관련 마스킹/비교 Chromium 13개와 보완한 비교 9개가 통과했다.
- 단위/정적 검사: 포인터 ID 격리·기본 버튼·Esc 복원 3개와 결과 안내/편집 숨김 보존 1개를 추가해 총 174개가 통과했다. 중간에 신규 Testing Library 검사에 Playwright의 exact 옵션을 넣어 타입 검사/build가 중단됐고 옵션 제거 후 타입·ESLint/build를 재통과했다. 기존 커밋의 README/PROGRESS 포맷 경고 2개도 이번 문서 갱신 때 정리하고 전체 포맷 검사를 통과했다.
- 리소스 표본: 색상 반전을 적용한 PNG에서 분할 0–100% 이동/50% 복원과 Edit/Result/Split 전환을 10회 반복했다. Canvas 생성 11→11, Worker 1→1, Image 3→3, Stage Canvas 동일 노드·Stage 크기 불변을 확인했다. 생성 횟수는 누적 계측이며 활성 메모리 사용량이 아니다. docs/screenshots/phase-5-comparison/resources.json에 표본을 저장한다.
- 신규 E2E: e2e/split-view.spec.ts의 5개 흐름으로 미완료 마스크·진행 중 pan 전환, 보조 버튼/Esc, 반복 처리 자원, PDF/끝점/Light/Dark/모바일을 검사한다. 기존 비교 검사는 숨긴 마스킹·회전/반전/보정·출력 픽셀 독립성과 파일/페이지 전환을 계속 검사한다. 최종 타입/ESLint/Prettier/git diff --check 및 /MaskingViewer/ production build, Vitest 15파일 174개, Chromium 전체 49개(1.6분)와 Edge 전체 49개(1.8분)가 모두 통과했다. 출력 픽셀/구조·재개방·접근성·대용량/Worker 회귀를 포함하며 실제 운영 배포 검사는 아니다.
- 실제 화면: split-light, split-dark, result-dark, split-mobile 4개 캡처를 새 폴더에 보관한다. Light/모바일 화면을 직접 열어 문서 정렬·divider·라벨·복원 버튼·PDF 기준 안내와 읽기 전용 표시를 확인했다. 과거 개발 Phase 5 캡처와 충돌하지 않도록 CAPTURE_REDESIGN_PHASE5를 사용한다.
- 변경 파일: src/components/viewer/DocumentViewer.tsx, SplitHandle.tsx; src/hooks/useMaskGesture.ts; src/components/masking/MaskPanel.tsx, src/components/sidebar/PropertiesPanel.tsx, src/app/styles.css; src/tests/presentation.test.tsx, MaskPanel.test.tsx; e2e/split-view.spec.ts(신규); README.md, docs/PROGRESS.md, docs/DECISIONS.md 및 새 캡처/계측 JSON. PROJECT.md/AGENTS.md/UI_REDESIGN.md는 변경하지 않는다.
- 알려진 제약: PDF 경계는 150 DPI 미리보기이며 다른 출력 DPI/JPEG와 모든 경계 픽셀의 동일성을 보장하지 않는다. 실제 Firefox/Safari·터치 기기/스크린리더 신규 검증과 전체 native/GPU 메모리 측정은 하지 않았다. 다중 포인터 단위 검사는 합성 이벤트이며 실제 멀티터치 기기 검증으로 보고하지 않는다. 이전 Firefox 및 포맷/메모리 제약 기록은 유지한다.
- 다음 단계: Redesign Phase 6 UX 및 디자인 완성도 개선. 이번 변경의 커밋·push는 후속 사용자 요청에 따라 진행하며 실제 배포는 별도 요청 전 수행하지 않는다.

## 이전 작업 — Redesign Phase 4: 기존 편집 기능 UI 재배치 완료 (2026-12-21)

- 기준: re-design / 8a9ea0e, 시작 시 작업 트리 깨끗함. PROJECT/AGENTS/UI_REDESIGN 및 기존 진행·결정 기록과 편집/출력/테스트 코드를 대조했다. 이번 범위는 Phase 4이며 Phase 5 이후 새 기능을 시작하지 않는다. 후속 사용자 요청에 따라 검증한 변경을 re-design에 커밋하고 origin/re-design으로 push한다. main 병합과 실제 배포는 수행하지 않는다.
- 재사용: 기존 파일/페이지 전환·지연 썸네일·마스킹 목록/원본 좌표 속성·Inspector 3개 탭·상태줄 페이지/배율·Undo/Redo·업로드 오류/로딩/취소 경로가 이미 연결되어 있어 다시 구현하지 않는다. 새 엔진/패키지/Worker/포맷/배포 설정 없음.
- 구현: 파일 형식 아이콘과 메타데이터 정렬, 썸네일의 실제 마스킹 개수, 미선택 속성 안내, 회전/반전/색상/복원 그룹, 확대 한도 버튼 상태, 간결한 업로드 안내. 출력은 native modal dialog로 바꾸어 형식·페이지 범위·DPI·예상 페이지/ZIP 요약과 기존 제약/진행/오류를 유지하고 본문 스크롤·고정 동작 버튼을 제공한다.
- 키보드: 열 때 형식으로 이동, Tab/Shift+Tab 순환, 닫은 뒤 트리거 복원, 처리 중 Escape는 취소/대기 중 Escape는 닫기. 모달 및 기존 전역 핸들러에서 배경 Undo/Redo/Delete/Escape를 차단한다. 문서 편집 화면의 기존 단축키와 좌표·편집 이력·출력 엔진 정책은 유지한다.
- 변경 전 기준: 타입/ESLint/build, Vitest 15파일 170개와 관련 Chromium 7개 통과. 중간 타입/ESLint/170개 단위 검사도 통과했다.
- 중간 실패/수정: 관련 17개 실행에서 15개 통과/2개 실패했다. 하나는 native Tab이 브라우저 UI로 빠지는 경계로 명시적인 양방향 포커스 순환을 추가했다. 다른 하나는 모바일 출력 테스트가 이전 region 역할을 찾던 문제로 실제 dialog 역할로 갱신했다. 픽셀/좌표 기대값은 완화하지 않았다. 수정 후 편집 UI·출력 Chromium 9개가 모두 통과했다.
- 전체 검사 중 추가 수정: 첫 Chromium 전체 실행은 38개 통과/6개 실패였다. TIFF 6개 사례 모두 디코딩·페이지 이동·픽셀 검사는 통과했고, 파일 닫기 후 이전 업로드 제목을 찾는 마지막 UI 검사만 실패했다. 새 제목의 정확한 accessible name으로 변경했다. 캡처 환경 변수는 과거 개발 Phase 4 이미지와 충돌하지 않도록 CAPTURE_REDESIGN_PHASE4로 분리하고 자동 생성으로 바뀐 과거 이미지는 기준 커밋 내용으로 복원했다.
- 신규 검증: e2e/editor-controls.spec.ts의 3개 흐름이 파일/페이지 전환과 보정 Undo/Redo·원본 마스킹 좌표·포커스·단축키 격리·모바일 390×844 및 390×568·Escape 취소 후 선택 유지/다운로드 미발생을 검사한다. 최종 타입/ESLint/Prettier/git diff --check, /MaskingViewer/ production build 및 Vitest 15파일 170개가 통과했다. 접근성·영구 출력·지연 렌더링·메모리/Worker 회귀를 포함한 Chromium 전체 44개(1.5분), Edge 전체 44개(1.5분)가 모두 통과했다. 실제 운영 배포 검사가 아니라 로컬 production 서브경로 검사다.
- 화면: docs/screenshots/phase-4-controls/에 빈 화면·마스킹 속성·보정 Light/Dark·문서 정보·출력 Light·모바일 Dark 7개를 보관한다. 빈 화면/보정 Dark/출력 Light·모바일 Dark를 직접 열어 그룹 구분, 요약, 버튼 노출, 글자 잘림과 스크롤 배치를 검토했다. 초기 업로드 문장 끝의 한 글자 줄바꿈을 발견해 keep-all을 적용했다.
- 변경 파일: src/app/App.tsx, src/app/styles.css, src/components/dialogs/ExportPanel.tsx, src/components/sidebar/DocumentPanel.tsx, src/components/toolbar/EditToolbar.tsx, src/components/masking/MaskPanel.tsx, src/hooks/useMaskGesture.ts; e2e/editor-controls.spec.ts(신규), e2e/documents.spec.ts, e2e/export.spec.ts; README.md, docs/PROGRESS.md, docs/DECISIONS.md 및 docs/screenshots/phase-4-controls/*.png 7개. PROJECT.md/AGENTS.md/UI_REDESIGN.md/core/adapters/workers/의존성/배포 설정과 과거 캡처는 유지한다.
- 알려진 제한: 실제 Safari/Firefox/터치 기기/스크린리더와 전체 native/GPU 메모리의 새 검증 없음. 기존 포맷 제한, PDF 미리보기/출력 DPI 차이, Worker fallback 한도는 유지한다. 아래의 과거 미해결 호환성 기록도 유지한다.
- 다음 단계: Redesign Phase 5 Split-View. 과거에 구현된 비교 기능을 먼저 대조하고 필요한 개선만 진행한다. Phase 4 커밋·push는 후속 사용자 요청 범위이며 운영 배포는 별도 요청 전 수행하지 않는다.

## 이전 작업 — Redesign Phase 3: 전체 레이아웃 개선 완료 (2026-12-18)

- 범위: 기존 Header/도구 레일/Explorer/Viewer/Inspector/Statusbar를 재사용한 레이아웃 개선. Phase 4 이후 기능은 이번 작업에서 시작하지 않는다. 작업 브랜치 `re-design`. 후속 사용자 요청에 따라 Phase 3 변경을 커밋하고 origin/re-design으로 push한다. main 병합과 실제 배포 작업은 범위에 포함하지 않는다.
- 구현: 한 줄 데스크톱 헤더와 긴 파일명 title, CSS Grid 너비 변수 통합, 좁은 데스크톱의 자동 패널 접기, 수동 선택 우선 유지, 상단 패널 토글과 aria-controls, 모바일 sticky 도구 레일. 패널 DOM/portal과 원본 좌표·편집·이력·출력 엔진은 유지한다.
- 검사: 신규 e2e/layout.spec.ts에서 2560×1440, 1920×1080, 1600×900, 1366×768, 1280×720, 1100×720, 900×720, 390×844의 자동 접기·페이지 overflow·헤더 높이·패널 스크롤 설정과 수동 선택 유지·Viewer 공간 회수를 검사한다. 기존 비교/마스킹 이동 검사는 900px에서 패널을 명시적으로 열어 원래 이동량과 좌표 기준을 유지한다.
- 최종 검증: 타입/ESLint/Prettier/git diff --check 및 /MaskingViewer/ production build 통과. Vitest 15파일 170개, 관련 Chromium 5개, 전체 Chromium 41개(1.4분)와 Edge 41개 통과. 파일 열기·마스킹 원본 좌표·Undo/Redo·픽셀 재검증 출력·120페이지 PDF/TIFF·자원 회수 회귀 검사를 포함한다. 초기 Prettier 검사에서 CSS 줄바꿈 1건을 발견해 수정 후 전체 포맷 검사를 통과했다.
- 실제 화면: docs/screenshots/phase-3-layout/에 8개 해상도와 Dark 화면을 촬영했다. 1280px Light, 900px 자동 접기, 390px 모바일, Dark 캡처를 직접 열어 헤더·중앙 공간·툴바 접근·속성 배치를 검토했다. 데스크톱 페이지 전체 스크롤 없이 패널 안에서 스크롤하며 모바일은 기존 세로 페이지 스크롤을 유지한다.
- 알려진 제한: 모바일 터치 실기기·Safari·스크린리더 신규 검증 없음. 기존 Firefox 및 문서 포맷/미리보기 해상도 제약은 아래 이력을 유지한다. 패널 선택은 새로고침 시 초기화한다.
- 다음 단계: Redesign Phase 4 기존 편집 기능 UI 재배치. 별도 요청 전 커밋·push·실제 배포하지 않는다.

## 이전 작업 — Redesign Phase 2: 디자인 시스템 개선 완료 (2026-12-15)

- 후속 사용자 요청에 따라 Phase 2와 앞선 미커밋 목록 보완을 `re-design` 브랜치의 로컬 커밋으로 보관한다. `main` 변경과 원격 push/배포는 하지 않는다.

- 사용자 재지정에 따라 이번 순차 진행 범위는 Phase 2다. Phase 1의 문서/현재 구현 분석과 기존 변경을 보존하고, Phase 3 레이아웃 재구성이나 후속 호환성 작업을 새로 시작하지 않는다. 아래 이전 구현의 Phase 1–7 기록은 과거 작업 이력이며 이번 진행 단계와 구분한다.
- 구현: 색상/간격/글자 크기·굵기/버튼·입력 높이/아이콘/포커스/비활성/팝업 토큰 통합. Light/Dark의 배경·본문·강조색·주요 버튼 전경색을 함께 관리한다. Dark의 native select/스크롤바 등에는 color-scheme을 적용한다. 파일 선택 hover, 입력 경계, 키보드 포커스와 비활성 상태도 정리했다.
- Typography: 본문·입력 13px, 제목 14px, 보조 11–12px, 숫자 tabular-nums. 주요 버튼 36px/일반 제어 32px/하단 compact 제어 26px. 아이콘 기본 18px·작은 행 버튼 14px·stroke 1.75, 모서리 4px/팝업 6px. 외부 폰트·새 패키지 없음.
- 범위: CSS 표현과 검사만 변경하며 현재 화면 구조·파일 처리·마스킹·Undo/Redo·좌표·출력·테마 상태 정책은 유지한다. 기존 미커밋 목록 보완을 임의로 삭제하지 않는다. 커밋·push·실제 배포 없음.
- 검사 추가: e2e/design-system.spec.ts에서 두 테마의 주요/hover 버튼 텍스트 대비 ≥4.5, 입력 경계 대비 ≥3, 실제 Tab 포커스, 기본/비활성 상태 및 axe 규칙을 검사한다. 캡처는 docs/screenshots/phase-2-design-system/light.png, dark.png에 보관한다. 최종 타입/ESLint/Prettier/production build와 단위 170개, Chromium 전체 40개(2.1분)/Edge 전체 40개(2.2분)가 모두 통과했다.
- 중간 검사: 타입/ESLint/build/단위 170개 통과. 첫 관련 Chromium 11개 검사에서 10개 통과/1개 실패했다. 실패는 목록 삭제 불변성 검사에서 `356`과 `356.00000000000006`을 문자열로 비교한 문제였다. 좌표를 반올림하거나 허용 오차를 늘리지 않고 삭제 전후 입력값이 정확히 같은지 비교하도록 바꿨다. 최종 재실행 결과를 별도로 기록한다.
- 범위를 잘못 해석해 시작했던 Firefox 탐색은 중단했다. 당시 21개 통과/좌표 관련 3개 실패/14개 미실행이었다(예: 기대 y=10, 관찰 9.75). 성공으로 처리하지 않는다. 그 과정의 playwright.config.ts와 optimization.spec.ts 변경은 정확히 되돌렸고 Phase 2에 Firefox 지원을 추가하지 않았다. 이 문제는 별도 호환성 단계에서 확인해야 한다.
- Phase 2 변경 파일: src/app/styles.css; e2e/design-system.spec.ts(신규), e2e/redesign.spec.ts의 삭제 전후 값 비교; 위 캡처 2개; README.md, docs/PROGRESS.md, docs/DECISIONS.md. PROJECT.md/AGENTS.md/UI_REDESIGN.md 및 런타임 의존성/배포 설정은 유지한다.
- 최종 브라우저/영향 확인: 새 대비·포커스·비활성 검사 2개와 기존 38개 회귀를 양쪽 브라우저에서 모두 통과했다. 기존 좌표·Undo/Redo·PDF/TIFF/PNG/JPEG/ZIP 출력 픽셀·PDF 원본 객체 제거, 대용량/Worker/자원 검사 기준은 유지한다. Light/Dark 캡처 2개를 직접 열어 제어 정렬·글자 가독성·native 테마·Hover/포커스·문서 이미지 색상 유지 상태를 확인했다.
- 기존 런타임·배포 의존성 및 core/adapters/workers 변경 없음. CSS 토큰 통합에 따라 표시 높이/폰트는 바뀌지만 원본 좌표와 문서 데이터는 직접 변경하지 않는다. Phase 2 변경은 로컬 re-design의 미커밋 작업이며 push/운영 배포하지 않았다. 이후 단계에서 레이아웃을 새로 개선할 때도 현재 기능을 재작성하지 않는다.
- 다음 단계: Redesign Phase 3 — 전체 레이아웃 재구성. 이번 Phase 2 작업에서는 Phase 3 이후 새 작업을 진행하지 않았다.

## 이전 보완 기록 — 마스킹 목록 사용성 (2026-12-15)

- 기준: 로컬 `re-design` 커밋 `496df03`, 시작 시 작업 트리 깨끗함. 기존 Redesign Phase 1–7 구현을 재사용하며 중복 구축하지 않는다. `main`·원격·운영 배포 변경 없음. 아래 2026-12-14 기록은 최초 구현 당시의 결과다.
- Phase 1: PROJECT/AGENTS/UI_REDESIGN/진행·결정 기록, 현재 소스와 의존성을 대조했다. 기준 타입/ESLint/build/단위 167개, Chromium redesign 4개 통과. 이전 단계의 미지원 형식·Firefox/Safari·전체 native 메모리 제약은 그대로 유지한다.
- Phase 2–3: 블루/뉴트럴 Light·Dark 토큰, 평면 패널, 세로 도구, 접이식 패널과 상태줄 구조를 유지한다. 기본 디자인을 다시 교체하지 않는다.
- Phase 4: MaskPanel의 순서를 목록→선택 영역 속성→색상/표시로 개선했다. 목록 각 행에서 바로 삭제하며 기존 선택 영역 삭제 버튼과 같은 update 경로를 사용한다. 다른 영역 삭제 시 선택을 유지하고, 선택 영역 삭제 시에만 선택을 해제한다. 모든 삭제는 기존 Undo/Redo 대상이다.
- Phase 5: 기존 단일 이미지·공유 affine 변환·마스킹 clip, 숨김과 독립적인 결과, 읽기 전용 마스킹 속성/삭제 차단을 유지한다. 좌표·출력·캐시·Worker·지원 한도와 의존성 변경 없음.
- Phase 6–7: 단위 3개 및 실제 브라우저의 행 삭제·선택 유지·Undo 복원·비교 모드 삭제 차단 검증을 보강했다. Light/Dark·반응형·접근성·파일 출력 전체 회귀와 실제 캡처 검토를 완료했다. Chromium/Edge 각각 38개 통과했으며 실패한 타입 검사 이후 정상 재검증 결과만 완료로 기록한다.
- 변경 파일: src/components/masking/MaskPanel.tsx, src/app/styles.css, src/tests/MaskPanel.test.tsx(신규), e2e/redesign.spec.ts 및 실제 화면·프로젝트 문서. 새 패키지를 추가하지 않았다. 이번 추가 변경은 미커밋이며 push/배포하지 않는다.
- 중간 오류: 신규 컴포넌트 검사에 Playwright의 exact 옵션을 Testing Library getByRole에 사용해 타입 오류가 발생했다. 해당 옵션을 제거해 타입 검사를 다시 통과했다. 실패 실행을 성공으로 보고하지 않는다.
- 최종 검증: TypeScript/ESLint/Prettier/git diff --check 및 /MaskingViewer/ production build 통과. Vitest 15파일 170개, Chromium 전체 38개(2.0분), Edge 전체 38개(2.2분) 통과. 전체 suite에는 기존 파일 출력·픽셀 재디코딩·PDF 민감 객체 제거·HiDPI 좌표·120페이지 PDF/TIFF 및 400만 픽셀/8회 닫기·자원 회수 검사가 포함된다. 별도 integration 스크립트는 없으며 컴포넌트는 Vitest, 실제 파일 흐름은 Playwright에서 검사한다.
- 브라우저 검토: 생성 fixture로 화면 19개를 재촬영했다. 편집 Light·분할 Dark·모바일·내보내기 화면을 직접 열어 목록 우선 배치, 행 아이콘 정렬, 속성/색상 접근과 잘림 여부를 검토했다. 나머지 데스크톱 해상도·빈 화면·로딩·오류·긴 파일명은 자동 UI 검사에 포함했다. 새 행 삭제는 기존 좌표와 출력 파이프라인을 변경하지 않으며 비교/결과에서 차단된다.
- 성능·범위: 새 비트맵/Worker/디코딩 경로 없이 UI 행 버튼만 추가했다. 이번 전체 E2E의 기존 메모리/반응성 관문은 통과했으나 이전 날짜 JSON을 새 측정값으로 바꾸어 보고하지 않는다. 전체 native/Canvas/GPU/Worker 메모리와 1,000영역 DOM 성능의 새 실측은 하지 않았다. PDF 150 DPI 미리보기/출력 차이, 기존 미지원 입력·브라우저 제약은 유지한다.
- 다음 확인: 대표 문서로 파일 열기→영역 선택/행 삭제→Undo→비교→내보내기→결과 재열기와 UI 배치를 사용자 환경에서 검토한다. 신규 수정의 커밋이나 원격 push/운영 배포는 별도 요청 시 진행한다.

## 이전 구현 기록 — UI/UX 리디자인

- 브랜치: `re-design`, 기준 `c1c501a`. 시작 시 main 작업 트리는 깨끗했다. 원격 push/운영 배포는 수행하지 않는다.
- 후속 사용자 요청에 따라 검증한 리디자인 변경을 로컬 커밋으로 보관한다. 푸시는 나중에 별도 요청 시 진행한다.
- Redesign Phase 1 완료: 기존 문서·UI·CSS·테마·저장소·좌표·캐시/Worker·출력·테스트/Pages 분석. 변경 전 타입/ESLint/build/Vitest 164개/Edge E2E 34개 통과. Chromium은 실행 파일 부재로 34개 모두 시작 실패했고 앱 기능 실패와 구분한다. 변경 전 별도 화면 캡처는 생성하지 못했으며 기존 release 화면을 과거 UI 참고로 보존한다.
- 기존 구현 완료: 지원 범위 내 이미지/PDF/TIFF 입력, 다중 페이지, 회전/반전/색상/마스킹/이력, 새 픽셀 출력·결과 검증, Worker/LRU/취소, Light/Dark. 부분 지원: GIF 첫 프레임, 제한된 TIFF codec/픽셀/메모리, bounded Worker fallback. 미구현: 암호 PDF 입력, BigTIFF/tile/16bit 등 기존 확장 범위. 검증 불가/미검증: Firefox/Safari·실제 터치/스크린리더·전체 native/GPU 메모리. 이번 작업에서 범위를 확대하지 않는다.
- Redesign Phase 1–7 로컬 범위 완료: 블루/뉴트럴 토큰·평면 패널, 헤더/세로 도구/접이식 탐색·Inspector/하단 배율·페이지·해상도, 마스킹·보정·문서 탭, 편집/결과/분할 보기, 접근 가능한 분할 handle, 출력 경계 계산 공유. 아래 검증 범위와 알려진 제약을 기준으로 한다.
- 중간 검사: 새 레이아웃 문서/최적화 E2E 15개 통과(접근성·120페이지·리소스 포함). 전체 기존 검사 33개 통과/1개 실패: 테스트에 추가한 탭 클릭이 좌표 입력 blur 검증을 두 번 발생시켰다. Enter 전에 불필요한 탭 클릭을 제거했고 해당 마스킹 검사 5개 재통과. 새 단위 테스트 포함 167개 통과. Memo 의존성 lint 경고는 안정적인 빈 페이지 상수로 수정하고 ESLint를 다시 통과했다. 실패 실행은 성공 결과에 포함하지 않는다.

### Redesign 단계별 작업 기록

| 단계            | 작업 및 파일                                                                                              | 결정·영향·검증                                                                                                                                   |
| --------------- | --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1 분석          | UI_REDESIGN.md 보관, 기존 문서/구현/테스트/Pages 분석                                                     | 새 브랜치·기존 상태 보존. 위 기준 검증 결과와 미지원 범위 참조                                                                                   |
| 2 디자인 시스템 | src/app/styles.css 정리                                                                                   | 평면 패널·뉴트럴/블루·공통 토큰. 외부 폰트/새 패키지 없음. Light/Dark와 axe 검사                                                                 |
| 3 레이아웃      | App.tsx, WorkspaceLayout.tsx                                                                              | 헤더/세로 도구/탐색/Viewer/Inspector/상태줄. 패널 접기와 내부 스크롤, 2560×1440·1920×1080·1600×900·1366×768·1280×720·390×844 검사                |
| 4 기능 재배치   | DocumentPanel.tsx, PropertiesPanel.tsx, EditToolbar.tsx                                                   | 파일 추가·목록·페이지, 마스킹/보정/정보 탭, 페이지/배율/해상도·마스킹 수. 기존 상태·이력·슬라이더 commit 재사용. 원래 34 E2E를 새 탭 경로로 수행 |
| 5 비교          | DocumentViewer.tsx, SplitHandle.tsx, workspaceStore.ts, useMaskGesture.ts, rasterMaskBounds.ts, pixels.ts | 한 이미지·동일 변환·마스킹 clip. 숨김과 독립된 결과 표시·직접 수정 차단. 출력 경계 계산만 공통화, Export 정책 유지. 새 단위 3개 및 E2E 4개       |
| 6 UX            | 위 UI 파일, docs/screenshots/redesign                                                                     | Focus/Tooltip, 탭 방향키, 슬라이더 포인터/키보드, 결과/오류/로딩/빈 화면·테마·반응형·긴 파일명 캡처. 실제 캡처의 정렬·가독성·스크롤을 시각 확인  |
| 7 회귀·문서화   | README.md, ARCHITECTURE.md, DECISIONS.md, PROGRESS.md, e2e, performance/redesign                          | 타입/ESLint/build/단위 및 Edge/Chromium 전체 검사·성능 표본 확인. 아래 최종 결과 참조. 원격 CI/배포는 수행하지 않음                              |

### 변경 파일과 기존 기능 영향

- 신규: UI_REDESIGN.md; src/components/viewer/SplitHandle.tsx; src/core/masking/rasterMaskBounds.ts; src/tests/presentation.test.tsx; e2e/redesign.spec.ts; docs/screenshots/redesign/_.png; docs/performance/redesign/_.json.
- 수정: README.md; docs/ARCHITECTURE.md, DECISIONS.md, PROGRESS.md; src/app/App.tsx, styles.css; src/components/layout/WorkspaceLayout.tsx, sidebar/DocumentPanel.tsx, sidebar/PropertiesPanel.tsx, toolbar/EditToolbar.tsx, viewer/DocumentViewer.tsx; src/stores/workspaceStore.ts; src/hooks/useMaskGesture.ts; src/core/export/pixels.ts; e2e/documents.spec.ts, editing.spec.ts, masking.spec.ts, export.spec.ts, release.spec.ts.
- 유지: PROJECT.md/AGENTS.md, package.json/lock, Geometry 엔진, Adapter/Loader/캐시 정책, 최종 인코더·출력 검증·다운로드 파일명/페이지 순서, Pages workflow. 지원 형식과 메모리 한도를 축소하지 않았다.
- 화면은 긴 상단 편집/색상 도구에서 세로 도구·Inspector 탭·하단 제어로 이동했다. 원본 좌표/편집 데이터를 화면 크기에 맞추어 수정하지 않는다. 패널·테마 변경 뒤 값 유지와 실제 파일 픽셀·PDF 구조를 검사한다.

### 발견한 문제와 해결

- Chromium 실행 파일 부재: 앱 수정 전 환경 문제였다. Playwright에 맞는 Chromium을 설치하고 교차 브라우저 검사를 수행했다.
- 슬라이더의 nested-interactive 접근성 위반: 포커스 가능한 img 안의 조작 요소가 원인이었다. Viewer를 인터랙티브 region으로 노출해 규칙 제외 없이 재검증했다.
- TIFF 캡처가 이전 파일 준비 상태를 읽는 문제: 새 파일명과 렌더링 완료를 함께 기다리고 썸네일 생성 후 캡처한다.
- 비교 pan 검사의 작은 이미지: 기존 경계 정책은 이미지 전체가 들어오면 pan을 0으로 제한한다. 테스트를 800%/좁은 stage에서 실행해 실제 이동을 확인하며 경계 정책을 완화하지 않았다. 비교 시 마스킹 입력 분기를 통과하지 않도록 해 읽기 전용 이동을 분리했다.
- 긴 파일명과 하단 정보: 가로 overflow 검사만으로는 페이지/배율 제어가 눌려 줄바꿈되는 문제를 잡지 못했다. 실제 캡처에서 발견해 텍스트는 flex basis 0/말줄임, 제어는 shrink 방지로 분리하고 상태줄 높이 ≤42px 검사와 최종 시각 확인을 추가했다. 실제 해상도·마스킹 개수도 표시한다.

### Redesign 최종 검증 (2026-12-14)

- 의존성: npm ls --depth=0 정상. package.json/lock 및 설치 의존성 변경 없음. 이번 작업에서 npm ci를 새로 실행했다고 주장하지 않는다.
- TypeScript, ESLint(경고 0), Prettier, git diff --check 및 /MaskingViewer/ production build 통과. 단위/컴포넌트 테스트 14파일 167개 통과.
- 전체 production E2E: Edge 38개(2.4분), Chromium 38개(2.0분) 통과. 이후 마지막 긴 파일명 상태줄 CSS 보완은 새 빌드에서 영향받는 redesign 4개를 Edge 4개(30.2초)/Chromium 4개(23.9초) 추가 재검증했다. 최종 CSS 뒤 전체 38개를 다시 실행한 것으로 계산하지 않는다.
- 신규 4개는 실제 PNG 전체 픽셀의 모드별 동일성, 숨김 영역 결과 적용, 분할 0/25/50/75/100%, 포인터/키보드, 편집 차단/Delete·Undo/Redo 유지, Worker 추가 생성 없음, 외부 HTTP 쓰기 없음, 90°/반전/색상/200%·800%/pan, 파일·페이지 격리, 패널·테마·탭·초기화 확인, 6개 viewport·긴 파일명, PDF Worker 로딩 UI를 검사한다. 관련 흐름의 pageerror/console.error 및 axe 규칙 위반을 확인했다.
- 기존 34개는 raster 입력/손상/위장/Drag & Drop, PDF/TIFF codec과 초기 회전, HiDPI 복합좌표/음수 드래그/경계/resize/이력, PNG/JPEG/ZIP/PDF/TIFF 재개방과 실제 픽셀, PDF 검색 텍스트/주석/첨부/숨김 구조 제거, 검증 실패 차단/취소/Worker fallback·리소스 회수를 유지한다. 픽셀·구조 기대값을 완화하지 않았다.
- 화면 19개: empty/edit/split Light·Dark/result/보정/정보/export/TIFF/로딩/오류/패널 접기/6개 viewport/긴 파일명. 합성 fixture만 사용했고 실제 내용을 시각 검토했다. 이전 release 캡처는 과거 UI 자료이며 변경 직전 새 기준 캡처는 아니다.
- 성능 표본: docs/performance/redesign/chromium.json, msedge.json. 120페이지 PDF/TIFF 전체 출력·페이지 재확인과 400만 픽셀 PNG·8회 열기/닫기 후 GC heap 증가 <32MiB 검사 통과. Chromium PDF 23.971초/TIFF 1.984초, Edge PDF 24.848초/TIFF 2.062초. JS heap baseline→관찰 peak→final: Chromium 1,654,028→9,272,708→6,690,052bytes, Edge 1,742,092→11,491,488→6,774,684bytes. native/Canvas/GPU/전체 Worker 및 전체 순간 peak는 포함하지 않는다. 과거 표본과 환경/실행 부하가 다르므로 성능 개선 비율이나 보편 보장을 주장하지 않는다.
- 비교 중 추가 결과 비트맵/디코딩/인코딩 없음. 기존 캐시/예산/순차 처리·해제 정책 유지. 기본 앱 chunk 257.31→263.38KB, Viewer 340.57→346.22KB, 픽셀 Worker 4.31→4.41KB(동일 로컬 빌드 기준)로 변경되었다.
- 4173 로컬 preview를 새 production build로 실행했다. 커밋·push·원격 CI·운영 배포는 수행하지 않았다. main 커밋과 기존 Pages workflow는 유지한다.

### 알려진 제약과 다음 우선순위

- 이번 작업은 로컬 `re-design` 변경이다. 커밋·push·원격 Actions·실제 Pages 배포 검증은 수행하지 않는다. main 공개 릴리스의 과거 검증과 혼동하지 않는다.
- PDF 결과 미리보기는 150 DPI 경계 기준이며 300 DPI/JPEG 파일과 모든 픽셀이 같다는 의미가 아니다. 실제 출력 검증 정책은 유지한다.
- Firefox/Safari, 실제 터치/스크린리더와 전체 native/Canvas/GPU/Worker 메모리는 여전히 미검증이다. 사용자는 자신의 브라우저와 대표 문서로 파일 열기→보정→마스킹→비교→내보내기→재열기를 확인할 수 있다.
- 다음 우선순위: 디자인 사용자 검토, 요청 시 re-design 커밋/PR 검증. 기존 입력 확장 범위나 백엔드를 이번 작업에 추가하지 않는다.

## 프로젝트 시작 상태 및 현재 범위

- 기준 문서 2개와 빈 docs 디렉터리만 존재했다. 기존 구현, 테스트 결과, Git 저장소 또는 remote는 없었다.
- 기준 문서를 전체 읽고 의존성/보안/메모리 제약 및 전체 계층 설계를 DECISIONS.md에 기록했다.
- 이번 작업은 Phase 7 v0.3.0 릴리스 UI·README/기술 문서/아키텍처·화면·배포 검사, Pages workflow 소스 전환, 원격 CI 성공 및 실제 HTTPS 파일 출력/재개방을 검증했다. 모든 포맷·브라우저·복구 공격 또는 전체 native heap 검증을 뜻하지 않는다.
- PROJECT.md와 AGENTS.md는 수정하지 않았다. Phase 1 `6a2c3d8`, Phase 2 `40b5b2d`, CI 잠금 파일 수정 `e2bb583`는 `origin/main`에 푸시되어 있다. 원격 주소: https://github.com/HeoSeongbin/MaskingViewer.git. Phase 3은 6b0265c로 푸시했다. E2E 타이밍 수정은 dcf7fd0으로 푸시했고 Actions 38369290926의 전체 성공을 확인했다. Phase 4는 d39fe4e로 로컬 커밋했으며 사용자 요청에 따라 푸시하지 않았다. Phase 5는 6529357로 로컬 커밋했다. Phase 6은 0299c12로 로컬 커밋했다. Phase 7의 6c2ac4b와 앞선 3개 커밋을 정상 푸시했다. 원격 CI/Pages와 공개 사이트 검사 증거는 아래에 기록한다.

## Phase 1 — 완료

- [x] Vite + React + TypeScript 초기화
- [x] strict 및 추가 경계 검사(noUncheckedIndexedAccess 등)
- [x] app/components/features/core/adapters/stores/hooks/workers/utils/types/tests 폴더 구조
- [x] Tailwind CSS Vite plugin, semantic 디자인 토큰
- [x] ESLint / Prettier 설정과 npm scripts
- [x] Zustand 기반 UI 상태 및 실제 테마 전환
- [x] 헤더, 좌측 문서 패널, 중앙 뷰어, 우측 속성 패널, 하단 상태 표시줄
- [x] 한국어 UI, 반응형 light/dark 화면, 접근성 landmark/skip link/focus
- [x] Git 초기화 및 생성물 제외 설정
- [x] Vite base 경로와 GitHub Pages 배포 workflow 구성
- [x] Vitest/jsdom/Testing Library 환경과 UI 테스트
- [x] GitHub Actions의 typecheck/lint/format/test/build와 성공 후 main 배포 설정
- [x] 정적 빌드 및 실제 브라우저 기본 화면 확인

Phase 1 완료 당시 미구현 기능은 안내만 표시했다. Phase 5 현재 업로드/탐색/편집/마스킹/다운로드는 실제 동작한다. Phase 1 당시 GitHub 호스팅은 미검증이었으며 Phase 7에서 실제 배포/사용 흐름을 확인했다.

## Phase 2 — 완료 (명시한 지원 범위)

- [x] 파일 확장자/MIME/magic bytes 판별, 파일 선택, Drag & Drop, 여러 파일 순차 업로드
- [x] PNG/JPEG/BMP/GIF/WEBP 이미지 어댑터, 디코딩 전 크기 한도 검사, 손상/미지원 형식 오류
- [x] PDF.js 어댑터 및 로컬 worker/폰트/CMap/WASM/ICC 리소스, 암호 보호 안내
- [x] TIFF 다중 페이지 어댑터와 Worker 디코딩, IFD/strip/크기/코덱 검증
- [x] 공통 DocumentModel/Loader/PageRenderer와 UI 상태 분리
- [x] 파일 목록과 크기/페이지 수, 페이지 썸네일, 이전/다음 및 번호 직접 이동
- [x] 파일 간 전환 시 현재 페이지 유지, PDF 초기 회전 및 TIFF 방향 반영
- [x] 현재 페이지 우선 미리보기, 주변 최대 7개 썸네일, 48MiB 캐시, 디코딩 큐
- [x] 업로드/렌더 취소, 문서 닫기, PDF/Worker/Blob URL 및 참조 정리
- [x] production 서브경로에서 실제 이미지/PDF/TIFF/worker 로딩 검증

입력 한도: 파일당 100MiB, 열린 파일 총 200MiB, 최대 50문서/문서당 5,000페이지. raster/TIFF는 페이지당 1,600만 픽셀 및 한 변 16,384 제한. 썸네일은 최대 160px, 미리보기는 최대 1,800px이며 원본 크기를 상태와 분리했다. Canvas 캐시는 참조를 제거하고 실제 메모리 회수는 브라우저 GC가 담당한다. 이 한도는 전체 브라우저 heap 상한을 보장하지 않는다.

제한: GIF는 첫 프레임만 표시하며 프레임 탐색 미지원. PDF는 암호 보호 안내만 제공하고 암호 입력 미지원. TIFF는 classic/strip 기반, 1/8bit 일부 색상 구성과 무압축·CCITT G3/G4·LZW·Deflate·PackBits를 지원한다. BigTIFF, tile, 16bit, planar-separated, JPEG-in-TIFF 등은 명확히 거부한다. fixture 통과는 모든 TIFF 변형 호환을 보장하지 않는다. JPEG SOF 헤더가 첫 1MiB에 없는 파일은 안전한 크기 확인을 위해 거부한다. 확장 입력(SVG/HEIC/AVIF/ICO)은 아직 미지원이다.

## Phase 3 — 완료 (브라우저 미리보기 편집)

- [x] Konva 확대/축소 버튼, 배율 직접 입력(Enter/blur), 100%, 화면/너비 맞춤, 1–800% 한도
- [x] Ctrl+휠 pointer 중심 zoom, 손 도구 pointer capture 드래그, 일반/Shift 휠·방향키 이동과 경계 제한
- [x] 왼쪽/오른쪽 90°, 180°, 각도 복원, 회전된 화면 기준 좌우/상하 반전
- [x] 색상 반전, Grayscale, 임계값 128 흑백, 밝기/대비(-100–100), 색상/전체 편집 복원
- [x] 페이지별 편집/viewport 보존, 편집된 썸네일과 표시, 속성/배율 상태 표시
- [x] 페이지별 Undo/Redo, Ctrl+Z/Ctrl+Shift+Z/Ctrl+Y, 밝기/대비 slider transaction, 페이지당 이력 100개
- [x] 독립 affine 정방향/역방향 엔진, screen→Stage 변환, 원본 좌표 확인, 경계/음수 드래그 사각형 정규화
- [x] PDF 초기 회전을 어댑터에서 한 번 반영, HiDPI 2배 실제 Canvas 픽셀 검증
- [x] 색상 Worker, 새 요청/페이지 전환 취소·종료, 10초 timeout, 실패 복구 및 Worker 없는 raster fallback
- [x] 배율 50/100/200/400%, 회전 0/90/180/270°, 반전/이동 조합 64개 왕복 및 실제 복합 변환 E2E

표시 좌표는 정규화된 원본 기준이다. 일반 이미지/TIFF는 원본 px, PDF는 초기 회전을 적용한 1px/pt 기준 raster 좌표(100% = 1pt당 CSS 1px)다. Phase 3에서는 PDF 출력 DPI와 raster 비율 변환을 구현하지 않았으며 이후 Phase 5에서 별도 출력 경로로 구현했다. 1,800px 미리보기 확대는 디코딩 해상도를 높이지 않는다. Phase 3 시점의 원본 좌표/음수 드래그는 순수 엔진 테스트로 검사했고, Phase 4에서는 실제 마스킹 gesture도 검증했다. Phase 3 당시 다운로드 결과 일치/영구 마스킹 보안은 미검증이었다. 최신 결과는 Phase 5 항목을 기준으로 한다.

이번 변경 파일(24개):

- 신규: src/core/geometry/transformMatrix.ts, coordinateTransform.ts, rectangleUtils.ts; src/core/image/colorTransform.ts; src/stores/editStore.ts; src/hooks/useColorPreview.ts; src/workers/color.worker.ts; src/components/toolbar/EditToolbar.tsx.
- 신규 검증/화면: src/tests/geometry.test.ts, editStore.test.ts, colorTransform.test.ts; e2e/editing.spec.ts; docs/screenshots/phase-3.png.
- 수정: src/app/App.tsx, styles.css; src/components/viewer/DocumentViewer.tsx; src/components/sidebar/DocumentPanel.tsx, PropertiesPanel.tsx; src/features/file-upload/documentActions.ts; src/tests/App.test.tsx; scripts/fixtures.mjs; README.md; docs/PROGRESS.md, DECISIONS.md.

직접 의존성 및 잠금 파일 변경은 없다. 기존 React/TypeScript/Zustand/Konva/Vitest/Playwright 구조를 유지했다.

## Phase 4 — 완료 (편집 미리보기)

- [x] 사각형 생성과 음수 드래그 정규화, 원본 좌표 경계 제한
- [x] 생성 후 선택 도구 자동 전환, 선택/이동/4개 모서리 크기 조절, 겹친 영역은 가장 위쪽 선택
- [x] 선택 삭제/Delete, 현재 페이지 전체 삭제, Escape/pointer cancel로 미완성 작업 폐기
- [x] 검은색/흰색/사용자 HEX 및 color picker, 불투명 6자리 색상 검증
- [x] 목록, 선택한 영역 X/Y/가로/세로 입력, 범위 오류 안내와 원본 소수 좌표 보존
- [x] 표시/숨김은 미리보기 UI 상태로 분리, 숨김 중 canvas 영역 편집 차단
- [x] 페이지/파일별 영역 보존, 문서 닫기 시 영역/선택/숨김/이력 해제
- [x] 회전/반전/색상 처리와 마스킹이 동일한 페이지 Undo/Redo 이력 사용
- [x] 드래그 중 임시 preview만 갱신, 완료 시 한 작업 기록, 클릭/취소는 이력 없음
- [x] 미리보기와 썸네일에 색상 처리 후 마스킹 적용, 전체 이미지 편집 복원은 영역 보존
- [x] 복합 확대/회전/반전/pan, PDF 초기 회전, HiDPI 2배, 모바일 390px 회귀 테스트

페이지당 최대 1,000개 영역, 가로/세로 최소 원본 기준 1 단위, 페이지별 이력 최대 100개다. 작은 영역의 핸들이 겹치면 확대 또는 좌표 입력을 사용한다. Canvas overlay/thumbnail은 편집 미리보기이며 원본 파일을 제거하거나 안전한 결과 파일을 생성하지 않는다. PDF 기준 좌표는 Phase 3의 normalized 1px/pt를 유지한다. 실제 출력 raster 좌표와의 배율 변환/경계 확장/픽셀 합성/잔존 정보 검증은 이후 Phase 5에서 구현했다.

변경 파일: 신규 src/core/masking/MaskEngine.ts, src/hooks/useMaskGesture.ts, src/components/masking/MaskPanel.tsx, src/tests/MaskEngine.test.ts, e2e/masking.spec.ts, docs/screenshots/phase-4.png. 수정 src/stores/editStore.ts, src/components/viewer/DocumentViewer.tsx, src/components/toolbar/EditToolbar.tsx, src/components/sidebar/DocumentPanel.tsx 및 PropertiesPanel.tsx, src/app/App.tsx 및 styles.css, README.md, docs/PROGRESS.md 및 DECISIONS.md. 직접 의존성, 잠금 파일, 기준 문서는 변경하지 않았다.

## Phase 5 — 완료 (명시한 출력/검증 범위)

- [x] 새 픽셀 버퍼에 실제 불투명 마스킹 합성, 경계 외향 반올림/1픽셀 여백, 보간 없는 회전·반전
- [x] PNG/JPEG, 새 이미지 기반 다중 PDF, 페이지 PNG/JPEG ZIP 출력
- [x] baseline RGB8 무압축 단일/다중 TIFF 인코더와 독립 UTIF 재디코딩 검증
- [x] 현재/전체 범위, 출력 형식/페이지 수/진행 상태/_masked 파일명, 150/300 DPI, 취소/복구/오류 차단
- [x] PNG 전체 픽셀/JPEG 명시한 오차/TIFF 전체 픽셀/ZIP CRC와 이미지/PDF 텍스트·구조·추출 RGB 검증

## Phase 6 — 완료 (명시한 환경·한도·검증 범위)

- [x] 기존 Canvas/픽셀/128MiB 추정 예산 및 200페이지 한도 유지, decode 전 fallback 예산 검사
- [x] 출력 픽셀 Worker와 OffscreenCanvas 인코딩, PDF/TIFF/ZIP 최종 조립·검증 Worker 및 모듈 지연 로딩
- [x] Worker 미지원 시 취소 가능한 동일 합성 커널, 100만 픽셀/8MiB 제한 fallback
- [x] PDF의 페이지별 원시 RGBA 누적 제거, PNG + RGB 전체 SHA-256 검증
- [x] 출력 Canvas 즉시 해제, transferable buffer, 단일 출력 lock, Worker 종료/오류/시간 초과/취소 cleanup
- [x] PNG 비교 chunk 양보, 실행 중 취소 및 재시도, 실제 Worker/Blob URL 0 복귀 검사
- [x] 단위/통합/전체 E2E 회귀와 독립 출력 재검증 유지
- [x] axe WCAG A/AA 자동 검사, light 텍스트 대비 수정, 다운로드 포커스/Escape 흐름
- [x] 400만 픽셀 PNG 출력/응답성, 120페이지 PDF/TIFF 탐색·전체 출력·재개방, 반복 닫기 JS heap 표본
- [x] 성능 보고서 및 CI artifact 구성 (Phase 7에서 실제 업로드/내용 확인)

총 native/Worker/GPU heap과 모든 브라우저/스크린리더·대용량 코퍼스 검증은 완료 처리하지 않는다. 스트리밍/디스크 임시 저장은 미구현이며 한도를 초과하는 결과는 차단한다. 최신 성능 표본은 docs/performance JSON에 보관한다.

## Phase 7 — 완료 (명시한 지원·검증 범위)

- [x] 실제 기능 기준 README/ARCHITECTURE 및 release 화면 5개 작성·시각 확인
- [x] 좌표/영구 마스킹/다중 페이지/성능 문제 해결 및 검증 범위 문서화
- [x] 원격 저장소 연결 및 Phase 1 푸시
- [x] Pages 게시 소스 workflow 전환, 원격 CI 검증 성공 후 실제 배포
- [x] 실제 HTTPS 사이트에서 Chromium/Edge 이미지·PDF·TIFF 열기/편집/다운로드/재개방 각 3검사 통과

README/기술 문서/아키텍처/릴리스 화면/workflow와 실제 배포 증거를 갱신했다. Phase 7 완료는 아래 지원 범위와 검사에 한정하며 알려진 미지원/확장 범위는 유지한다.

## 가장 최근 검증 결과

Phase 7 v0.3.0, Windows Node 24.12.0/npm 11.6.2 로컬 및 실제 Ubuntu GitHub Actions/HTTPS Pages 기준이다.

| 검사                                  | 결과                                                                                           |
| ------------------------------------- | ---------------------------------------------------------------------------------------------- |
| 설치/lock                             | npm ls 통과. 직접 의존성 변경 없음, version만 0.3.0. Linux dry-run 통과, 원격 실제 npm ci 성공 |
| TypeScript / ESLint / Prettier / diff | 로컬·원격 통과 (diff는 로컬)                                                                   |
| Vitest                                | 13파일 164개, 로컬·원격 통과                                                                   |
| Production build                      | `/`와 `/MaskingViewer/` 로컬 성공, 원격 프로젝트 경로 성공                                     |
| 로컬 Chromium / Edge                  | 전체 각 34개 통과 (기존 31 + release 3)                                                        |
| 원격 CI / Pages                       | 6c2ac4b 실행 38524880117 build/deploy success                                                  |
| 공개 HTTPS Chromium / Edge            | 정확한 SHA+dirty=false, 실제 파일 흐름 각 3개 통과                                             |
| 공개 PNG                              | 변환 크기 60×100, 마스킹 (15,15) RGB 0,0,0/255, 비마스킹 cyan, 결과 재개방                     |
| 공개 PDF                              | 초기 회전 + 사용자 회전/flip, 전체 3페이지, font 없음/추출 RGB mask, 결과 재개방               |
| 공개 TIFF                             | Deflate 입력 Worker, 새 다중 RGB TIFF의 mask 픽셀/3페이지, 자체 adapter 재개방/mobile          |
| 리소스/프라이버시                     | 릴리스 첫 흐름에서 HTTP 4xx/5xx 및 외부 POST 0, PDF/TIFF/export module Worker 실제 동작        |
| 성능 artifact                         | phase-6-performance 실제 업로드 및 Linux JSON 내용 확인, phase-7-linux-ci.json 보관            |

공개 주소: https://heoseongbin.github.io/MaskingViewer/. 검증한 기능 릴리스 SHA: 6c2ac4b79d535b9de1dfa671ca9195b3ea3252d1. build-info: version=0.3.0, basePath=/MaskingViewer/, dirty=false, builtAt=2026-10-14T06:53:52.787Z. 기능 릴리스 배포 검증 기록을 보관하는 문서 커밋은 별도로 작성한다.

실행 증거: [Validate and deploy Pages 38524880117](https://github.com/HeoSeongbin/MaskingViewer/actions/runs/38524880117). build와 deploy가 모두 success였고 github-pages artifact(3,260,706bytes), performance artifact(470bytes)를 확인했다. 공개 Chromium 3개(16.9초), Edge 3개(11.6초)가 실제 다운로드와 재개방을 통과했다. 메타데이터 확인만으로 완료 처리하지 않았다.

Linux CI 표본: PDF 120페이지 20.292초/875,323bytes, TIFF 120페이지 1.247초/447,848bytes. baseline/관찰 peak/final CDP JS heap은 1,612,352 / 8,588,956 / 6,476,328bytes. 원본은 docs/performance/phase-7-linux-ci.json이며 아래 Windows 표본과 별개다. 운영체제/폰트/runner 차이 때문에 파일 크기·시간을 보편적 수치로 해석하지 않는다.
출력 보안 검사는 Phase 5의 기존 6개 E2E를 유지한다. Worker/OffscreenCanvas 경로에서도 PNG/JPEG/TIFF/ZIP 재디코딩, PDF 원본 텍스트·주석·첨부·metadata·숨김 구조 제외, 추출 RGB를 검사한다. 이전 단계의 테스트 결과는 아래 이력과 DECISIONS.md에 보존한다.

성능 표본(1회 Windows 실행, 보편 성능 보장 아님):

| 브라우저 | PDF 120페이지 출력     | TIFF 120페이지 출력   | baseline / 관찰 peak / final JS heap   |
| -------- | ---------------------- | --------------------- | -------------------------------------- |
| Chromium | 13.876초, 832,775bytes | 0.970초, 447,848bytes | 1,582,536 / 9,947,672 / 6,426,308bytes |
| Edge     | 14.593초, 832,775bytes | 1.317초, 447,848bytes | 1,673,956 / 8,826,804 / 6,476,856bytes |

원시 보고서: docs/performance/phase-6-chromium.json 및 phase-6-msedge.json. heap은 CDP usedSize 표본이며 native Canvas/decoder/GPU/전체 Worker 메모리를 포함하지 않는다. 최종 강제 GC 후 증가가 32MiB 이하인지 검사한다. baseline 이후 lazy module 로딩도 포함하므로 순수 누수량 또는 전체 순간 peak로 해석하지 않는다. PDF/TIFF 페이지는 512pt/40×30px fixture이며 다양한 실문서 성능을 대표하지 않는다.

## 발견한 문제와 해결

- Phase 2 푸시의 [Actions 실행](https://github.com/HeoSeongbin/MaskingViewer/actions/runs/38359540248)에서 npm ci 실패를 확인했다. 로컬에서도 EUSAGE와 @emnapi/core/runtime/wasi-threads 및 tslib 누락을 재현했다. 기존 node_modules와 잠금 파일 없이 새 lock을 생성해 복구했고 실제 npm ci부터 전체 검증을 다시 통과했다. 기존 설치 성공만으로 재현성을 확인한 검증 부족을 보완했다. 수정은 e2bb583으로 푸시했고 Actions 실행 38361812212의 전체 성공을 확인했다.
- Phase 3에서는 회전 후 좌우 반전이 화면의 상하 반전처럼 보일 수 있어 회전된 화면 기준 flip으로 순서를 확정하고 Konva local scale 축을 교환했다. 실제 비대칭 픽셀 테스트로 확인했다. brightness/contrast 뒤에 binary threshold를 적용하여 흑백 모드가 중간 회색으로 바뀌지 않도록 했다. 데스크톱은 도구가 늘어나도 뷰어가 viewport 안에 배치되도록 flex 높이를 조정했다.

- npm 레지스트리 DNS 조회가 제한 환경에서 실패했다. 네트워크 권한을 통해 설치했다.
- 제한 환경에서 Vite/Vitest가 realpath EPERM으로 실패했다. 권한을 갖춘 환경에서 실제 재실행 후 통과했다. 최초 실패를 테스트 성공으로 계산하지 않았다.
- 최초 Vitest 3 계열 audit에서 3개 취약점이 확인됐다. 호환 버전 갱신 및 이번 작업 생성 의존성 재설치로 0건이 됐다.
- ESLint 9 지원 종료 경고는 ESLint 10 및 호환 플러그인 갱신으로 해결했다.
- jsdom의 간접 의존성 whatwg-encoding deprecated 안내는 남아 있다. 실행 실패 또는 audit 취약점은 아니다.
- TIFF Deflate에서 UTIF browser build가 Worker의 pako를 찾지 못했다. pako를 명시적으로 제공한 후 실제 Deflate 픽셀 테스트가 통과했다.
- PDF.js 생성 리소스가 lint 대상으로 들어간 문제는 generated vendor 디렉터리를 제외해 해결했다. 앱 코드는 전체 lint 검사를 유지한다.
- 초기 Konva 포함 메인 번들의 500KB 경고는 뷰어 lazy import로 해결했다 (메인 약 242KB, 별도 뷰어 약 329KB).

## 알려진 제한과 진행 작업

현재 진행 작업: 없음. Phase 1–7은 명시한 지원 범위로 구현·검증했다. 최종 배포 증거 문서를 반영한다. Firefox/Safari·실제 터치·스크린리더, GIF frame/암호 PDF/추가 TIFF 변형, 전체 native heap/다양한 코퍼스/스트리밍은 남은 확장 범위다.

테마와 열린 문서는 새로고침 시 초기화한다. TIFF 출력은 classic RGB8 무압축, PDF DPI는 150/300으로 검증했다. 출력은 흰색 배경과 사방 1픽셀 마스킹 여백을 적용한다. 출력 Worker 및 제한된 대용량 JS heap 표본은 Phase 6에서 구현했다. 브라우저별 전체 native heap 상한과 디스크 스트리밍은 여전히 미검증/미구현이다. TIFF는 Worker 미지원 환경에서 명시적으로 중단한다. Firefox/Safari, 복잡한 CCITT/LZW/palette/RGB/EXIF 변형과 대용량 파일 코퍼스 검증은 남아 있다. 자동 테스트는 fixture 출력의 마스킹/구조 검증을 뜻하며 대용량 성능이나 모든 복구 공격에 대한 절대적 보안을 뜻하지 않는다. 실제 Pages의 명시한 이미지/PDF/TIFF 흐름은 Phase 7에서 확인했다.

## CI E2E 오류 수정 (2026-10-13)

[실패 실행 38367640034](https://github.com/HeoSeongbin/MaskingViewer/actions/runs/38367640034)의 npm ci, typecheck, lint, format, 단위 테스트, production build, Chromium 설치는 성공했다. E2E에서 TIFF 5코덱 페이지 이동과 HiDPI flip 검사 6개가 실패하고 9개는 통과했다. deploy는 건너뛰어졌다.

공식 Playwright Chromium에서 수정 전 flip 테스트를 임시 복사본으로 실행하여 같은 위치에서 기대 red 대신 이전 blue 픽셀을 읽는 실패를 재현했다. 임시 파일은 검증 후 제거했다. Konva의 batchDraw가 다음 프레임에서 실행되므로 DOM의 aria-busy=false가 Canvas paint 완료를 뜻하지 않는다. 픽셀 기대값을 바꾸지 않고 expect.poll로 실제 결과가 그려질 때까지 검사한다.

변경: e2e/documents.spec.ts, e2e/editing.spec.ts, playwright.config.ts, .github/workflows/pages.yml, README.md, docs/PROGRESS.md, docs/DECISIONS.md. 기존 앱 처리 로직과 의존성/잠금 파일은 변경하지 않았다. Chromium 선택 환경 변수, 실패 trace 보존 및 CI 진단 artifact(7일)를 추가했다.

수정 후 검증: 타입/lint, 단위 95개, /MaskingViewer/ production build 통과. Windows 공식 Chromium 15개 및 Edge 15개 E2E 모두 통과. 수정 전 재현 실패는 성공 결과에 포함하지 않는다. 포맷 검사도 문서 갱신 후 통과했다. 후속 확인: dcf7fd0의 Linux 실행 38369290926은 성공했다. 실패 진단 artifact 업로드 자체는 추가 실패가 없어 미검증이다.

별도 기본 pages build and deployment 실행도 동일 커밋에서 성공했지만 앱의 Validate and deploy Pages 성공과 구분한다. Pages 설정과 최종 제공 산출물의 검증은 여전히 남아 있다. checkout/setup-node의 Node 20 경고는 E2E 실패 원인이 아니다.

## Phase 4 최종 검증 (2026-10-14)

- 타입 검사, ESLint, /MaskingViewer/ production build: 통과.
- 단위 테스트: 11파일 129개 통과. 추가 34개는 mask 이동/경계/모서리 교차/색상 검증, 변환 32조합의 생성·이동·resize, 마스킹+geometry 이력 격리/정리를 검사한다.
- Chromium 및 Edge: 각각 20개 통과. 추가 5개는 HiDPI 2배 생성/이동/resize의 한 작업 Undo, Delete/clear/redo, HEX/불투명 픽셀/숨김/색상 처리 이후 유지, 좌표 입력/복원, zoom+rotation+flips+pan, PDF 초기 회전 및 파일/페이지 격리, Escape/pointercancel, 이미지 경계와 모바일 390px를 검사한다.
- 포맷 검사도 문서 갱신 후 통과했다. screenshot phase-4.png는 PDF/TIFF E2E의 CAPTURE_PHASE4 옵션으로 실제 페이지를 캡처하고 시각 확인했다. 캡처 재현 테스트도 통과했다.
- HEX 입력 JSX 구문 오류는 수정 후 lint/단위/타입/build를 다시 통과했다. 실패한 검증과 이전 빌드로 진행되다 중단한 테스트는 성공으로 계산하지 않는다.
- Phase 4 완료 당시 새 픽셀 마스킹/다운로드는 미구현·미검증이었다. 이후 Phase 5의 출력 검증 결과는 위 항목을 기준으로 한다. Firefox/Safari, 실제 터치 디바이스, 1,000개 영역/많은 페이지의 메모리 실측 및 Phase 4 원격 Linux 실행은 남아 있다.
- 이전 CI 수정 dcf7fd0의 [Actions 실행 38369290926](https://github.com/HeoSeongbin/MaskingViewer/actions/runs/38369290926)은 성공했다. Phase 4 코드의 원격 결과와 혼동하지 않는다.

## Phase 5 구현 및 발견한 문제 (2026-10-14)

- 새 기능: 공통 출력 pipeline, 원본 픽셀/지정 DPI 렌더링, 새 버퍼의 색상/불투명 마스킹/정수 기하 합성, PNG/JPEG/PDF/ZIP/TIFF 인코딩과 검증, 다운로드 UI/진행 상태/취소. PDF는 원본 객체를 복사하지 않는다. 검증 실패와 취소 후 파일을 전달하지 않는다.
- 신규 파일: src/core/export/ExportPipeline.ts, pixels.ts, TiffExporter.ts; src/components/dialogs/ExportPanel.tsx; src/tests/export.test.ts; e2e/export.spec.ts; docs/screenshots/phase-5.png.
- 수정 파일: src/core/document/DocumentModel.ts, PageRenderer.ts; src/adapters/pdf/PdfAdapter.ts; src/app/App.tsx, styles.css; src/components/masking/MaskPanel.tsx, sidebar/PropertiesPanel.tsx; src/tests/App.test.tsx, PageRenderer.test.ts; e2e/masking.spec.ts; package.json, package-lock.json; README.md, docs/PROGRESS.md, DECISIONS.md. PROJECT.md/AGENTS.md는 변경하지 않았다.
- pdf-lib 1.17.1을 runtime 의존성으로 이동하고 JSZip 3.10.1을 추가했다. 원본 입력 adapter/geometry/color 커널을 재사용했다. 잠금 파일 Linux dry-run 및 실제 npm ci 모두 통과했다.
- 새 PDF의 빈 Annots 배열이 보안 검사에 걸려 다운로드를 차단했다. 라이브러리가 추가한 빈 배열을 저장 전에 제거해 출력에 주석 항목 자체를 남기지 않는다. 실제 원본 주석/첨부/텍스트가 존재하는 fixture와 출력의 부재를 PDF.js로 확인했다.
- 초기 E2E 버튼 이름/fixture 기대값 및 PDF 인쇄 크기의 부동소수점 비교 오류를 수정했다. 소수 크기는 12자리 정확도 비교이며 픽셀 기대값은 그대로 유지한다. 실패 결과는 성공 결과로 계산하지 않는다.
- 깨끗한 npm ci의 첫 시도는 실행 중인 4173 preview의 Windows 네이티브 모듈 파일 잠금으로 실패했다. 해당 프로젝트 preview만 종료한 후 실제 재설치에 성공했고 최신 build로 서버를 복원했다. npm ci를 npm install로 우회하지 않았다.
- 제한: 최대 200페이지, 작업 추정 예산 128MiB와 기존 픽셀 한도를 함께 적용한다. JPEG 품질 0.98/마스킹 채널 오차 64 검사, TIFF 무압축 RGB8, 투명 배경 흰색 합성, 마스킹 1픽셀 여백을 UI/README에 안내한다. 큰 300DPI PDF는 예산 초과로 거부할 수 있다. 자동 축소하지 않는다. 원본 파일/세션은 유지하며 출력 파일의 보안 범위와 구분한다.
- Phase 6의 대용량 Worker/스트리밍/실측, 실제 터치·Safari·Firefox, 원격 CI/Pages는 미검증이다. 이번 변경은 로컬 커밋으로 보관하며 푸시는 진행하지 않는다.

- Phase 5 최종 검증: 타입/ESLint/production 서브경로 build/Prettier/diff 검사 통과, Vitest 12파일 150개, Chromium 26개(36.7초) 및 Edge 26개(37.6초) E2E 모두 통과. 4173 preview는 최신 빌드로 복원했다.

## Phase 6 구현 및 발견한 문제 (2026-10-14)

- 공통 Worker job으로 성공/실패/취소/timeout을 처리하고 합성·최종 조립을 분리했다. PDF 원시 RGBA를 누적하지 않고 전체 RGB SHA-256을 비교한다. 기존 출력 안전성 검사를 유지했다. PNG 검사는 chunk로 UI에 양보한다.
- 픽셀 Worker가 초기 582KB로 모든 인코더를 포함하던 비용은 Vite es module Worker와 lazy import로 4.31KB까지 줄였다. 어댑터/색상/마스킹 좌표/원본 문서는 재작성하지 않았다.
- axe가 accent/tint 4.39 및 muted/background 4.35 등 대비 부족을 검출했다. 규칙 제외 없이 semantic token을 수정해 light/dark/mobile 편집·출력 검사를 통과했다.
- 신규: src/core/export/ExportWorker.ts, FinalizeExport.ts, fingerprint.ts; src/workers/export.worker.ts; src/tests/exportWorker.test.ts; e2e/optimization.spec.ts; docs/performance/phase-6-chromium.json, phase-6-msedge.json.
- 수정: src/core/export/ExportPipeline.ts, pixels.ts; src/core/document/PageRenderer.ts; src/components/dialogs/ExportPanel.tsx; src/app/App.tsx, styles.css; src/tests/PageRenderer.test.ts; scripts/fixtures.mjs, fixtures.d.mts; vite.config.ts; package.json, package-lock.json; .github/workflows/pages.yml; README.md, docs/PROGRESS.md, DECISIONS.md.
- @axe-core/playwright 4.13.0을 devDependency로 추가했다. 실제 npm ci와 Linux 대상 dry-run 성공, audit 0건이다. 깨끗한 설치를 위해 4173 preview를 일시 종료한 후 최신 빌드로 복원했다.
- Phase 7 원격 배포, native heap 전체 측정, Firefox/Safari·터치·스크린리더, 다양한 큰 TIFF/PDF 코퍼스 및 디스크 스트리밍은 완료 처리하지 않는다. 이번 Phase 6 변경은 로컬 커밋으로 보관하며 푸시는 진행하지 않는다.

- Phase 6 최종 재확인: 실제 npm ci 및 Linux 대상 dry-run, 타입/ESLint/Vitest 164개/Prettier/production 서브경로 build 통과. Chromium·Edge 전체 31개씩 통과했으며 깨끗한 설치 후 CI와 같은 test-results/performance 경로의 120페이지 전체 출력/보고서 생성 검사도 통과했다. 4173 preview를 최신 빌드로 복원했다. 원격 CI 업로드와 실제 배포는 실행하지 않았다.

## Phase 7 준비 (2026-10-14)

- v0.3.0, 사용자 화면에서 개발 Phase 표시 제거, meta description/버전 정리. build-info.json에 version/commit/base/dirty/builtAt 기록. 생성물은 Git 제외.
- 로컬 production 릴리스 검사 3개 통과: PNG 복합 변환 픽셀과 재개방/외부 POST 부재, 초기 회전 PDF의 전체 출력·이미지 구조·픽셀·재개방, 다중 TIFF 출력·재개방·모바일.
- 실제 검사 화면 5개(welcome/editor-light/editor-dark/download/mobile)를 docs/screenshots/release에 캡처했다. fixture만 사용했다.
- 공개 Pages HTTP 200과 기존 Phase 3 번들을 확인했다. API의 build_type=legacy, main 루트 게시 설정을 확인했다. 기존 기본 pages build and deployment와 앱 workflow가 함께 실행되어 검증한 앱 산출물만 배포하도록 GitHub Actions 게시 소스로 전환할 예정이다.
- 로컬 전체 회귀/원격 CI/공개 사이트 정확한 SHA 및 실제 파일 재검증을 아직 완료 처리하지 않는다.

- Phase 7 로컬 검증: 타입/ESLint/Prettier/Vitest 164개/production 서브경로 build 통과. Chromium 전체 34개 통과, Edge 전체 34개 통과. 아직 원격 릴리스 배포 검증 전이다.

- Phase 7 변경 파일: README.md, docs/ARCHITECTURE.md, DECISIONS.md, PROGRESS.md; release screenshot 5개; e2e/release.spec.ts, playwright.deployment.config.ts; scripts/build-info.mjs, src/env.d.ts; src/app/App.tsx, index.html, vite.config.ts, tsconfig.json, package.json/lock, .gitignore, .github/workflows/pages.yml. PROJECT.md/AGENTS.md는 변경하지 않았다.

- 배포 전 최종 로컬 검사: 타입/ESLint/Prettier, Vitest 13파일 164개, Chromium/Edge 전체 34개씩, 루트와 /MaskingViewer/ production build, Linux x64/glibc npm ci dry-run 통과. 원격 CI 및 실제 사이트 검증을 위해 이번 릴리스를 커밋·정상 푸시한다.

## Phase 7 배포 완료 및 문제 해결 (2026-10-14)

- Pages 설정 변경의 첫 요청은 잘못된 PATCH 방식으로 404가 발생했다. 공식 REST API의 PUT으로 수정해 build_type=workflow를 다시 읽어 확인했다. 기존 브랜치 자동 배포와의 중복을 제거했다. 인증 정보는 로그/파일에 저장하지 않았다.
- 6c2ac4b와 Phase 4–6을 정상 푸시했다. 원격 CI의 build/deploy success, 새 performance artifact의 실제 내용, 공개 사이트 SHA/dirty=false와 실제 파일 검증을 확인했다.
- 기준 PROJECT.md/AGENTS.md, 기존 기능/커밋을 보존했다. 원격의 강제 덮어쓰기나 원본 PDF 재사용 없이 배포했다. source/chunk/Worker는 실제 파일 흐름으로 확인했다. CMap/ICC/폰트/WASM 대표 경로는 별도 HTTP 200 검사로 확인했으며 모든 문자·codec 조합의 렌더링 검증을 뜻하지 않는다.

- 공개 PDF.js 리소스 HTTP 검사: cmaps/78-EUC-H.bcmap (2,404bytes), iccs/CGATS001Compat-v2-micro.icc (8,464bytes), standard_fonts/FoxitDingbats.pfb (29,513bytes), wasm/jbig2.wasm (103,671bytes)는 모두 200. 공개 문서 렌더링과 자원 경로 검사를 구분했다.

## 일반 사용을 위한 문서 정리 (2026-10-14)

- 사용자 요청에 따라 PROJECT.md의 프로젝트 목적·Phase 7·기술 문서 표현과 README 링크를 정리하고 전용 소개 문서를 제거했다.
- 기존 기능 명세, 사용 안내, 아키텍처, 배포/검증 기록 및 실제 화면은 유지한다. 앱 코드와 의존성은 변경하지 않았다.
- 이번 문서 변경 검증: 관련 표현/삭제 문서 참조 검색 결과 0건, TypeScript 및 Prettier 검사, /MaskingViewer/ production build, git diff --check 통과. 첫 sandbox build는 Worker 파일 realpath EPERM으로 실패했고 일반 권한 재실행에서 성공했다. 문서만 수정하여 단위/E2E는 재실행하지 않았다. 커밋·푸시는 진행하지 않았다.

## README 기술 선택 설명 보강 (2026-10-16)

- README의 기술 스택을 언어·실행 기반, 화면·상태·문서 처리, 테스트·품질·배포로 나누고 각 항목의 선택 이유와 실제 구현에서 얻은 효과를 추가했다.
- package.json, TypeScript/Vite/ESLint 설정, 상태 저장소, Worker와 출력 검증 코드를 대조했다. 브라우저 API와 라이브러리, 입력 렌더링과 출력 생성, 자체 TIFF 인코더와 UTIF 검증의 역할을 구분했다.
- 앱 코드·의존성·아키텍처 변경은 없다. 따라서 DECISIONS에는 새로운 기술 결정을 추가하지 않았다.
- TypeScript, ESLint, Vitest 13파일 164개 및 /MaskingViewer/ production build 통과. 문서만 변경하여 E2E·원격 배포 검사는 재실행하지 않았다. 커밋·푸시는 진행하지 않았다.
