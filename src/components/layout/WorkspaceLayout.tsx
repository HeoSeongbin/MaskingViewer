import type { ReactNode } from 'react';
import { useState } from 'react';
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
  const [left, setLeft] = useState(true);
  const [right, setRight] = useState(true);
  return (
    <div className="workspace">
      {header}
      <div
        className={`workspace-body ${left ? '' : 'left-collapsed'} ${right ? '' : 'right-collapsed'}`}
      >
        <nav className="left-toolbar" aria-label="작업 도구">
          <button
            className="icon-button"
            title="문서 패널 표시 전환"
            aria-label="문서 패널 표시 전환"
            aria-expanded={left}
            onClick={() => setLeft(!left)}
          >
            {left ? <PanelLeftClose size={18} /> : <PanelLeftOpen size={18} />}
          </button>
          <div id="editing-tools" />
          <button
            className="icon-button"
            title="속성 패널 표시 전환"
            aria-label="속성 패널 표시 전환"
            aria-expanded={right}
            onClick={() => setRight(!right)}
          >
            {right ? (
              <PanelRightClose size={18} />
            ) : (
              <PanelRightOpen size={18} />
            )}
          </button>
        </nav>
        <aside
          className="panel documents"
          aria-label="문서 패널"
          hidden={!left}
        >
          {documents}
        </aside>
        <main id="main-content" className="viewer">
          {viewer}
        </main>
        <aside
          className="panel properties"
          aria-label="속성 패널"
          hidden={!right}
        >
          {properties}
        </aside>
      </div>
      {status}
    </div>
  );
}
