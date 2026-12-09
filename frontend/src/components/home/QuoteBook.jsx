import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import { loadQuotes } from '../../data/quotes';
import {
  formatQuoteCopyText,
  getLocalDateKey,
  getQuoteOfTheDay,
  getRandomNextIndex,
  getWrappedIndex,
  msUntilNextLocalMidnight,
} from '../../lib/dailyQuote';
import styles from './QuoteBook.module.css';

const QUOTE_LANG_STORAGE_KEY = 'area_quote_lang_v1';

function getDefaultQuoteLang() {
  try {
    const saved = window.localStorage.getItem(QUOTE_LANG_STORAGE_KEY);
    if (saved === 'en' || saved === 'ar') {
      return saved;
    }
  } catch {
    // Storage may be restricted; fall back to document language.
  }
  const docLang =
    typeof document !== 'undefined'
      ? document.documentElement.lang?.toLowerCase()
      : '';
  return docLang?.startsWith('ar') ? 'ar' : 'en';
}

/**
 * Pure CSS/SVG mini hardcover book badge for the glass Quote Card.
 * Walnut Brown gradient cover, thin Amber foil border, and Sage ribbon; zero mirrored text.
 */
function MiniBookIcon() {
  return (
    <span className={styles.miniBook} aria-hidden="true">
      <span className={styles.miniBookSpine} />
      <span className={styles.miniBookFoil} />
      <span className={styles.miniBookRibbon} />
    </span>
  );
}

