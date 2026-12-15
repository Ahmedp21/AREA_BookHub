import { useMemo, useState } from 'react';
import { BookCheck, Layers, Plus, Repeat, Search, Tag } from 'lucide-react';
import AccountLayout from '../components/account/AccountLayout';
import {
  AccountErrorState,
  AccountSkeleton,
} from '../components/account/AccountSkeleton';
import EmptyState from '../components/account/EmptyState';
import ListingCard from '../components/sell/ListingCard';
import { useArea } from '../context/AreaContext';
import { useAuth } from '../context/AuthContext';
import { Link, useRouter } from '../context/RouterContext';
import { computeDerivedListingStats } from '../services/sellService';
import styles from './AccountSalesPage.module.css';

const FILTER_TABS = [
  { id: 'all', label: 'All' },
  { id: 'Available', label: 'Available' },
  { id: 'Paused', label: 'Paused' },
];

/**
 * /account/sales — Client's Private Seller Listed_Book management with derived
 * read-only counts and deferred-commit Undo removal.
 */
export default function AccountSalesPage() {
  const {
    sellerListings,
    salesLoading,
    salesError,
    refreshSales,
    updateSellListing,
    deleteSellListing,
  } = useAuth();
  const { notify, scheduleUndoableAction, isPendingRemoval } = useArea();
  const { navigate } = useRouter();

  const [tab, setTab] = useState('all');
  const [query, setQuery] = useState('');

  const derivedStats = useMemo(
    () => computeDerivedListingStats(sellerListings),
    [sellerListings]
  );

  const filtered = useMemo(() => {
    return sellerListings.filter((item) => {
      if (tab !== 'all' && item.status !== tab) return false;
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        return (
          item.title.toLowerCase().includes(q) ||
          item.author.toLowerCase().includes(q) ||
          item.listingId.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [sellerListings, tab, query]);

  return (
    <AccountLayout
      title="My Listed Books"
      subtitle="Manage the Books and Listed_Books you offer as a Private seller."
      headerAction={
        <Link to="/sell/new" className={styles.primaryCta}>
          <Plus size={15} aria-hidden="true" />
          <span>List a Book</span>
        </Link>
      }
    >
      {/* Derived read-only summary counts computed directly from Listed_Book */}
      <section className={styles.summaryGrid} aria-label="Derived listing counts">
        <div className={styles.statCard}>
          <span className={styles.statIcon} aria-hidden="true">
            <BookCheck size={18} />
          </span>
          <div>
            <p className={styles.statLabel}>Available Listings</p>
            <p className={styles.statValue}>{derivedStats.activeListings}</p>
          </div>
        </div>

        <div className={styles.statCard}>
          <span className={styles.statIcon} aria-hidden="true">
            <Layers size={18} />
          </span>
          <div>
            <p className={styles.statLabel}>Copies in Stock</p>
            <p className={styles.statValue}>{derivedStats.totalCopiesListed}</p>
          </div>
        </div>

        <div className={`${styles.statCard} ${styles.statCardHighlight}`}>
          <span className={styles.statIcon} aria-hidden="true">
            <Repeat size={18} />
          </span>
          <div>
            <p className={styles.statLabel}>Rentable Listings</p>
            <p className={styles.statValue}>{derivedStats.rentableListings}</p>
          </div>
        </div>
      </section>

      {salesError && (
        <AccountErrorState
          message={salesError}
          onRetry={() => refreshSales()}
        />
      )}

      <section className={styles.listCard} aria-label="Listed books">
        <div className={styles.controlsRow}>
          <div className={styles.tabBar} role="tablist" aria-label="Listing status filter">
            {FILTER_TABS.map((t) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTab(t.id)}
                  className={`${styles.tabBtn} ${active ? styles.tabBtnActive : ''}`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>

          <div className={styles.searchWrap}>
            <Search size={15} className={styles.searchIcon} aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search title, author, or Listing_ID..."
              aria-label="Search your listings"
              className={styles.searchInput}
            />
          </div>
        </div>

        {salesLoading ? (
          <AccountSkeleton rows={3} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Tag}
            title={
              query.trim()
                ? 'No listings match your search'
                : 'No Listed_Books yet'
            }
            description="Create a Listed_Book for any Book to sell or rent copies as a Private seller."
            actionLabel="List a Book"
            actionTo="/sell/new"
          />
        ) : (
          <div className={styles.listStack}>
            {filtered.map((listing) => (
              <ListingCard
                key={listing.listingId}
                listing={listing}
                pendingRemoval={isPendingRemoval(`listed-book:${listing.listingId}`)}
                onEdit={(id) => navigate(`/sell/new?edit=${encodeURIComponent(id)}`)}
                onToggleStatus={async (item) => {
                  const nextStatus = item.status === 'Available' ? 'Paused' : 'Available';
                  await updateSellListing(item.listingId, { status: nextStatus });
                  notify(`Listing ${item.listingId} set to ${nextStatus}`);
                }}
                onRemove={(item) => {
                  scheduleUndoableAction({
                    key: `listed-book:${item.listingId}`,
                    label: `Listed_Book "${item.title}" removed`,
                    commit: async () => {
                      await deleteSellListing(item.listingId);
                    },
                  });
                }}
              />
            ))}
          </div>
        )}
      </section>
    </AccountLayout>
  );
}
