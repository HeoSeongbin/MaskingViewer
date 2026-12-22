import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, it } from 'vitest';
import { MaskPanel } from '../components/masking/MaskPanel';
import { DEFAULT_EDIT, useEditStore } from '../stores/editStore';

const pageId = 'panel-test:0';
beforeEach(() => {
  useEditStore.setState(useEditStore.getInitialState(), true);
  useEditStore.setState({
    pages: {
      [pageId]: {
        ...DEFAULT_EDIT,
        masks: ['a', 'b'].map((id, i) => ({
          id,
          pageId,
          x: i * 30,
          y: 10,
          width: 20,
          height: 15,
          fill: '#000000',
        })),
      },
    },
    selection: { [pageId]: 'b' },
  });
});
it('deletes an unselected row in one action without losing the current selection, and restores it with Undo', async () => {
  const user = userEvent.setup();
  render(<MaskPanel pageId={pageId} bounds={{ width: 100, height: 60 }} />);
  await user.click(screen.getByRole('button', { name: '마스킹 1 삭제' }));
  expect(useEditStore.getState().selection[pageId]).toBe('b');
  expect(
    useEditStore.getState().pages[pageId]!.masks.map((mask) => mask.id),
  ).toEqual(['b']);
  expect(useEditStore.getState().history[pageId]!.past).toHaveLength(1);
  act(() => useEditStore.getState().undo(pageId));
  expect(screen.getByRole('button', { name: '마스킹 2 선택' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});
it('clears selection only when its own row is deleted', async () => {
  const user = userEvent.setup();
  render(<MaskPanel pageId={pageId} bounds={{ width: 100, height: 60 }} />);
  await user.click(screen.getByRole('button', { name: '마스킹 2 삭제' }));
  expect(useEditStore.getState().selection[pageId]).toBeNull();
  expect(
    screen.queryByLabelText('마스킹 x', { exact: true }),
  ).not.toBeInTheDocument();
});
it('keeps row removal disabled in a read-only inspector', async () => {
  const user = userEvent.setup();
  render(
    <fieldset disabled>
      <MaskPanel pageId={pageId} bounds={{ width: 100, height: 60 }} />
    </fieldset>,
  );
  await user.click(screen.getByRole('button', { name: '마스킹 1 삭제' }));
  expect(useEditStore.getState().pages[pageId]!.masks).toHaveLength(2);
  expect(useEditStore.getState().history[pageId]).toBeUndefined();
});
it('describes every result mask without changing the saved editing visibility preference', () => {
  useEditStore.getState().toggleMasks(pageId);
  const before = useEditStore.getState();
  const { rerender } = render(
    <MaskPanel
      pageId={pageId}
      bounds={{ width: 100, height: 60 }}
      resultPreview
    />,
  );
  expect(
    screen.getByText(/모든 저장된 마스킹을 표시합니다/),
  ).toBeInTheDocument();
  expect(
    screen.queryByText(/마스킹을 숨긴 미리보기입니다/),
  ).not.toBeInTheDocument();
  expect(
    screen.queryByRole('button', { name: '마스킹 표시' }),
  ).not.toBeInTheDocument();
  expect(useEditStore.getState()).toBe(before);
  rerender(<MaskPanel pageId={pageId} bounds={{ width: 100, height: 60 }} />);
  expect(
    screen.getByRole('button', { name: '마스킹 표시' }),
  ).toBeInTheDocument();
  expect(useEditStore.getState()).toBe(before);
});
