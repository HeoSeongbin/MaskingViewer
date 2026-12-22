import { useRef } from 'react';
import { MoveHorizontal } from 'lucide-react';

export function SplitHandle({
  value,
  onChange,
}: {
  value: number;
  onChange: (value: number) => void;
}) {
  const start = useRef<{ pointerId: number; value: number } | null>(null);
  const finish = (target: HTMLButtonElement, pointerId: number) => {
    if (start.current?.pointerId !== pointerId) return;
    start.current = null;
    if (target.hasPointerCapture(pointerId))
      target.releasePointerCapture(pointerId);
  };
  return (
    <div className="split-divider" style={{ left: `${value}%` }}>
      <button
        className="split-handle"
        style={{
          transform: `translate(${value === 0 ? '0' : value === 100 ? '-100%' : '-50%'}, -50%)`,
        }}
        role="slider"
        aria-orientation="horizontal"
        aria-label="마스킹 비교 분할 위치"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(value)}
        aria-valuetext={`마스킹 전 ${Math.round(value)}%, 적용 후 ${Math.round(100 - value)}%`}
        title="드래그 또는 방향키로 비교 위치 변경 · Home/End · Esc로 드래그 취소"
        onPointerDown={(event) => {
          event.stopPropagation();
          if (event.button !== 0 || !event.isPrimary || start.current) return;
          event.preventDefault();
          start.current = { pointerId: event.pointerId, value };
          event.currentTarget.setPointerCapture(event.pointerId);
          event.currentTarget.focus();
        }}
        onPointerMove={(event) => {
          event.stopPropagation();
          if (start.current?.pointerId !== event.pointerId) return;
          const rect = event.currentTarget
            .closest('.document-stage')!
            .getBoundingClientRect();
          if (rect.width > 0)
            onChange(((event.clientX - rect.left) / rect.width) * 100);
        }}
        onPointerUp={(event) => {
          finish(event.currentTarget, event.pointerId);
          event.stopPropagation();
        }}
        onPointerCancel={(event) => {
          finish(event.currentTarget, event.pointerId);
          event.stopPropagation();
        }}
        onLostPointerCapture={(event) => {
          if (start.current?.pointerId === event.pointerId)
            start.current = null;
          event.stopPropagation();
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            const original = start.current;
            if (original) {
              finish(event.currentTarget, original.pointerId);
              onChange(original.value);
            }
            return;
          }
          const step = event.shiftKey ? 10 : 1;
          const next =
            event.key === 'Home'
              ? 0
              : event.key === 'End'
                ? 100
                : ['ArrowLeft', 'ArrowDown'].includes(event.key)
                  ? value - step
                  : ['ArrowRight', 'ArrowUp'].includes(event.key)
                    ? value + step
                    : undefined;
          if (next !== undefined) {
            event.preventDefault();
            event.stopPropagation();
            onChange(next);
          }
        }}
      >
        <MoveHorizontal size={16} aria-hidden="true" />
      </button>
    </div>
  );
}
