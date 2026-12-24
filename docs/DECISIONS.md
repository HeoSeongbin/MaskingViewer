# 기술 결정 및 전체 아키텍처

기준: PROJECT.md 전체 및 AGENTS.md. 작성일: 2026-10-13.
현재 Phase 1–7을 명시한 지원·검증 범위에서 구현했다. Phase 7 실제 원격 검증 증거는 PROGRESS.md에 기록한다. 초기 설계와 실제 구현의 차이는 단계별 결정에 기록한다. Phase 2는 009, Phase 3은 011, Phase 4는 013, Phase 5는 014, Phase 6 최적화와 검증 범위는 015를 기준으로 한다.

## 001. 계층과 의존성

```text
app / components (한국어 UI)
  → features (사용자 작업 조정) → stores (직렬화 가능한 편집 상태)
  → core/document (Loader, Adapter 계약, PageRenderer)
     → adapters/raster | pdf | tiff (형식별 파싱/디코딩)
  → core/geometry (순수 affine 정방향/역방향 변환)
  → core/masking (원본 페이지 좌표의 영역)
  → core/export (새 픽셀 생성 → 검사 → 형식 인코딩 → 검사 → 다운로드)
     → workers (지원되는 디코딩/픽셀 처리)
```

UI는 파일 파싱, 좌표 계산, 픽셀 처리 또는 인코딩을 직접 수행하지 않는다. 포맷 차이는 어댑터와 출력 인코더에서만 처리한다. 동일한 페이지 렌더링과 편집 흐름을 재사용한다. Phase 1에서는 경계별 디렉터리와 실제 레이아웃/테마 store만 생성한다. 빈 함수나 성공을 반환하는 가짜 엔진을 만들지 않는다.

## 002. 공통 문서 계약과 리소스 소유권 (Phase 2)

- Loader: 확장자/MIME과 magic bytes를 교차 확인하고 지원 형식에만 어댑터를 선택한다. 손상 파일과 미지원 코덱은 명확한 오류로 반환한다.
- DocumentModel: 문서 ID, 이름, 파일 크기, 형식, 페이지 메타데이터와 페이지 ID를 보유한다. 편집 상태는 페이지 ID와 연결한다.
- Adapter 계획: `open(file, signal)`, `getPageMetadata(index, signal)`, `renderPage(index, resolution, signal)`, `dispose()` 계약. PDF 암호 입력/취소를 로딩 상태로 다룬다.
- PDF는 PDF.js worker로 파싱하고 페이지 viewport, 초기 rotation, PDF 단위 및 출력 DPI를 별도 메타데이터로 유지한다. TIFF는 IFD를 통해 페이지를 열거하고 지원 압축 방식을 fixture로 검증한다. 일반 이미지는 브라우저 디코더 지원을 확인한다. GIF 프레임 지원 범위는 별도로 검증한다.
- ImageBitmap, Canvas, 원본 File, Blob URL, PDF document handle은 core의 resource registry가 소유한다. Zustand와 Undo 히스토리에 바이너리를 복제하지 않는다.
- 썸네일/화면 미리보기/출력 렌더링 해상도를 분리한다. 활성 페이지 주변만 지연 렌더링하고 byte budget 기반 LRU 캐시를 둔다. 페이지 전환 시 이전 요청을 취소하고, 취소 불가능한 결과는 request ID로 폐기한다. 문서 닫기 시 bitmap.close, URL.revokeObjectURL, PDF destroy 등을 호출한다.

## 003. 상태와 Undo/Redo (Phase 2–4)

Zustand selector로 UI 구독 범위를 좁힌다. 문서 목록/활성 페이지, 페이지별 편집 상태, 도구/선택 영역, 뷰포트, 로딩/출력 작업 상태를 나눈다. 초기 Phase 1 store는 테마 전환만 제공한다.

페이지 편집 상태에는 회전(90도 단위), 수평/수직 반전, 색상 보정, 마스킹 목록을 둔다. Undo/Redo는 이 직렬화 가능한 상태의 변경 기록 또는 command patch만 보관한다. 드래그는 시작/종료를 한 transaction으로 묶고, 기록 개수/크기를 제한한다. 화면 확대/이동은 편집 히스토리와 분리한다.

## 004. 좌표 및 표시/출력 일치 (Phase 3–5)

원본 페이지의 정규화된 픽셀 좌표가 마스킹의 기준이다. PDF 원본 좌표 → 초기 회전이 반영된 기준 raster 좌표 변환은 어댑터가 보유한다. 이후 사용자가 적용하는 회전/반전은 geometry 엔진이 담당한다. PDF 원래 페이지 크기(pt)는 보존하여 출력 크기를 계산한다.

동차 affine matrix로 `원본 → 편집 회전/반전 및 양수 경계 보정 → fit/zoom → pan → Stage → 화면`을 합성한다. 포인터 입력은 역행렬로 원본 좌표로 변환한다. devicePixelRatio는 Canvas backing buffer 설정이며 편집 좌표에 누적하지 않는다. 회전된 bounding box 크기와 원점 이동을 함께 계산한다. 음수 드래그를 정규화하고 이미지 경계에 clamp한다.

Konva/react-konva는 미리보기 및 편집 핸들만 담당한다. 표시와 출력은 같은 geometry 모델 및 색상 연산 순서를 사용하되, 화면 배율과 pan은 출력에 포함하지 않는다. 전체 변환 조합과 왕복 오차를 순수 함수 단위 테스트로 검증한다.

## 005. 출력과 영구 마스킹 (Phase 5)

파싱/디코딩 → 출력 해상도 raster → 색상/기하 편집 → 변환된 영역에 불투명 단색 마스킹 → 새 버퍼 검증 → 새 인코더 → 재디코딩/구조 검증 → 다운로드 순서를 사용한다. 영역 변환과 픽셀 경계 반올림은 바깥 방향으로 수행하며 마스킹 합성은 마지막 픽셀 연산으로 한다. 숨김 미리보기 상태는 출력에 적용하지 않는다.

원본 바이트, PDF 페이지 객체, 텍스트/주석/첨부/숨김 레이어 및 원본 메타데이터를 출력에 복사하지 않는다. PDF는 pdf-lib 후보를 통해 처리된 이미지만 새 문서에 삽입한다. Stage 스크린샷은 출력 원본으로 사용하지 않는다. 검증 실패 시 다운로드를 차단하고 검증 범위를 UI에 표시한다.

PNG는 무손실 기본 출력이다. JPEG는 손실 압축으로 단색 경계 픽셀이 달라질 수 있으므로 압축 전 제거 보장과 재디코딩 검사 기준을 구분하고, 필요 시 안전 여백을 적용한다. 투명 원본을 JPEG로 변환할 때는 배경색을 명시한다. 여러 PNG/JPEG 페이지는 JSZip 후보로 묶고, PDF/TIFF는 페이지 순서대로 순차 인코딩한다.

## 006. 요구사항의 주의점과 검증 관문

1. PDF는 고정된 '원본 픽셀 해상도'가 없다. 출력 DPI 정책 및 최대 픽셀/메모리 제한을 명시해야 한다. 이미지 기반 재생성 시 검색/복사/링크/벡터 기능 소실을 UI/README에 안내한다.
2. TIFF 디코더의 지원 압축 방식과 인코더의 다중 페이지 지원은 별개다. UTIF.js 등은 후보이며 Phase 2 입력 및 Phase 5 출력 fixture/재개방 검사 후 채택한다. 인코딩 불가가 확인되면 근거를 문서화하고 PDF/ZIP 대안을 제공한다. 목표를 임의로 삭제하지 않는다.
3. PROJECT.md의 '비활성화된 버튼을 남기지 않는다'와 단계별 구현을 함께 준수한다. Phase 1에는 예정 기능 안내만 표시하고 실제로 동작하는 테마 버튼만 제공한다.
4. SVG 원본 DOM 삽입 금지, HEIC/AVIF/ICO의 브라우저/디코더 지원 검토, GIF 프레임 처리는 후속 단계에서 분리 검증한다. 확장 포맷을 지원 완료라고 표시하지 않는다.
5. 브라우저 Canvas 크기 제한은 환경마다 다르다. 작업 전 width×height×4와 중간 버퍼 예산을 확인하고 초과 시 중단한다. 전체 페이지를 동시에 최고 해상도로 만들지 않는다. ZIP 최종 버퍼도 메모리 예산에 포함한다.
6. Worker/OffscreenCanvas가 불가능한 환경에서는 비동기 분할 작업 및 제한된 fallback을 제공한다. 일반 worker는 TIFF/색상/합성에 검토하고 PDF.js 전용 worker와 분리한다. worker 지원이 메모리 무제한을 의미하지 않는다.
7. PDF 보안 검사는 텍스트 추출 + 객체/첨부/주석 구조 + 추출 이미지 픽셀 검사를 함께 수행한다. 기능 테스트만으로 절대적 보안을 선언하지 않는다.

