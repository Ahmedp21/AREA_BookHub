import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Minimize2,
  RotateCcw,
  Shuffle,
  X,
} from 'lucide-react';
import { loadQuotes } from '../../data/quotes.ts';
import {
  formatQuoteCopyText,
  getLocalDateKey,
  getQuoteOfTheDay,
  getRandomNextIndex,
  getWrappedIndex,
  msUntilNextLocalMidnight,
} from '../../lib/dailyQuote.ts';
import styles from './QuoteBook.module.css';

const SESSION_OPEN_KEY = 'area_quote_book_open_session_v1';
const LANG_STORAGE_KEY = 'area_quote_lang_v1';

const UI_COPY = {
  en: {
    openLabel: 'Open Quote of the Day book',
    closeLabel: 'Minimize Quote of the Day book',
    openHint: 'Open me',
    dailyHint: 'A new quote every day',
    leftTitle: 'A thought from the shelves',
    badgeDaily: 'Quote of the day',
    badgeArchive: 'From the shelves',
    backToday: "Back to today's quote",
    surprise: 'Surprise me',
    copy: 'Copy quote',
    copied: 'Copied',
    prev: 'Previous quote',
    next: 'Next quote',
    attributed: '(attributed)',
    loading: 'Opening shelves...',
    counter: (pos, total) => `Quote ${pos} of ${total}`,
  },
  ar: {
    openLabel: 'افتح كتاب اقتباس اليوم',
    closeLabel: 'تصغير كتاب اقتباس اليوم',
    openHint: 'افتحني',
    dailyHint: 'اقتباس جديد كل يوم',
    leftTitle: 'خاطرة من الرفوف',
    badgeDaily: 'اقتباس اليوم',
    badgeArchive: 'من الرفوف',
    backToday: 'العودة لاقتباس اليوم',
    surprise: 'فاجئني',
    copy: 'نسخ الاقتباس',
    copied: 'تم النسخ',
    prev: 'الاقتباس السابق',
    next: 'الاقتباس التالي',
    attributed: '(منسوب)',
    loading: 'جارٍ فتح الصفحات...',
    counter: (pos, total) => `اقتباس ${pos} من ${total}`,
  },
};

function readInitialLang() {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'en' || saved === 'ar') return saved;
  } catch {
    // Ignore storage access errors
  }
  if (typeof document !== 'undefined') {
    const docLang = (document.documentElement.lang || '').toLowerCase();
    if (docLang.startsWith('ar')) return 'ar';
  }
  return 'en';
}

function readInitialOpen() {
  try {
    return sessionStorage.getItem(SESSION_OPEN_KEY) === 'true';
  } catch {
    return false;
  }
}

