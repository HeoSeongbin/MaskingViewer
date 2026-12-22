import type { DocumentModel } from '../../core/document/DocumentModel';
import { useRenderedPage } from '../../hooks/useRenderedPage';
import { DEFAULT_EDIT, pageKey, useEditStore } from '../../stores/editStore';
import { editGeometry } from '../../core/geometry/coordinateTransform';
import { MaskPanel } from '../masking/MaskPanel';
import { useWorkspaceStore } from '../../stores/workspaceStore';
export function PropertiesPanel({
  document,
}: {
  document: DocumentModel | undefined;
}) {
  const tab = useWorkspaceStore((state) => state.inspector);
  const mode = useWorkspaceStore((state) => state.mode);
  const { page } = useRenderedPage(
    document?.id,
    document?.currentPage ?? 0,
    1800,
  );
  const edit = useEditStore((state) =>
    document
      ? (state.pages[pageKey(document.id, document.currentPage)] ??
        DEFAULT_EDIT)
      : DEFAULT_EDIT,
  );
  const geometry = page ? editGeometry(page.metadata, edit) : undefined;
  const totalMasks = useEditStore((state) =>
    document
      ? Object.entries(state.pages)
          .filter(([id]) => id.startsWith(`${document.id}:`))
          .reduce((count, [, page]) => count + page.masks.length, 0)
      : 0,
  );
  return (
    <>
      <div className="inspector-tabs" role="tablist" aria-label="속성 보기">
        {(
          [
            ['mask', '마스킹'],
            ['adjustments', '이미지 보정'],
            ['info', '문서 정보'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            id={`tab-${id}`}
            role="tab"
            aria-selected={tab === id}
            aria-controls={`panel-${id}`}
            tabIndex={tab === id ? 0 : -1}
            onKeyDown={(event) => {
              const ids = ['mask', 'adjustments', 'info'] as const;
              const index = ids.indexOf(id);
              const next =
                event.key === 'Home'
                  ? 0
                  : event.key === 'End'
                    ? 2
                    : event.key === 'ArrowRight'
                      ? (index + 1) % 3
                      : event.key === 'ArrowLeft'
                        ? (index + 2) % 3
                        : undefined;
              if (next !== undefined) {
                event.preventDefault();
                const target = ids[next]!;
                useWorkspaceStore.getState().setInspector(target);
                window.document.getElementById(`tab-${target}`)?.focus();
              }
            }}
            onClick={() => useWorkspaceStore.getState().setInspector(id)}
          >
            {label}
          </button>
        ))}
      </div>
      <div
        id="panel-mask"
        role="tabpanel"
        aria-labelledby="tab-mask"
        hidden={tab !== 'mask'}
      >
        {mode !== 'edit' && (
          <p className="document-notice">
            읽기 전용 미리보기입니다. 영역 수정은 편집 모드에서 하세요.
          </p>
        )}
        <fieldset className="mask-fieldset" disabled={mode !== 'edit'}>
          {document && (
            <MaskPanel
              key={pageKey(document.id, document.currentPage)}
              pageId={pageKey(document.id, document.currentPage)}
              bounds={page?.metadata}
              resultPreview={mode !== 'edit'}
            />
          )}
          {!document && (
            <p className="small-note muted">
              문서를 열면 마스킹 영역과 속성이 표시됩니다.
            </p>
          )}
        </fieldset>
      </div>
      <div
        id="panel-adjustments"
        role="tabpanel"
        aria-labelledby="tab-adjustments"
        hidden={tab !== 'adjustments'}
      >
        <div id="adjustment-geometry" />
        <div id="adjustment-color" />
        {!document && (
          <p className="small-note muted">
            문서를 열면 회전·반전·색상을 보정할 수 있습니다.
          </p>
        )}
      </div>
      <div
        id="panel-info"
        role="tabpanel"
        aria-labelledby="tab-info"
        hidden={tab !== 'info'}
      >
        <div className="property-section">
          <h3>선택한 페이지</h3>
          <dl>
            <div>
              <dt>파일 형식</dt>
              <dd>{document?.format.toUpperCase() ?? '—'}</dd>
            </div>
            <div>
              <dt>현재 페이지 마스킹</dt>
              <dd>{edit.masks.length}개</dd>
            </div>
            <div>
              <dt>문서 전체 마스킹</dt>
              <dd>{totalMasks}개</dd>
            </div>
            <div>
              <dt>파일 이름</dt>
              <dd className="filename-value">{document?.name ?? '—'}</dd>
            </div>
            <div>
              <dt>파일 크기</dt>
              <dd>
                {document ? `${(document.size / 1024).toFixed(1)} KB` : '—'}
              </dd>
            </div>
            <div>
              <dt>페이지</dt>
              <dd>
                {document
                  ? `${document.currentPage + 1} / ${document.pageCount}`
                  : '—'}
              </dd>
            </div>
            <div>
              <dt>
                {page?.metadata.unit === 'pt' ? 'PDF 페이지 크기' : '원본 크기'}
              </dt>
              <dd>
                {page
                  ? `${Math.round(page.metadata.width)} × ${Math.round(page.metadata.height)} ${page.metadata.unit}`
                  : '—'}
              </dd>
            </div>
            {page && page.metadata.unit === 'pt' && (
              <div>
                <dt>PDF 초기 회전</dt>
                <dd>{page.metadata.rotation}°</dd>
              </div>
            )}
          </dl>
          {document?.notice && (
            <p className="document-notice">{document.notice}</p>
          )}
        </div>
        <div className="property-section">
          <h3>페이지 편집</h3>
          {document && (
            <dl>
              <div>
                <dt>사용자 회전</dt>
                <dd>{edit.rotation}°</dd>
              </div>
              <div>
                <dt>기하 반전</dt>
                <dd>
                  {edit.flipX ? '좌우 ' : ''}
                  {edit.flipY ? '상하' : ''}
                  {!edit.flipX && !edit.flipY ? '없음' : ''}
                </dd>
              </div>
              <div>
                <dt>변환 후 크기</dt>
                <dd>
                  {geometry
                    ? `${Math.round(geometry.width)} × ${Math.round(geometry.height)} ${page?.metadata.unit}`
                    : '—'}
                </dd>
              </div>
              <div>
                <dt>색상 모드</dt>
                <dd>
                  {edit.tone === 'original'
                    ? '원본'
                    : edit.tone === 'binary'
                      ? '흑백'
                      : 'Grayscale'}
                  {edit.invert ? ' · 반전' : ''}
                </dd>
              </div>
              <div>
                <dt>밝기 / 대비</dt>
                <dd>
                  {edit.brightness} / {edit.contrast}
                </dd>
              </div>
            </dl>
          )}
          <p className="muted">
            Ctrl+휠로 포인터 중심 확대, 손 도구로 드래그, 휠·방향키로
            이동합니다. Ctrl+Z / Ctrl+Shift+Z / Ctrl+Y로 현재 페이지의 편집을
            되돌립니다.
          </p>
          <p className="muted">
            다운로드에서 편집과 마스킹을 새 픽셀로 합성합니다. 현재 편집 상태는
            브라우저 세션 안에서만 유지됩니다.
          </p>
        </div>
        <div className="security-card">
          <h3>파일은 브라우저 안에</h3>
          <p>
            선택한 파일은 외부 서버에 전송하지 않습니다. 문서를 닫으면 처리
            리소스를 해제합니다.
          </p>
        </div>
      </div>
    </>
  );
}
