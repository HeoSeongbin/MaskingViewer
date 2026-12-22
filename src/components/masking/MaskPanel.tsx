import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { DEFAULT_EDIT, useEditStore } from '../../stores/editStore';
import type { Size } from '../../core/geometry/transformMatrix';
import {
  opaqueColor,
  validateMask,
  MAX_MASKS,
} from '../../core/masking/MaskEngine';
export function MaskPanel({
  pageId,
  bounds,
  resultPreview = false,
}: {
  pageId: string;
  bounds: Size | undefined;
  resultPreview?: boolean;
}) {
  const edit = useEditStore((state) => state.pages[pageId] ?? DEFAULT_EDIT);
  const selectedId = useEditStore((state) => state.selection[pageId]);
  const hidden = useEditStore((state) => state.hidden[pageId] ?? false);
  const fill = useEditStore((state) => state.maskFill);
  const [error, setError] = useState('');
  const selected = edit.masks.find((mask) => mask.id === selectedId);
  const removeMask = (id: string) => {
    const state = useEditStore.getState();
    state.update(pageId, {
      masks: edit.masks.filter((mask) => mask.id !== id),
    });
    if (selectedId === id) state.selectMask(pageId, null);
  };
  const color = (value: string) => {
    const next = opaqueColor(value);
    setError('');
    const state = useEditStore.getState();
    state.setMaskFill(next);
    if (selected)
      state.update(pageId, {
        masks: edit.masks.map((mask) =>
          mask.id === selected.id ? { ...mask, fill: next } : mask,
        ),
      });
  };
  return (
    <section className="property-section mask-panel" aria-label="마스킹 속성">
      <h3>
        마스킹 영역 · {edit.masks.length} / {MAX_MASKS}
      </h3>
      <p className="document-notice">
        {resultPreview
          ? '모든 저장된 마스킹을 표시합니다. 편집에서 숨긴 영역도 결과와 출력에 적용합니다.'
          : '편집 미리보기입니다. 원본은 유지되며 다운로드 시 새 픽셀로 마스킹을 적용합니다.'}
      </p>
      <ul className="mask-list" aria-label="마스킹 영역 목록">
        {edit.masks.map((mask, index) => (
          <li key={mask.id}>
            <button
              className="mask-select"
              aria-label={`마스킹 ${index + 1} 선택`}
              aria-pressed={mask.id === selectedId}
              onClick={() => {
                const state = useEditStore.getState();
                state.selectMask(pageId, mask.id);
                state.setTool('select');
              }}
            >
              <span style={{ background: mask.fill }} className="mask-swatch" />
              영역 {index + 1} · {mask.width.toFixed(1)} ×{' '}
              {mask.height.toFixed(1)}
            </button>
            <button
              className="mask-remove icon-button"
              aria-label={`마스킹 ${index + 1} 삭제`}
              title={`영역 ${index + 1} 삭제 · 실행 취소로 복원 가능`}
              onClick={() => removeMask(mask.id)}
            >
              <Trash2 size={14} />
            </button>
          </li>
        ))}
      </ul>
      {selected && (
        <>
          <h4>선택한 영역 (원본 좌표)</h4>
          <div className="mask-fields">
            {(['x', 'y', 'width', 'height'] as const).map((field) => (
              <label key={field}>
                {{ x: 'X', y: 'Y', width: '가로', height: '세로' }[field]}
                <input
                  key={`${selected.id}:${selected[field]}`}
                  type="number"
                  step="any"
                  min={field === 'x' || field === 'y' ? 0 : 1}
                  aria-label={`마스킹 ${field}`}
                  defaultValue={selected[field]}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') event.currentTarget.blur();
                  }}
                  onBlur={(event) => {
                    if (!bounds) return;
                    try {
                      if (!event.target.value)
                        throw new Error('좌표 값을 입력하세요.');
                      const next = validateMask(
                        { ...selected, [field]: Number(event.target.value) },
                        bounds,
                      );
                      useEditStore.getState().update(pageId, {
                        masks: edit.masks.map((mask) =>
                          mask.id === next.id ? next : mask,
                        ),
                      });
                      setError('');
                    } catch (reason) {
                      setError(
                        reason instanceof Error
                          ? reason.message
                          : '영역 값 오류',
                      );
                      event.target.value = String(selected[field]);
                    }
                  }}
                />
              </label>
            ))}
          </div>
          <button
            className="text-button"
            onClick={() => removeMask(selected.id)}
          >
            선택한 마스킹 삭제
          </button>
        </>
      )}
      {edit.masks.length > 0 && !selected && (
        <p className="small-note">
          목록이나 문서에서 영역을 선택하면 원본 좌표와 크기를 편집할 수
          있습니다.
        </p>
      )}
      <h4>마스킹 색상 및 표시</h4>
      <div className="mask-actions">
        <label>
          HEX{' '}
          <input
            key={selected?.fill ?? fill}
            aria-label="마스킹 HEX"
            type="text"
            maxLength={7}
            defaultValue={selected?.fill ?? fill}
            onKeyDown={(event) => {
              if (event.key === 'Enter') event.currentTarget.blur();
            }}
            onBlur={(event) => {
              try {
                color(event.target.value);
              } catch (reason) {
                setError(
                  reason instanceof Error ? reason.message : '색상 오류',
                );
                event.target.value = selected?.fill ?? fill;
              }
            }}
          />
        </label>
        <label>
          마스킹 색상{' '}
          <input
            type="color"
            aria-label="마스킹 색상"
            value={selected?.fill ?? fill}
            onChange={(event) => color(event.target.value)}
          />
        </label>
        <button onClick={() => color('#000000')}>검은색</button>
        <button onClick={() => color('#ffffff')}>흰색</button>
        {!resultPreview && (
          <button
            aria-pressed={!hidden}
            onClick={() => useEditStore.getState().toggleMasks(pageId)}
          >
            {hidden ? '마스킹 표시' : '마스킹 숨기기'}
          </button>
        )}
      </div>
      {hidden && !resultPreview && (
        <p className="muted">
          마스킹을 숨긴 미리보기입니다. 영역 데이터는 유지됩니다.
        </p>
      )}
      {error && <p role="alert">{error}</p>}

      {edit.masks.length > 0 && (
        <button
          className="text-button"
          onClick={() => {
            const state = useEditStore.getState();
            state.update(pageId, { masks: [] });
            state.selectMask(pageId, null);
          }}
        >
          현재 페이지 마스킹 전체 삭제
        </button>
      )}
      {!edit.masks.length && (
        <p className="muted">
          사각형 마스킹 도구로 문서 안에서 드래그하세요. 선택 도구에서는 영역
          이동과 모서리 크기 조절을 할 수 있습니다.
        </p>
      )}
    </section>
  );
}