export default function QuoteBook() {
  const [lang, setLang] = useState(getDefaultQuoteLang);
  const [panelOpen, setPanelOpen] = useState(false);
  const [quotesByLang, setQuotesByLang] = useState({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [activeOffset, setActiveOffset] = useState(0);
  const [dayStamp, setDayStamp] = useState(() => getLocalDateKey());
  const [copied, setCopied] = useState(false);
  const [turnTick, setTurnTick] = useState(0);

  const cardBtnRef = useRef(null);
  const closeBtnRef = useRef(null);
  const panelRef = useRef(null);
  const wasOpenRef = useRef(false);

  // Lazy-load active language quote library
  useEffect(() => {
    let cancelled = false;
    if (quotesByLang[lang]) {
      setLoading(false);
      setLoadError(false);
      return undefined;
    }

    setLoading(true);
    setLoadError(false);
    loadQuotes(lang)
      .then((items) => {
        if (cancelled) return;
        setQuotesByLang((prev) => ({ ...prev, [lang]: items }));
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setLoadError(true);
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [lang, quotesByLang]);

  // Refresh Quote of the Day automatically across local midnight and window focus
  useEffect(() => {
    const syncDay = () => {
      const next = getLocalDateKey();
      if (next !== dayStamp) {
        setDayStamp(next);
        setActiveOffset(0);
      }
    };

    const delay = msUntilNextLocalMidnight();
    const midnightTimer = window.setTimeout(syncDay, delay);
    const pollTimer = window.setInterval(syncDay, 60_000);
    window.addEventListener('focus', syncDay);

    return () => {
      window.clearTimeout(midnightTimer);
      window.clearInterval(pollTimer);
      window.removeEventListener('focus', syncDay);
    };
  }, [dayStamp]);

  const daily = useMemo(() => {
    const list = quotesByLang[lang];
    if (!list || list.length === 0) return null;
    return getQuoteOfTheDay(list);
  }, [quotesByLang, lang, dayStamp]);

  const currentIndex = useMemo(() => {
    if (!daily) return 0;
    return getWrappedIndex(daily.dayIndex + activeOffset, daily.order.length);
  }, [daily, activeOffset]);

  const activeQuote = daily ? daily.order[currentIndex] : null;
  const displayPosition = daily ? currentIndex + 1 : 0;
  const totalQuotes = daily ? daily.total : 0;
  const isRtl = lang === 'ar';

  // Manage focus & Escape close when full panel opens/closes
  useEffect(() => {
    if (panelOpen) {
      wasOpenRef.current = true;
      closeBtnRef.current?.focus();

      const onKeyDown = (e) => {
        if (e.key === 'Escape') {
          setPanelOpen(false);
        }
      };

      const onMouseDown = (e) => {
        if (
          panelRef.current &&
          !panelRef.current.contains(e.target) &&
          !cardBtnRef.current?.contains(e.target)
        ) {
          setPanelOpen(false);
        }
      };

      document.addEventListener('keydown', onKeyDown);
      document.addEventListener('mousedown', onMouseDown);
      return () => {
        document.removeEventListener('keydown', onKeyDown);
        document.removeEventListener('mousedown', onMouseDown);
      };
    }

    if (wasOpenRef.current) {
      wasOpenRef.current = false;
      cardBtnRef.current?.focus();
    }
    return undefined;
  }, [panelOpen]);

  const handleSelectLang = useCallback((nextLang) => {
    setLang(nextLang);
    setActiveOffset(0);
    setCopied(false);
    setTurnTick((t) => t + 1);
    try {
      window.localStorage.setItem(QUOTE_LANG_STORAGE_KEY, nextLang);
    } catch {
      // Ignore storage write failure cleanly.
    }
  }, []);

  const handleStep = useCallback((delta) => {
    setActiveOffset((prev) => prev + delta);
    setCopied(false);
    setTurnTick((t) => t + 1);
  }, []);

  const handleSurprise = useCallback(() => {
    if (!daily || daily.order.length <= 1) return;
    const nextIdx = getRandomNextIndex(currentIndex, daily.order.length);
    setActiveOffset(nextIdx - daily.dayIndex);
    setCopied(false);
    setTurnTick((t) => t + 1);
  }, [daily, currentIndex]);

  const handleResetToday = useCallback(() => {
    setActiveOffset(0);
    setCopied(false);
    setTurnTick((t) => t + 1);
  }, []);

  const handleCopy = useCallback(async () => {
    if (!activeQuote) return;
    const textToCopy = formatQuoteCopyText(activeQuote);
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  }, [activeQuote]);

  const todayQuote = daily ? daily.quote : null;

  return (
    <div className={styles.widgetRoot}>
      {/* Collapsed Frosted Walnut Glass Card */}
      <button
        ref={cardBtnRef}
        type="button"
        aria-expanded={panelOpen}
        aria-label={
          isRtl
            ? 'افتح لوحة اقتباس اليوم الكاملة'
            : 'Open full quote of the day panel'
        }
        onClick={() => setPanelOpen(true)}
        dir={isRtl ? 'rtl' : 'ltr'}
        className={`${styles.glassCard} ${isRtl ? styles.rtlText : ''}`}
      >
        <div className={styles.cardHeader}>
          <div className={styles.cardMeta}>
            <span className={styles.dayBadge}>
              {isRtl ? 'اقتباس اليوم' : 'Quote of the day'}
            </span>
            {daily?.formattedDate && (
              <span className={styles.cardDate}>{daily.formattedDate}</span>
            )}
          </div>
          <MiniBookIcon />
        </div>

        <div className={styles.cardQuoteWrap}>
          {loading && !todayQuote ? (
            <p className={styles.cardStatus}>
              {isRtl ? 'جاري تحميل الاقتباس...' : 'Opening daily folio...'}
            </p>
          ) : loadError ? (
            <p className={styles.cardStatus}>
              {isRtl ? 'تعذر تحميل الاقتباس.' : 'Quote unavailable right now.'}
            </p>
          ) : todayQuote ? (
            <blockquote className={styles.cardQuote}>
              &ldquo;{todayQuote.text}&rdquo;
            </blockquote>
          ) : null}
        </div>

        <div className={styles.amberDivider} aria-hidden="true">
          <span className={styles.dividerLine} />
          <span className={styles.dividerDiamond} />
          <span className={styles.dividerLine} />
        </div>

        {todayQuote && (
          <div className={styles.cardFooter}>
            <div className={styles.attributionGroup}>
              <span className={styles.cardAuthor}>
                {todayQuote.author}
                {!todayQuote.verified && (
                  <span className={styles.attributedTag}>
                    {isRtl ? ' (منسوب)' : ' (attributed)'}
                  </span>
                )}
              </span>
              {todayQuote.work && (
                <span className={styles.cardWork}>{todayQuote.work}</span>
              )}
            </div>
            <span className={styles.readMoreCue}>
              {isRtl ? 'اقرأ المزيد' : 'Read more'}
            </span>
          </div>
        )}
      </button>

      {/* Full Quote Panel (Floating desktop corner panel / Mobile bottom sheet) */}
      {panelOpen && (
        <>
          <div
            className={styles.sheetBackdrop}
            onClick={() => setPanelOpen(false)}
            aria-hidden="true"
          />
          <section
            ref={panelRef}
            role="dialog"
            aria-modal="false"
            aria-label={isRtl ? 'لوحة اقتباس اليوم' : 'Quote of the day'}
            className={styles.panel}
          >
            <div className={styles.dragHandle} aria-hidden="true" />

            <div className={styles.panelHeader}>
              <span className={styles.positionLabel}>
                {isRtl
                  ? `اقتباس ${displayPosition} من ${totalQuotes}`
                  : `Quote ${displayPosition} of ${totalQuotes}`}
              </span>

              <div className={styles.headerControls}>
                <div
                  className={styles.langToggle}
                  role="group"
                  aria-label="Quote language"
                >
                  <button
                    type="button"
                    aria-pressed={lang === 'en'}
                    onClick={() => handleSelectLang('en')}
                    className={`${styles.langBtn} ${
                      lang === 'en' ? styles.langBtnActive : ''
                    }`}
                  >
                    EN
                  </button>
                  <button
                    type="button"
                    aria-pressed={lang === 'ar'}
                    onClick={() => handleSelectLang('ar')}
                    className={`${styles.langBtn} ${
                      lang === 'ar' ? styles.langBtnActive : ''
                    }`}
                  >
                    ع
                  </button>
                </div>

                <button
                  ref={closeBtnRef}
                  type="button"
                  onClick={() => setPanelOpen(false)}
                  aria-label="Close quote panel"
                  className={styles.closeBtn}
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div
              key={`${lang}-${currentIndex}-${turnTick}`}
              dir={isRtl ? 'rtl' : 'ltr'}
              className={`${styles.panelBody} ${isRtl ? styles.rtlText : ''}`}
            >
              <div className={styles.panelMetaRow}>
                <span className={styles.panelBadge}>
                  {activeOffset === 0
                    ? isRtl
                      ? 'اقتباس اليوم'
                      : 'Quote of the day'
                    : isRtl
                      ? 'من مكتبة الرفوف'
                      : 'From the shelves'}
                </span>
                {daily?.formattedDate && activeOffset === 0 && (
                  <span className={styles.panelDate}>{daily.formattedDate}</span>
                )}
              </div>

              {loading && !activeQuote ? (
                <p className={styles.panelStatus}>
                  {isRtl ? 'جاري التحميل...' : 'Loading quote...'}
                </p>
              ) : loadError ? (
                <p className={styles.panelStatus}>
                  {isRtl
                    ? 'تعذر تحميل مكتبة الاقتباسات.'
                    : 'Could not load quote library.'}
                </p>
              ) : activeQuote ? (
                <>
                  <blockquote className={styles.panelQuote}>
                    &ldquo;{activeQuote.text}&rdquo;
                  </blockquote>

                  <div className={styles.panelDivider} aria-hidden="true">
                    <span className={styles.panelDividerLine} />
                    <span className={styles.panelDividerDiamond} />
                    <span className={styles.panelDividerLine} />
                  </div>

                  <p className={styles.panelAuthor}>
                    {activeQuote.author}
                    {!activeQuote.verified && (
                      <span className={styles.panelAttributed}>
                        {isRtl ? ' (منسوب)' : ' (attributed)'}
                      </span>
                    )}
                  </p>
                  {activeQuote.work && (
                    <p className={styles.panelWork}>{activeQuote.work}</p>
                  )}
                </>
              ) : null}
            </div>

            <div className={styles.panelActions}>
              <div className={styles.navControls}>
                <button
                  type="button"
                  onClick={() => handleStep(-1)}
                  disabled={!daily}
                  className={styles.actionBtn}
                >
                  <ChevronLeft size={16} aria-hidden="true" />
                  <span>{isRtl ? 'السابق' : 'Previous'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleStep(1)}
                  disabled={!daily}
                  className={styles.actionBtn}
                >
                  <span>{isRtl ? 'التالي' : 'Next'}</span>
                  <ChevronRight size={16} aria-hidden="true" />
                </button>
              </div>

              <div className={styles.utilityControls}>
                <button
                  type="button"
                  onClick={handleResetToday}
                  disabled={activeOffset === 0}
                  className={styles.utilityBtn}
                >
                  <RotateCcw size={14} aria-hidden="true" />
                  <span>
                    {isRtl ? 'العودة لاقتباس اليوم' : "Back to today's quote"}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleSurprise}
                  disabled={!daily}
                  className={styles.utilityBtn}
                >
                  <Sparkles size={14} aria-hidden="true" />
                  <span>{isRtl ? 'اقتباس عشوائي' : 'Surprise me'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopy}
                  disabled={!activeQuote}
                  className={styles.utilityBtn}
                >
                  {copied ? (
                    <Check size={14} aria-hidden="true" />
                  ) : (
                    <Copy size={14} aria-hidden="true" />
                  )}
                  <span>
                    {copied
                      ? isRtl
                        ? 'تم النسخ'
                        : 'Copied'
                      : isRtl
                        ? 'نسخ'
                        : 'Copy quote'}
                  </span>
                </button>
              </div>

              <span className={styles.srOnly} aria-live="polite">
                {copied ? 'Quote copied to clipboard' : ''}
              </span>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
