import { useMemo, useState } from 'react';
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
import { Link } from '../../context/RouterContext';
import { BOOKS, getReadingSpaces } from '../../data/catalog';
import { HOBBY_CATEGORIES } from '../../data/hobbyData';
import { hobbyService } from '../../services/hobbyService';
import styles from './RecommendationsSection.module.css';

const FILTER_TABS = [
  { id: 'all', label: 'All Picks', icon: Compass },
  { id: 'books', label: 'Books', icon: BookOpen },
  { id: 'spaces', label: 'Reading Spaces', icon: LampDesk },
  { id: 'studios', label: 'Hobby Studios', icon: Palette },
];

export default function RecommendationsSection() {
  const { isAuthenticated, user } = useAuth();
  const [activeTab, setActiveTab] = useState('all');

  const firstName = user?.name?.trim().split(/\s+/)[0] || '';

  const recommendations = useMemo(() => {
    const featuredBooks = [
      BOOKS[0], // Modern Watercolor Studies
      BOOKS[1], // Cosmos & Quiet Hours
      BOOKS[3], // Light in Timber Rooms
    ].filter(Boolean);

    const featuredSpaces = getReadingSpaces().slice(0, 3);
    const featuredHubs = hobbyService.getHubs().slice(0, 3);

    const bookCards = featuredBooks.map((book) => ({
      id: `rec-book-${book.id}`,
      kind: 'books',
      badge: `${book.category} · Book Pick`,
      title: book.title,
      meta: book.author,
      description: book.summary,
      detail: book.weeklyBorrowPrice
        ? `Buy $${book.buyPrice} · Borrow $${book.weeklyBorrowPrice}/wk`
        : `Buy $${book.buyPrice}`,
      cta: 'View in Books',
      to: `/books?search=${encodeURIComponent(book.title)}`,
      tone: 'amber',
      icon: BookOpen,
    }));

    const spaceCards = featuredSpaces.map((space) => ({
      id: `rec-space-${space.id}`,
      kind: 'spaces',
      badge: `${space.district} · Quiet Space`,
      title: space.name,
      meta: space.openingHours,
      description: `${space.amenities.slice(0, 3).join(' · ')}.`,
      detail: `From $${space.hourlyPrice}/hr · Up to ${space.capacity} readers`,
      cta: 'Reserve a Seat',
      to: '/reading-spaces',
      tone: 'brown',
      icon: LampDesk,
    }));

    const studioCards = featuredHubs.map((hub) => {
      const catNames = (hub.Hobby_Category_IDs || [])
        .map((id) => HOBBY_CATEGORIES.find((c) => c.Category_ID === id)?.Name)
        .filter(Boolean)
        .slice(0, 2)
        .join(' · ');
      return {
        id: `rec-hub-${hub.Hub_ID}`,
        kind: 'studios',
        badge: 'Hobby Hub Studio',
        title: hub.Hub_Name,
        meta: hub.Location,
        description: hub.Summary,
        detail: `${catNames || 'Creative studio'} · ${hub.Opening_Hours}`,
        cta: 'See Available Rooms',
        to: `/hobby-hub/rooms?hub=${encodeURIComponent(hub.Hub_ID)}`,
        tone: 'sage',
        icon: Palette,
      };
    });

    if (activeTab === 'books') return bookCards;
    if (activeTab === 'spaces') return spaceCards;
    if (activeTab === 'studios') return studioCards;

    return [bookCards[0], spaceCards[1] || spaceCards[0], studioCards[0]].filter(Boolean);
  }, [activeTab]);

  return (
    <section
      className={styles.section}
      aria-label="AREA Recommendations"
    >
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
