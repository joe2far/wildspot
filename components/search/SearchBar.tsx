'use client';

import { useState } from 'react';
import { Search, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useSearch } from '@/hooks/useSearch';
import { SearchResult } from '@/types';

interface SearchBarProps {
  onSpeciesSelect: (taxonId: number, name: string) => void;
}

export function SearchBar({ onSpeciesSelect }: SearchBarProps) {
  const [query, setQuery] = useState('');
  const [showResults, setShowResults] = useState(false);
  const { results, isSearching, search, clearResults } = useSearch();

  const handleInputChange = (value: string) => {
    setQuery(value);
    if (value.length >= 2) {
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
        <Search
          className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
          size={18}
        />
        <Input
          type="text"
          placeholder="Search species (fox, robin, oak...)"
          value={query}
          onChange={(e) => handleInputChange(e.target.value)}
          className="pl-10 pr-10"
        />
        {query && (
          <button
            onClick={handleClear}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            <X size={18} />
          </button>
        )}
      </div>

      {/* Search Results Dropdown */}
      {showResults && (results.length > 0 || isSearching) && (
        <div className="absolute top-full mt-2 w-full bg-white rounded-lg shadow-lg border z-50 max-h-80 overflow-y-auto">
          {isSearching ? (
            <div className="p-4 text-center text-muted-foreground">
              Searching...
            </div>
          ) : (
            <div className="py-2">
              {results.map((result) => (
                <button
                  key={result.taxonId}
                  onClick={() => handleSelectResult(result)}
                  className="w-full px-4 py-2 text-left hover:bg-gray-100 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    {result.thumbnailUrl && (
                      <img
                        src={result.thumbnailUrl}
                        alt={result.commonName}
                        className="w-10 h-10 rounded-lg object-cover"
                      />
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="font-medium truncate">
                        {result.commonName}
                      </div>
                      <div className="text-xs text-muted-foreground italic truncate">
                        {result.scientificName}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {result.observationCount.toLocaleString()} observations
                      </div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
