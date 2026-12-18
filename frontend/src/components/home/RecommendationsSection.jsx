import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Compass,
  LampDesk,
  MapPin,
  Palette,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useHobby } from '../../context/HobbyContext';
import { Link } from '../../context/RouterContext';
import { getReadingSpaces } from '../../data/catalog';
import { booksService } from '../../services/booksService';
import { readingSpacesService } from '../../services/readingSpacesService';
import styles from './RecommendationsSection.module.css';

const MAX_PER_SECTION = 3;

const FILTER_TABS = [
  { id: 'all', label: 'All Picks', icon: Compass },
  { id: 'books', label: 'Books', icon: BookOpen },
  { id: 'spaces', label: 'Reading Spaces', icon: LampDesk },
  { id: 'studios', label: 'Hobby Studios', icon: Palette },
];

function firstNumber(...values) {
  for (const value of values) {
    if (value === null || value === undefined || value === '') continue;
    const number = Number(value);
    if (Number.isFinite(number)) return number;
  }
  return null;
}

export default function RecommendationsSection() {
  const { isAuthenticated, user } = useAuth();
  const { categories, hubs } = useHobby();
  const [activeTab, setActiveTab] = useState('all');
  const [books, setBooks] = useState(() => booksService.getCatalogSnapshot());
  const [spaces, setSpaces] = useState(() => getReadingSpaces());

  // Replace the local snapshot with the live backend catalog once it arrives.
  useEffect(() => {
    let active = true;
    booksService
      .loadCatalog()
      .then((list) => {
        if (active && Array.isArray(list) && list.length) setBooks(list);
      })
      .catch(() => {});
    readingSpacesService
      .getSpaces(getReadingSpaces())
      .then((list) => {
        if (active && Array.isArray(list) && list.length) setSpaces(list);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const firstName = user?.name?.trim().split(/\s+/)[0] || '';

  const recommendations = useMemo(() => {
    const bookCards = books.slice(0, MAX_PER_SECTION).map((book) => {
      const id = book.bookId || book.id;
      const buyPrice = firstNumber(book.cheapestPrice, book.buyPrice);
      const rentPrice = firstNumber(
        book.cheapestRentPricePerWeek,
        book.weeklyBorrowPrice
      );
      const priceParts = [];
      if (buyPrice !== null) priceParts.push(`Buy $${buyPrice}`);
      if (rentPrice !== null) priceParts.push(`Borrow $${rentPrice}/wk`);
      return {
        id: `rec-book-${id}`,
        kind: 'books',
        badge: `${book.categoryName || book.category || 'Book'} · Book Pick`,
        title: book.title,
        meta: book.author,
        description: book.description || book.summary || '',
        detail: priceParts.length ? priceParts.join(' · ') : 'Browse for details',
        cta: 'View in Books',
        to: `/books?search=${encodeURIComponent(book.title)}`,
        tone: 'amber',
        icon: BookOpen,
      };
    });

    const spaceCards = spaces.slice(0, MAX_PER_SECTION).map((space) => {
      const amenities = Array.isArray(space.amenities) ? space.amenities : [];
      const hourlyPrice = firstNumber(space.hourlyPrice);
      const capacity = firstNumber(space.capacity);
      const detailParts = [];
      if (hourlyPrice !== null) detailParts.push(`From $${hourlyPrice}/hr`);
      if (capacity) detailParts.push(`Up to ${capacity} readers`);
      return {
        id: `rec-space-${space.id || space.name}`,
        kind: 'spaces',
        badge: `${space.district || 'Reading Space'} · Quiet Space`,
        title: space.name,
        meta: space.openingHours || 'Opening hours vary',
        description: amenities.length
          ? `${amenities.slice(0, 3).join(' · ')}.`
          : space.address || 'A quiet place to read by the hour.',
        detail: detailParts.length ? detailParts.join(' · ') : 'Hourly seating available',
        cta: 'Reserve a Seat',
        to: '/reading-spaces',
        tone: 'brown',
        icon: LampDesk,
      };
    });

    const studioCards = hubs.slice(0, MAX_PER_SECTION).map((hub) => {
      const catNames = (hub.hobbyCategoryIds || [])
        .map((id) => categories.find((c) => c.categoryId === id)?.name)
        .filter(Boolean)
        .slice(0, 2)
        .join(' · ');
      return {
        id: `rec-hub-${hub.hubId}`,
        kind: 'studios',
        badge: 'Hobby Hub Studio',
        title: hub.hubName,
        meta: hub.location,
        description: hub.summary,
        detail: `${catNames || 'Creative studio'} · ${hub.openingHours}`,
        cta: 'See Available Rooms',
        to: `/hobby-hub?hub=${encodeURIComponent(hub.hubId)}`,
        tone: 'sage',
        icon: Palette,
      };
    });

    if (activeTab === 'books') return bookCards;
    if (activeTab === 'spaces') return spaceCards;
    if (activeTab === 'studios') return studioCards;

    return [bookCards[0], spaceCards[1] || spaceCards[0], studioCards[0]].filter(
      Boolean
    );
  }, [activeTab, categories, hubs, books, spaces]);

  return (
    <section className={styles.section} aria-label="AREA Recommendations">
      <div className={styles.headerRow}>
        <div className={styles.headerCopy}>
          <p className={styles.eyebrow}>
            <Sparkles size={14} aria-hidden="true" />
            <span>
              {isAuthenticated && firstName
                ? `CURATED FOR ${firstName.toUpperCase()}`
                : 'CURATED FOR YOUR NEXT VISIT'}
            </span>
          </p>
          <h2 className={styles.title}>Recommended by AREA</h2>
          <p className={styles.subtitle}>
            Handpicked books, sunlit reading tables, and neighborhood craft studios selected from our community shelves.
          </p>
        </div>

        <div
          className={styles.filterTabs}
          role="tablist"
          aria-label="Recommendation categories"
        >
          {FILTER_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`${styles.tabBtn} ${active ? styles.tabBtnActive : ''}`}
              >
                <Icon size={14} aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className={styles.cardsGrid}>
        {recommendations.map((item) => {
          const Icon = item.icon;
          return (
            <article key={item.id} className={styles.card}>
              <div className={styles.cardTop}>
                <div className={styles.badgeRow}>
                  <span
                    className={`${styles.iconPill} ${
                      item.tone === 'sage'
                        ? styles.toneSage
                        : item.tone === 'brown'
                          ? styles.toneBrown
                          : styles.toneAmber
                    }`}
                    aria-hidden="true"
                  >
                    <Icon size={15} />
                  </span>
                  <span className={styles.kindBadge}>{item.badge}</span>
                </div>

                <h3 className={styles.cardTitle}>{item.title}</h3>
                <p className={styles.cardMeta}>
                  <MapPin size={12} aria-hidden="true" />
                  <span>{item.meta}</span>
                </p>
                <p className={styles.cardDesc}>{item.description}</p>
              </div>

              <div className={styles.cardFooter}>
                <span className={styles.cardDetail}>{item.detail}</span>
                <Link to={item.to} className={styles.cardCta}>
                  <span>{item.cta}</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
