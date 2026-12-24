import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { FileStack, FileImage, FileText, X, Plus } from 'lucide-react';
import { useDocumentStore } from '../../stores/documentStore';
import { closeDocument } from '../../features/file-upload/documentActions';
import { useRenderedPage } from '../../hooks/useRenderedPage';
import type { DocumentModel } from '../../core/document/DocumentModel';
import {
  DEFAULT_EDIT,
  isEdited,
  pageKey,
  useEditStore,
} from '../../stores/editStore';
import { editGeometry } from '../../core/geometry/coordinateTransform';
import { transformPixels } from '../../core/image/colorTransform';

function Thumbnail({
  document,
  index,
  canRender,
  onSelect,
}: {
  document: DocumentModel;
  index: number;
  canRender: boolean;
  onSelect: (index: number, button: HTMLButtonElement) => void;
}) {
  // New thumbnails wait for the active preview; existing ones stay mounted.
  const [requested, setRequested] = useState(canRender);
  if (canRender && !requested) setRequested(true);
  const { page, error } = useRenderedPage(
    requested ? document.id : undefined,
    index,
    160,
  );
  const edit = useEditStore(
    (state) => state.pages[pageKey(document.id, index)] ?? DEFAULT_EDIT,
  );
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (page && canvas) {
      const geometry = editGeometry(page.canvas, edit);
      canvas.width = geometry.width;
      canvas.height = geometry.height;
      const context = canvas.getContext('2d');
      if (context) {
        context.setTransform(...geometry.matrix);
        context.drawImage(page.canvas, 0, 0);
        context.resetTransform();
        const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
        transformPixels(pixels.data, edit);
        context.putImageData(pixels, 0, 0);
        const sx = page.canvas.width / page.metadata.width,
          sy = page.canvas.height / page.metadata.height;
        context.setTransform(...geometry.matrix);
        for (const mask of edit.masks) {
          context.fillStyle = mask.fill;
          context.fillRect(
            mask.x * sx,
            mask.y * sy,
            mask.width * sx,
            mask.height * sy,
          );
        }
        context.resetTransform();
      }
    }
  }, [page, edit]);
  return (
    <button
      className={`thumbnail ${document.currentPage === index ? 'selected' : ''}`}
      onClick={(event) => onSelect(index, event.currentTarget)}
      aria-label={`${index + 1}페이지 선택`}
      aria-current={document.currentPage === index ? 'page' : undefined}
    >
      <div className="thumbnail-image">
        {page ? (
          <canvas ref={ref} />
        ) : (
          <span>{error ? '미리보기 오류' : '로딩…'}</span>
        )}
      </div>
      <span>
        {index + 1}페이지{' '}
        {isEdited(edit) && <small className="edited-badge">편집됨</small>}
        {edit.masks.length > 0 && (
          <small className="edited-badge">
            {' '}
            · 마스킹 {edit.masks.length}개
          </small>
        )}
      </span>
    </button>
  );
}
function PageThumbnails({
  document,
  start,
  previewReady,
}: {
  document: DocumentModel;
  start: number;
  previewReady: boolean;
}) {
  const [ready, setReady] = useState(previewReady);
  if (previewReady && !ready) setReady(true);
  const list = useRef<HTMLDivElement>(null);
  const anchor = useRef<{ index: number; top: number } | null>(null);
  useLayoutEffect(() => {
    if (!ready) return;
    const selected = list.current?.querySelector<HTMLElement>(
      '[aria-current="page"]',
    );
    const panel = list.current?.closest<HTMLElement>('.documents');
    const previous = anchor.current;
    anchor.current = null;
    if (!selected || !panel) return;
    const rect = selected.getBoundingClientRect();
    if (previous?.index === document.currentPage) {
      // Compensate for thumbnails entering/leaving the seven-page window.
      panel.scrollTop += rect.top - previous.top;
    } else {
      // Page-number/next/previous navigation only scrolls this panel as needed.
      const bounds = panel.getBoundingClientRect();
      if (rect.top < bounds.top) panel.scrollTop += rect.top - bounds.top;
      else if (rect.bottom > bounds.bottom)
        panel.scrollTop += rect.bottom - bounds.bottom;
    }
  }, [document.currentPage, start, ready]);
  return (
    <div className="thumbnail-list" ref={list}>
      {ready &&
        Array.from({ length: Math.min(7, document.pageCount) }, (_, i) => (
          <Thumbnail
            key={`${document.id}:${start + i}`}
            document={document}
            index={start + i}
            canRender={previewReady}
            onSelect={(index, button) => {
              anchor.current = {
                index,
                top: button.getBoundingClientRect().top,
              };
              useDocumentStore.getState().setPage(document.id, index);
            }}
          />
        ))}
    </div>
  );
}
export function DocumentPanel({ onOpen }: { onOpen?: () => void }) {
  const documents = useDocumentStore((state) => state.documents);
  const activeId = useDocumentStore((state) => state.activeId);
  const active = documents.find((doc) => doc.id === activeId);
  const { page: activePreview } = useRenderedPage(
    active?.id,
    active?.currentPage ?? 0,
    1800,
  );
  const start = active
    ? Math.max(0, Math.min(active.currentPage - 3, active.pageCount - 7))
    : 0;
  return (
    <>
      <div className="panel-title">
        <h2>문서</h2>
        <span className="count">{documents.length}</span>
        {onOpen && (
          <button
            className="icon-button"
            aria-label="파일 추가"
            title="파일 추가"
            onClick={onOpen}
          >
            <Plus size={15} />
          </button>
        )}
      </div>
      {!documents.length && (
        <div className="document-empty">
          <FileStack size={30} />
          <h3>아직 문서가 없습니다</h3>
          <p>파일을 선택하거나 작업 공간에 놓으세요.</p>
        </div>
      )}
      <ul className="file-list" aria-label="열린 파일 목록">
        {documents.map((doc) => (
          <li key={doc.id}>
            <button
              className={`file-select ${activeId === doc.id ? 'selected' : ''}`}
              onClick={() => useDocumentStore.getState().select(doc.id)}
              aria-pressed={activeId === doc.id}
              title={doc.name}
            >
              {doc.format === 'pdf' ? (
                <FileText size={16} aria-hidden="true" />
              ) : (
                <FileImage size={16} aria-hidden="true" />
              )}
              <span className="file-details">
                <strong>{doc.name}</strong>
                <small>
                  {doc.format.toUpperCase()} · {doc.pageCount}페이지 ·{' '}
                  {(doc.size / 1024).toFixed(1)} KB
                </small>
              </span>
            </button>
            <button
              className="icon-button"
              onClick={() => void closeDocument(doc.id)}
              aria-label={`${doc.name} 닫기`}
              title={`${doc.name} 닫기`}
            >
              <X size={14} />
            </button>
          </li>
        ))}
      </ul>
      {active && (
        <>
          <div className="panel-title thumbnail-title">
            <h2>페이지</h2>
            <span className="subtle-label">
              {start + 1}–{Math.min(start + 7, active.pageCount)} /{' '}
              {active.pageCount}
            </span>
          </div>
          <PageThumbnails
            key={active.id}
            document={active}
            start={start}
            previewReady={Boolean(activePreview)}
          />
          <p className="muted small-note">
            현재 페이지 주변의 썸네일만 불러옵니다.
          </p>
        </>
      )}
    </>
  );
}
