import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  RotateCcw,
  Save,
  Send,
} from 'lucide-react';
import { useArea } from '../../context/AreaContext';
import { useAuth } from '../../context/AuthContext';
import { Link, useRouter } from '../../context/RouterContext';
import {
  LISTED_BOOK_STATUSES,
  sellService,
} from '../../services/sellService';
import { normalizeListingStatus } from '../../utils/listingStatuses';
import { sellBookService } from '../../services/sellBookService.js';
import WizardStepper from './WizardStepper';
import styles from './SellWizard.module.css';

const WIZARD_STEPS = [
  { id: 'book', label: 'Book Details' },
  { id: 'terms', label: 'Listing Terms' },
  { id: 'review', label: 'Review' },
];

function createInitialBookDetails() {
  return {
    bookId: '',
    title: '',
    author: '',
    categoryName: '',
    digitalOrPhysical: 'Physical',
    description: '',
  };
}

function createInitialForm(prefill = {}) {
  return {
    ...createInitialBookDetails(),
    bookId: prefill.bookId || '',
    title: prefill.title || '',
    author: prefill.author || '',
    categoryName: prefill.category || '',
    url: '',
    price: '15',
    quantity: 1,
    status: 'Active',
    rentCapability: false,
    rentPricePerWeek: '4',
    acceptedTerms: false,
  };
}

function mapBookFormat(format) {
  const normalized = String(format || '').trim().toLowerCase();
  if (normalized.includes('both')) return 'Both';
  if (normalized.includes('digital')) return 'Digital';
  return 'Physical';
}

function normalizeCategoryName(value) {
  return String(value ?? '').trim().toLowerCase();
}

/**
 * 3-Step Sell / List Book Wizard mapped strictly to Book + Listed_Book under Provider(type='Client').
 */
