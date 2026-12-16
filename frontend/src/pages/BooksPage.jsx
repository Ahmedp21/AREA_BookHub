import { useEffect, useMemo, useState } from 'react';
import {
  BookMarked,
  BookOpen,
  Building2,
  MapPin,
  Phone,
  Search,
  ShoppingBag,
  Tag,
  X,
} from 'lucide-react';
import { useArea } from '../context/AreaContext';
import { useAuth } from '../context/AuthContext';
import { Link, useRouter } from '../context/RouterContext';
import { booksService } from '../services/booksService';
import { daysBetween, getTodayIso, offsetIso } from '../utils/clock';
import styles from './BooksPage.module.css';

const MODE_TABS = [
  { id: 'read', label: 'Read Online', icon: BookOpen },
  { id: 'buy', label: 'Buy Books', icon: ShoppingBag },
  { id: 'borrow', label: 'Borrow & Reserve', icon: BookMarked },
];

export default function BooksPage() {
  const { searchParams, navigate } = useRouter();
  const { addToCart, dismissCartFeedback, notify } = useArea();
  const { isAuthenticated } = useAuth();

  const tabParam = searchParams.get('tab');
  const queryParam = searchParams.get('search') || '';
  const listingParam = searchParams.get('listing') || '';
  const initialTab =
    tabParam === 'buy' || tabParam === 'borrow' || tabParam === 'read'
      ? tabParam
      : 'read';

  const [mode, setMode] = useState(initialTab);
  const [query, setQuery] = useState(queryParam);
  const [category, setCategory] = useState('All');

  // Catalog loaded from GET /api/books with local/mock fallback.
  const [catalogBooks, setCatalogBooks] = useState(() =>
    booksService.getCatalogSnapshot()
  );
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState('');
  const [catalogReload, setCatalogReload] = useState(0);

  // Right-side "Where to get it" Sidebar state (shown only in Borrow & Reserve mode)
  const [sourcesBook, setSourcesBook] = useState(null);
  const [sourcesSort, setSourcesSort] = useState('price');
  const [sourcesLoading, setSourcesLoading] = useState(false);
  const [sourcesError, setSourcesError] = useState('');
  const [detailTick, setDetailTick] = useState(0);

  // Borrow & Reserve duration modal targeting a specific Listing_ID
  const [borrowTarget, setBorrowTarget] = useState(null);
  const [borrowWeeks, setBorrowWeeks] = useState(2);
  const [borrowStartDate, setBorrowStartDate] = useState(getTodayIso);
  const [borrowEndDate, setBorrowEndDate] = useState(() =>
    offsetIso(7, getTodayIso())
  );

  useEffect(() => {
    if (tabParam === 'read' || tabParam === 'buy' || tabParam === 'borrow') {
      setMode(tabParam);
      if (tabParam !== 'borrow') {
        setSourcesBook(null);
      }
    }
  }, [tabParam]);

  useEffect(() => {
    if (queryParam) setQuery(queryParam);
  }, [queryParam]);

  useEffect(() => {
    if (!sourcesBook && !borrowTarget) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        if (borrowTarget) setBorrowTarget(null);
        else setSourcesBook(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sourcesBook, borrowTarget]);

  const handleModeChange = (nextMode) => {
    setMode(nextMode);
    setBorrowTarget(null);
    dismissCartFeedback();
    if (nextMode !== 'borrow') {
      setSourcesBook(null);
    }
    navigate(`/books?tab=${nextMode}`, { replace: true, scrollToTop: false });
  };

  useEffect(() => {
    let cancelled = false;
    setCatalogLoading(true);
    setCatalogError('');
    booksService
      .loadCatalog()
      .then((books) => {
        if (cancelled) return;
        setCatalogBooks(books);
        setDetailTick((t) => t + 1);
      })
      .catch((err) => {
        if (cancelled) return;
        setCatalogError(err?.message || 'Unable to load books from the server.');
        setCatalogBooks(booksService.getCatalogSnapshot());
      })
      .finally(() => {
        if (!cancelled) setCatalogLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [catalogReload]);

  const openSourcesBook = (book) => {
    dismissCartFeedback();
    setSourcesBook(book);
    setSourcesSort('price');
    setSourcesError('');
    setSourcesLoading(true);
    booksService
      .loadBookById(book.bookId)
      .then((detail) => {
        if (!detail?.book) return;
        setSourcesBook((current) =>
          current && String(current.bookId) === String(book.bookId)
            ? detail.book
            : current
        );
        setDetailTick((t) => t + 1);
      })
      .catch((err) => {
        setSourcesError(err?.message || 'Unable to load the latest book details.');
      })
      .finally(() => {
        setSourcesLoading(false);
      });
  };

  useEffect(() => {
    if (!listingParam) return;
    const sourceBook = catalogBooks.find((book) =>
      booksService
        .getSourcesForBook(book.bookId)
        .some((source) => String(source.listingId) === String(listingParam))
    );
    if (!sourceBook) return;

    setMode('borrow');
    setQuery(sourceBook.title);
    openSourcesBook(sourceBook);
  }, [catalogBooks, listingParam]);

  const categoryOptions = useMemo(
    () => booksService.getCategoryOptions(catalogBooks),
    [catalogBooks]
  );

  const filteredBooks = useMemo(() => {
    return catalogBooks.filter((book) => {
      if (!book || typeof book !== 'object') return false;
      const title = String(book.title ?? book.bookName ?? '').trim();
      const author = String(book.author ?? book.authorName ?? '').trim();
      const categories = Array.isArray(book.categories) ? book.categories : [];
      const categoryName = String(
        book.categoryName ?? book.category ?? categories[0] ?? ''
      ).trim();
      if (!title) return false;

      const sources = booksService.getSourcesForBook(book.bookId ?? book.id, {
        sortBy: 'price',
      });
      const hasRent = sources.some((s) => s.rentCapability);

      if (mode === 'read' && book.digitalOrPhysical === 'Physical') return false;
      if (mode === 'buy' && sources.length === 0) return false;
      if (mode === 'borrow' && !hasRent) return false;

      if (category !== 'All') {
        const bookCategories = categories.length ? categories : [categoryName];
        const matchesCategory = bookCategories.some(
          (item) => String(item).trim().toLowerCase() === category.toLowerCase()
        );
        if (!matchesCategory) return false;
      }
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        return (
          title.toLowerCase().includes(q) ||
          author.toLowerCase().includes(q) ||
          (categories.length ? categories.join(' ') : categoryName)
            .toLowerCase()
            .includes(q)
        );
      }
      return true;
    });
  }, [catalogBooks, mode, category, query, detailTick]);

  const activeSourcesList = useMemo(() => {
    if (!sourcesBook) return [];
    return booksService.getSourcesForBook(sourcesBook.bookId, {
      sortBy: sourcesSort,
    });
  }, [sourcesBook, sourcesSort, detailTick]);
  const softCopyRentalSource = activeSourcesList.find(
    (source) =>
      source.availableForRent && source.digitalOrPhysical !== 'Physical'
  );

  const handleBuySource = (source, book) => {
    if (!isAuthenticated) {
      notify('Sign in first', 'info');
      return;
    }
    addToCart({
      id: `buy-${source.listingId}`,
      kind: 'book-buy',
      listingId: source.listingId,
      bookId: book.bookId,
      title: book.title,
      author: book.author,
      digitalOrPhysical: source.digitalOrPhysical || book.digitalOrPhysical,
      providerType: source.providerType,
      providerName: source.providerName,
      libraryLocation: source.libraryLocation,
      unitPrice: source.price,
      quantity: 1,
      coverTone: book.coverTone,
      coverAccent: book.coverAccent,
    });
  };

  const openBorrowModal = (source, book, rentalMode = 'softcopy') => {
    dismissCartFeedback();
    setSourcesBook(null);
    setBorrowTarget({ source, book, rentalMode });
    setBorrowWeeks(2);
    if (rentalMode === 'borrow') {
      const startDate = getTodayIso();
      setBorrowStartDate(startDate);
      setBorrowEndDate(offsetIso(7, startDate));
    }
  };

  const todayDate = getTodayIso();
  const borrowDays = borrowStartDate && borrowEndDate
    ? daysBetween(borrowStartDate, borrowEndDate)
    : 0;
  const borrowWeeksCount = borrowDays > 0 ? Math.ceil(borrowDays / 7) : 0;
  const borrowTotal = borrowTarget
    ? Number((borrowWeeksCount * borrowTarget.source.rentPricePerWeek).toFixed(2))
    : 0;
  const borrowDateRangeValid =
    Boolean(borrowStartDate && borrowEndDate) &&
    borrowStartDate >= todayDate &&
    borrowDays >= 1 &&
    borrowDays <= 56;
  const borrowEndDateError = !borrowStartDate
    ? 'Choose a start date.'
    : borrowStartDate < todayDate
      ? 'Start date cannot be in the past.'
      : !borrowEndDate
        ? 'Choose an end date.'
        : borrowDays < 1
          ? 'End date must be at least one day after the start date.'
          : borrowDays > 56
            ? 'End date must be within 8 weeks of the start date.'
            : '';

  const handleBorrowStartDateChange = (startDate) => {
    setBorrowStartDate(startDate);
    if (!startDate) {
      setBorrowEndDate('');
      return;
    }
    const minEndDate = offsetIso(1, startDate);
    const maxEndDate = offsetIso(56, startDate);
    if (!borrowEndDate || borrowEndDate < minEndDate || borrowEndDate > maxEndDate) {
      setBorrowEndDate(offsetIso(7, startDate));
    }
  };

  const handleConfirmBorrow = () => {
    if (!borrowTarget) return;
    if (!isAuthenticated) {
      notify('Sign in first', 'info');
      return;
    }
    if (borrowTarget.rentalMode === 'borrow' && !borrowDateRangeValid) return;
    const { source, book } = borrowTarget;
    if (borrowTarget.rentalMode === 'borrow') {
      addToCart({
        id: `rent-${source.listingId}-${Date.now()}`,
        kind: 'book-borrow',
        rentalMode: 'borrow',
        listingId: source.listingId,
        bookId: book.bookId,
        title: book.title,
        author: book.author,
        digitalOrPhysical: source.digitalOrPhysical || book.digitalOrPhysical,
        providerName: source.providerName,
        format: 'Shared / Library Rental',
        weeklyPrice: source.rentPricePerWeek,
        weeks: borrowWeeksCount,
        startDate: borrowStartDate,
        endDate: borrowEndDate,
        total: borrowTotal,
        coverTone: book.coverTone,
        coverAccent: book.coverAccent,
      });
      setBorrowTarget(null);
      setSourcesBook(null);
      return;
    }

    const startIso = getTodayIso();
    const endIso = offsetIso(borrowWeeks * 7, startIso);
    addToCart({
      id: `rent-${source.listingId}-${Date.now()}`,
      kind: 'book-borrow',
      listingId: source.listingId,
      bookId: book.bookId,
      title: book.title,
      author: book.author,
      digitalOrPhysical: source.digitalOrPhysical || book.digitalOrPhysical,
      providerName: source.providerName,
      format: book.digitalOrPhysical === 'Digital' ? 'Soft Copy Rental' : 'Shared / Library Rental',
      weeklyPrice: source.rentPricePerWeek,
      weeks: borrowWeeks,
      startDate: startIso,
      endDate: endIso,
      coverTone: book.coverTone,
      coverAccent: book.coverAccent,
    });
    setBorrowTarget(null);
    setSourcesBook(null);
  };

  return (
    <div className={styles.page}>
      <div className={styles.headerTop}>
        <header className={styles.header}>
          <p className={styles.headerKicker}>AREA · Catalog</p>
          <h1 className={styles.title}>Browse the Bookshelf</h1>
          <p className={styles.subtitle}>
            Read soft copies online, buy physical editions directly, or inspect available
            pickup &amp; lending sources under Borrow &amp; Reserve.
          </p>
        </header>

        <Link to="/sell/new" className={styles.headerSellBtn}>
          <Tag size={15} aria-hidden="true" />
          <span>List a Book</span>
        </Link>
      </div>

      <div className={styles.controlsRow}>
        <div className={styles.modeTabs} role="tablist" aria-label="Book modes">
          {MODE_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleModeChange(tab.id)}
                className={`${styles.modeTab} ${active ? styles.modeTabActive : ''}`}
              >
                <Icon size={15} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className={styles.searchWrap}>
          <Search size={16} className={styles.searchIcon} aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search books, authors, or categories"
            aria-label="Search books, authors, or categories"
            className={styles.searchInput}
          />
        </div>
      </div>

      <div className={styles.categoryRow} role="group" aria-label="Book categories">
        {categoryOptions.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`${styles.categoryBtn} ${
              category === cat ? styles.categoryBtnActive : ''
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {catalogError && (
        <div className={styles.catalogError} role="alert">
          <span>
            Could not load the live Books catalog: {catalogError} Showing local books instead.
          </span>
          <button
            type="button"
            className={styles.retryBtn}
            onClick={() => setCatalogReload((value) => value + 1)}
          >
            Retry
          </button>
        </div>
      )}

      {catalogLoading && (
        <p className={styles.catalogStatus} role="status">
          Syncing books with the BookHub server…
        </p>
      )}

      {filteredBooks.length === 0 ? (
        <div className={styles.emptyState}>
          <p className={styles.emptyTitle}>No books match your filter</p>
          <p className={styles.emptyDesc}>
            Try switching categories, changing modes, or clearing your search.
          </p>
          {(category !== 'All' || query) && (
            <button
              type="button"
              onClick={() => {
                setCategory('All');
                setQuery('');
              }}
              className={styles.resetBtn}
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <div className={styles.grid}>
          {filteredBooks.map((book) => {
            const sources = booksService.getSourcesForBook(book.bookId, {
              sortBy: 'price',
            });
            const firstAvailable = sources.find((s) => s.availableForBuy) || sources[0];
            const firstRentable = sources.find((s) => s.availableForRent);
            const isDigitalOnly = book.digitalOrPhysical === 'Digital';

            return (
              <article key={book.bookId} className={styles.card}>
                <div>
                  <div
                    className={styles.cover}
                    style={{
                      backgroundColor: book.coverTone,
                      color: book.coverAccent,
                    }}
                  >
                    <div className={styles.coverSpine} aria-hidden="true" />
                    <div className={styles.coverContent}>
                      <span className={styles.coverTag}>{book.categoryName}</span>
                      <p className={styles.coverTitle}>{book.title}</p>
                      <p className={styles.coverAuthor}>{book.author}</p>
                    </div>
                  </div>

                  <div className={styles.badges}>
                    <span className={styles.catBadge}>{book.categoryName}</span>
                    <span className={styles.conditionBadge}>
                      {book.digitalOrPhysical === 'Digital' ? 'Soft Copy' : book.digitalOrPhysical}
                    </span>
                    <Link
                      to={`/sell/new?bookId=${encodeURIComponent(book.bookId)}&title=${encodeURIComponent(book.title)}&author=${encodeURIComponent(book.author)}&category=${encodeURIComponent(book.categoryName)}`}
                      className={styles.sellShortcut}
                    >
                      <Tag size={11} aria-hidden="true" />
                      <span>Sell copy</span>
                    </Link>
                  </div>

                  <h2 className={styles.bookTitle}>{book.title}</h2>
                  <p className={styles.bookAuthor}>{book.author}</p>
                  <p className={styles.bookSummary}>{book.description}</p>
                </div>

                <div className={`${styles.cardFooter} ${mode === 'read' ? styles.cardFooterRead : ''}`}>
                  {mode !== 'read' && (
                    <div>
                    <span className={styles.price}>
                      {mode === 'borrow' && firstRentable
                        ? `$${Number(firstRentable.rentPricePerWeek).toFixed(2)}/wk`
                        : firstAvailable
                          ? `$${Number(firstAvailable.price).toFixed(2)}`
                          : 'Unavailable'}
                    </span>
                    {mode === 'borrow' && !isDigitalOnly && (
                      <p className={styles.sourceCount}>
                        {sources.length} source{sources.length === 1 ? '' : 's'}
                      </p>
                    )}
                    </div>
                  )}

                  <div className={styles.footerActions}>
                    {/* Primary action strictly scoped by current mode */}
                    {mode === 'read' ? (
                      <Link
                        to={`/read/${encodeURIComponent(firstAvailable.listingId)}`}
                        className={styles.actionBtn}
                      >
                        <BookOpen size={14} aria-hidden="true" />
                        <span>Open Soft Copy</span>
                      </Link>
                    ) : mode === 'buy' ? (
                      <button
                        type="button"
                        disabled={!firstAvailable?.availableForBuy}
                        onClick={() =>
                          firstAvailable && handleBuySource(firstAvailable, book)
                        }
                        className={styles.actionBtn}
                      >
                        <ShoppingBag size={14} aria-hidden="true" />
                        <span>
                          {firstAvailable?.availableForBuy ? 'Add to cart' : 'Out of Stock'}
                        </span>
                      </button>
                    ) : isDigitalOnly ? (
                      firstRentable ? (
                        <button
                          type="button"
                          onClick={() => openBorrowModal(firstRentable, book)}
                          className={styles.actionBtn}
                        >
                          <BookMarked size={14} aria-hidden="true" />
                          <span>Rent Soft Copy</span>
                        </button>
                      ) : null
                    ) : (
                      <button
                        type="button"
                        onClick={() => openSourcesBook(book)}
                        className={styles.actionBtn}
                      >
                        <MapPin size={14} aria-hidden="true" />
                        <span>Where to get it</span>
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Borrow & Reserve Only: Right-Side Slide-Over Sidebar ("Where to get it") */}
      {sourcesBook && mode === 'borrow' && (
        <div
          className={styles.sourcesBackdrop}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              dismissCartFeedback();
              setSourcesBook(null);
            }
          }}
        >
          <aside
            className={styles.sourcesSidebar}
            role="dialog"
            aria-modal="true"
            aria-labelledby="sources-sidebar-title"
          >
            <div className={styles.modalHeader}>
              <div>
                <p className={styles.modalEyebrow}>Where to get it · Borrow &amp; Reserve</p>
                <h2 id="sources-sidebar-title" className={styles.modalTitle}>
                  {sourcesBook.title}
                </h2>
                <p className={styles.modalAuthor}>
                  {sourcesBook.author} · {sourcesBook.digitalOrPhysical}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  dismissCartFeedback();
                  setSourcesBook(null);
                }}
                aria-label="Close sources sidebar"
                className={styles.modalCloseBtn}
              >
                <X size={18} />
              </button>
            </div>

            {sourcesLoading && (
              <p className={styles.catalogStatus} role="status">
                Loading the latest book details…
              </p>
            )}
            {sourcesError && (
              <p className={styles.inlineError} role="alert">
                {sourcesError}
              </p>
            )}

            {sourcesBook.digitalOrPhysical === 'Both' && softCopyRentalSource && (
              <button
                type="button"
                onClick={() => openBorrowModal(softCopyRentalSource, sourcesBook)}
                className={styles.softCopyOption}
              >
                <BookMarked size={18} aria-hidden="true" />
                <span className={styles.softCopyOptionText}>
                  <strong>Rent Soft Copy</strong>
                  <span>Read digitally right away</span>
                </span>
                <strong className={styles.softCopyOptionPrice}>
                  ${Number(softCopyRentalSource.rentPricePerWeek).toFixed(2)}/wk
                </strong>
              </button>
            )}

            <div className={styles.sourcesControls}>
              <label className={styles.sortField}>
                <span>Sort by:</span>
                <select
                  value={sourcesSort}
                  onChange={(e) => setSourcesSort(e.target.value)}
                >
                  <option value="price">Lowest Price</option>
                  <option value="nearest">Nearest Library</option>
                </select>
              </label>
            </div>

            {activeSourcesList.length === 0 ? (
              <div className={styles.emptySources}>
                <p>No active Listed_Books currently provide this title.</p>
              </div>
            ) : (
              <div className={styles.sourcesList}>
                {activeSourcesList.map((src) => {
                  const disabled = !src.availableForBuy;
                  return (
                    <article
                      key={src.listingId}
                      className={`${styles.sourceRow} ${disabled ? styles.sourceRowDisabled : ''}`}
                    >
                      <div className={styles.sourceInfo}>
                        <div className={styles.sourceTitleLine}>
                          <Building2 size={15} aria-hidden="true" />
                          <strong>{src.providerName}</strong>
                          <span className={styles.sourceBadge}>{src.status}</span>
                        </div>
                        <p className={styles.sourceDetail}>
                          <MapPin size={13} aria-hidden="true" /> {src.libraryLocation}
                        </p>
                        <p className={styles.sourceDetail}>
                          <Phone size={13} aria-hidden="true" /> {src.phone}
                        </p>
                        <p className={styles.sourceMetrics}>
                          <span>Listing: {src.listingId}</span>
                          <span>Qty: {src.quantity}</span>
                          <span>Buy: ${src.price.toFixed(2)}</span>
                          <span>
                            {src.rentCapability
                              ? `Rent: $${src.rentPricePerWeek.toFixed(2)}/wk`
                              : 'No Rent'}
                          </span>
                        </p>
                        {disabled && (
                          <p className={styles.disabledReason}>{src.disabledReason}</p>
                        )}
                      </div>

                      <div className={styles.sourceActions}>
                        {src.rentCapability && (
                          <button
                            type="button"
                            disabled={!src.availableForRent}
                            onClick={() => openBorrowModal(src, sourcesBook, 'borrow')}
                            className={styles.sourceBuyBtn}
                          >
                            <BookMarked size={14} aria-hidden="true" />
                            <span>Borrow</span>
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={disabled}
                          onClick={() => handleBuySource(src, sourcesBook)}
                          className={styles.sourceRentBtn}
                        >
                          <ShoppingBag size={14} aria-hidden="true" />
                          <span>Add to cart</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </aside>
        </div>
      )}

      {/* Borrow & Reserve Rental Modal */}
      {borrowTarget && (
        <div
          className={styles.modalBackdrop}
          role="dialog"
          aria-modal="true"
          aria-labelledby="borrow-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setBorrowTarget(null);
          }}
        >
          <div className={styles.borrowModal}>
            <div className={styles.modalHeader}>
              <div>
                <p className={styles.modalEyebrow}>
                  Rent · {borrowTarget.source.providerName} ({borrowTarget.source.listingId})
                </p>
                <h2 id="borrow-modal-title" className={styles.modalTitle}>
                  {borrowTarget.book.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setBorrowTarget(null)}
                aria-label="Close borrow dialog"
                className={styles.modalCloseBtn}
              >
                <X size={18} />
              </button>
            </div>

            {borrowTarget.rentalMode === 'borrow' ? (
              <div style={{ marginTop: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.86rem', fontWeight: 600 }}>
                  <span>Start Date</span>
                  <input
                    type="date"
                    value={borrowStartDate}
                    min={todayDate}
                    onChange={(e) => handleBorrowStartDateChange(e.target.value)}
                    className={styles.dateInput}
                  />
                </label>

                <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.86rem', fontWeight: 600 }}>
                  <span>End Date</span>
                  <input
                    type="date"
                    value={borrowEndDate}
                    min={borrowStartDate ? offsetIso(1, borrowStartDate) : undefined}
                    max={borrowStartDate ? offsetIso(56, borrowStartDate) : undefined}
                    onChange={(e) => setBorrowEndDate(e.target.value)}
                    className={styles.dateInput}
                    aria-invalid={Boolean(borrowEndDateError)}
                    aria-describedby="borrow-end-date-error"
                  />
                  {borrowEndDateError && (
                    <span id="borrow-end-date-error" className={styles.fieldError}>
                      {borrowEndDateError}
                    </span>
                  )}
                </label>

                <p className={styles.modalAuthor}>
                  {borrowDateRangeValid ? `${borrowDays} days · ${borrowWeeksCount} weeks` : 'Choose a valid rental period.'}
                </p>

                <div className={styles.totalBox}>
                  <span>Rental Total</span>
                  <strong className={styles.totalAmount}>
                    ${borrowTotal.toFixed(2)}
                  </strong>
                </div>

                <button
                  type="button"
                  onClick={handleConfirmBorrow}
                  disabled={!borrowDateRangeValid}
                  className={styles.confirmBtn}
                >
                  Add Rental to Cart
                </button>
              </div>
            ) : (
              <div style={{ marginTop: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.86rem', fontWeight: 600 }}>
                  <span>
                    Rental Duration (Weeks at ${borrowTarget.source.rentPricePerWeek}/wk)
                  </span>
                  <select
                    value={borrowWeeks}
                    onChange={(e) => setBorrowWeeks(Number(e.target.value))}
                    className={styles.dateInput}
                  >
                    {[1, 2, 3, 4].map((w) => (
                      <option key={w} value={w}>
                        {w} week{w > 1 ? 's' : ''} — $
                        {(w * borrowTarget.source.rentPricePerWeek).toFixed(2)}
                      </option>
                    ))}
                  </select>
                </label>

                <p className={styles.modalAuthor}>
                  Start_Date: <strong>{getTodayIso()}</strong> · End_Date:{' '}
                  <strong>{offsetIso(borrowWeeks * 7, getTodayIso())}</strong>
                </p>

                <div className={styles.totalBox}>
                  <span>Rental Total</span>
                  <strong className={styles.totalAmount}>
                    ${(borrowWeeks * borrowTarget.source.rentPricePerWeek).toFixed(2)}
                  </strong>
                </div>

                <button
                  type="button"
                  onClick={handleConfirmBorrow}
                  className={styles.confirmBtn}
                >
                  Add Rental to Cart
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
