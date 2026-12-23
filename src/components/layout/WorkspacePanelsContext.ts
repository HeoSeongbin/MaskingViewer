import { createContext, useContext } from 'react';

export const InspectorPanelContext = createContext<(() => void) | null>(null);

export function useRevealInspector() {
  const reveal = useContext(InspectorPanelContext);
  if (!reveal) throw new Error('Inspector actions require WorkspaceLayout.');
  return reveal;
}
