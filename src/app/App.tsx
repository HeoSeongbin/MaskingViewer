import { lazy, Suspense, useRef, useState } from 'react';
import {
  Sun,
  Moon,
  ScanLine,
  FileUp,
  ShieldCheck,
  Undo2,
  Redo2,
  Columns2,
  Trash2,
} from 'lucide-react';
import { useWorkspaceStore } from '../stores/workspaceStore';
import { useDocumentStore } from '../stores/documentStore';
import { DEFAULT_EDIT, pageKey, useEditStore } from '../stores/editStore';
import { DEFAULT_VIEW } from '../core/geometry/coordinateTransform';
import { WorkspaceLayout } from '../components/layout/WorkspaceLayout';
import { DocumentPanel } from '../components/sidebar/DocumentPanel';
import { PropertiesPanel } from '../components/sidebar/PropertiesPanel';
import { PageNavigation } from '../components/toolbar/PageNavigation';
import { ExportPanel } from '../components/dialogs/ExportPanel';
import { clearPageMasks } from '../features/masking/maskActions';
import {
  uploadFiles,
  cancelUpload,
} from '../features/file-upload/documentActions';

const DocumentViewer = lazy(() =>
  import('../components/viewer/DocumentViewer').then((module) => ({
    default: module.DocumentViewer,
  })),
);

