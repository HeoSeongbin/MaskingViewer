import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { SplitHandle } from '../components/viewer/SplitHandle';
import { rasterMaskBounds } from '../core/masking/rasterMaskBounds';
import { useWorkspaceStore } from '../stores/workspaceStore';
import { DEFAULT_EDIT, useEditStore } from '../stores/editStore';

describe('comparison presentation', () => {
  function pointerFixture() {
    const onChange = vi.fn();
    render(
      <div className="document-stage">
        <SplitHandle value={50} onChange={onChange} />
      </div>,
    );
    const slider = screen.getByRole('slider');
    const capture = vi.fn(),
      release = vi.fn();
    Object.defineProperties(slider, {
      setPointerCapture: { value: capture },
      releasePointerCapture: { value: release },
      hasPointerCapture: { value: () => true },
    });
    vi.spyOn(
      slider.closest('.document-stage')!,
      'getBoundingClientRect',
    ).mockReturnValue({ left: 0, width: 200 } as DOMRect);
    const pointer = (type: string, id: number, extra = {}) =>
      fireEvent(
        slider,
        Object.assign(new Event(type, { bubbles: true }), {
          pointerId: id,
          button: 0,
          isPrimary: true,
          clientX: 150,
          ...extra,
        }),
      );
    return { slider, onChange, capture, release, pointer };
  }
  it('ignores secondary buttons and nonprimary contacts without acquiring capture', () => {
    const { pointer, capture, release, onChange } = pointerFixture();
    pointer('pointerdown', 1, { button: 2 });
    pointer('pointermove', 1);
    pointer('pointerdown', 2, { isPrimary: false });
    pointer('pointermove', 2);
    pointer('pointerup', 1);
    expect(capture).not.toHaveBeenCalled();
    expect(release).not.toHaveBeenCalled();
    expect(onChange).not.toHaveBeenCalled();
  });
  it('keeps the active drag when another pointer ends, cancels or loses capture', () => {
    const { pointer, release, onChange } = pointerFixture();
    pointer('pointerdown', 7);
    pointer('pointerup', 8);
    pointer('pointercancel', 8);
    pointer('lostpointercapture', 8);
    pointer('pointermove', 7);
    expect(onChange).toHaveBeenLastCalledWith(75);
    pointer('pointerup', 7);
    expect(release).toHaveBeenCalledExactlyOnceWith(7);
    pointer('pointermove', 7, { clientX: 10 });
    expect(onChange).toHaveBeenCalledTimes(1);
  });
  it('restores the initial split and ends pointer movement when Escape cancels a drag', () => {
    const { slider, pointer, release, onChange } = pointerFixture();
    pointer('pointerdown', 7);
    pointer('pointermove', 7);
    fireEvent.keyDown(slider, { key: 'Escape' });
    expect(onChange).toHaveBeenLastCalledWith(50);
    expect(release).toHaveBeenCalledExactlyOnceWith(7);
    pointer('pointermove', 7);
    expect(onChange).toHaveBeenCalledTimes(2);
  });
  it('changes UI modes and split without touching document edits or history', () => {
    const key = 'comparison-test:0';
    useEditStore.getState().update(key, { ...DEFAULT_EDIT, rotation: 90 });
    const before = useEditStore.getState();
    useWorkspaceStore.getState().setMode('split');
    useWorkspaceStore.getState().setSplit(75);
    useWorkspaceStore.getState().setMode('result');
    expect(useEditStore.getState()).toBe(before);
    useWorkspaceStore.getState().setMode('edit');
    useWorkspaceStore.getState().setSplit(50);
  });
  it('keeps the divider operable at both endpoints and supports precise keyboard steps', async () => {
    function Example() {
      const [value, setValue] = useState(50);
      return (
        <SplitHandle
          value={value}
          onChange={(next) => setValue(Math.max(0, Math.min(100, next)))}
        />
      );
    }
    render(<Example />);
    const user = userEvent.setup();
    const slider = screen.getByRole('slider');
    slider.focus();
    await user.keyboard('{Home}{ArrowRight}');
    expect(slider).toHaveAttribute('aria-valuenow', '1');
    await user.keyboard('{End}{ArrowRight}');
    expect(slider).toHaveAttribute('aria-valuenow', '100');
    await user.keyboard('{Shift>}{ArrowLeft}{/Shift}');
    expect(slider).toHaveAttribute('aria-valuenow', '90');
  });
  it('shares outward pixel rounding with output and clamps safety margins to the page', () => {
    const mask = {
      id: 'a',
      pageId: 'test:0',
      x: 0.2,
      y: 1.2,
      width: 3,
      height: 2,
      fill: '#000000',
    };
    expect(
      rasterMaskBounds(
        mask,
        { width: 10, height: 10 },
        { width: 20, height: 20 },
      ),
    ).toEqual({ x: 0, y: 1, width: 8, height: 7 });
    expect(
      rasterMaskBounds(
        { ...mask, x: 9, y: 9, width: 1, height: 1 },
        { width: 10, height: 10 },
        { width: 10, height: 10 },
      ),
    ).toEqual({ x: 8, y: 8, width: 2, height: 2 });
  });
});
