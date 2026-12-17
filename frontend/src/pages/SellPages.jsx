import { useEffect, useState } from 'react';
import HowItWorks from '../components/sell/HowItWorks';
import SellHero from '../components/sell/SellHero';
import SellWizard from '../components/sell/SellWizard';
import { useAuth } from '../context/AuthContext';
import { Link, useRouter } from '../context/RouterContext';
import { clientService } from '../services/clientService.js';
import styles from './SellPages.module.css';

/**
 * /sell (and /sell-a-book) — Community Listed_Book exchange landing page.
 */
export function SellLandingPage() {
  const scrollToHowItWorks = () => {
    const el = document.getElementById('how-it-works');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className={styles.page}>
      <SellHero onHowItWorksClick={scrollToHowItWorks} />
      <HowItWorks />
    </div>
  );
}

/**
 * /sell/new — Protected multi-step wizard for creating or editing a Book + Listed_Book.
 */
export function SellWizardPage() {
  const { searchParams, state } = useRouter();
  const { sellerListings } = useAuth();

  const editId = searchParams.get('edit');
  const routeListing = state?.editListing;
  const contextListing = editId
    ? routeListing?.listingId === editId
      ? routeListing
      : sellerListings.find((item) => item.listingId === editId) || null
    : null;
  const [fetchedListing, setFetchedListing] = useState(null);
  const [editLoading, setEditLoading] = useState(
    Boolean(editId && !contextListing)
  );

  useEffect(() => {
    if (!editId || contextListing) {
      setFetchedListing(null);
      setEditLoading(false);
      return undefined;
    }
    let active = true;
    setEditLoading(true);
    clientService
      .getMyListings()
      .then((result) => {
        if (!active) return;
        setFetchedListing(
          result.listings.find((item) => item.listingId === editId) || null
        );
      })
      .catch(() => {
        if (active) setFetchedListing(null);
      })
      .finally(() => {
        if (active) setEditLoading(false);
      });
    return () => {
      active = false;
    };
  }, [editId, contextListing]);

  const existingListing = contextListing || fetchedListing;

  const prefill = {
    bookId: searchParams.get('bookId') || '',
    title: searchParams.get('title') || '',
    author: searchParams.get('author') || '',
    category: searchParams.get('category') || '',
  };

  if (editId && editLoading) {
    return (
      <div className={styles.wizardPage}>
        <p role="status">Loading listing…</p>
      </div>
    );
  }

  if (editId && !existingListing) {
    return (
      <div className={styles.wizardPage}>
        <p role="alert">The listing you are trying to edit could not be found.</p>
        <p>
          <Link to="/account/sales">Back to My Listings</Link>
        </p>
      </div>
    );
  }

  return (
    <div className={styles.wizardPage}>
      <SellWizard
        key={existingListing?.listingId || editId || `${prefill.bookId}-${prefill.title}`}
        prefill={prefill}
        existingListing={existingListing}
        editListingId={editId || null}
      />
    </div>
  );
}
