import { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Building2, Compass } from 'lucide-react';
import { getReadingSpaces } from '../../data/catalog';
import { getCatalogBooks, getLibraries } from '../../services/bookCatalogService';
import { hobbyService } from '../../services/hobbyService';
import styles from './AboutSnapshot.module.css';

function prefersReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export default function AboutSnapshot() {
  const [venueTick, setVenueTick] = useState(0);

  useEffect(() => {
    const sync = () => setVenueTick((t) => t + 1);
    window.addEventListener('area:venues-updated', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('area:venues-updated', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const stats = useMemo(() => {
    const booksCount = getCatalogBooks().length;
    const librariesCount = getLibraries().length;
    const hubsCount = getReadingSpaces().length + hobbyService.getHubs().length;

    return [
      {
        id: 'books',
        label: 'Books available',
        target: booksCount,
        icon: BookOpen,
        tone: 'amber',
      },
      {
        id: 'libraries',
        label: 'Partner libraries',
        target: librariesCount,
        icon: Building2,
        tone: 'brown',
      },
      {
        id: 'hubs',
        label: 'Hubs',
        target: hubsCount,
        icon: Compass,
        tone: 'sage',
      },
    ];
  }, [venueTick]);

  const [counts, setCounts] = useState(() => stats.map(() => 0));
  const [hasAnimated, setHasAnimated] = useState(false);

  const rowRef = useRef(null);

  useEffect(() => {
    const targetEl = rowRef.current;
    if (!targetEl || hasAnimated) return undefined;

    const triggerAnimation = () => {
      setHasAnimated(true);
      if (prefersReducedMotion()) {
        setCounts(stats.map((s) => s.target));
        return;
      }

      const durationMs = 750;
      const start = performance.now();
      let frameId = 0;

      const step = (now) => {
        const progress = Math.min(1, (now - start) / durationMs);
        const eased = 1 - Math.pow(1 - progress, 3);
        setCounts(stats.map((s) => Math.max(0, Math.round(s.target * eased))));
        if (progress < 1) {
          frameId = requestAnimationFrame(step);
        }
      };

      frameId = requestAnimationFrame(step);
      return () => cancelAnimationFrame(frameId);
    };

    if (typeof IntersectionObserver === 'undefined') {
      return triggerAnimation();
    }

    let cleanupAnim;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          cleanupAnim = triggerAnimation();
        }
      },
      { threshold: 0.25 }
    );

    observer.observe(targetEl);
    return () => {
      observer.disconnect();
      if (cleanupAnim) cleanupAnim();
    };
  }, [hasAnimated, stats]);

  return (
    <div className={styles.wrapper} ref={rowRef}>
      <div className={styles.slimBar}>
        <dl className={styles.statsRow}>
          {stats.map((stat, idx) => {
            const Icon = stat.icon;
            return (
              <div key={stat.id} className={styles.statTile}>
                <span
                  className={`${styles.statIcon} ${
                    stat.tone === 'sage'
                      ? styles.statSage
                      : stat.tone === 'brown'
                        ? styles.statBrown
                        : styles.statAmber
                  }`}
                  aria-hidden="true"
                >
                  <Icon size={16} />
                </span>
                <div className={styles.statText}>
                  <dd className={styles.statNumber}>
                    {hasAnimated ? counts[idx] : 0}
                  </dd>
                  <dt className={styles.statLabel}>{stat.label}</dt>
                </div>
              </div>
            );
          })}
        </dl>
      </div>
    </div>
  );
}