export default function QuoteBook({ heroRef }) {
  const [isOpen, setIsOpen] = useState(readInitialOpen);
  const [lang, setLang] = useState(readInitialLang);
  const [quotesByLang, setQuotesByLang] = useState({});
  const [loadingLang, setLoadingLang] = useState(false);
  const [localDateKey, setLocalDateKey] = useState(() => getLocalDateKey());
  const [activeIndex, setActiveIndex] = useState(null);
  const [turnDirection, setTurnDirection] = useState('none');
  const [turnKey, setTurnKey] = useState(0);
  const [copied, setCopied] = useState(false);
  const [isSwingPlaying, setIsSwingPlaying] = useState(false);

  const [heroMetrics, setHeroMetrics] = useState({
    width: 1200,
    height: 760,
    isMobile: false,
  });

  const triggerRef = useRef(null);
  const closeBtnRef = useRef(null);
  const copyTimerRef = useRef(null);
  const prevDayIndexRef = useRef(null);

  // Measure hero dimensions via ResizeObserver so book & floating panel scale smoothly
  useEffect(() => {
    const target = heroRef?.current;
    if (!target || typeof ResizeObserver === 'undefined') {
      return undefined;
    }

    const updateMetrics = (rect) => {
      const width = Math.round(rect.width || window.innerWidth);
      const height = Math.round(rect.height || window.innerHeight * 0.85);
      setHeroMetrics({
        width,
        height,
        isMobile: width < 640,
      });
    };

    updateMetrics(target.getBoundingClientRect());
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        updateMetrics(entry.contentRect);
      }
    });
    observer.observe(target);

    return () => observer.disconnect();
  }, [heroRef]);

  // Persist open/closed state for current session only
  useEffect(() => {
    try {
      sessionStorage.setItem(SESSION_OPEN_KEY, isOpen ? 'true' : 'false');
    } catch {
      // Ignore storage failures
    }
  }, [isOpen]);

  // Persist language choice safely
  useEffect(() => {
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // Ignore storage failures
    }
  }, [lang]);

  // Lazy-load quotes only when opened (keeps initial hero paint zero-cost)
  useEffect(() => {
    if (!isOpen || quotesByLang[lang]) return undefined;
    let active = true;
    setLoadingLang(true);
    loadQuotes(lang)
      .then((items) => {
        if (!active) return;
        setQuotesByLang((prev) => ({ ...prev, [lang]: items }));
      })
      .finally(() => {
        if (active) setLoadingLang(false);
      });
    return () => {
      active = false;
    };
  }, [isOpen, lang, quotesByLang]);

  // Schedule midnight refresh + check on window focus / tab visibility change
  useEffect(() => {
    let midnightTimer = null;

    const syncDate = () => {
      const nextKey = getLocalDateKey(new Date());
      setLocalDateKey((prev) => (prev !== nextKey ? nextKey : prev));
    };

    const scheduleNextMidnight = () => {
      if (midnightTimer) clearTimeout(midnightTimer);
      const delay = msUntilNextLocalMidnight(new Date());
      midnightTimer = setTimeout(() => {
        syncDate();
        scheduleNextMidnight();
      }, delay);
    };

    scheduleNextMidnight();
    window.addEventListener('focus', syncDate);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') syncDate();
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      if (midnightTimer) clearTimeout(midnightTimer);
      window.removeEventListener('focus', syncDate);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  // Compute daily quote for current local date & active language
  const activeQuotes = quotesByLang[lang] || null;
  const daily = useMemo(() => {
    if (!activeQuotes || activeQuotes.length === 0) return null;
    return getQuoteOfTheDay(activeQuotes, { now: new Date() });
  }, [activeQuotes, localDateKey]);

  // Reset or follow midnight rollover cleanly when daily changes
  useEffect(() => {
    if (!daily) return;
    setActiveIndex((prev) => {
      if (prev === null || prev === prevDayIndexRef.current) {
        return daily.dayIndex;
      }
      return getWrappedIndex(prev, daily.total);
    });
    prevDayIndexRef.current = daily.dayIndex;
  }, [daily]);

  const handleClose = useCallback(() => {
    setIsOpen(false);
    setIsSwingPlaying(false);
    requestAnimationFrame(() => {
      triggerRef.current?.focus();
    });
  }, []);

  const handleOpen = useCallback(() => {
    setIsOpen(true);
    setIsSwingPlaying(true);
    requestAnimationFrame(() => {
      closeBtnRef.current?.focus();
    });
  }, []);

  // Escape closes open panel / sheet
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, handleClose]);

  useEffect(() => {
    if (!isSwingPlaying) return undefined;
    const t = setTimeout(() => setIsSwingPlaying(false), 740);
    return () => clearTimeout(t);
  }, [isSwingPlaying]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const currentIdx =
    daily && activeIndex !== null
      ? getWrappedIndex(activeIndex, daily.total)
      : daily?.dayIndex ?? 0;

  const currentQuote = daily ? daily.order[currentIdx] : null;
  const isToday = daily ? currentIdx === daily.dayIndex : true;
  const copyStrings = UI_COPY[lang];

  const handleLangChange = (nextLang) => {
    if (nextLang === lang) return;
    setLang(nextLang);
    setActiveIndex(null);
    prevDayIndexRef.current = null;
    setTurnDirection('none');
    setCopied(false);
  };

  const handlePrev = () => {
    if (!daily) return;
    setTurnDirection('prev');
    setTurnKey((k) => k + 1);
    setActiveIndex(getWrappedIndex(currentIdx - 1, daily.total));
    setCopied(false);
  };

  const handleNext = () => {
    if (!daily) return;
    setTurnDirection('next');
    setTurnKey((k) => k + 1);
    setActiveIndex(getWrappedIndex(currentIdx + 1, daily.total));
    setCopied(false);
  };

  const handleSurprise = () => {
    if (!daily) return;
    setTurnDirection('next');
    setTurnKey((k) => k + 1);
    setActiveIndex(getRandomNextIndex(currentIdx, daily.total));
    setCopied(false);
  };

  const handleBackToday = () => {
    if (!daily) return;
    setTurnDirection('prev');
    setTurnKey((k) => k + 1);
    setActiveIndex(daily.dayIndex);
    setCopied(false);
  };

  const handleCopy = async () => {
    if (!currentQuote) return;
    const text = formatQuoteCopyText(currentQuote);
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopied(true);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked cleanly without throwing
    }
  };

  // Compute container-adaptive CSS variables from ResizeObserver hero metrics
  const closedWidth = heroMetrics.isMobile
    ? Math.round(Math.min(126, Math.max(110, heroMetrics.width * 0.31)))
    : Math.round(Math.min(176, Math.max(152, heroMetrics.width * 0.145)));

  const panelMaxWidth = heroMetrics.isMobile
    ? Math.max(300, heroMetrics.width - 16)
    : Math.round(Math.min(420, Math.max(340, heroMetrics.width * 0.42)));

  const panelMaxHeight = heroMetrics.isMobile
    ? Math.round(Math.min(heroMetrics.height * 0.85, window.innerHeight * 0.55))
    : Math.round(Math.min(430, Math.max(300, heroMetrics.height * 0.6)));

  const dynamicVars = {
    '--qb-closed-w': `${closedWidth}px`,
    '--qb-panel-max-w': `${panelMaxWidth}px`,
    '--qb-panel-max-h': `${panelMaxHeight}px`,
  };

  const quoteLang = currentQuote?.lang || lang;
  const isQuoteRtl = quoteLang === 'ar';

  return (
    <div className={styles.anchor} style={dynamicVars}>
      {!isOpen && (
        <button
          ref={triggerRef}
          type="button"
          className={styles.closedTrigger}
          onClick={handleOpen}
          aria-expanded={false}
          aria-label={copyStrings.openLabel}
        >
          <span className={styles.book3d} aria-hidden="true">
            <span className={styles.bookPagesRight} />
            <span className={styles.bookPagesBottom} />
            <span className={styles.bookCover}>
              <span className={styles.coverFoilFrame} />
              <svg
                className={styles.coverOrnament}
                viewBox="0 0 64 24"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M6 12C14 12 18 5 32 5C46 5 50 12 58 12"
                  stroke="currentColor"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                />
                <circle cx="32" cy="12" r="2.2" fill="currentColor" />
              </svg>
              <span className={styles.coverEmboss}>AREA</span>
              <span className={styles.coverSubrule} />
            </span>
            <span className={styles.ribbonBookmark} />
          </span>

          <span className={styles.hintWrap} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
            <span className={styles.hintPrimary}>{copyStrings.openHint}</span>
            <span className={styles.hintSecondary}>{copyStrings.dailyHint}</span>
          </span>
        </button>
      )}

      {isOpen && (
        <>
          <div
            className={styles.mobileScrim}
            onClick={handleClose}
            aria-hidden="true"
          />

          <section
            className={`${styles.panelShell} ${
              heroMetrics.isMobile ? styles.bottomSheet : styles.floatingPanel
            } ${isSwingPlaying ? styles.openingAnimation : ''}`}
            role="dialog"
            aria-modal={heroMetrics.isMobile ? 'true' : undefined}
            aria-label={copyStrings.badgeDaily}
          >
            {/* Swinging 3D Walnut Front Cover Leaf */}
            <div className={styles.swingCoverLeaf} aria-hidden="true">
              <div className={styles.swingCoverInner}>
                <span className={styles.coverEmboss}>AREA</span>
              </div>
            </div>

            {heroMetrics.isMobile && (
              <div className={styles.dragHandleBar} aria-hidden="true">
                <span className={styles.dragHandle} />
              </div>
            )}

            <div className={styles.openSpread}>
              {/* Left Page: Botanical Sprig + Language Switch + Counter */}
              <aside className={styles.leftPage}>
                <div className={styles.leftTopRow}>
                  <div
                    className={styles.langSwitch}
                    role="group"
                    aria-label="Quote language"
                  >
                    <button
                      type="button"
                      className={`${styles.langBtn} ${
                        lang === 'en' ? styles.langBtnActive : ''
                      }`}
                      onClick={() => handleLangChange('en')}
                      aria-pressed={lang === 'en'}
                    >
                      EN
                    </button>
                    <span className={styles.langSep} aria-hidden="true">
                      |
                    </span>
                    <button
                      type="button"
                      className={`${styles.langBtn} ${
                        lang === 'ar' ? styles.langBtnActive : ''
                      }`}
                      onClick={() => handleLangChange('ar')}
                      aria-pressed={lang === 'ar'}
                    >
                      ع
                    </button>
                  </div>

                  {heroMetrics.isMobile && (
                    <button
                      ref={closeBtnRef}
                      type="button"
                      className={styles.closeBtn}
                      onClick={handleClose}
                      aria-label={copyStrings.closeLabel}
                    >
                      <X size={15} />
                    </button>
                  )}
                </div>

                <div className={styles.leftCenter}>
                  <svg
                    className={styles.sageSprig}
                    viewBox="0 0 64 64"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M32 54C32 38 32 23 32 11"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                    />
                    <path
                      d="M32 42C24 41 18 35 17 28C24 28 30 34 32 42Z"
                      fill="var(--area-book-ribbon)"
                      fillOpacity="0.34"
                      stroke="currentColor"
                      strokeWidth="1.4"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M32 32C40 31 46 25 47 18C40 18 34 24 32 32Z"
                      fill="var(--area-book-ribbon)"
                      fillOpacity="0.45"
                      stroke="currentColor"
                      strokeWidth="1.4"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M32 22C26 20 22 15 22 9C27 10 31 15 32 22Z"
                      fill="var(--area-book-ribbon)"
                      fillOpacity="0.3"
                      stroke="currentColor"
                      strokeWidth="1.35"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <p
                    className={styles.leftMotto}
                    dir={lang === 'ar' ? 'rtl' : 'ltr'}
                  >
                    {copyStrings.leftTitle}
                  </p>
                </div>

                {daily && (
                  <p
                    className={styles.pageCounter}
                    dir={lang === 'ar' ? 'rtl' : 'ltr'}
                  >
                    {copyStrings.counter(currentIdx + 1, daily.total)}
                  </p>
                )}
              </aside>

              {/* Center Spine Crease */}
              <div className={styles.spineShadow} aria-hidden="true" />

              {/* Right Page: Daily Quote & Interactive Controls */}
              <div className={styles.rightPage}>
                <div className={styles.rightHeader}>
                  <div
                    className={styles.badgeGroup}
                    dir={lang === 'ar' ? 'rtl' : 'ltr'}
                  >
                    <span
                      className={`${styles.dayBadge} ${
                        isToday ? styles.dayBadgeToday : styles.dayBadgeBrowse
                      }`}
                    >
                      {isToday
                        ? copyStrings.badgeDaily
                        : copyStrings.badgeArchive}
                    </span>
                    {daily && (
                      <span className={styles.dateLabel}>
                        {daily.formattedDate}
                      </span>
                    )}
                  </div>

                  {!heroMetrics.isMobile && (
                    <button
                      ref={closeBtnRef}
                      type="button"
                      className={styles.closeBtn}
                      onClick={handleClose}
                      aria-label={copyStrings.closeLabel}
                      title={copyStrings.closeLabel}
                    >
                      <Minimize2 size={14} />
                    </button>
                  )}
                </div>

                <div
                  className={`${styles.quoteStage} ${
                    turnDirection === 'next'
                      ? styles.turnNext
                      : turnDirection === 'prev'
                        ? styles.turnPrev
                        : ''
                  }`}
                  key={turnKey}
                  aria-live="polite"
                >
                  {loadingLang || !currentQuote ? (
                    <p
                      className={styles.loadingState}
                      dir={lang === 'ar' ? 'rtl' : 'ltr'}
                    >
                      {copyStrings.loading}
                    </p>
                  ) : (
                    <blockquote
                      className={`${styles.quoteBlock} ${
                        isQuoteRtl ? styles.quoteRtl : styles.quoteLtr
                      }`}
                      dir={isQuoteRtl ? 'rtl' : 'ltr'}
                    >
                      <span className={styles.quoteMark} aria-hidden="true">
                        {isQuoteRtl ? '«' : '“'}
                      </span>
                      <p className={styles.quoteText}>{currentQuote.text}</p>

                      <div className={styles.quoteDivider} aria-hidden="true">
                        <span className={styles.dividerLine} />
                        <span className={styles.dividerDiamond} />
                        <span className={styles.dividerLine} />
                      </div>

                      <footer className={styles.quoteMeta}>
                        <cite className={styles.quoteAuthor}>
                          {currentQuote.author}
                          {!currentQuote.verified && (
                            <span className={styles.attributedTag}>
                              {' '}
                              {copyStrings.attributed}
                            </span>
                          )}
                        </cite>
                        <span className={styles.quoteWork}>
                          {currentQuote.work}
                        </span>
                      </footer>
                    </blockquote>
                  )}
                </div>

                <div
                  className={styles.controlsBar}
                  dir={lang === 'ar' ? 'rtl' : 'ltr'}
                >
                  <div className={styles.navButtons}>
                    <button
                      type="button"
                      className={styles.iconBtn}
                      onClick={handlePrev}
                      disabled={!daily}
                      aria-label={copyStrings.prev}
                      title={copyStrings.prev}
                    >
                      {lang === 'ar' ? (
                        <ChevronRight size={15} />
                      ) : (
                        <ChevronLeft size={15} />
                      )}
                    </button>
                    <button
                      type="button"
                      className={styles.iconBtn}
                      onClick={handleNext}
                      disabled={!daily}
                      aria-label={copyStrings.next}
                      title={copyStrings.next}
                    >
                      {lang === 'ar' ? (
                        <ChevronLeft size={15} />
                      ) : (
                        <ChevronRight size={15} />
                      )}
                    </button>
                    <button
                      type="button"
                      className={styles.actionPill}
                      onClick={handleSurprise}
                      disabled={!daily}
                    >
                      <Shuffle size={12} />
                      <span>{copyStrings.surprise}</span>
                    </button>
                    <button
                      type="button"
                      className={styles.actionPill}
                      onClick={handleCopy}
                      disabled={!currentQuote}
                    >
                      {copied ? <Check size={12} /> : <Copy size={12} />}
                      <span>
                        {copied ? copyStrings.copied : copyStrings.copy}
                      </span>
                    </button>
                  </div>

                  {!isToday && daily && (
                    <button
                      type="button"
                      className={styles.resetTodayBtn}
                      onClick={handleBackToday}
                    >
                      <RotateCcw size={12} />
                      <span>{copyStrings.backToday}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