export function App() {
  const theme = useWorkspaceStore((state) => state.theme);
  const toggleTheme = useWorkspaceStore((state) => state.toggleTheme);
  const documents = useDocumentStore((state) => state.documents);
  const activeId = useDocumentStore((state) => state.activeId);
  const loading = useDocumentStore((state) => state.loading);
  const errors = useDocumentStore((state) => state.errors);
  const active = documents.find((doc) => doc.id === activeId);
  const currentKey = active ? pageKey(active.id, active.currentPage) : '';
  const edit = useEditStore((state) => state.pages[currentKey] ?? DEFAULT_EDIT);
  const view = useEditStore((state) => state.views[currentKey] ?? DEFAULT_VIEW);
  const displayZoom = useEditStore((state) => state.displayZoom[currentKey]);
  const history = useEditStore((state) => state.history[currentKey]);
  const mode = useWorkspaceStore((state) => state.mode);
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const openFiles = () => input.current?.click();
  return (
    <div
      data-theme={theme}
      className={`app-root ${dragging ? 'dragging' : ''}`}
      onDragOver={(event) => {
        if (event.dataTransfer.types.includes('Files')) {
          event.preventDefault();
          setDragging(true);
        }
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null))
          setDragging(false);
      }}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        void uploadFiles(Array.from(event.dataTransfer.files));
      }}
    >
      <a className="skip-link" href="#main-content">
        문서 작업 영역으로 이동
      </a>
      <input
        className="sr-only"
        type="file"
        ref={input}
        multiple
        accept=".png,.jpg,.jpeg,.bmp,.gif,.webp,.pdf,.tif,.tiff"
        aria-label="문서 파일 선택"
        onChange={(event) => {
          const files = Array.from(event.target.files ?? []);
          event.target.value = '';
          void uploadFiles(files);
        }}
      />
      <WorkspaceLayout
        header={
          <header className="header">
            <div className="brand">
              <span className="brand-icon">
                <ScanLine size={23} />
              </span>
              <div className="brand-copy">
                <strong>
                  DocumentMask <span>Studio</span>
                </strong>
                <p className="header-filename" title={active?.name}>
                  {active
                    ? `${active.name} · ${active.format.toUpperCase()}`
                    : '문서 편집 및 영구 마스킹'}
                </p>
              </div>
            </div>
            <div className="header-actions">
              <span className="local-processing">브라우저 로컬 처리</span>
              <button className="text-button" onClick={openFiles}>
                <FileUp size={17} />
                문서 열기
              </button>
              <button
                className="icon-button"
                title="실행 취소 · Ctrl+Z"
                aria-label="실행 취소"
                disabled={!history?.past.length}
                onClick={() => useEditStore.getState().undo(currentKey)}
              >
                <Undo2 size={18} />
              </button>
              <button
                className="icon-button"
                title="다시 실행 · Ctrl+Shift+Z"
                aria-label="다시 실행"
                disabled={!history?.future.length}
                onClick={() => useEditStore.getState().redo(currentKey)}
              >
                <Redo2 size={18} />
              </button>
              <button
                className="text-button compare-button"
                title="마스킹 전후 비교 · 이미지 보정은 유지"
                disabled={!active}
                aria-pressed={mode === 'split'}
                onClick={() =>
                  useWorkspaceStore
                    .getState()
                    .setMode(mode === 'split' ? 'edit' : 'split')
                }
              >
                <Columns2 size={17} />
                마스킹 전후 비교
              </button>
              <button
                className="icon-button"
                title="현재 페이지 마스킹 초기화"
                aria-label="현재 페이지 마스킹 초기화"
                disabled={!active || !edit.masks.length || mode !== 'edit'}
                onClick={() => clearPageMasks(currentKey)}
              >
                <Trash2 size={17} />
              </button>
              <button
                className="theme-button"
                title={
                  theme === 'light' ? '다크 모드로 변경' : '라이트 모드로 변경'
                }
                onClick={toggleTheme}
                aria-label={
                  theme === 'light' ? '다크 모드로 변경' : '라이트 모드로 변경'
                }
              >
                {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
                <span>{theme === 'light' ? '다크 모드' : '라이트 모드'}</span>
              </button>
              {active ? (
                <ExportPanel key={active.id} document={active} />
              ) : (
                <button className="primary-button" disabled>
                  다운로드
                </button>
              )}
            </div>
          </header>
        }
        documents={<DocumentPanel onOpen={openFiles} />}
        viewer={
          <>
            <div className="viewer-toolbar">
              <span title={active?.name}>{active?.name ?? '작업 공간'}</span>
              {active ? (
                <div
                  className="view-modes"
                  role="group"
                  aria-label="미리보기 모드"
                >
                  {(
                    [
                      ['edit', '편집'],
                      ['result', '결과 보기'],
                      ['split', '분할 비교'],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      aria-pressed={mode === id}
                      onClick={() => useWorkspaceStore.getState().setMode(id)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              ) : (
                <span className="muted">
                  파일은 외부 서버로 전송되지 않습니다.
                </span>
              )}
            </div>
            {loading && (
              <div className="loading-bar" role="status" aria-live="polite">
                <span>{loading}</span>
                <button className="text-button" onClick={cancelUpload}>
                  불러오기 취소
                </button>
              </div>
            )}
            {errors.length > 0 && (
              <div className="error-banner" role="alert">
                <ul>
                  {errors.map((error, i) => (
                    <li key={`${i}:${error}`}>{error}</li>
                  ))}
                </ul>
                <button
                  className="text-button"
                  onClick={() => {
                    useDocumentStore.getState().clearErrors();
                    const target =
                      window.document.querySelector<HTMLElement>(
                        '.document-stage',
                      ) ?? window.document.getElementById('main-content');
                    target?.focus({ preventScroll: true });
                  }}
                >
                  오류 안내 닫기
                </button>
              </div>
            )}
            {active ? (
              <Suspense fallback={<p role="status">뷰어 준비 중…</p>}>
                <DocumentViewer
                  key={`${active.id}:${active.currentPage}`}
                  document={active}
                />
              </Suspense>
            ) : (
              <div className="viewer-content">
                <div className="welcome">
                  <div className="welcome-icon">
                    <FileUp size={42} strokeWidth={1.3} />
                  </div>
                  <h1>문서 파일 열기</h1>
                  <p>
                    파일을 이곳에 놓거나 아래 버튼으로 선택하세요. 여러 파일을
                    함께 열 수 있습니다.
                  </p>
                  <button
                    className="primary-button upload-button"
                    onClick={openFiles}
                  >
                    파일 선택
                  </button>
                  <p>PNG · JPEG · BMP · GIF · WEBP · PDF · TIFF</p>
                  <p>선택한 파일은 브라우저 안에서만 처리합니다.</p>
                  <div className="notice">
                    <ShieldCheck size={15} />
                    <span>파일당 100MB · 열린 파일 총 200MB</span>
                  </div>
                  <p className="future-note">
                    문서를 열고 편집한 뒤 마스킹이 적용된 새 파일로
                    다운로드하세요.
                  </p>
                </div>
              </div>
            )}
            {dragging && (
              <div className="drop-overlay">파일을 놓아 문서 열기</div>
            )}
          </>
        }
        properties={<PropertiesPanel document={active} />}
        status={
          <footer className="status-bar" aria-label="작업 상태">
            <span>
              <span className="status-dot" />
              {loading
                ? '불러오는 중'
                : active
                  ? '문서 편집 준비됨'
                  : '문서 열기 대기'}
            </span>
            {active && <PageNavigation key={active.id} document={active} />}
            <div
              id="zoom-controls"
              className={active ? 'zoom-slot-active' : undefined}
            />
            <span>
              <span id="page-info" />
              {active?.name ?? '문서 없음'}{' '}
              <span className="status-divider">|</span> 페이지{' '}
              {active
                ? `${active.currentPage + 1} / ${active.pageCount}`
                : '— / —'}{' '}
              <span className="status-divider">|</span>{' '}
              {active
                ? `${displayZoom === undefined ? '—' : Math.round(displayZoom * 100)}%${view.mode === 'fit' ? ' 화면 맞춤' : view.mode === 'width' ? ' 너비 맞춤' : ''} · 회전 ${edit.rotation}°`
                : '화면 미리보기'}
            </span>
            <span className="status-version">
              DocumentMask Studio · v{__APP_VERSION__}
            </span>
          </footer>
        }
      />
    </div>
  );
}
