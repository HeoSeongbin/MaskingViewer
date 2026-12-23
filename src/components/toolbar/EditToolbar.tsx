import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  MousePointer2,
  Hand,
  ScanLine,
  Crosshair,
  ZoomIn,
  ZoomOut,
  Maximize,
  MoveHorizontal,
  SlidersHorizontal,
  FileSearch,
} from 'lucide-react';
import { useRevealInspector } from '../layout/WorkspacePanelsContext';
import { useWorkspaceStore } from '../../stores/workspaceStore';
import { useEditStore, DEFAULT_EDIT } from '../../stores/editStore';
import type { PageEdit } from '../../stores/editStore';
import {
  DEFAULT_VIEW,
  MAX_ZOOM,
  MIN_ZOOM,
} from '../../core/geometry/coordinateTransform';
import type { Viewport } from '../../core/geometry/coordinateTransform';
function ColorSlider({
  pageId,
  field,
  label,
}: {
  pageId: string;
  field: 'brightness' | 'contrast';
  label: string;
}) {
  const edit = useEditStore((state) => state.pages[pageId] ?? DEFAULT_EDIT);
  const before = useRef<PageEdit | null>(null);
  const commit = () => {
    if (before.current) {
      useEditStore.getState().commit(pageId, before.current);
      before.current = null;
    }
  };
  return (
    <label className="color-slider">
      {label} <output>{edit[field]}</output>
      <input
        type="range"
        min="-100"
        max="100"
        value={edit[field]}
        aria-label={label}
        onChange={(event) => {
          before.current ??= edit;
          useEditStore
            .getState()
            .update(pageId, { [field]: Number(event.target.value) }, false);
        }}
        onPointerUp={commit}
        onPointerCancel={commit}
        onBlur={commit}
        onKeyUp={commit}
      />
    </label>
  );
}
export function EditToolbar({
  pageId,
  zoom,
  onZoom,
}: {
  pageId: string;
  zoom: number;
  onZoom: (value: number) => void;
}) {
  const edit = useEditStore((state) => state.pages[pageId] ?? DEFAULT_EDIT);
  const tool = useEditStore((state) => state.tool);
  const mode = useWorkspaceStore((state) => state.mode);
  const revealInspector = useRevealInspector();
  const update = (patch: Partial<PageEdit>) =>
    useEditStore.getState().update(pageId, patch);
  const fit = (mode: Viewport['mode']) =>
    useEditStore.getState().setView(pageId, { ...DEFAULT_VIEW, mode });
  useEffect(() => {
    const handle = (event: KeyboardEvent) => {
      if (document.querySelector('dialog[open]')) return;
      if (
        event.target instanceof HTMLElement &&
        event.target.closest('input,select,textarea,[contenteditable="true"]')
      )
        return;
      if (
        (event.ctrlKey || event.metaKey) &&
        (event.key.toLowerCase() === 'z' || event.key.toLowerCase() === 'y')
      ) {
        event.preventDefault();
        const action =
          event.key.toLowerCase() === 'y' || event.shiftKey ? 'redo' : 'undo';
        useEditStore.getState()[action](pageId);
      }
    };
    window.addEventListener('keydown', handle);
    return () => window.removeEventListener('keydown', handle);
  }, [pageId]);
  return (
    <>
      {createPortal(
        <div
          className="edit-toolbar"
          role="toolbar"
          aria-orientation="vertical"
          aria-label="문서 편집 도구"
        >
          <div className="tool-group" role="group" aria-label="선택 및 마스킹">
            <button
              title="선택 · 영역 이동 및 크기 조절"
              aria-label="선택"
              disabled={mode !== 'edit'}
              aria-pressed={tool === 'select'}
              onClick={() => {
                useEditStore.getState().setTool('select');
                useWorkspaceStore.getState().setInspector('mask');
              }}
            >
              <MousePointer2 size={18} />
            </button>
            <button
              title="사각형 마스킹"
              aria-label="사각형 마스킹"
              disabled={mode !== 'edit'}
              aria-pressed={tool === 'mask'}
              onClick={() => {
                useEditStore.getState().setTool('mask');
                useWorkspaceStore.getState().setInspector('mask');
              }}
            >
              <ScanLine size={18} />
            </button>
            <button
              aria-pressed={tool === 'inspect'}
              onClick={() => useEditStore.getState().setTool('inspect')}
              title="원본 좌표 확인"
              aria-label="좌표 확인"
            >
              <Crosshair size={18} />
            </button>
            <button
              aria-pressed={tool === 'hand'}
              onClick={() => useEditStore.getState().setTool('hand')}
              title="드래그로 화면 이동"
              aria-label="손 도구"
            >
              <Hand size={18} />
            </button>
          </div>
          <div
            className="tool-group"
            role="group"
            aria-label="확대 및 화면 맞춤"
          >
            <button
              aria-label="축소"
              title="축소"
              disabled={zoom <= MIN_ZOOM}
              onClick={() => onZoom(zoom / 1.25)}
            >
              <ZoomOut size={18} />
            </button>
            <button
              aria-label="확대"
              title="확대"
              disabled={zoom >= MAX_ZOOM}
              onClick={() => onZoom(zoom * 1.25)}
            >
              <ZoomIn size={18} />
            </button>
            <button
              aria-label="화면 맞춤"
              title="화면 맞춤"
              onClick={() => fit('fit')}
            >
              <Maximize size={18} />
            </button>
            <button
              aria-label="너비 맞춤"
              title="너비 맞춤"
              onClick={() => fit('width')}
            >
              <MoveHorizontal size={18} />
            </button>
          </div>
          <div className="tool-group" role="group" aria-label="속성 바로가기">
            <button
              title="이미지 보정 열기 · 회전·반전·색상"
              aria-label="이미지 보정 열기"
              aria-controls="panel-adjustments"
              onClick={() => {
                useWorkspaceStore.getState().setInspector('adjustments');
                revealInspector();
              }}
            >
              <SlidersHorizontal size={18} />
            </button>
            <button
              title="문서 정보 열기 · 파일·페이지·해상도"
              aria-label="문서 정보 열기"
              aria-controls="panel-info"
              onClick={() => {
                useWorkspaceStore.getState().setInspector('info');
                revealInspector();
              }}
            >
              <FileSearch size={18} />
            </button>
          </div>
        </div>,
        document.getElementById('editing-tools')!,
      )}
      {createPortal(
        <div className="zoom-controls">
          <div className="tool-group">
            <label>
              배율{' '}
              <input
                key={Math.round(zoom * 10000)}
                aria-label="확대 비율"
                type="number"
                min={MIN_ZOOM * 100}
                max={MAX_ZOOM * 100}
                step="1"
                defaultValue={Math.round(zoom * 100)}
                onBlur={(event) => {
                  if (event.target.value && event.target.validity.valid)
                    onZoom(Number(event.target.value) / 100);
                  else event.target.value = String(Math.round(zoom * 100));
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') event.currentTarget.blur();
                }}
              />
              %
            </label>
            <input
              aria-label="확대 슬라이더"
              type="range"
              min={MIN_ZOOM * 100}
              max={MAX_ZOOM * 100}
              value={Math.round(zoom * 100)}
              onChange={(event) => onZoom(Number(event.target.value) / 100)}
            />
            <button onClick={() => onZoom(1)}>100%</button>
          </div>
        </div>,
        document.getElementById('zoom-controls')!,
      )}
      {createPortal(
        <div className="adjustment-controls">
          <h3>회전</h3>
          <div className="tool-group" role="group" aria-label="페이지 회전">
            <button
              onClick={() =>
                update({
                  rotation: ((edit.rotation + 270) %
                    360) as PageEdit['rotation'],
                })
              }
            >
              왼쪽 90°
            </button>
            <button
              onClick={() =>
                update({
                  rotation: ((edit.rotation + 90) %
                    360) as PageEdit['rotation'],
                })
              }
            >
              오른쪽 90°
            </button>
            <button
              onClick={() =>
                update({
                  rotation: ((edit.rotation + 180) %
                    360) as PageEdit['rotation'],
                })
              }
            >
              180° 회전
            </button>
            <button onClick={() => update({ rotation: 0 })}>각도 복원</button>
          </div>
          <h3>반전</h3>
          <div className="tool-group" role="group" aria-label="페이지 반전">
            <button
              aria-pressed={edit.flipX}
              onClick={() => update({ flipX: !edit.flipX })}
            >
              좌우 반전
            </button>
            <button
              aria-pressed={edit.flipY}
              onClick={() => update({ flipY: !edit.flipY })}
            >
              상하 반전
            </button>
          </div>
        </div>,
        document.getElementById('adjustment-geometry')!,
      )}
      {createPortal(
        <div className="color-toolbar" aria-label="이미지 색상 처리">
          <h3>색상 보정</h3>
          <button
            aria-pressed={edit.invert}
            onClick={() => update({ invert: !edit.invert })}
          >
            색상 반전
          </button>
          <label>
            색상 모드{' '}
            <select
              aria-label="색상 모드"
              value={edit.tone}
              onChange={(event) =>
                update({ tone: event.target.value as PageEdit['tone'] })
              }
            >
              <option value="original">원본 색상</option>
              <option value="grayscale">Grayscale</option>
              <option value="binary">흑백 (임계값 128)</option>
            </select>
          </label>
          <ColorSlider
            key={`${pageId}:brightness`}
            pageId={pageId}
            field="brightness"
            label="밝기"
          />
          <ColorSlider
            key={`${pageId}:contrast`}
            pageId={pageId}
            field="contrast"
            label="대비"
          />
          <div
            className="adjustment-reset"
            role="group"
            aria-label="이미지 보정 복원"
          >
            <button
              onClick={() =>
                update({
                  invert: false,
                  tone: 'original',
                  brightness: 0,
                  contrast: 0,
                })
              }
            >
              색상 복원
            </button>
            <button
              onClick={() => update({ ...DEFAULT_EDIT, masks: edit.masks })}
            >
              전체 편집 복원
            </button>
          </div>
        </div>,
        document.getElementById('adjustment-color')!,
      )}
    </>
  );
}