## 007. Phase 1 도구와 배포

React 19, TypeScript 6 strict, Vite 8, Tailwind 4 Vite plugin, Zustand 5, Lucide를 사용한다. 최초 후보인 Vitest 3에서 npm audit 취약점이 확인되어 Vite 8.3.4 / Vitest 5.0.4 / React plugin 6.1.2로 갱신했다. npm registry의 peerDependencies로 Tailwind와 Vitest의 Vite 8 호환 범위를 확인했고 실제 빌드/테스트로 검증했다. 지원 종료 경고가 발생한 ESLint 9도 ESLint 10 및 호환 hooks/refresh 플러그인으로 갱신했다. 실제 설치 버전은 package-lock.json에 고정한다. Node 24를 로컬/CI 기준으로 한다. 후속 포맷 라이브러리는 해당 단계의 호환성/코덱 검증 후 설치한다.

디자인은 CSS semantic token(표면/텍스트/경계/강조) 기반 light/dark 테마와 일관된 간격/패널 구성이다. Tailwind Vite plugin 및 font theme를 통합하고 복잡한 레이아웃은 CSS class로 표현한다. 반응형에서는 패널을 삭제하지 않고 아래쪽으로 재배치한다. 한국어 기본, semantic landmark, skip link, 키보드 focus를 제공한다. 테마는 현재 세션 상태만 유지한다.

Vite base는 VITE_BASE_PATH로 주입한다. CI는 저장소 이름으로 프로젝트 Pages 경로를 계산하고 사용자/조직 루트 Pages는 `/`를 사용한다. custom domain은 이후 base 정책을 갱신해야 한다. PDF.js worker와 codec 리소스는 CDN 없이 Vite asset import/new URL 기반으로 번들링할 계획이며 Phase 2에서 실제 서브경로 테스트를 수행한다.

Actions는 PR에서 install/typecheck/lint/format/test/build를 수행하고 main의 성공한 빌드만 Pages에 배포한다. Phase 2에서 Chromium E2E도 배포 전 조건으로 추가했다. GitHub remote는 연결했고 Phase 1을 푸시했으며, Pages 설정 및 실제 배포는 미검증이다. URL 라우터는 현재 필요하지 않다.

## 008. 테스트 확장

Phase 1: jsdom + Testing Library로 landmark, 미구현 안내 및 실제 테마 전환을 검증한다. Phase 2: 형식별 정상/손상/암호/다중 페이지 fixture 및 취소/자원 해제 테스트. Phase 3–4: affine 조합/경계/히스토리 테스트. Phase 5: 출력 재디코딩 및 PDF 구조 보안 검사. Phase 6: Playwright 사용자 흐름, 메모리, 접근성, worker fallback 및 대용량 fixture 테스트. 배포 서브경로 리소스 검사는 포맷 기능 도입 시 반드시 추가한다.

## 009. Phase 2 실제 구현 및 지원 관문 (2026-10-13)

