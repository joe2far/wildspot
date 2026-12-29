'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SearchResult } from '@/types';
import { debounce } from '@/lib/utils';
import { describeError, loadSearch } from '@/lib/data';

interface UseSearchReturn {
  results: SearchResult[];
  isSearching: boolean;
  error: string | null;
  search: (query: string) => void;
  clearResults: () => void;
}

/**
 * Species search with 300ms debouncing. Responses are cached and de-duplicated
 * by the data layer; out-of-order responses are ignored.
 */
export function useSearch(): UseSearchReturn {
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const latest = useRef(0);

  const performSearch = useCallback(async (query: string) => {
    const requestId = ++latest.current;
    if (query.trim().length < 2) {
      setResults([]);
      setIsSearching(false);
      return;
    }
    setIsSearching(true);
    setError(null);
    try {
      const found = await loadSearch(query);
      if (requestId === latest.current) setResults(found);
    } catch (err) {
      if (requestId === latest.current) {
        setError(describeError(err));
        setResults([]);
      }
    } finally {
      if (requestId === latest.current) setIsSearching(false);
    }
  }, []);

  const search = useMemo(() => debounce((query: string) => void performSearch(query), 300), [performSearch]);

  const clearResults = useCallback(() => {
    latest.current++;
    setResults([]);
    setError(null);
    setIsSearching(false);
  }, []);

  useEffect(() => () => void latest.current++, []);

  return { results, isSearching, error, search, clearResults };
}
