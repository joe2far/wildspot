'use client';

import { CATEGORIES } from '@/lib/constants';
import { Badge } from '@/components/ui/badge';

interface CategoryFilterProps {
  selectedCategory: string;
  onCategoryChange: (category: string) => void;
}

export function CategoryFilter({
  selectedCategory,
  onCategoryChange,
}: CategoryFilterProps) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
      {Object.entries(CATEGORIES).map(([key, category]) => {
        const isSelected = selectedCategory === key;
        return (
          <button
            key={key}
            onClick={() => onCategoryChange(key)}
            className={`
              flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium
              whitespace-nowrap transition-all
              ${
                isSelected
                  ? 'bg-primary text-primary-foreground shadow-md scale-105'
                  : 'bg-secondary/20 text-secondary-foreground hover:bg-secondary/30'
              }
            `}
            style={
              isSelected
                ? { backgroundColor: category.color, color: 'white' }
                : {}
            }
          >
            <span className="text-base">{category.icon}</span>
            <span>{category.label}</span>
          </button>
        );
      })}
    </div>
  );
}
