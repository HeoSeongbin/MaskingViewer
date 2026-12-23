import { useEffect, useId, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { DocumentModel } from '../../core/document/DocumentModel';
import { useDocumentStore } from '../../stores/documentStore';

export function PageNavigation({ document }: { document: DocumentModel }) {
  const [value, setValue] = useState<string | null>(null);
  const [error, setError] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const errorId = useId();
  useEffect(
    () =>
      useDocumentStore.subscribe((next, previous) => {
        const page = (state: typeof next) =>
          state.documents.find((doc) => doc.id === document.id)?.currentPage;
        if (page(next) !== page(previous)) {
          setValue(null);
          setError('');
        }
      }),
    [document.id],
  );
  const navigate = (index: number) => {
    useDocumentStore.getState().setPage(document.id, index);
    setValue(null);
    setError('');
    if (index === 0 || index === document.pageCount - 1)
      input.current?.focus({ preventScroll: true });
  };
  return (
    <form
      className="page-navigation"
      aria-label="페이지 이동"
      onSubmit={(event) => {
        event.preventDefault();
        const number = Number(value ?? document.currentPage + 1);
        if (
          !Number.isInteger(number) ||
          number < 1 ||
          number > document.pageCount
        ) {
          setError(`1부터 ${document.pageCount}까지 입력하세요.`);
          input.current?.focus({ preventScroll: true });
          return;
        }
        navigate(number - 1);
      }}
    >
      <button
        type="button"
        className="icon-button"
        aria-label="이전 페이지"
        title="이전 페이지"
        disabled={document.currentPage === 0}
        onClick={() => navigate(document.currentPage - 1)}
      >
        <ChevronLeft size={17} />
      </button>
      <label>
        페이지{' '}
        <input
          aria-label="페이지 번호"
          ref={input}
          title={`1부터 ${document.pageCount}까지 입력 후 Enter`}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          inputMode="numeric"
          value={value ?? document.currentPage + 1}
          onChange={(event) => {
            setValue(event.target.value);
            setError('');
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.preventDefault();
              event.stopPropagation();
              setValue(null);
              setError('');
            }
          }}
        />
      </label>
      <span>/ {document.pageCount}</span>
      <button className="text-button" type="submit">
        이동
      </button>
      <button
        type="button"
        className="icon-button"
        aria-label="다음 페이지"
        title="다음 페이지"
        disabled={document.currentPage === document.pageCount - 1}
        onClick={() => navigate(document.currentPage + 1)}
      >
        <ChevronRight size={17} />
      </button>
      {error && (
        <span id={errorId} className="page-navigation-error" role="alert">
          {error}
        </span>
      )}
    </form>
  );
}
