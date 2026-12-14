import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { SplitHandle } from '../components/viewer/SplitHandle';
import { rasterMaskBounds } from '../core/masking/rasterMaskBounds';
import { useWorkspaceStore } from '../stores/workspaceStore';
import { DEFAULT_EDIT, useEditStore } from '../stores/editStore';

describe('comparison presentation', () => {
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
