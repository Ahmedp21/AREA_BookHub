import HowItWorks from '../components/sell/HowItWorks';
import SellHero from '../components/sell/SellHero';
import SellWizard from '../components/sell/SellWizard';
import { useAuth } from '../context/AuthContext';
import { useRouter } from '../context/RouterContext';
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
  const existingListing = editId
    ? routeListing?.listingId === editId
      ? routeListing
      : sellerListings.find((item) => item.listingId === editId) || null
    : null;

  const prefill = {
    bookId: searchParams.get('bookId') || '',
    title: searchParams.get('title') || '',
    author: searchParams.get('author') || '',
    category: searchParams.get('category') || '',
  };

  return (
    <div className={styles.wizardPage}>
      <SellWizard
        key={existingListing?.listingId || `${prefill.bookId}-${prefill.title}`}
        prefill={prefill}
        existingListing={existingListing}
      />
    </div>
  );
}
