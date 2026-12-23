import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { clearPageMasks } from '../features/masking/maskActions';
import { useEditStore } from '../stores/editStore';

const key = 'confirmation:0';
beforeEach(() => {
  useEditStore.setState(useEditStore.getInitialState(), true);
  useEditStore.getState().update(key, {
    masks: [
      {
        id: 'a',
        pageId: key,
        x: 10,
        y: 20,
        width: 30,
        height: 40,
        fill: '#000000',
      },
    ],
  });
  useEditStore.getState().selectMask(key, 'a');
});
afterEach(() => vi.restoreAllMocks());
it('cancels bulk deletion without changing masks, selection or history', () => {
  vi.spyOn(window, 'confirm').mockReturnValue(false);
  const before = useEditStore.getState();
  clearPageMasks(key);
  expect(useEditStore.getState()).toBe(before);
});
it('confirms bulk deletion as one operation and restores original regions with Undo', () => {
  vi.spyOn(window, 'confirm').mockReturnValue(true);
  const before = useEditStore.getState();
  clearPageMasks(key);
  expect(useEditStore.getState().pages[key]!.masks).toEqual([]);
  expect(useEditStore.getState().selection[key]).toBeNull();
  expect(useEditStore.getState().history[key]!.past).toHaveLength(
    before.history[key]!.past.length + 1,
  );
  useEditStore.getState().undo(key);
  expect(useEditStore.getState().pages[key]).toEqual(before.pages[key]);
});
