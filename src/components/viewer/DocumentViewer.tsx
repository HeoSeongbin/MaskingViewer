import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Stage,
  Layer,
  Group,
  Rect,
  Circle,
  Image as KonvaImage,
} from 'react-konva';
import { useMaskGesture } from '../../hooks/useMaskGesture';
import { maskCorners } from '../../core/masking/MaskEngine';
import { useRenderedPage } from '../../hooks/useRenderedPage';
import { useColorPreview } from '../../hooks/useColorPreview';
import type { DocumentModel } from '../../core/document/DocumentModel';
import { DEFAULT_EDIT, pageKey, useEditStore } from '../../stores/editStore';
import {
  DEFAULT_VIEW,
  displayGeometry,
  zoomAt,
  screenToStage,
  sourcePoint,
  constrainPan,
} from '../../core/geometry/coordinateTransform';
import type { Point } from '../../core/geometry/transformMatrix';
import { EditToolbar } from '../toolbar/EditToolbar';
import { useRevealInspector } from '../layout/WorkspacePanelsContext';
import { useWorkspaceStore } from '../../stores/workspaceStore';
import { SplitHandle } from './SplitHandle';
import { rasterMaskBounds } from '../../core/masking/rasterMaskBounds';
const EMPTY_SOURCE = { width: 1, height: 1 };
export function DocumentViewer({ document }: { document: DocumentModel }) {
  const { page, error } = useRenderedPage(
    document.id,
    document.currentPage,
    1800,
  );
  const key = pageKey(document.id, document.currentPage);
  const edit = useEditStore((state) => state.pages[key] ?? DEFAULT_EDIT);
  const view = useEditStore((state) => state.views[key] ?? DEFAULT_VIEW);
  const tool = useEditStore((state) => state.tool);
  const mode = useWorkspaceStore((state) => state.mode);
  const split = useWorkspaceStore((state) => state.split);
  const comparisonInfoId = useId();
  const revealInspector = useRevealInspector();
  const preview = useColorPreview(page?.canvas, edit);
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef<{ pointerId: number; point: Point; pan: Point } | null>(
    null,
  );
  const [size, setSize] = useState({ width: 400, height: 500 });
  const [pointer, setPointer] = useState<Point | null>(null);
  const source = page?.metadata ?? EMPTY_SOURCE;
  const outputScale = page?.metadata.unit === 'pt' ? 150 / 72 : 1;
  const resultMasks = useMemo(
    () =>
      edit.masks.map((mask) => {
        const outputSize = {
          width: Math.ceil(source.width * outputScale),
          height: Math.ceil(source.height * outputScale),
        };
        const rect = rasterMaskBounds(mask, source, outputSize);
        const sx = outputSize.width / source.width,
          sy = outputSize.height / source.height;
        return {
          ...mask,
          x: rect.x / sx,
          y: rect.y / sy,
          width: rect.width / sx,
          height: rect.height / sy,
        };
      }),
    [edit.masks, source, outputScale],
  );
  const display = displayGeometry(source, edit, view, size);
  const masking = useMaskGesture(
    key,
    source,
    size,
    display.matrix,
    Boolean(preview.canvas && !error && mode === 'edit'),
  );
  const cancelMasking = masking.cancel;
  useEffect(
    () =>
      useWorkspaceStore.subscribe((next, previous) => {
        if (next.mode === previous.mode) return;
        cancelMasking();
        const current = drag.current;
        drag.current = null;
        const element = ref.current;
        if (current && element?.hasPointerCapture(current.pointerId))
          element.releasePointerCapture(current.pointerId);
      }),
    [cancelMasking],
  );
  useEffect(() => {
    if (page) useEditStore.getState().reportZoom(key, display.zoom);
  }, [key, display.zoom, page]);
  const setView = (next: typeof view) =>
    useEditStore.getState().setView(key, next);
  const panTo = (pan: Point) =>
    setView({
      ...view,
      pan: constrainPan(
        pan,
        {
          width: display.width * display.zoom,
          height: display.height * display.zoom,
        },
        size,
      ),
    });
  const zoom = (
    value: number,
    point: Point = { x: size.width / 2, y: size.height / 2 },
  ) => setView(zoomAt(source, edit, view, size, point, value));
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry)
        setSize({
          width: Math.max(1, entry.contentRect.width),
          height: Math.max(1, entry.contentRect.height),
        });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const element = ref.current;
    if (!element || !page) return;
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      if (masking.active()) return;
      const factor =
        event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? size.height : 1;
      if (event.ctrlKey)
        zoom(
          display.zoom *
            Math.exp(
              -Math.max(-100, Math.min(100, event.deltaY * factor)) * 0.002,
            ),
          screenToStage(
            { x: event.clientX, y: event.clientY },
            element.getBoundingClientRect(),
            size,
          ),
        );
      else
        panTo({
          x:
            display.pan.x -
            event.deltaX * factor -
            (event.shiftKey ? event.deltaY * factor : 0),
          y: display.pan.y - (event.shiftKey ? 0 : event.deltaY * factor),
        });
    };
    element.addEventListener('wheel', wheel, { passive: false });
    return () => element.removeEventListener('wheel', wheel);
  });
  const matrix = display.matrix;
  const pageTransform = {
    x: matrix[4],
    y: matrix[5],
    rotation: edit.rotation,
    scaleX:
      display.zoom * ((edit.rotation % 180 ? edit.flipY : edit.flipX) ? -1 : 1),
    scaleY:
      display.zoom * ((edit.rotation % 180 ? edit.flipX : edit.flipY) ? -1 : 1),
  };
  const geometryPoint = pointer ? sourcePoint(matrix, pointer) : null;
  const errorMessage = error ?? preview.error;
  return (
    <>
      {page &&
        createPortal(
          <span className="status-resolution">
            {Math.round(source.width)} × {Math.round(source.height)}{' '}
            {page.metadata.unit} · 마스킹 {edit.masks.length}개{' '}
            <span className="status-divider">|</span>
          </span>,
          window.document.getElementById('page-info')!,
        )}
      {page && (
        <EditToolbar
          pageId={key}
          zoom={display.zoom}
          onZoom={(value) => zoom(value)}
        />
      )}
      <div
        ref={ref}
        className={`document-stage tool-${tool}`}
        role="region"
        aria-label={`${document.name} ${document.currentPage + 1}페이지 미리보기`}
        aria-describedby={
          page && mode !== 'edit' ? comparisonInfoId : undefined
        }
        aria-busy={!errorMessage && (!page || preview.pending)}
        tabIndex={0}
        onPointerDown={(event) => {
          if (mode === 'edit' && masking.down(event)) return;
          if (
            (tool !== 'hand' && mode === 'edit') ||
            !page ||
            event.button !== 0
          )
            return;
          const point = screenToStage(
            { x: event.clientX, y: event.clientY },
            event.currentTarget.getBoundingClientRect(),
            size,
          );
          drag.current = {
            pointerId: event.pointerId,
            point,
            pan: display.pan,
          };
          event.currentTarget.setPointerCapture(event.pointerId);
          event.preventDefault();
        }}
        onPointerMove={(event) => {
          const point = screenToStage(
            { x: event.clientX, y: event.clientY },
            event.currentTarget.getBoundingClientRect(),
            size,
          );
          setPointer(point);
          if (mode === 'edit') masking.move(event);
          const start = drag.current;
          if (start && start.pointerId === event.pointerId)
            panTo({
              x: start.pan.x + point.x - start.point.x,
              y: start.pan.y + point.y - start.point.y,
            });
        }}
        onPointerUp={(event) => {
          if (mode === 'edit') masking.up(event);
          drag.current = null;
          if (event.currentTarget.hasPointerCapture(event.pointerId))
            event.currentTarget.releasePointerCapture(event.pointerId);
        }}
        onPointerCancel={() => {
          masking.cancel();
          drag.current = null;
        }}
        onLostPointerCapture={() => {
          masking.cancel();
          drag.current = null;
        }}
        onPointerLeave={() => setPointer(null)}
        onKeyDown={(event) => {
          const steps: Record<string, Point> = {
            ArrowLeft: { x: 40, y: 0 },
            ArrowRight: { x: -40, y: 0 },
            ArrowUp: { x: 0, y: 40 },
            ArrowDown: { x: 0, y: -40 },
          };
          const step = steps[event.key];
          if (step && page) {
            event.preventDefault();
            panTo({ x: display.pan.x + step.x, y: display.pan.y + step.y });
          }
        }}
        data-zoom={display.zoom}
        data-pan-x={display.pan.x}
        data-pan-y={display.pan.y}
        data-rotation={edit.rotation}
        data-flip-x={edit.flipX}
        data-flip-y={edit.flipY}
        data-mode={mode}
      >
        {errorMessage ? (
          <div className="render-error">
            <p role="alert">{errorMessage}</p>
            {preview.error ? (
              <button
                onClick={() => {
                  useWorkspaceStore.getState().setInspector('adjustments');
                  revealInspector();
                }}
              >
                이미지 보정에서 복구
              </button>
            ) : (
              <p className="muted">
                다른 페이지를 선택하거나 문서를 닫고 다시 열어주세요.
              </p>
            )}
          </div>
        ) : !page || !preview.canvas ? (
          <div className="render-status" role="status">
            <strong>{page ? '색상 처리 중…' : '페이지 렌더링 중…'}</strong>
            <p className="muted">
              파일은 브라우저 안에서 처리합니다. 잠시 기다려주세요.
            </p>
          </div>
        ) : (
          <Stage width={size.width} height={size.height}>
            <Layer listening={false}>
              <Group {...pageTransform}>
                <Rect
                  width={source.width}
                  height={source.height}
                  fill="#ffffff"
                />
                <KonvaImage
                  image={preview.canvas}
                  width={source.width}
                  height={source.height}
                />
              </Group>
              <Group
                clipX={mode === 'split' ? (size.width * split) / 100 : 0}
                clipY={0}
                clipWidth={
                  mode === 'split' ? size.width * (1 - split / 100) : size.width
                }
                clipHeight={size.height}
              >
                <Group {...pageTransform}>
                  {(mode !== 'edit' || !masking.hidden) &&
                    (mode === 'edit' ? masking.masks : resultMasks).map(
                      (mask) => (
                        <Group key={mask.id}>
                          <Rect
                            x={mask.x}
                            y={mask.y}
                            width={mask.width}
                            height={mask.height}
                            fill={mask.fill}
                          />
                          {mode === 'edit' &&
                            tool === 'select' &&
                            mask.id === masking.selectedId && (
                              <>
                                <Rect
                                  x={mask.x}
                                  y={mask.y}
                                  width={mask.width}
                                  height={mask.height}
                                  stroke="#00b8ff"
                                  strokeWidth={2 / display.zoom}
                                />
                                {Object.entries(maskCorners(mask)).map(
                                  ([corner, point]) => (
                                    <Circle
                                      key={corner}
                                      x={point.x}
                                      y={point.y}
                                      radius={5 / display.zoom}
                                      fill="#ffffff"
                                      stroke="#007db3"
                                      strokeWidth={1 / display.zoom}
                                    />
                                  ),
                                )}
                              </>
                            )}
                        </Group>
                      ),
                    )}
                </Group>
              </Group>
            </Layer>
          </Stage>
        )}
        {page && mode === 'split' && (
          <SplitHandle
            value={split}
            onChange={useWorkspaceStore.getState().setSplit}
          />
        )}
        {page && mode !== 'edit' && (
          <>
            <div className="comparison-labels">
              <span className="sr-only">
                회전·반전·색상 보정을 유지한 마스킹 전후 비교입니다. PDF 경계는
                150 DPI 기준 미리보기이며 실제 파일은 다운로드에서 검증합니다.
              </span>
              {mode === 'split' && split > 0 && <span>마스킹 전</span>}
              {(mode === 'result' || split < 100) && (
                <span className="comparison-after">마스킹 적용 후</span>
              )}
            </div>
            <div
              className="comparison-controls"
              role="group"
              aria-label="비교 미리보기 안내"
            >
              <span id={comparisonInfoId}>
                {mode === 'split'
                  ? '보정 유지 · 마스킹만 비교'
                  : '보정·마스킹 적용 미리보기'}
                {page.metadata.unit === 'pt' ? ' · PDF 150 DPI' : ''}
              </span>
              {mode === 'split' && (
                <button
                  onPointerDown={(event) => event.stopPropagation()}
                  onPointerUp={(event) => event.stopPropagation()}
                  onKeyDown={(event) => {
                    if (
                      [
                        'ArrowLeft',
                        'ArrowRight',
                        'ArrowUp',
                        'ArrowDown',
                        'Home',
                        'End',
                      ].includes(event.key)
                    )
                      event.stopPropagation();
                  }}
                  onClick={() => useWorkspaceStore.getState().setSplit(50)}
                >
                  분할 50%로 복원
                </button>
              )}
            </div>
          </>
        )}
        {page && (
          <span className="page-dimensions">
            {Math.round(page.metadata.width)} ×{' '}
            {Math.round(page.metadata.height)} {page.metadata.unit} · 편집{' '}
            {Math.round(display.width)} × {Math.round(display.height)} ·{' '}
            <span data-testid="zoom-status">
              {Math.round(display.zoom * 100)}%
            </span>
            {page.metadata.unit === 'pt' ? ' (1pt = 1px 기준)' : ''}
            {geometryPoint
              ? ` · 원본 좌표 ${geometryPoint.x.toFixed(1)}, ${geometryPoint.y.toFixed(1)}`
              : ''}
          </span>
        )}
        {masking.error && (
          <p role="alert" className="mask-error">
            {masking.error}
          </p>
        )}
      </div>
    </>
  );
}
