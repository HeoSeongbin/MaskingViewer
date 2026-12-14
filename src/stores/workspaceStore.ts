import { create } from 'zustand';

type Theme = 'light' | 'dark';
interface WorkspaceState {
  theme: Theme;
  toggleTheme: () => void;
  mode: 'edit' | 'result' | 'split';
  split: number;
  inspector: 'mask' | 'adjustments' | 'info';
  setMode: (mode: WorkspaceState['mode']) => void;
  setSplit: (value: number) => void;
  setInspector: (tab: WorkspaceState['inspector']) => void;
}

// Presentation preferences stay outside document data and Undo/Redo.
export const useWorkspaceStore = create<WorkspaceState>((set) => ({
  theme: 'light',
  mode: 'edit',
  split: 50,
  inspector: 'mask',
  setMode: (mode) => set({ mode }),
  setSplit: (split) => set({ split: Math.max(0, Math.min(100, split)) }),
  setInspector: (inspector) => set({ inspector }),
  toggleTheme: () =>
    set((state) => ({ theme: state.theme === 'light' ? 'dark' : 'light' })),
}));