export default function SellWizard({
  prefill = {},
  existingListing = null,
  editListingId = null,
  onSaved,
  onDone,
  onCancel,
}) {
  const { user } = useAuth();
  const { notify } = useArea();
  const { navigate } = useRouter();

  const editingListingId = existingListing?.listingId || editListingId || '';
  const isEditing = Boolean(editingListingId);
  const hasPrefill = Boolean(prefill.title || prefill.author || prefill.bookId);
  const wizardSteps = WIZARD_STEPS.map((item) =>
    item.id === 'review'
      ? {
          ...item,
          label: isEditing ? 'Review & Edit' : 'Review & Publish',
        }
      : item
  );

  const [step, setStep] = useState(0);
  const [catalogBooks, setCatalogBooks] = useState([]);
  const [catalogCategories, setCatalogCategories] = useState([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState('');
  const [matchedBookError, setMatchedBookError] = useState('');
  const editBookHydrationStarted = useRef(false);
  const userChangedBookMatch = useRef(false);
  const initialEditFormat = existingListing
    ? mapBookFormat(existingListing.digitalOrPhysical)
    : null;
  const hasExistingCategory = Boolean(
    existingListing?.categoryName || existingListing?.category
  );
  const [formData, setFormData] = useState(() => {
    if (existingListing) {
      return {
        ...createInitialForm(),
        ...existingListing,
        categoryName:
          existingListing.categoryName ||
          existingListing.category ||
          '',
        digitalOrPhysical: initialEditFormat,
        status: (() => {
          const normalized = normalizeListingStatus(existingListing.status);
          return LISTED_BOOK_STATUSES.includes(normalized) ? normalized : 'Active';
        })(),
        price: String(existingListing.price ?? '15'),
        rentPricePerWeek: String(existingListing.rentPricePerWeek ?? '4'),
        acceptedTerms: false,
      };
    }
    const base = createInitialForm(prefill);
    if (!hasPrefill && user?.email) {
      const saved = sellService.loadDraft(user.email);
      if (saved) return { ...base, ...saved };
    }
    return base;
  });

  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedListing, setSubmittedListing] = useState(null);
  const [draftRestored] = useState(
    () => !isEditing && !hasPrefill && Boolean(user?.email && sellService.loadDraft(user.email))
  );

  const databaseCategories = useMemo(() => {
    const categories = catalogCategories.length
      ? catalogCategories
      : catalogBooks.flatMap((book) => book.categories || []);
    return [...new Set(categories)].sort((a, b) => a.localeCompare(b));
  }, [catalogBooks, catalogCategories]);
  const catalogCategoryOptions = useMemo(
    () =>
      databaseCategories.map((categoryName) => ({
        categoryId: categoryName,
        categoryName,
      })),
    [databaseCategories]
  );
  const categoryOptions = useMemo(() => {
    const options = [...catalogCategoryOptions];
    if (
      isEditing &&
      formData.categoryName &&
      !options.some(
        (category) =>
          normalizeCategoryName(category.categoryName) ===
          normalizeCategoryName(formData.categoryName)
      )
    ) {
      options.unshift({
        categoryId: formData.categoryName,
        categoryName: formData.categoryName,
      });
    }
    return options;
  }, [catalogCategoryOptions, formData.categoryName, isEditing]);

  useEffect(() => {
    let active = true;
    sellBookService
      .getCatalog()
      .then((catalog) => {
        if (active) {
          setCatalogBooks(catalog.books);
          setCatalogCategories(catalog.categories);
          setCatalogLoading(false);
        }
      })
      .catch((error) => {
        if (active) {
          setCatalogError(error?.message || 'Could not load catalog books.');
          setCatalogLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (isEditing || catalogLoading || catalogError) return;
    if (!formData.categoryName) return;
    const match = catalogCategoryOptions.find(
      (category) =>
        normalizeCategoryName(category.categoryName) ===
        normalizeCategoryName(formData.categoryName)
    );
    if (!match) {
      setFormData((prev) => ({ ...prev, categoryName: '' }));
    } else if (match.categoryName !== formData.categoryName) {
      setFormData((prev) => ({ ...prev, categoryName: match.categoryName }));
    }
  }, [catalogCategoryOptions, catalogError, catalogLoading, formData.categoryName, isEditing]);

  useEffect(() => {
    if (
      !isEditing ||
      catalogLoading ||
      editBookHydrationStarted.current ||
      userChangedBookMatch.current
    ) {
      return;
    }

    editBookHydrationStarted.current = true;
    if (catalogError) return;

    const listingBook = catalogBooks.find(
      (book) =>
        normalizeCategoryName(book.title) === normalizeCategoryName(existingListing.title) &&
        normalizeCategoryName(book.author) === normalizeCategoryName(existingListing.author)
    );
    if (!listingBook) {
      setMatchedBookError("Could not find this listing's book in the catalog.");
      return;
    }

    const suggestedCategory = listingBook.categories?.[0];
    const matchingCategory = catalogCategoryOptions.find(
      (category) =>
        normalizeCategoryName(category.categoryName) ===
        normalizeCategoryName(suggestedCategory)
    );
    setFormData((previous) => ({
      ...previous,
      bookId: listingBook.id,
      categoryName: hasExistingCategory
        ? previous.categoryName
        : matchingCategory?.categoryName ||
          previous.categoryName ||
          categoryOptions[0]?.categoryName ||
          '',
    }));
  }, [
    catalogBooks,
    catalogCategoryOptions,
    catalogError,
    catalogLoading,
    categoryOptions,
    existingListing,
    hasExistingCategory,
    isEditing,
  ]);

  useEffect(() => {
    if (isEditing || submittedListing || !user?.email) return undefined;
    const t = setTimeout(() => {
      sellService.saveDraft(user.email, formData);
    }, 300);
    return () => clearTimeout(t);
  }, [formData, isEditing, submittedListing, user?.email]);

  const updateFields = (patch) => {
    setFormData((prev) => ({ ...prev, ...patch }));
    setErrors((prev) => {
      const next = { ...prev };
      Object.keys(patch).forEach((k) => delete next[k]);
      return next;
    });
  };

  const handleBookMatchChange = (event) => {
    userChangedBookMatch.current = true;
    const selectedBook = catalogBooks.find((book) => book.id === event.target.value);
    setMatchedBookError('');

    if (!selectedBook) {
      updateFields({
        bookId: '',
        title: '',
        author: '',
        categoryName: '',
      });
      return;
    }

    const suggestedCategory = selectedBook.categories?.[0];
    const matchingCategory = catalogCategoryOptions.find(
      (category) =>
        normalizeCategoryName(category.categoryName) ===
        normalizeCategoryName(suggestedCategory)
    );
    updateFields({
      bookId: selectedBook.id,
      title: selectedBook.title,
      author: selectedBook.author,
      categoryName: matchingCategory?.categoryName || '',
    });
  };

  const validateStep = (targetStep) => {
    const errs = {};
    if (targetStep === 0) {
      if (!isEditing) {
        if (!formData.title.trim()) errs.title = 'Enter the book title.';
        if (!formData.author.trim()) errs.author = 'Enter the author name.';
        if (!String(formData.categoryName || '').trim()) {
          errs.categoryName = 'Please select a category.';
        }
        if (!formData.description.trim()) {
          errs.description = 'Enter a short description (and any copy condition notes).';
        }
        if (
          formData.digitalOrPhysical !== 'Physical' &&
          !formData.url.trim()
        ) {
          errs.url = 'Provide the digital reader URL for soft-copy books.';
        }
      }
    } else if (targetStep === 1) {
      const price = Number(formData.price);
      if (!price || price < 1) errs.price = 'Enter a valid Price ($1 or more).';
      if (isEditing) {
        const quantity = Number(formData.quantity);
        if (!Number.isInteger(quantity) || quantity < 1) {
          errs.quantity = 'Quantity must be at least 1 when editing a listing.';
        }
      } else if (Number(formData.quantity) < 0) {
        errs.quantity = 'Quantity cannot be negative.';
      }
      if (formData.rentCapability && Number(formData.rentPricePerWeek) < 1) {
        errs.rentPricePerWeek = 'Enter a weekly rental price ($1 or more).';
      }
    } else if (targetStep === 2) {
      if (!formData.acceptedTerms) {
        errs.acceptedTerms = 'Please confirm that your Book and Listed_Book details are accurate.';
      }
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleNext = () => {
    if (!validateStep(step)) return;
    setStep((s) => Math.min(wizardSteps.length - 1, s + 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBack = () => {
    setStep((s) => Math.max(0, s - 1));
  };

  const lastStep = wizardSteps.length - 1;

  const handleCancel = () => {
    if (onCancel) {
      onCancel();
      return;
    }
    navigate(isEditing ? '/account/sales' : '/sell');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (step !== lastStep) return;
    if (!validateStep(0)) {
      setStep(0);
      return;
    }
    if (!validateStep(1)) {
      setStep(1);
      return;
    }
    if (!validateStep(2)) return;
    setSubmitting(true);
    setSubmitError('');
    try {
      const payload = {
        ...formData,
        price: Number(formData.price),
        quantity: Number(formData.quantity),
        rentPricePerWeek: formData.rentCapability
          ? Number(formData.rentPricePerWeek)
          : 0,
      };
      if (isEditing) {
        if (!editingListingId) {
          throw new Error('The listing ID to edit is missing.');
        }
        const updated = await sellBookService.update(
          editingListingId,
          payload
        );
        setSubmittedListing(updated);
        onSaved?.(updated);
        notify(`Listed_Book ${updated.listingId} updated`);
        return;
      }
      const created = await sellBookService.publish(payload);
      if (user?.email) sellService.clearDraft(user.email);
      setSubmittedListing(created);
      onSaved?.(created);
      notify(`Listed_Book ${created.listingId} published`);
    } catch (err) {
      setSubmitError(err.message || 'Unable to save your Listed_Book.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedListing) {
    return (
      <div className={styles.confirmCard} aria-live="polite">
        <div className={styles.confirmIcon} aria-hidden="true">
          <CheckCircle2 size={34} />
        </div>
        <h1 className={styles.confirmTitle}>
          {isEditing ? 'Listed_Book Updated' : 'Book Listed for Neighborhood Readers'}
        </h1>
        <p className={styles.confirmSub}>
          Listing ID <strong>{submittedListing.listingId}</strong> is{' '}
          {isEditing ? 'updated' : 'published'} as <strong>Private seller</strong> (
          {submittedListing.status}).
        </p>

        <div className={styles.confirmSummary}>
          <div>
            <span>Book</span>
            <strong>{submittedListing.title}</strong>
          </div>
          <div>
            <span>Format</span>
            <strong>{submittedListing.digitalOrPhysical}</strong>
          </div>
          <div>
            <span>Price &amp; Quantity</span>
            <strong>
              ${Number(submittedListing.price).toFixed(2)} · Qty {submittedListing.quantity}
            </strong>
          </div>
          <div>
            <span>Rent Capability</span>
            <strong>
              {submittedListing.rentCapability
                ? `Yes ($${Number(submittedListing.rentPricePerWeek).toFixed(2)}/wk)`
                : 'Purchase only'}
            </strong>
          </div>
        </div>

        <div className={styles.confirmActions}>
          <Link
            to="/account/sales"
            className={styles.primaryBtn}
            onClick={onDone}
          >
            Manage in My Listings
          </Link>
          <Link to="/books" className={styles.secondaryBtn}>
            View in Catalog
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form
      className={styles.wizardCard}
      onSubmit={handleSubmit}
      onKeyDown={(e) => {
        if (
          e.key === 'Enter' &&
          e.target.tagName !== 'TEXTAREA' &&
          e.target.type !== 'submit'
        ) {
          e.preventDefault();
        }
      }}
      noValidate
    >
      <div className={styles.topRow}>
        <div>
          <p className={styles.kicker}>
            {isEditing
              ? `Edit Listed_Book · ${editingListingId}`
              : 'Create Listed_Book (Provider: Client)'}
          </p>
          <h1 className={styles.title}>{wizardSteps[step].label}</h1>
        </div>

        <div className={styles.draftMeta}>
          {draftRestored && (
            <span className={styles.draftBadge}>
              <Save size={12} aria-hidden="true" />
              <span>Draft restored</span>
            </span>
          )}
          {!isEditing && (
            <button
              type="button"
              onClick={() => {
                if (user?.email) sellService.clearDraft(user.email);
                setFormData(createInitialForm());
                setErrors({});
                setStep(0);
                notify('Draft cleared');
              }}
              className={styles.resetLink}
            >
              <RotateCcw size={13} aria-hidden="true" />
              <span>Start fresh</span>
            </button>
          )}
        </div>
      </div>

      <WizardStepper
        steps={wizardSteps}
        currentStep={step}
        onStepSelect={(idx) => {
          if (idx <= step) setStep(idx);
        }}
      />

      <div className={styles.stepStage}>
        {step === 0 && (
          <div className={styles.formGrid}>
            {isEditing && (
              <p className={styles.lockedNote} role="note">
                Book details are locked while editing because the BookHub edit
                endpoint identifies the existing Book by its title and author.
                You can edit the listing terms, status, price, quantity and
                rental option in the next steps.
              </p>
            )}
            <div className={styles.catalogBox}>
              <label className={styles.fieldLabel}>
                <span>Match an existing catalog Book (optional)</span>
                <select
                  value={formData.bookId || ''}
                  onChange={handleBookMatchChange}
                  disabled={isEditing}
                  className={styles.fieldSelect}
                  aria-label="Match an existing catalog book"
                >
                  <option value="">No match (new book)</option>
                  {catalogBooks.map((book) => (
                    <option key={book.id} value={book.id}>
                      {book.title} - {book.author}
                    </option>
                  ))}
                </select>
              </label>
              {catalogLoading && (
                <span className={styles.errorText} role="status">
                  Loading books...
                </span>
              )}
              {catalogError && (
                <span className={styles.errorText} role="alert">
                  {catalogError} Manual entry is available.
                </span>
              )}
              {matchedBookError && (
                <span className={styles.errorText} role="alert">
                  {matchedBookError}
                </span>
              )}
            </div>

            <div className={`${styles.formGrid} ${styles.formGridTwo}`}>
              <label className={styles.fieldLabel}>
                <span>Book Title *</span>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => updateFields({ title: e.target.value })}
                  readOnly={isEditing}
                  placeholder="e.g. Light in Timber Rooms"
                  className={styles.fieldInput}
                />
                {errors.title && <span className={styles.errorText}>{errors.title}</span>}
              </label>

              <label className={styles.fieldLabel}>
                <span>Author *</span>
                <input
                  type="text"
                  value={formData.author}
                  onChange={(e) => updateFields({ author: e.target.value })}
                  readOnly={isEditing}
                  placeholder="e.g. Kenji Sato"
                  className={styles.fieldInput}
                />
                {errors.author && <span className={styles.errorText}>{errors.author}</span>}
              </label>

              <label className={styles.fieldLabel}>
                <span>Book Category *</span>
                <select
                  value={formData.categoryName}
                  onChange={(e) => updateFields({ categoryName: e.target.value })}
                  disabled={isEditing}
                  required
                  className={styles.fieldSelect}
                >
                  <option
                    value=""
                    disabled={Boolean(formData.categoryName)}
                    hidden={Boolean(formData.categoryName)}
                  >
                    Select a category
                  </option>
                  {categoryOptions.map((cat) => (
                    <option key={cat.categoryId} value={cat.categoryName}>
                      {cat.categoryName}
                    </option>
                  ))}
                </select>
                {errors.categoryName && (
                  <span className={styles.errorText}>{errors.categoryName}</span>
                )}
              </label>

              <label className={styles.fieldLabel}>
                <span>Format (Digital_or_Physical) *</span>
                <select
                  value={formData.digitalOrPhysical}
                  onChange={(e) => updateFields({ digitalOrPhysical: e.target.value })}
                  disabled={isEditing}
                  className={styles.fieldSelect}
                >
                  <option value="Physical">Physical</option>
                  <option value="Digital">Digital (Soft copy)</option>
                  <option value="Both">Both (Physical + Digital)</option>
                </select>
              </label>
            </div>

            {formData.digitalOrPhysical !== 'Physical' && (
              <label className={styles.fieldLabel}>
                <span>Book Resource URL (protected behind checkout/rental) *</span>
                <input
                  type="url"
                  value={formData.url}
                  onChange={(e) => updateFields({ url: e.target.value })}
                  readOnly={isEditing}
                  placeholder="https://reader.area.library/books/..."
                  className={styles.fieldInput}
                />
                {errors.url && <span className={styles.errorText}>{errors.url}</span>}
              </label>
            )}

            <label className={styles.fieldLabel}>
              <span>Description &amp; Copy Condition Notes *</span>
              <textarea
                value={formData.description}
                onChange={(e) => updateFields({ description: e.target.value })}
                readOnly={isEditing}
                placeholder="Summarize the book and note any copy condition details (e.g., clean pages, minor spine wear)."
                className={styles.fieldTextarea}
              />
              {errors.description && (
                <span className={styles.errorText}>{errors.description}</span>
              )}
            </label>
          </div>
        )}

        {step === 1 && (
          <div className={`${styles.formGrid} ${styles.formGridTwo}`}>
            <label className={styles.fieldLabel}>
              <span>Sale Price ($) *</span>
              <input
                type="number"
                min="1"
                step="0.5"
                value={formData.price}
                onChange={(e) => updateFields({ price: e.target.value })}
                className={styles.fieldInput}
              />
              {errors.price && <span className={styles.errorText}>{errors.price}</span>}
            </label>

            <label className={styles.fieldLabel}>
              <span>Quantity in Stock *</span>
              <input
                type="number"
                min="0"
                max="50"
                value={formData.quantity}
                onChange={(e) => updateFields({ quantity: Number(e.target.value) })}
                className={styles.fieldInput}
              />
              {errors.quantity && <span className={styles.errorText}>{errors.quantity}</span>}
            </label>

            <label className={styles.fieldLabel}>
              <span>Listed_Book Status</span>
              <select
                value={formData.status}
                onChange={(e) => updateFields({ status: e.target.value })}
                className={styles.fieldSelect}
              >
                {LISTED_BOOK_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </label>

            <div className={styles.fieldLabel}>
              <span>Rental Option (Rent_Capability)</span>
              <label className={styles.termsLabel}>
                <input
                  type="checkbox"
                  checked={Boolean(formData.rentCapability)}
                  onChange={(e) => updateFields({ rentCapability: e.target.checked })}
                />
                <span>Allow readers to rent/borrow this listing per week</span>
              </label>
            </div>

            {formData.rentCapability && (
              <label className={styles.fieldLabel}>
                <span>Rent Price Per Week ($) *</span>
                <input
                  type="number"
                  min="1"
                  step="0.5"
                  value={formData.rentPricePerWeek}
                  onChange={(e) => updateFields({ rentPricePerWeek: e.target.value })}
                  className={styles.fieldInput}
                />
                {errors.rentPricePerWeek && (
                  <span className={styles.errorText}>{errors.rentPricePerWeek}</span>
                )}
              </label>
            )}
          </div>
        )}

        {step === 2 && (
          <div className={styles.reviewWrap}>
            <div className={styles.summaryGrid}>
              <div className={styles.summaryBlock}>
                <h3>Book</h3>
                <p><strong>{formData.title}</strong></p>
                <p>{formData.author} · {formData.categoryName}</p>
                <p>Format: {formData.digitalOrPhysical}</p>
                <p>{formData.description}</p>
              </div>

              <div className={styles.summaryBlock}>
                <h3>Listed_Book (Private seller)</h3>
                <p>Price: <strong>${Number(formData.price || 0).toFixed(2)}</strong></p>
                <p>Quantity: <strong>{formData.quantity}</strong></p>
                <p>Status: <strong>{formData.status}</strong></p>
                <p>
                  Rent Capability:{' '}
                  <strong>
                    {formData.rentCapability
                      ? `Yes · $${Number(formData.rentPricePerWeek || 0).toFixed(2)}/week`
                      : 'Purchase only'}
                  </strong>
                </p>
              </div>
            </div>

            <label className={styles.termsLabel}>
              <input
                type="checkbox"
                checked={formData.acceptedTerms}
                onChange={(e) => updateFields({ acceptedTerms: e.target.checked })}
              />
              <span>
                I confirm these Book and Listed_Book details accurately represent my copies
                and may appear under &ldquo;Where to get it&rdquo; as a Private seller listing.
              </span>
            </label>
            {errors.acceptedTerms && (
              <p className={styles.errorText} role="alert">
                {errors.acceptedTerms}
              </p>
            )}
          </div>
        )}
      </div>

      {submitError && (
        <p className={styles.errorAlert} role="alert">
          {submitError}
        </p>
      )}

      <div className={styles.navBar}>
        {step > 0 ? (
          <button type="button" onClick={handleBack} className={styles.secondaryBtn}>
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Back</span>
          </button>
        ) : (
          <Link to="/sell" className={styles.secondaryBtn}>
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Overview</span>
          </Link>
        )}

        {step < lastStep ? (
          <button type="button" onClick={handleNext} className={styles.primaryBtn}>
            <span>Continue</span>
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        ) : (
          <div className={styles.navActions}>
            <button
              type="button"
              onClick={handleCancel}
              disabled={submitting}
              className={styles.secondaryBtn}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className={styles.primaryBtn}
            >
              <Send size={15} aria-hidden="true" />
              <span>
                {submitting
                  ? isEditing
                    ? 'Updating…'
                    : 'Publishing…'
                  : isEditing
                    ? 'Edit Listed_Book'
                    : 'Publish Listed_Book'}
              </span>
            </button>
          </div>
        )}
      </div>
    </form>
  );
}
