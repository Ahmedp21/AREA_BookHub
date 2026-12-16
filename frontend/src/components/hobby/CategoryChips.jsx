import {
  Feather,
  Palette,
  PenTool,
  Puzzle,
  Scissors,
  Sparkles,
} from 'lucide-react';
import { HOBBY_CATEGORIES } from '../../data/hobbyData';
import styles from './CategoryChips.module.css';

const ICON_MAP = {
  Scissors,
  Sparkles,
  Palette,
  PenTool,
  Puzzle,
  Feather,
};

/**
 * Clickable ERD Hobby_Category filter chip bar.
 */
export default function CategoryChips({
  categories = HOBBY_CATEGORIES,
  selectedCategory = 'All',
  onSelect,
  includeAll = false,
}) {
  return (
    <div className={styles.row} role="group" aria-label="Hobby categories">
      {includeAll && (
        <button
          type="button"
          onClick={() => onSelect?.('All')}
          aria-pressed={selectedCategory === 'All'}
          className={`${styles.chip} ${
            selectedCategory === 'All' ? styles.chipActive : ''
          }`}
        >
          <span>All Categories</span>
        </button>
      )}

      {categories.map((cat) => {
        const Icon = ICON_MAP[cat.icon] || Sparkles;
        const active = selectedCategory === cat.categoryId;
        return (
          <button
            key={cat.categoryId}
            type="button"
            onClick={() => onSelect?.(cat.categoryId)}
            aria-pressed={active}
            className={`${styles.chip} ${active ? styles.chipActive : ''}`}
          >
            <Icon size={14} aria-hidden="true" />
            <span>{cat.name}</span>
          </button>
        );
      })}
    </div>
  );
}