- Adapter 계약은 이미 열린 인스턴스의 `pageCount`, `getPageMetadata`, `renderPage(maxEdge)`, `dispose`로 구현했다. Loader가 파일 선택 및 형식 분기를 담당한다. Zustand에는 문서 메타데이터와 페이지 번호만 저장하고 실제 바이너리/Canvas/PDF handle은 어댑터/renderer가 소유한다.
- 일반 이미지는 브라우저 Image 디코더를 사용한다. PNG/JPEG/BMP/GIF/WEBP 헤더 크기를 먼저 읽어 픽셀 한도를 검사하고 디코딩 후 natural size도 다시 검사한다. EXIF 등 브라우저가 적용한 방향을 normalized raster 기준으로 삼는다. GIF는 첫 프레임만 제공하고 UI에 제한을 표시한다.
- [PDF.js 공식 예제](https://mozilla.github.io/pdf.js/examples/index.html)의 getDocument/getViewport/render 흐름을 사용한다. pdfjs-dist 6.4.299에서 이전 버전의 isEvalSupported 옵션은 타입에 없어 사용하지 않는다. `onPassword`에서 작업을 종료하고 암호 보호 안내를 제공한다. 초기 rotation은 getViewport에 반영하고 pt 단위 크기/rotation을 별도 표시한다. 최대 2px/pt의 preview를 1,800px 한 변으로 제한하며 출력 DPI는 구현하지 않는다.
- PDF worker는 Vite `?url`로 번들링한다. CMap/standard_fonts/WASM/ICC는 predev/prebuild 스크립트로 설치 패키지에서 public/pdfjs로 복사하고 BASE_URL 기준으로 읽는다. LICENSE도 포함한다. CDN 없이 같은 사이트 리소스만 사용한다. 생성 폴더는 Git/lint/format 대상에서 제외한다.
- TIFF는 [UTIF 공식 API](https://github.com/photopea/UTIF.js) decode/decodeImage/toRGBA8을 Worker에서 사용한다. 제한된 classic IFD 구조를 먼저 검사하고, 요청당 필요한 페이지만 풀 디코딩한 뒤 transferable RGBA 버퍼를 전달한다. UTIF의 browser build가 self.pako를 읽으므로 Worker에서 직접 제공해야 한다. Worker 렌더 취소 시 terminate하고 필요하면 File에서 재시작한다. 처리 timeout은 30초다.
- TIFF orientation 1–8을 어댑터에서 정규화한다. 사용자 편집 회전과는 별개이다. 안전하게 다룰 수 없는 BigTIFF/tiled/16bit/planar-separated/JPEG-in-TIFF 등은 현재 거부한다. six codec fixture 및 페이지별 픽셀 테스트는 선언한 지원의 기본 관문이며 모든 조합의 호환을 보장하지 않는다. TIFF 다중 페이지 출력 목표에는 변경이 없다.
- 렌더링은 전역 순차 큐로 한 번에 한 decode만 수행한다. 취소된 큐 작업은 실행 전에 폐기한다. active preview를 먼저 표시한 뒤 현재 페이지 주변 최대 7개 썸네일을 요청한다. 48MiB LRU canvas cache와 추가로 현재 UI가 참조하는 Canvas만 유지한다. cache eviction은 참조 제거로 처리하고 UI에서 아직 사용하는 Canvas를 0 크기로 바꾸지 않는다. 문서 닫기 후 도착한 결과는 0 크기로 해제하고 캐시에 재등록하지 않는다. 직전 결과를 큐 tail promise에 보관하지 않는다.
- 입력 총량/픽셀/문서/페이지 한도는 PROGRESS.md에 명시했다. 실제 decoder 중간 버퍼와 브라우저 native 메모리까지 포함한 절대 heap 상한은 아니며 대용량 벤치마크는 Phase 6에 남아 있다. 원본 파일을 서버로 전송하는 코드가 없다.
- PDF/TIFF는 lazy import, Konva viewer는 React.lazy로 분리했다. 초기 메인 bundle은 약 242KB이며 viewer/pdf 엔진은 필요한 시점에 로드한다.
- E2E는 직접 생성한 PNG/JPEG/BMP/GIF/WEBP/PDF/TIFF/손상/암호 안내 fixture를 production 서브경로에서 실행한다. Windows는 설치된 Edge, Linux CI는 Chromium을 사용하도록 구성했다. CI E2E base는 build의 VITE_BASE_PATH를 따른다. Phase 2 CI 실행은 npm ci 단계에서 실패했고, 아래 010의 수정을 e2bb583으로 푸시했고 실행 38361812212의 성공을 확인했다. 이후 Phase 3 CI와 수정은 012에 기록한다.

## 010. CI 의존성 잠금 파일 복구 (2026-10-13)

GitHub 실행 38359540248은 npm ci에서 실패하여 나머지 검사와 배포가 건너뛰어졌다. 로컬 npm ci --dry-run에서도 EUSAGE 및 @emnapi/core/runtime/wasi-threads, tslib 누락을 재현했다. 이전 npm install 성공만으로 깨끗한 설치의 재현성을 검증하지 못한 것이다.

기존 node_modules 또는 불완전한 잠금 파일을 유지한 npm install --package-lock-only는 오류를 고치지 못했다. 별도 임시 폴더에 package.json만 복사하여 package-lock.json을 새로 생성한 뒤 교체했다. 다른 플랫폼의 optional/bundled 의존성 트리가 복구되었고 일부 하위 패키지 배치가 바뀌었다. 직접 의존성 선언은 유지했다. user-event의 허용 범위 내 패치 버전은 14.6.7에서 14.6.8로 변경되었다.

실제 npm ci, Linux x64/glibc를 지정한 npm ci dry-run, 타입/lint/포맷, 23개 단위 테스트, production 서브경로 빌드 및 10개 Windows Edge E2E가 통과했다. Linux dry-run은 실제 Linux에서 빌드/브라우저를 실행했다는 의미가 아니다. GitHub 재실행 및 Pages 성공 여부는 푸시 후 별도로 확인해야 한다.

앞으로 잠금 파일을 수정하면 npm install 결과와 별도로 npm ci를 검사한다. 설치 재현 실패를 우회하려고 CI를 npm install 또는 --legacy-peer-deps/--force로 바꾸지 않는다. Windows에서 native 모듈이 잠긴 경우 이 프로젝트의 Vite 서버만 종료한 뒤 설치 검증하고 다시 실행한다.

## 011. Phase 3 편집과 좌표 변환 (2026-10-13)

- 순수 affine 행렬은 Canvas와 같은 [a,b,c,d,e,f] 규약이다. 정규화된 원본 → 시계 방향 90° 단위 회전 → 회전된 화면 기준 좌우/상하 반전 → 양수 경계 보정 → zoom → 중심 배치/pan으로 합성한다. Konva Group은 같은 행렬의 translation과 회전/scale을 적용한다. 홀수 90° 회전에서는 Group의 local scale 축을 교환하여 화면 기준 flip과 일치시킨다. thumbnail도 같은 geometry를 사용한다.
- CSS screen→Stage는 DOM rect 비율로 변환하고 원본 좌표는 전체 행렬의 역행렬로 얻는다. HiDPI는 Konva backing buffer에만 적용한다. 확대 이전 pointer의 원본 위치를 새 행렬에서도 같은 화면 점으로 맞춘다. 단, 화면 밖 이탈 방지를 위한 pan clamp가 필요한 가장자리에서는 clamp가 우선한다. 최소/최대 zoom은 1–800%, 페이지가 화면에 맞으면 기본 zoom은 최대 100%다. 화면/너비 맞춤은 resize와 편집 크기 변화 시 재계산한다.
- 포인터 위치를 유지하는 확대 방식은 [Konva 공식 예제](https://konvajs.org/docs/sandbox/Zooming_Relative_To_Pointer.html)를 참고했다. 입력은 DOM pointer capture와 non-passive wheel listener로 처리하고 행렬 계산 자체는 Konva와 분리한다.
- raster/TIFF는 정규화된 원본 px를 기준으로 한다. PDF는 PDF.js 초기 viewport 회전을 이미 반영한 1 raster px/pt 좌표를 기준으로 하며 사용자 회전을 추가한다. 100%의 의미는 CSS 1px/원본 기준 단위이며 PDF UI에 명시한다. preview Canvas 픽셀 수를 geometry 기준으로 사용하지 않는다. Phase 5 출력 DPI와 기준→출력 raster 비율 변환은 별도로 구현해야 한다.
- Zustand editStore는 documentId:pageIndex별 serializable 편집/viewport/이력만 저장한다. geometry/color는 페이지별이며 확대/pan은 Undo 대상이 아니다. 회전/반전/색상 변경만 최대 100개/페이지 이력에 기록하고 slider pointer 또는 keyboard 작업을 transaction으로 묶는다. 현재 페이지에만 Undo/Redo를 적용한다. 문서 닫기 시 편집/viewport/이력/표시 배율도 삭제한다. Phase 4의 마스킹 데이터와 transaction은 아직 연결하지 않았다.
- 색상 순서는 invert → Rec.709 가중 grayscale(선택 시) → 대비 → 밝기 → binary threshold(선택 시)다. 흑백은 임계값 128의 0/255 단색 값이며 grayscale과 구분한다. RGB를 clamp하고 alpha는 유지한다. 미리보기 원본을 수정하지 않고 새 Canvas/픽셀 사본에 적용한다. 동일 순수 커널을 색상 Worker와 작은 thumbnail에서 재사용하며 Phase 5에서도 재사용할 수 있다.
- 색상 preview는 최대 1,800px 입력을 Worker에 transferable 사본으로 전달한다. 상태 변경/페이지 전환/문서 닫기 시 terminate 및 임시 Canvas 해제, 결과 signature 비교로 이전 결과를 폐기한다. 10초 timeout/실패 안내 후 색상 복원으로 재개할 수 있다. Worker API가 없는 raster 환경은 제한된 preview의 main-thread fallback을 사용하며 대용량 성능 보장은 아니다. TIFF의 Worker 필수 원칙은 유지한다.
- 데스크톱은 viewport 높이에 맞춰 작업 영역을 배치하고 패널 내부에서 스크롤한다. 좁은 화면은 기존처럼 패널을 아래로 재배치하고 도구를 줄바꿈한다. 페이지별 수정 표시와 thumbnail은 미리보기이며 파일 저장 완료를 의미하지 않는다.
- 검증: 단위 95개 및 production /MaskingViewer/의 Windows Edge E2E 15개. affine 64조합 왕복/방향/경계/역행렬/zoom, 색상 alpha/threshold, 이력 branching/한도/자원 상태 정리, HiDPI 실제 비대칭 픽셀, PDF 초기 회전·페이지 보존, TIFF preview/thumbnail 색상 일치, Worker 오류 복구/fallback 및 페이지 전환을 확인했다. 마스킹 생성/출력/보안, 다른 브라우저 및 대용량 성능은 후속 관문이다.

## 012. Canvas paint를 기다리는 E2E 검사 (2026-10-13)

Phase 3 CI(38367640034)는 E2E 6개 실패로 배포가 중단됐다. Chromium에서 원래 HiDPI 테스트의 flip 직후 픽셀 오류를 같은 위치에서 재현했다. Konva batchDraw는 requestAnimationFrame으로 실제 Canvas draw를 예약하며, React DOM의 준비 상태와 paint 시점은 다르다. aria-busy 또는 속성 상태만 확인한 뒤 즉시 픽셀을 읽던 테스트가 이전 frame/투명 Canvas를 읽었다.

모든 TIFF 및 편집 픽셀 검사는 expect.poll로 정확한 기대 RGB/RGBA가 나타날 때까지 기다린다. 예상 색상/좌표/허용 오차를 바꾸거나 고정 sleep, 전체 테스트 retry, 테스트 삭제로 우회하지 않는다. 앱은 기존 비동기 batchDraw를 유지하여 상호작용마다 강제 동기 draw 비용을 추가하지 않는다.

PLAYWRIGHT_CHANNEL=chromium은 OS와 관계없이 Playwright bundled Chromium 기본 실행기를 선택한다. 기본 Windows는 기존 Edge, Linux는 bundled Chromium이다. 이를 통해 Windows에서도 CI 엔진의 paint 타이밍을 재현할 수 있다. trace는 실패 때 유지하고 CI는 실패 시 test-results를 7일간 업로드한다. 진단 artifact의 실제 원격 업로드는 다음 실패 실행이 생겨야 확인할 수 있다.

수정 후 Windows Chromium/Edge 각각 E2E 15개, 단위 95개, 타입/lint/production build가 통과했다. Linux 원격 재실행은 아직 하지 않았으며 로컬 Chromium 성공을 Linux 성공으로 기록하지 않는다. 의존성과 원본 좌표/색상 처리에는 변경이 없다.

## 013. Phase 4 마스킹 편집 (2026-10-14)

MaskRegion은 id/pageId/원본 기준 x/y/width/height/불투명 fill만 보유한다. pageId는 기존 documentId:pageIndex key를 사용한다. PDF는 초기 viewport 회전이 반영된 normalized 1px/pt 기준 좌표를 그대로 사용한다. 화면 배율과 backing DPR은 저장 영역에 들어가지 않는다. geometry의 전체 역행렬로 입력을 변환한다.

MaskEngine은 hit/모서리/경계/move/resize/검증의 순수 함수다. UI pointer capture와 임시 drag 상태는 useMaskGesture, 세션 내 편집 데이터는 editStore, 속성 입력은 MaskPanel에 분리했다. 생성 후 선택 도구로 전환하고 기존 Konva Group 안에 영역/선택선/핸들을 표시한다. 핸들의 hit 반경은 Stage CSS 좌표, 표시 크기는 zoom 역수로 보정한다. 겹친 mask는 마지막 추가된 영역이 위쪽이다.

드래그 동안 store/history를 갱신하지 않고 draft만 표시한다. pointerup의 최종 좌표를 반영한 뒤 한 번 commit한다. 0 크기 클릭, Escape, pointercancel, capture loss 또는 컴포넌트 종료는 미완성 작업을 폐기한다. 화면 wheel은 gesture 중 중단하여 입력 행렬이 바뀌지 않게 한다. min 가로/세로는 원본 기준 1 단위이며 생성은 페이지 내부에서 시작한다. 이동은 크기를 유지해 경계에 clamp, 모서리 교차는 반대 모서리를 기준으로 정규화한다.

masks를 PageEdit에 추가하여 회전/반전/색상과 마스킹 생성·이동·resize·색상·삭제를 같은 Undo/Redo 순서로 처리한다. immutable 배열/변경 객체만 보관하고 원본 바이너리 또는 Canvas는 복제하지 않는다. 영역 1,000개/페이지 및 이력 100개/페이지로 제한한다. 전체 세션 메모리 상한을 보장하지는 않으며 실측은 Phase 6에 남긴다.

선택 id, 표시/숨김, 도구와 새 영역 기본 색상은 UI 상태로 분리한다. 숨김은 원본 preview 확인에만 쓰고 영역 데이터/이력에 포함하지 않는다. thumbnail은 숨김과 관계없이 저장된 마스킹을 표시한다. 문서 닫기 시 UI 상태도 삭제한다. 삭제 후 Undo로 복원한 영역은 목록에서 다시 선택할 수 있다. 색상/좌표 변경은 불투명 HEX 및 페이지 bounds를 검사한다. 단순 focus/blur가 소수 좌표를 반올림하지 않게 입력에 저장 정밀도를 유지한다.

원본 preview의 색상 처리 후 불투명 Rectangle을 표시하며 thumbnail도 색상 처리 후 원본→thumbnail 비율로 mask를 그린다. 색상 반전/흑백/밝기 등은 mask fill에 적용되지 않는다. 이미지 전체 편집 복원은 기존 masks를 보존하고 영역 초기화는 별도 이력 작업이다. UI는 마스킹 속성/미리보기 경고를 문서 정보보다 먼저 보여준다.

이것은 Phase 4 편집 preview다. 실제 새 픽셀 생성, 출력 DPI 변환, 바깥 방향 경계 확장, PDF 원본 객체/텍스트/주석 미복사 및 출력 재디코딩 검증은 Phase 5에서 구현해야 한다. 현재 원본 File과 decode 리소스를 유지하므로 영구 제거 또는 안전한 결과물로 표현하지 않는다.

검증: 단위 129개, Windows Chromium/Edge 각각 E2E 20개. 마스킹 E2E는 DPR 2에서 원본 좌표와 실제 픽셀을 검사한다. affine/경계/교차/히스토리, 색상/숨김/삭제/취소, PDF 초기 회전과 TIFF, 모바일 390px를 포함한다. screenshot은 CAPTURE_PHASE4=1의 기존 PDF/TIFF 테스트에서 재현한다. 원격 Phase 4 CI와 실제 터치/Safari/Firefox/대용량 메모리는 아직 미검증이다.

## 014. Phase 5 새 픽셀 출력과 검증 (2026-10-14)

출력 UI는 ExportPanel, 형식과 무관한 조정은 ExportPipeline, 픽셀 합성은 pixels.ts, baseline TIFF 인코딩은 TiffExporter로 분리한다. 출력 시작 시 해당 문서의 직렬화 가능한 편집 상태만 snapshot한다. 화면 zoom/pan/HiDPI/마스킹 숨김은 결과에 반영하지 않는다. 이미 열린 어댑터와 동일한 순차 큐를 사용하되 출력 Canvas는 캐시하지 않으며 사용 후 크기를 0으로 해제한다. AbortSignal을 전달하고 취소/문서 전환 후 결과를 다운로드하지 않는다. 일부 인코딩/검사는 동기 작업이므로 취소는 해당 단계 종료 후 반영된다.

Adapter renderPage의 선택적 DPI 인수를 추가했다. 일반 이미지/TIFF는 원본 픽셀 크기, PDF는 초기 viewport 회전을 유지한 150 또는 300 DPI다. PDF의 정규화된 pt 좌표를 실제 raster 가로/세로 비율로 변환한다. 출력 이미지 크기는 ceil로 결정하고 PDF 물리 크기는 원본 pt(사용자 90° 회전이면 축 교환)를 유지한다. 이미지에서 PDF를 만들 때는 선택한 DPI로 인쇄 크기를 계산한다. 큰 PDF가 지정 DPI의 예산을 초과하면 임의 축소하지 않고 낮은 DPI 또는 페이지 범위 변경을 안내한다.

005의 초기 순서와 달리, 실제 합성은 새 RGBA 사본 → 공통 색상 커널 → 흰색 배경과 불투명 합성 → 원본 raster 좌표의 단색 마스킹 → 정수 픽셀 회전/반전 순서다. 기하 변환은 90° 단위의 픽셀 순열이므로 마스킹 후 변환해도 영역이 같으며 보간/안티앨리어싱이 없다. 마스킹 사각형은 floor/ceil로 바깥 방향 반올림한 뒤 사방 1 출력 픽셀을 추가로 덮는다. 이 안전 여백과 투명 배경의 흰색 합성은 UI/README에 명시한다. 원본 RGBA와 색상/픽셀은 직접 수정하지 않는다. 투명 픽셀의 숨은 RGB도 출력에 보존하지 않는다.

PNG는 새 Canvas 인코딩 후 createImageBitmap으로 재개방하고 크기와 전체 RGBA를 정확히 비교한다. JPEG는 품질 0.98로 이미 제거된 픽셀만 압축하고 재개방 크기/불투명 여부/마스킹 영역의 채널 오차 최대 64를 검사한다. 손실 압축의 색상/경계 변화를 제거 보장과 구분하며 정확한 단색은 PNG/PDF/TIFF를 안내한다. 이 허용 오차는 보편적인 보안 인증이 아니다. 검사 실패 시 파일을 전달하지 않는다.

[PDFDocument 공식 API](https://pdf-lib.js.org/docs/api/classes/pdfdocument)를 확인하고 기존 pdf-lib 1.17.1을 devDependency에서 runtime dependency로 이동했다. 새 PDFDocument에 마스킹 완료 PNG만 embedPng/drawImage한다. 원본 PDF를 load/copy/embed하지 않는다. pdf-lib가 생성한 빈 Annots 배열도 저장 전 제거한다. 저장한 결과를 다시 읽어 catalog의 Names/AcroForm/OpenAction/AA/Metadata/OCProperties 및 페이지 주석/추가 동작/metadata, 텍스트 font 리소스가 없는지 검사한다. 페이지당 단일 RGB8 이미지 구조와 크기, alpha mask 부재를 확인하고 Flate 이미지 데이터를 풀어 전체 RGB를 새 픽셀과 비교한다. 원본 텍스트·주석·첨부·숨김 레이어와 원본 metadata는 복사하지 않는다. 생성 도구의 기본 metadata는 존재할 수 있다.

[UTIF 공식 API](https://github.com/photopea/UTIF.js/blob/master/README.md)의 encodeImage는 단일 이미지 중심이라 다중 페이지 출력은 [TIFF 6.0 규격](https://www.itu.int/itudoc/itu-t/com16/tiff-fx/docs/tiff6.html)에 따른 작은 baseline 인코더로 구현했다. little-endian classic TIFF, RGB 8bit×3, 무압축, 페이지별 단일 strip, orientation 1과 next-IFD 체인을 생성한다. 출력 TIFF는 원본 압축/metadata를 재사용하지 않으며 입력보다 커질 수 있다. 별도 UTIF 디코더로 페이지 순서/크기/전체 RGBA를 재검증한다. BigTIFF/출력 압축/원본 EXIF 또는 DPI metadata 보존은 제공하지 않는다.

다중 PNG/JPEG는 [JSZip generateAsync](https://stuk.github.io/jszip/documentation/api_jszip/generate_async.html)를 사용한다. JSZip 3.10.1을 runtime dependency로 추가해 STORE 방식으로 페이지별 이미지를 순서대로 묶고, loadAsync(checkCRC32)로 다시 연 뒤 각 항목 바이트와 개수를 검사한다. 이미지 자체는 ZIP 조립 전에 재디코딩 검사한다. ZIP에는 page_0001 등 번호 이름의 새 이미지만 포함한다. 최종 파일명은 원본 이름을 정리하고 _masked와 실제 확장자를 사용한다. 현재/전체 범위와 예상 페이지 수/형식, 진행 상태, 취소, 오류를 UI에 표시한다. PNG/JPEG/PDF/TIFF 입력은 지원되는 동일 형식이 기본값이며 다른 입력은 PNG를 기본으로 제공한다.

한 번에 최대 200페이지, 기존 페이지당 1,600만 픽셀/한 변 16,384 한도와 출력 추정 예산 128MiB를 함께 적용한다. decode 전에 metadata×DPI로 픽셀 예산을 검사한다. 중간 버퍼를 픽셀당 20바이트로 보수적으로 추정하고 누적 결과/최종 파일의 3배도 검사한다. 페이지 decode/합성은 순차이며 PDF/TIFF 최종 조립 및 검증을 위한 제한된 픽셀/이미지는 보관한다. 이 계산은 decoder/native/GC/동시 preview를 포함한 실제 전체 heap 상한이 아니다. 큰 파일의 Worker 합성, 스트리밍, heap 실측과 더 즉각적인 취소는 Phase 6에 남긴다. export/인코더 라이브러리는 lazy import하여 초기 bundle 증가를 제한했다.

검증은 PROGRESS.md의 Phase 5 최종 결과를 기준으로 한다. 신규 단위 테스트는 모든 16개 회전/양축 반전 조합의 실제 마스킹 픽셀, 원본 불변, PDF 비율, 투명 RGB 제거, TIFF 독립 재디코딩 및 export 캐시/사전 예산/취소를 검사한다. E2E는 실제 다운로드를 읽어 PNG/JPEG/TIFF/ZIP/PDF 결과를 검사하고 PDF.js로 원본의 검색 가능 문자열/주석/첨부 존재와 출력의 제거를 비교한다. 손상된 재디코딩 결과는 다운로드가 차단되고 취소 후 재시도도 가능해야 한다. 자동화 fixture 범위 밖의 모든 정보 복구 공격/모든 브라우저에 대한 절대적 보안을 선언하지 않는다.

## 015. Phase 6 출력 Worker, 메모리와 접근성 (2026-10-14)

출력 Worker는 페이지 합성과 최종 파일 조립/검증의 두 작업을 담당한다. ExportWorker는 AbortSignal/60초 timeout/시작·통신·처리 오류와 종료를 중앙화하며, 모든 성공/실패/취소에서 handler/timer/listener를 제거하고 terminate한다. 원본 File을 전달하지 않고 어댑터가 새로 만든 RGBA ArrayBuffer를 [transferable](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Transferable_objects)로 전달한다. 미리보기나 캐시의 Canvas는 전달/수정하지 않는다. decode 후 getImageData를 얻자마자 출력용 Canvas를 0 크기로 해제한다. 출력을 동시에 여러 개 시작하지 못하도록 pipeline lock을 추가하고 finally에서 해제한다.

Vite worker.format은 es다. 픽셀 합성 Worker는 4.31KB이고 FinalizeExport/PDF/TIFF/ZIP 라이브러리는 최종 조립 때 동적으로 읽는다. 최초 단일 Worker 번들 582KB를 매 페이지 시작 시 파싱하는 비용을 줄였다. 기존 TIFF/색상 Worker도 module 방식으로 실제 서브경로에서 회귀 검사한다. 필요 없는 Worker/라이브러리는 초기 앱에서 읽지 않는다.

Worker에서 [OffscreenCanvas.convertToBlob](https://developer.mozilla.org/en-US/docs/Web/API/OffscreenCanvas/convertToBlob)을 지원하면 PNG/JPEG를 인코딩한다. 없으면 Worker는 픽셀 합성만 수행하고 DOM Canvas가 인코딩한다. worker 유무와 무관하게 PNG/JPEG 결과는 main의 새 Canvas/ImageBitmap으로 재개방해 검증하며 bitmap.close/Canvas 0 크기를 유지한다. PNG 전체 비교는 1MiB 단위로 event loop에 양보하고 취소를 검사한다. 일부 native Canvas/JPEG 검사는 동기 구간이 있으므로 무중단 반응성을 모든 브라우저에 보장하지 않는다.

Worker 자체가 없으면 동일한 composePixelSteps 커널을 비동기 chunk로 실행한다. 색상/불투명화는 256KiB, mask/기하 작업은 32행 단위로 양보하며 순수 동기 composePixels와 동일 결과다. fallback은 페이지당 100만 픽셀/누적 결과 8MiB로 제한하고 metadata 단계에서 큰 출력 decode를 막는다. 다른 환경의 일시적인 Worker 실패는 자동 fallback으로 숨기지 않고 오류로 차단해 사용자 재시도를 허용한다. TIFF 입력은 기존처럼 Worker가 필요하다.

PDF 결과 검증은 마스킹 완료 RGB 전체의 SHA-256과 크기를 페이지별로 저장한다. PNG와 해시만 유지하며 각 페이지의 원시 RGBA를 전체 출력 종료까지 보관하지 않는다. 최종 Worker에서 저장된 PDF의 RGB8 이미지 크기/구조를 검사하고 Flate RGB를 추출하여 전체 길이/해시를 비교한다. 기존 원본 font·주석·첨부·metadata·숨김 객체 부재 검사는 유지한다. PDF는 원본을 load/copy/embed하지 않는 새 이미지 문서다. 이 변경은 픽셀 비교의 기준을 제거하지 않고 보관량을 줄인다. PDF/TIFF/ZIP 최종 인코딩·검증은 Worker를 terminate하여 즉시 취소할 수 있다.

TIFF/ZIP는 최종 조립에 필요한 제한된 결과를 보관한다. 128MiB 추정 작업 예산/200페이지/기존 픽셀 한도는 유지한다. 파일 시스템 스트리밍이나 디스크 임시 저장은 구현하지 않는다. 브라우저에서 Blob으로 전달하는 파일은 전체 결과 버퍼가 필요하므로 한도를 넘으면 차단한다. 이는 PROJECT.md의 메모리 한도/오류 처리 요구를 위한 제한이며 무제한 문서 지원을 뜻하지 않는다.

PageRenderer.diagnostics는 실제 adapter/cache 개수와 cache byte accounting을 읽는 메서드다. 임의 성공 상태를 만들지 않는다. 20회 문서 열기/캐시/닫기 단위 검사에서 캐시가 예산 안에 유지되고 종료 후 0으로 회수되는지 확인한다. UI가 아직 참조하는 Canvas의 강제 파괴는 하지 않으며 GC/native 메모리와 논리 캐시 accounting을 구분한다. 출력 Blob URL은 전달 후 기존 revoke 타이머로 정리하고 실제 E2E에서 URL/Worker 생성·종료 계수를 추적해 0 복귀를 검사한다.

접근성은 [axe-core](https://github.com/dequelabs/axe-core)의 Playwright 패키지 4.13.0을 devDependency로 추가해 WCAG 2/2.1/2.2 A·AA 해당 태그를 검사한다. 빈 화면/편집/light/dark/모바일 다운로드 상태에서 위반 0을 확인하며 규칙을 제외하지 않는다. light의 accent/tint 및 muted/background 대비 문제는 색상 토큰을 #076f64/#596879로 바꿔 해결했다. 다운로드 열기 시 첫 select로 포커스, 닫기/Escape 시 trigger로 복귀, 출력 중 Escape는 취소로 처리한다. 자동 검사 및 실제 키보드 흐름이지 모든 스크린리더 조합의 접근성 인증은 아니다.

재현 fixture는 2000×2000(400만 픽셀) PNG, 120페이지 PDF/TIFF다. 실제 전체 다운로드를 독립 라이브러리로 재개방해 120페이지를 확인하고, PDF/TIFF 탐색은 주변 최대 7개 thumbnail만 제공하는지 검사한다. 8회 큰 PNG 열기/닫기 후 강제 GC를 거친 CDP JS heap 차이를 32MiB 이하 관문으로 두고 baseline/관찰 peak/final 값과 출력 크기/시간을 JSON으로 기록한다. 이 heap은 native Canvas/decoder/GPU 및 Worker 전체 메모리를 포함하지 않으며 순간 peak 전체를 측정한 값도 아니다. 단일 Windows 환경의 표본이며 일반 성능 보장을 만들지 않는다. 400만 픽셀 출력 중 heartbeat가 진행되고 UI event loop의 관찰 간격이 1초 이하인지를 검사한다.

CI는 같은 E2E에 성능 표본 생성을 켜고 새 test-results/performance 경로에서 생성한 보고서만 artifact로 7일 보관하도록 구성한다. 저장소의 과거 보고서를 새 CI 측정 결과로 업로드하지 않는다. 원격 실행/업로드는 아직 하지 않았다. 최신 로컬 숫자와 검증 결과는 PROGRESS.md 및 docs/performance JSON을 기준으로 한다. Firefox/Safari/실제 터치/스크린리더/전체 native heap·다양한 대용량 코퍼스/스트리밍은 남은 확장 검증 범위다. Phase 7 실제 배포 검증을 완료 처리하지 않는다.

## 016. Phase 7 릴리스와 실제 Pages 검증 (2026-10-14)

사용자 화면에서 개발 Phase 번호를 제거하고 브라우저 로컬 처리/실제 기능을 안내한다. package version을 0.3.0으로 올리고 Vite define으로 footer 버전이 같은 값에서 나오게 한다. index.html의 초기 구축 단계 description도 실제 입력/마스킹/출력 기능으로 수정한다. 새로운 기능을 가짜로 추가하지 않는다.

README를 사용 흐름/입출력/실행/기술 선택/좌표/영구 마스킹/제약/검사/배포로 정리했다. ARCHITECTURE.md에 responsibility table/Mermaid/행렬/출력 pipeline을 정리하고, 실제 문제·해결·검증 사례는 변경 이력 DECISIONS와 PROGRESS에서 관리한다. release 화면 5개는 생성 fixture의 실제 Playwright gesture/다운로드 상태를 캡처하고 시각 확인한다. 보안/대용량/접근성의 테스트 범위를 축소하거나 절대적 보장을 주장하지 않는다.

prebuild는 설치 패키지의 PDF.js 리소스 복사 후 build-info.json을 생성한다. version, revision, dirty, basePath, builtAt만 포함하고 원본 파일/사용자 데이터/인증 정보를 넣지 않는다. CI는 GITHUB_SHA, 로컬은 HEAD와 git status dirty를 기록한다. 로컬 미커밋 빌드가 HEAD 코드와 같다고 오인하지 않게 dirty를 표시한다. 생성 파일은 Git에서 제외하고 dist에는 포함한다.

기존 production E2E에 release.spec.ts 3개를 추가한다. 별도 playwright.deployment.config.ts는 webServer를 띄우지 않고 DEPLOYMENT_URL의 실제 HTTPS 사이트를 검증한다. EXPECTED_REVISION을 제공하면 build-info의 전체 SHA/dirty=false를 요구한다. 이미지 복합 회전/반전/색상+마스킹 픽셀, PDF 초기 회전+사용자 변환의 다중 이미지 PDF 구조/픽셀, 다중 TIFF 실제 출력·재개방, 외부 HTTP POST 부재 및 모바일을 검사한다. 예제 파일은 테스트 머신에서 로컬 file input으로 제공하며 서버에 업로드하지 않는다. 메타데이터/HTTP 200/CI 성공만으로 실제 앱 검증을 대신하지 않는다.

시작 시 공개 Pages는 HTTP 200의 기존 Phase 3 번들을 제공했다. Pages API의 build_type=legacy와 source=main:/를 확인했다. 이 설정은 기본 pages build and deployment와 앱 workflow를 함께 실행하므로 [GitHub 공식 workflow 안내](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)에 따라 Pages 게시 소스를 workflow로 전환한다. configure-pages@v5를 앱 workflow에 추가하고 기존 모든 install/type/lint/format/unit/build/Chromium E2E 성공 조건을 유지한다. 실제 설정 변경·원격 실행·최종 사이트 SHA와 파일 검사 결과는 PROGRESS.md에 증거로 기록한다.

Phase 7의 실제 배포 목표를 위해 로컬 Phase 4–6 커밋을 보존하고 검증된 릴리스 커밋과 함께 normal push한다. 원격 변경을 확인하며 force push/reset으로 기존 작업을 지우지 않는다. Git 저장 인증은 이 저장소 Pages API에만 사용하고 로그/파일에 기록하지 않는다. 공개 artifact와 credential을 섞지 않는다. 마지막 원격 실패가 있으면 실패 원인을 고친 뒤 다시 검사하며 미검증 사이트를 완료로 표시하지 않는다.

Phase 7 결과: Pages API 첫 PATCH 요청은 404였고 공식 PUT으로 수정해 workflow 게시 소스를 확인했다. 기능 릴리스 6c2ac4b의 원격 실행 38524880117 build/deploy가 성공했다. 공개 Pages의 정확한 SHA/dirty=false와 Chromium·Edge 각각 3개 실제 파일 다운로드·재개방 검사를 통과했다. 새 CI 성능 artifact를 실제로 내려받아 phase-7-linux-ci.json에 보관했다. 단순 HTTP 200이나 배포 성공 표시로 완료 처리하지 않았다.

## 017. 일반 사용을 위한 문서 정리 (2026-10-14)

사용자 요청에 따라 프로젝트 목적과 Phase 7을 일반 사용 및 문서화·배포 기준으로 정리했다. 전용 소개 문서와 README 링크를 제거하고, 사용 방법·기능 명세·아키텍처·실제 검증 기록·스크린샷은 유지한다. 앱 코드와 문서 처리 기능은 변경하지 않는다.

## 018. 작업 중심 레이아웃과 비교 미리보기 (2026-12-14)

사용자 첨부 지시서를 UI_REDESIGN.md로 보관하고 `re-design` 브랜치에서 작업한다. PROJECT.md의 기능·좌표·보안 정책과 기존 Adapter/Geometry/Export 구조는 유지한다. 신규 패키지와 원격 전송은 추가하지 않는다. Pages workflow는 main 배포 정책을 유지하며 이번 작업에서 push/운영 배포는 하지 않는다.

기존 CSS를 평면 패널·블루 강조·4px 기본 모서리·32px 컨트롤의 토큰으로 정리한다. Light/Dark는 동일 DOM과 테마 변수로 표현하고 기존 메모리 내 테마 전환 정책을 유지한다. 권장 Dark 강조색 #3B82F6 대신 작은 글자 대비를 고려한 #80B4FF를 사용한다. 세로 도구, 파일/페이지 탐색, Viewer, Inspector 세 탭, 하단 페이지/배율로 재배치한다. 기존 EditToolbar의 상태·단축키·색상 슬라이더 commit을 재사용하고 React portal로 각 위치에 제공한다. 패널을 접어도 DOM을 유지해 작업 입력과 캐시를 불필요하게 초기화하지 않는다. 모바일에서는 기존 기능에 접근 가능한 세로 배치를 유지한다.

표시 모드와 분할 위치는 workspaceStore의 UI 상태다. 문서 편집 상태·Undo/Redo·출력 snapshot에 넣지 않는다. 같은 Stage에 이미지 하나를 표시하고 동일 affine 변환의 마스킹 그룹을 화면 기준 clip으로 제한한다. 슬라이더 이동은 기존 이미지/색상 Canvas를 재사용하며 디코딩·인코딩·고해상도 결과 Canvas를 생성하지 않는다. 0–100% 분할과 포인터 capture, 방향키/Shift/Home/End를 제공하고 이벤트 전파를 막아 화면 이동과 분리한다. 결과/비교 모드는 캔버스·속성의 마스킹 수정과 Delete를 막고 확대·이동을 허용한다. 이미지 보정과 Undo/Redo는 기존 제어를 통해 사용할 수 있으며 양쪽 표시가 동시에 갱신된다.

결과/비교는 숨김과 무관하게 모든 저장된 마스킹을 표시하고 선택 핸들은 표시하지 않는다. 색상 처리 뒤 흰 배경과 불투명 마스킹을 표시한다. 출력의 바깥 방향 반올림·1 출력 픽셀 여백을 rasterMaskBounds로 추출해 미리보기와 공유한다. Export의 기존 계산과 같은 수식이며 출력 보안 검사·순서·데이터는 바꾸지 않는다. 미리보기 PDF 기준은 150 DPI이며 300 DPI·JPEG 인코딩 결과와 모든 경계 픽셀이 같다는 보장은 하지 않는다. 실제 다운로드는 항상 기존 ExportPipeline의 새 픽셀 합성/재디코딩 검증을 거친다. 화면 캡처로 파일을 생성하지 않는다.

기존 UI 테스트의 회전/색상/마스킹 동작에는 Inspector 탭 선택을 명시한다. 좌표 계산용 테스트는 숨겨진 보정 버튼 대신 Stage의 읽기 전용 flip 상태를 확인한다. 기대 픽셀·좌표·출력 구조·리소스 회수 기준은 완화하지 않는다. 슬라이더/패널/테마/실제 파일 다운로드와 미지원 환경은 PROGRESS의 검증 결과로 구분한다.

## 019. 마스킹 목록 우선 배치와 직접 삭제 (2026-12-15)

UI_REDESIGN의 Inspector 작업 순서에 맞추어 영역 목록을 속성·색상보다 먼저 배치한다. 목록 행에 Lucide 삭제 버튼·접근성 이름·복원 가능 안내를 제공해 선택 후 속성 패널을 찾아 내려가는 조작을 줄인다. 기존 선택 영역 삭제도 유지하며 한 removeMask 처리로 통합한다. 선택하지 않은 영역을 지울 때 현재 선택을 임의로 해제하지 않는다. 저장 데이터 구조나 Mask Engine을 바꾸지 않고 기존 editStore.update의 페이지별 이력을 사용한다. 비교/결과 모드의 기존 disabled fieldset 안에 있으므로 행 삭제도 차단된다. 숨김은 기존 페이지 전체 미리보기 정책이며 개별 영역 숨김 상태를 새로 만들거나 출력 대상을 바꾸지 않는다.

## 020. Redesign Phase 2 공통 디자인 토큰 (2026-12-15)

사용자 지정 단계 순서를 따라 이번 범위는 디자인 시스템으로 한정한다. 기존 CSS 변수에 간격·Typography·제어 높이·아이콘 크기/선 굵기·포커스·비활성·팝업 모서리/그림자를 통합하고 컴포넌트의 반복 값을 이 토큰으로 치환한다. 패널 배치나 문서 처리 상태 구조를 교체하지 않는다. 본문과 입력 13px, 보조 11–12px, 기본 32px/주요 36px 제어를 사용하고 좁은 상태줄은 별도 compact 높이를 유지한다.

Light 주요 버튼은 블루/흰색, Dark는 밝은 블루/차콜 전경색을 함께 사용한다. Dark에서 밝은 강조색을 흰색 글자와 조합하지 않도록 --on-primary를 분리한다. 강조색 hover도 같은 테마 토큰에서 결정한다. 입력 경계는 패널 구분선보다 강한 별도 색상으로 조정하고 실제 대비를 브라우저에서 검사한다. color-scheme은 native 제어에만 테마를 제공하며 문서 Canvas·마스킹 색상 데이터에 적용하지 않는다.

색상뿐 아니라 선택 테두리·키보드 포커스·disabled 속성과 커서를 유지한다. 문서의 원본 좌표와 출력은 기존 엔진으로 처리하며 스타일 변경을 이유로 수치 데이터를 반올림하지 않는다. UI 삭제 불변성 검사는 생성된 값의 문자열을 정수로 가정하는 대신 삭제 전후 원래 값을 정확히 비교한다. Firefox 탐색 중단과 미해결 결과는 PROGRESS에 따로 남기며 지원 완료나 Phase 2 성공 결과로 포함하지 않는다.

## 021. Redesign Phase 3 반응형 작업 영역 (2026-12-18)

기존 6개 영역과 Viewer의 ResizeObserver를 유지하고 CSS Grid의 패널 너비를 변수로 통합한다. Header는 데스크톱에서 제품명·파일명을 한 줄로 배치하고 긴 파일명은 생략 표시와 title로 제공한다. Explorer 216px/좁은 데스크톱 200px, Inspector 296px/280px를 유지한다. 패널 두 개를 좁혀 입력 폼을 압축하는 대신 701–1100px에서는 Inspector를, 701–900px에서는 Explorer도 기본으로 접어 Viewer 공간을 확보한다. 700px 이하는 기존 세로 배치와 두 패널 기본 표시를 유지한다.

matchMedia 구독을 useSyncExternalStore로 관리한다. 패널별 null 상태는 화면 크기에 따른 기본값, boolean은 사용자의 명시적 선택이다. 수동 선택은 같은 앱 세션의 리사이즈 동안 우선하며 새로고침 시 초기화한다. 이 상태는 문서 데이터·Undo/Redo·출력에 저장하지 않는다. 패널은 언마운트하지 않고 hidden으로 접어 기존 Inspector/툴바 portal과 편집 상태를 유지한다. 토글을 도구 레일 상단에 모으고 aria-controls로 대상 패널을 연결한다. 모바일 레일은 sticky와 자체 스크롤을 사용한다.

패널 내부 overflow와 데스크톱 viewport 높이 제한을 유지한다. 좌표 변환·마스킹·색상·출력 코드는 변경하지 않는다. 기존 900px 이동 회귀 테스트는 자동 접기로 이미지가 뷰어보다 작아지는 상황을 피하기 위해 두 패널을 명시적으로 연 뒤 기존 이동량·좌표 기대값을 그대로 검사한다. 신규 layout E2E는 주요 해상도·자동/수동 접기·Viewer 공간 회수·페이지 overflow를 검증한다.

## 022. Redesign Phase 4 편집 UI 연결과 모달 출력 (2026-12-21)

기존 Explorer, MaskPanel, Inspector 탭, 상태줄 페이지/배율 제어와 엔진 연결을 유지한다. 파일 목록은 형식별 Lucide 아이콘과 파일명/메타데이터를 정렬하고, 지연 생성되는 썸네일에 기존 편집 표시 외에 실제 마스킹 개수를 표시한다. 마스킹 목록/속성/색상 순서는 유지하며 선택이 없을 때 좌표를 편집하는 방법을 안내한다. 회전·반전·색상·복원을 작은 기능 그룹으로 나누고 밝기/대비의 기존 한 동작 단위 history 정책을 유지한다. 확대/축소 버튼은 기존 MIN_ZOOM/MAX_ZOOM에 도달하면 disabled로 표시한다. 업로드 화면은 파일 선택·지원 형식·로컬 처리·용량 제한을 중심으로 간결하게 정리한다.

출력 UI는 헤더에 붙은 section 팝업에서 native dialog.showModal 기반의 모달로 변경한다. 기존 ExportPanel의 옵션·페이지 순서·파일명 규칙·snapshot·진행·검증·취소·다운로드/URL 해제 경로를 그대로 사용한다. 새 UI 라이브러리나 출력 형식을 도입하지 않는다. 헤더/하단 동작 영역은 고정하고 옵션/제약/진행 영역만 내부 스크롤하도록 구성한다. 모달은 앱 DOM 안에 두어 Light/Dark 토큰을 상속하고 브라우저 top layer를 사용한다.

열 때 출력 형식에 포커스를 주고 Tab/Shift+Tab 경계에서 순환시키며 닫으면 다운로드 버튼에 복원한다. Escape는 작업 중이면 기존 AbortController를 취소하고 완료 안내를 유지하며, 작업 중이 아니면 닫는다. backdrop 클릭으로 암묵적인 취소/닫기를 추가하지 않는다. 모달 키 이벤트 전파를 막고 기존 전역 Undo/Redo/Delete/Escape 핸들러도 열린 dialog를 확인하여 배경 편집을 방지한다. 처리 버튼이 교체되어 잠시 포커스를 잃더라도 전역 문서 단축키가 실행되지 않는다. Geometry/Mask Engine 및 원본 좌표 데이터에는 변경이 없다.

회귀 테스트의 내보내기 대상 역할은 region에서 dialog로 갱신하고 기존 픽셀·구조·재개방 기준은 유지한다. 신규 E2E는 페이지/파일 전환, 보정 Undo/Redo, 원본 마스킹 좌표, 모달 양방향 포커스, 배경 단축키 격리, 출력 중 Escape 취소와 선택 유지, 작은 모바일 높이의 하단 동작 접근을 검사한다. Safari/Firefox/모바일 실기기에서 native dialog를 새로 검증했다고 주장하지 않는다.

## 023. Redesign Phase 5 비교 렌더링과 포인터 수명 (2026-12-22)

기존 Edit/Result/Split 모드, workspaceStore의 split=50 기본값과 0–100% 범위, 단일 Stage/Layer·미리보기 Canvas·페이지 캐시를 유지한다. 이미지와 마스킹 두 Group에 중복되던 변환 속성은 하나의 pageTransform 객체로 계산해 공유한다. 클리핑은 변환하지 않은 화면 좌표에서 수행하고, 원본 좌표·회전/반전 계산과 Export Pipeline은 변경하지 않는다. 비교 상태는 문서나 Undo/Redo에 추가하지 않는다.

모드 전환은 완료된 편집과 뷰포트를 유지하면서 미완료 마스킹/이동 드래그만 취소한다. 안정적인 cancel 콜백과 workspaceStore 구독으로 전환 순간에 임시 영역과 포인터 캡처를 해제해, Edit→Split→Edit 후 이전 드래그가 저장되는 문제를 방지한다. 이미 적용된 pan은 유지하되 전환 뒤 추가 포인터 이동이 이전 드래그를 계속하지 않도록 한다. 마스킹 Gesture의 DOM target은 일시적인 캡처 해제용이며 편집 데이터나 history에 넣지 않는다.

SplitHandle은 주 포인터의 기본 버튼으로만 드래그를 시작한다. 다른 pointerId의 up/cancel/lostcapture는 활성 드래그를 끝내지 않는다. 캡처가 있는 경우에만 해제하고 Esc는 드래그 시작 분할 위치로 복원한다. 기존 방향키/Shift/Home/End를 유지하며, 분할 50% 복원 버튼은 UI 상태만 바꾼다. 비교 안내와 복원 제어는 절대 위치 overlay로 두어 모드 전환 때문에 Stage 크기/fit/zoom이 달라지지 않게 한다.

비교 화면에는 보정 유지·마스킹만 비교한다는 설명과 PDF 150 DPI 기준을 표시한다. 0%/100%에서는 실제로 표시되지 않는 쪽 라벨을 생략하고 핸들은 뷰포트 안에 유지한다. Result/비교 Inspector는 모든 저장된 마스킹을 표시한다는 안내를 사용하고 편집 전용 숨김 토글/숨김 안내는 표시하지 않는다. 편집으로 돌아오면 기존 숨김 설정이 그대로 복원된다. 같은 불투명 마스킹 데이터와 기존 rasterMaskBounds를 쓰며 300 DPI/JPEG 파일의 모든 경계 픽셀과 같다고 주장하지 않는다.

추가 검증은 모드 전환 도중 미완료 편집과 pan, 우클릭/다중 포인터, Esc 취소, 분할 반복의 리소스 재사용과 Stage 크기 불변성을 검사한다. 생성 Canvas/Worker/Image 횟수는 브라우저 테스트에서 측정하며 native Canvas/GPU 메모리 전체의 상한이나 모든 입력 디코딩을 직접 추적한 수치로 해석하지 않는다. 기존 출력 픽셀/구조·재개방·메모리 회귀는 그대로 유지한다.

## 024. Redesign Phase 6 접근성·포커스·복구 동선 (2026-12-23)

기존 디자인 토큰/상태/Document Adapter/Geometry/Export 구조를 유지한다. 세로 도구에 기존 이미지 보정과 문서 정보 탭을 여는 명시적인 바로가기를 추가한다. WorkspacePanelsContext는 로컬 패널 열기 콜백만 제공하며 기존 Portal도 같은 React context를 사용한다. 사용자가 바로가기를 누를 때만 Inspector를 펼친다. 도구 선택만으로 자동 펼치거나 모바일 페이지를 강제로 스크롤하지 않는다. 패널 기본값·수동 접기 정책과 문서/편집 store 구조는 유지한다.

페이지 이동 폼은 파일 ID로 유지하고 페이지 변경마다 재생성하지 않는다. 기존 documentStore의 페이지 변경을 구독하여 외부 썸네일 이동 시 임시 입력/오류만 초기화한다. 이전/다음은 경계에서 disabled로 유지해 폭 변화를 줄이고 경계 도착 시 번호 입력에 포커스를 둔다. 잘못된 입력은 현재 페이지를 바꾸지 않고 aria-invalid/aria-describedby/role=alert로 안내한다. 오류는 상태줄 위의 말풍선으로 띄워 footer 높이와 Viewer 크기를 유지한다. Esc는 입력을 현재 페이지 번호로 되돌리고 오류를 해제한다.

헤더와 Inspector의 전체 마스킹 삭제는 features/masking/maskActions의 같은 확인 경로를 사용한다. 기존 native confirm 문구와 update/selectMask 처리를 재사용하며 취소는 마스킹·선택·history를 변경하지 않고 확인은 한 번의 Undo 가능한 삭제가 된다. 행별 삭제의 기존 직접 처리와 비교/결과 모드 disabled 정책은 유지한다. 전체 삭제 확인을 추가한 실제 브라우저 검사에는 명시적인 수락을 사용하며 픽셀/좌표 검증은 완화하지 않는다.

색상 처리 실패 시 기존 보정 탭을 여는 복구 동선을 제공하고 페이지 렌더링 실패에는 페이지 전환/문서 재열기 안내를 제공한다. 새 retry 엔진이나 가짜 진행률을 추가하지 않는다. 기존 aria-busy와 실제 작업 상태에만 처리 안내를 표시한다. 업로드 오류 안내를 닫으면 활성 Stage, 빈 화면이면 focus 가능한 main으로 복귀한다. 비교/테마/파일 닫기/페이지 버튼의 title과 접근성 이름을 보완한다. native dialog와 기존 전역 단축키/입력 충돌 방지 정책은 유지한다.

## 025. 썸네일 선택 시 패널 스크롤 앵커 유지 (2026-12-24)

선택 페이지의 고해상도 preview가 로딩될 때 썸네일 전체를 조건부로 제거하면 패널 scrollHeight가 줄어 scrollTop이 강제로 초기화된다. 파일 ID로 구분한 PageThumbnails는 해당 파일의 첫 preview가 준비된 뒤에는 목록을 유지한다. 개별 썸네일도 같은 key와 Canvas를 유지하고, 새로 들어온 썸네일 요청은 활성 preview가 준비된 뒤 시작한다. 기존 7페이지 범위·160px 썸네일·1800px 활성 preview·캐시/큐/취소/정리 정책은 유지하며 원본 파일 전체를 동시에 디코딩하지 않는다.

썸네일 선택 직전 화면상 top을 기록하고 useLayoutEffect에서 선택 요소의 변경분만 문서 패널 scrollTop에 보정한다. 주변 페이지 범위가 바뀌어도 클릭한 항목이 같은 화면 높이에 남는다. 번호/이전/다음 같은 외부 이동에서는 선택 항목이 보이지 않을 때만 해당 패널 안에서 최소한으로 스크롤한다. document/body의 scrollIntoView는 사용하지 않고 브라우저의 자동 scroll anchoring과 중복 보정되지 않도록 documents에 overflow-anchor:none을 적용한다.

페이지 전환 중 zoom portal이 비어 상태줄 높이가 일시적으로 줄어드는 경우에도 패널 최대 scrollTop이 바뀐다. 활성 문서가 있으면 zoom slot에 기존 제어 높이만 예약해 이 변화로 인한 하단 스크롤 clamping을 막는다. 새로운 조작 버튼이나 가짜 처리 상태를 표시하지 않으며 빈 화면 레이아웃은 그대로 유지한다. 변경은 UI 배치와 스크롤에 한정하고 원본 좌표·편집·Undo/Redo·출력 엔진을 수정하지 않는다.

## 026. Redesign 최종 검증 근거와 배포 검증 분리 (2026-12-24)

Phase 7은 기존 전체 회귀를 두 브라우저에서 실행하고 출력 픽셀/객체·좌표·접근성·메모리 관문을 유지한다. 별도 중복 integration 실행기를 만들지 않고 기존 단위/조정 검사와 실제 파일 흐름의 E2E를 근거로 연결한다. 캡처 경로는 REDESIGN_SCREENSHOT_DIR로 선택하며 최종 화면과 성능 표본은 redesign-final에 보관해 과거 단계 기록을 덮어쓰지 않는다.

서브경로 /MaskingViewer/와 루트 /는 각각 실제 빌드 및 release 검사를 거치고 build-info를 따로 보관한다. dirty 빌드의 revision은 기준 HEAD이며 미커밋 소스의 식별자로 사용하지 않는다. 로컬 경로 호환성을 GitHub CI 또는 공개 배포 성공으로 대체하지 않는다. 실제 push/병합/배포는 사용자 별도 요청 범위에서 진행하고 배포 후 정확한 revision으로 공개 사이트를 검사한다. JS heap 표본과 native Canvas/GPU/전체 프로세스 메모리도 구분해 기록한다.
