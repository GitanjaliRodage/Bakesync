import { useCallback, useState, type Dispatch, type SetStateAction } from 'react';

export interface UsePaginationResult {
  page: number;
  setPage: Dispatch<SetStateAction<number>>;
  size: number;
  setSize: (size: number) => void;
  nextPage: () => void;
  previousPage: () => void;
  reset: () => void;
}

export function usePagination(initialSize = 20): UsePaginationResult {
  const [page, setPage] = useState(0);
  const [size, setSizeState] = useState(Math.max(1, initialSize));

  const setSize = useCallback((nextSize: number) => {
    setSizeState(Math.max(1, nextSize));
    setPage(0);
  }, []);

  const nextPage = useCallback(() => {
    setPage((current) => current + 1);
  }, []);

  const previousPage = useCallback(() => {
    setPage((current) => Math.max(0, current - 1));
  }, []);

  const reset = useCallback(() => {
    setPage(0);
    setSizeState(Math.max(1, initialSize));
  }, [initialSize]);

  return { page, setPage, size, setSize, nextPage, previousPage, reset };
}
