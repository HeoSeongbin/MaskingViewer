import { useRef } from 'react';

export function SplitHandle({
  value,
  onChange,
}: {
  value: number;
  onChange: (value: number) => void;
}) {
  const start = useRef<number | null>(null);
  return (
    <div className="split-divider" style={{ left: `${value}%` }}>
      <button
        className="split-handle"
        style={{
          transform: `translate(${value === 0 ? '0' : value === 100 ? '-100%' : '-50%'}, -50%)`,
        }}
        role="slider"
        aria-label="마스킹 비교 분할 위치"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(value)}
        aria-valuetext={`마스킹 전 ${Math.round(value)}%, 적용 후 ${Math.round(100 - value)}%`}
        title="드래그 또는 방향키로 비교 위치 변경 · Home/End"
        onPointerDown={(event) => {
          event.preventDefault();
          event.stopPropagation();
          start.current = event.pointerId;
          event.currentTarget.setPointerCapture(event.pointerId);
          event.currentTarget.focus();
        }}
        onPointerMove={(event) => {
          if (start.current !== event.pointerId) return;
          const rect = event.currentTarget
            .closest('.document-stage')!
            .getBoundingClientRect();
          onChange(((event.clientX - rect.left) / rect.width) * 100);
          event.stopPropagation();
        }}
        onPointerUp={(event) => {
          start.current = null;
          event.currentTarget.releasePointerCapture(event.pointerId);
          event.stopPropagation();
        }}
        onPointerCancel={() => {
          start.current = null;
        }}
        onLostPointerCapture={() => {
          start.current = null;
        }}
        onKeyDown={(event) => {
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
        ‹ ›
      </button>
    </div>
  );
}
