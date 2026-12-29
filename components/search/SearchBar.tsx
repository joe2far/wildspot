'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Search, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { LicenseLink } from '@/components/attribution/Attribution';
import { useSearch } from '@/hooks/useSearch';
import { LICENSES } from '@/lib/licenses';
import { SearchResult } from '@/types';

interface SearchBarProps {
  onSpeciesSelect: (taxonId: number, name: string) => void;
}

export function SearchBar({ onSpeciesSelect }: SearchBarProps) {
  const [query, setQuery] = useState('');
  const [showResults, setShowResults] = useState(false);
  const { results, isSearching, error, search, clearResults } = useSearch();

  const handleInputChange = (value: string) => {
    setQuery(value);
    if (value.trim().length >= 2) {
      search(value);
      setShowResults(true);
    } else {
      clearResults();
      setShowResults(false);
    }
  };

  const handleSelectResult = (result: SearchResult) => {
    setQuery(result.commonName);
    setShowResults(false);
    onSpeciesSelect(result.taxonId, result.commonName);
  };

  const handleClear = () => {
    setQuery('');
    clearResults();
    setShowResults(false);
    onSpeciesSelect(0, '');
  };

  return (
    <div className="relative">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
        <Input
          type="search"
          aria-label="Search species"
          placeholder="Search species (fox, robin, oak...)"
          value={query}
          onChange={(e) => handleInputChange(e.target.value)}
          className="pl-10 pr-10 bg-white"
        />
        {query && (
          <button
            type="button"
            onClick={handleClear}
            aria-label="Clear search"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            <X size={18} />
          </button>
        )}
      </div>

      {/* Search Results Dropdown */}
      {showResults && (results.length > 0 || isSearching || error) && (
        <div className="absolute top-full mt-2 w-full bg-white rounded-lg shadow-lg border z-50 max-h-80 overflow-y-auto">
          {isSearching ? (
            <div className="p-4 text-center text-muted-foreground">Searching...</div>
          ) : error ? (
            <div className="p-4 text-center text-sm text-red-700" role="alert">
              {error}
            </div>
          ) : (
            <ul className="py-2" data-testid="search-results">
              {results.map((result) => (
                <li key={result.taxonId} className="px-4 py-2 hover:bg-gray-50">
                  <button
                    type="button"
                    onClick={() => handleSelectResult(result)}
                    className="w-full text-left"
                  >
                    <div className="flex items-center gap-3">
                      {result.photo && (
                        <div className="relative w-10 h-10 flex-shrink-0 rounded-lg overflow-hidden bg-gray-100">
                          <Image
                            src={result.photo.thumbnailUrl}
                            alt={`${result.commonName} photo`}
                            fill
                            sizes="40px"
                            className={LICENSES[result.photo.license].derivatives ? 'object-cover' : 'object-contain'}
                            referrerPolicy="no-referrer"
                          />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="font-medium truncate">{result.commonName}</div>
                        <div className="text-xs text-muted-foreground italic truncate">
                          {result.scientificName}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {result.observationCount.toLocaleString()} observations
                        </div>
                      </div>
                    </div>
                  </button>
                  {result.photo && (
                    <p className="mt-1 text-[11px] leading-snug text-muted-foreground" data-testid="photo-credit">
                      Photo: {result.photo.attribution} · <LicenseLink code={result.photo.license} />
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
