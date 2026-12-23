import type { ReactNode } from 'react';
import { useCallback, useState } from 'react';
import { InspectorPanelContext } from './WorkspacePanelsContext';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import {
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
} from 'lucide-react';

interface Props {
  header: ReactNode;
  documents: ReactNode;
  viewer: ReactNode;
  properties: ReactNode;
  status: ReactNode;
}

export function WorkspaceLayout({
  header,
  documents,
  viewer,
  properties,
  status,
}: Props) {
  const compact = useMediaQuery('(min-width: 701px) and (max-width: 1100px)');
  const narrow = useMediaQuery('(min-width: 701px) and (max-width: 900px)');
  const [leftPreference, setLeft] = useState<boolean | null>(null);
  const [rightPreference, setRight] = useState<boolean | null>(null);
  const left = leftPreference ?? !narrow;
  const right = rightPreference ?? !compact;
  const revealInspector = useCallback(() => setRight(true), []);
  return (
    <InspectorPanelContext.Provider value={revealInspector}>
      <div className="workspace">
        {header}
        <div
          className={`workspace-body ${left ? '' : 'left-collapsed'} ${right ? '' : 'right-collapsed'}`}
        >
          <nav className="left-toolbar" aria-label="작업 도구">
            <div className="panel-toggles">
              <button
                className="icon-button"
                title="문서 패널 표시 전환"
                aria-label="문서 패널 표시 전환"
                aria-expanded={left}
                aria-controls="document-explorer"
                onClick={() => setLeft(!left)}
              >
                {left ? (
                  <PanelLeftClose size={18} />
                ) : (
                  <PanelLeftOpen size={18} />
                )}
              </button>
              <button
                className="icon-button"
                title="속성 패널 표시 전환"
                aria-label="속성 패널 표시 전환"
                aria-expanded={right}
                aria-controls="workspace-inspector"
                onClick={() => setRight(!right)}
              >
                {right ? (
                  <PanelRightClose size={18} />
                ) : (
                  <PanelRightOpen size={18} />
                )}
              </button>
            </div>
            <div id="editing-tools" />
          </nav>
          <aside
            id="document-explorer"
            className="panel documents"
            aria-label="문서 패널"
            hidden={!left}
          >
            {documents}
          </aside>
          <main id="main-content" className="viewer" tabIndex={-1}>
            {viewer}
          </main>
          <aside
            id="workspace-inspector"
            className="panel properties"
            aria-label="속성 패널"
            hidden={!right}
          >
            {properties}
          </aside>
        </div>
        {status}
      </div>
    </InspectorPanelContext.Provider>
  );
}
