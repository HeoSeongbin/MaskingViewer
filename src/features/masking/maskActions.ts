import { useEditStore } from '../../stores/editStore';

/** Both entry points use the same confirmation and one history operation. */
export function clearPageMasks(pageId: string) {
  const state = useEditStore.getState();
  if (!state.pages[pageId]?.masks.length) return;
  if (
    !window.confirm(
      '현재 페이지의 모든 마스킹을 삭제할까요? 실행 취소로 복원할 수 있습니다.',
    )
  )
    return;
  state.update(pageId, { masks: [] });
  state.selectMask(pageId, null);
}
