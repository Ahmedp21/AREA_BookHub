import { useCallback, useEffect, useMemo, useState } from 'react';
import { BookCheck, Layers, Plus, Repeat, Search, Tag } from 'lucide-react';
import AccountLayout from '../components/account/AccountLayout';
import {
  AccountErrorState,
  AccountSkeleton,
} from '../components/account/AccountSkeleton';
import EmptyState from '../components/account/EmptyState';
import ListingCard from '../components/sell/ListingCard';
import SellWizard from '../components/sell/SellWizard';
import { useArea } from '../context/AreaContext';
import { Link } from '../context/RouterContext';
import { clientService } from '../services/clientService.js';
import { sellBookService } from '../services/sellBookService.js';
import styles from './AccountSalesPage.module.css';

const FILTER_TABS = [
  { id: 'all', label: 'All' },
  { id: 'Active', label: 'Active' },
  { id: 'Out of Stock', label: 'Out of Stock' },
  { id: 'Paused', label: 'Paused' },
  { id: 'Unlisted', label: 'Unlisted' },
];

/**
 * /account/sales — API-backed Client Listed_Book management with deferred-commit
 * Undo removal.
 */
export default function AccountSalesPage() {
  const { notify, scheduleUndoableAction, isPendingRemoval } = useArea();

  const [tab, setTab] = useState('all');
  const [query, setQuery] = useState('');
  const [editingListing, setEditingListing] = useState(null);
  const [sellerListings, setSellerListings] = useState([]);
  const [derivedStats, setDerivedStats] = useState({
    activeListings: 0,
    totalCopiesListed: 0,
    rentableListings: 0,
  });
  const [salesLoading, setSalesLoading] = useState(true);
  const [salesError, setSalesError] = useState('');

  const refreshSales = useCallback(async () => {
    setSalesLoading(true);
    setSalesError('');
    try {
      const result = await clientService.getMyListings();
      setSellerListings(result.listings);
      setDerivedStats(result.stats);
    } catch (error) {
      setSalesError(error.message || 'Unable to load your Listed_Books.');
    } finally {
      setSalesLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSales();
  }, [refreshSales]);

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

  if (editingListing) {
    return (
      <AccountLayout
        title="Edit Listed Book"
        subtitle={`Editing Listing #${editingListing.listingId} in the same three-step Sell Book wizard.`}
        headerAction={
          <button
            type="button"
            onClick={() => setEditingListing(null)}
            className={styles.primaryCta}
          >
            <span>Back to My Listings</span>
          </button>
        }
      >
        <SellWizard
          key={editingListing.listingId}
          existingListing={editingListing}
          editListingId={editingListing.listingId}
          onSaved={() => refreshSales()}
          onDone={() => setEditingListing(null)}
          onCancel={() => setEditingListing(null)}
        />
      </AccountLayout>
    );
  }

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
      {/* Summary counts returned with the Client's listings */}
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
        ) : salesError && sellerListings.length === 0 ? null : filtered.length === 0 ? (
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
                onEdit={(id) => {
                  const editListing = sellerListings.find(
                    (item) => item.listingId === id
                  );
                  if (editListing) setEditingListing(editListing);
                }}
                onToggleStatus={async (item) => {
                  const nextStatus = item.status === 'Active' ? 'Paused' : 'Active';
                  setSalesLoading(true);
                  setSalesError('');
                  try {
                    await sellBookService.update(item.listingId, {
                      ...item,
                      status: nextStatus,
                    });
                    notify(`Listing ${item.listingId} set to ${nextStatus}`);
                    await refreshSales();
                  } catch (error) {
                    setSalesError(error.message || 'Unable to update this listing.');
                    setSalesLoading(false);
                    notify(
                      error.message || 'Unable to update this listing.',
                      'error'
                    );
                  }
                }}
                onRemove={(item) => {
                  scheduleUndoableAction({
                    key: `listed-book:${item.listingId}`,
                    label: `Listed_Book "${item.title}" removed`,
                    commit: async () => {
                      setSalesLoading(true);
                      setSalesError('');
                      try {
                        await clientService.deleteMyListing(item.listingId);
                        await refreshSales();
                      } catch (error) {
                        setSalesError(error.message || 'Unable to delete this listing.');
                        setSalesLoading(false);
                        notify(
                          error.message || 'Unable to delete this listing.',
                          'error'
                        );
                      }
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
