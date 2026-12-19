import { useEffect, useId, useRef, useState } from 'react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  MoreHorizontal,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import ConfirmDialog from '../account/ConfirmDialog';
import EmptyState from '../account/EmptyState';
import { buildSmoothSvgPath } from '../../utils/chartGeometry';
import styles from './AdminTheme.module.css';

export { ConfirmDialog, EmptyState };

function resolveTone(label) {
  const low = String(label || '').toLowerCase();
  if (
    [
      'active',
      'verified',
      'approved',
      'available',
      'confirmed',
      'resolved',
      'paid',
      'completed',
      'returned',
      'open',
      'good',
      'published',
    ].includes(low)
  ) {
    return 'sage';
  }
  if (
    [
      'pending',
      'due soon',
      'low stock',
      'processing',
      'paused',
      'medium',
      'pending review',
      'almost full',
    ].includes(low)
  ) {
    return 'amber';
  }
  if (
    [
      'in review',
      'in progress',
      'reserved',
      'needs info',
      'info',
      'digital',
      'both',
      'hobby_hub',
      'reading_space_hub',
    ].includes(low)
  ) {
    return 'info';
  }
  if (
    [
      'suspended',
      'rejected',
      'cancelled',
      'overdue',
      'conflict',
      'high',
      'out of stock',
      'closed',
      'revoked',
    ].includes(low)
  ) {
    return 'danger';
  }
  return 'muted';
}

export function StatusBadge({ label, status, tone }) {
  const text = label || status || '—';
  const resolved = tone || resolveTone(text);
  return (
    <span className={`${styles.badge} ${styles[`badge_${resolved}`] || styles.badge_muted}`}>
      {text}
    </span>
  );
}

export function StatCard({ label, value, sublabel, icon }) {
  return (
    <article className={styles.statCard}>
      <div className={styles.statHeader}>
        <span>{label}</span>
        {icon}
      </div>
      <p className={styles.statValue}>{value}</p>
      {sublabel && <p className={styles.statSub}>{sublabel}</p>}
    </article>
  );
}

export function Skeleton({ count = 4 }) {
  return (
    <div className={styles.statsGrid} aria-busy="true" aria-label="Loading dashboard">
      {Array.from({ length: count }, (_, idx) => (
        <div key={idx} className={styles.skeletonCard} />
      ))}
    </div>
  );
}

function buildYAxisTicks(maxVal) {
  const top = Math.max(1, Math.ceil(Number(maxVal) || 0));
  if (top === 1) {
    return { top, ticks: [1, 0] };
  }
  const mid = Math.round(top / 2);
  return { top, ticks: [...new Set([top, mid, 0])] };
}

export function ChartCard({
  title,
  subtitle,
  data = [],
  dataKey = 'value',
  color = 'var(--area-amber)',
  prefix = '',
  variant = 'bar',
}) {
  const [hovered, setHovered] = useState(null);
  const rawId = useId();
  const safeId = rawId.replace(/:/g, '');
  const rawMax = Math.max(0, ...data.map((d) => Number(d[dataKey] || 0)));
  const { top: maxVal, ticks: yTicks } = buildYAxisTicks(rawMax);

  if (!data || data.length === 0) {
    return (
      <section className={styles.card} aria-label={title}>
        <div>
          <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.15rem', fontWeight: 700, color: 'var(--text)' }}>
            {title}
          </h3>
          {subtitle && (
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '2px' }}>
              {subtitle}
            </p>
          )}
        </div>
        <div
          className={styles.chartBox}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--text-muted)',
            fontSize: '0.84rem',
          }}
        >
          No data recorded for this period.
        </div>
      </section>
    );
  }

  if (variant === 'line') {
    const svgW = 600;
    const svgH = 160;
    const padY = 10;
    const usableH = svgH - padY;

    const points = data.map((item, idx) => {
      const val = Number(item[dataKey] || 0);
      const x =
        data.length === 1
          ? svgW / 2
          : ((idx + 0.5) / data.length) * svgW;
      const y = padY + (1 - Math.min(1, Math.max(0, val / maxVal))) * usableH;
      return {
        x,
        y,
        xPct: ((idx + 0.5) / Math.max(1, data.length)) * 100,
        yPct: (y / svgH) * 100,
        name: item.tooltipLabel || item.name,
        val,
      };
    });

    const linePath = buildSmoothSvgPath(points);
    const areaPath =
      points.length > 0
        ? `${linePath} L ${points[points.length - 1].x.toFixed(2)} ${svgH} L ${points[0].x.toFixed(2)} ${svgH} Z`
        : '';
    const hoveredPt = hovered !== null ? points[hovered] : null;
    const gradientId = `areaLineGrad-${safeId}`;
    const clipId = `areaLineClip-${safeId}`;

    return (
      <section className={styles.card} aria-label={title}>
        <style>{`
          @keyframes areaGrowthReveal {
            from { transform: scaleX(0); }
            to { transform: scaleX(1); }
          }
          .area-growth-reveal-clip {
            transform-origin: left center;
            animation: areaGrowthReveal 1200ms cubic-bezier(0.215, 0.61, 0.355, 1) both;
          }
          @media (prefers-reduced-motion: reduce) {
            .area-growth-reveal-clip {
              animation: none;
            }
          }
        `}</style>
        <div>
          <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.15rem', fontWeight: 700, color: 'var(--text)' }}>
            {title}
          </h3>
          {subtitle && (
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '2px' }}>
              {subtitle}
            </p>
          )}
        </div>

        <div className={styles.chartBox} style={{ position: 'relative', paddingTop: '1.25rem' }}>
          <div
            style={{
              position: 'absolute',
              inset: '1.25rem 0 1.75rem 2.4rem',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              pointerEvents: 'none',
            }}
          >
            {yTicks.map((tickVal) => (
              <div
                key={tickVal}
                style={{
                  borderBottom: '1px dashed var(--border)',
                  position: 'relative',
                }}
              >
                <span
                  style={{
                    position: 'absolute',
                    left: '-2.4rem',
                    top: '-0.55rem',
                    fontSize: '11px',
                    color: 'var(--text-muted)',
                  }}
                >
                  {prefix}
                  {tickVal}
                </span>
              </div>
            ))}
          </div>

          <div
            style={{
              position: 'absolute',
              inset: '1.25rem 0 1.75rem 2.4rem',
            }}
          >
            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              preserveAspectRatio="none"
              style={{ width: '100%', height: '100%', display: 'block', overflow: 'visible' }}
              aria-hidden="true"
            >
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={color} stopOpacity="0.25" />
                  <stop offset="100%" stopColor={color} stopOpacity="0" />
                </linearGradient>
                <clipPath id={clipId}>
                  <rect
                    className="area-growth-reveal-clip"
                    x="0"
                    y="-12"
                    width={svgW}
                    height={svgH + 24}
                  />
                </clipPath>
              </defs>
              <path
                d={areaPath}
                fill={`url(#${gradientId})`}
                clipPath={`url(#${clipId})`}
              />
              <path
                d={linePath}
                fill="none"
                stroke={color}
                strokeWidth="2"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
                clipPath={`url(#${clipId})`}
              />
            </svg>

            {hoveredPt && (
              <>
                <div
                  style={{
                    position: 'absolute',
                    top: 0,
                    bottom: 0,
                    left: `${hoveredPt.xPct}%`,
                    width: '1px',
                    backgroundColor: 'var(--border)',
                    pointerEvents: 'none',
                    transition: 'left 150ms ease',
                  }}
                />
                <div
                  style={{
                    position: 'absolute',
                    left: `${hoveredPt.xPct}%`,
                    top: `${hoveredPt.yPct}%`,
                    width: '10px',
                    height: '10px',
                    borderRadius: '9999px',
                    backgroundColor: 'var(--surface)',
                    border: `2.5px solid ${color}`,
                    transform: 'translate(-50%, -50%)',
                    pointerEvents: 'none',
                    transition: 'left 150ms ease, top 150ms ease',
                  }}
                />
                <div
                  style={{
                    position: 'absolute',
                    left: `${hoveredPt.xPct}%`,
                    top: `${Math.max(8, hoveredPt.yPct - 14)}%`,
                    transform: 'translate(-50%, -100%)',
                    background: 'var(--surface)',
                    border: '1px solid var(--border)',
                    borderRadius: '0.75rem',
                    padding: '0.3rem 0.55rem',
                    fontSize: '11px',
                    lineHeight: 1.35,
                    boxShadow: 'var(--area-shadow-card)',
                    whiteSpace: 'nowrap',
                    pointerEvents: 'none',
                    zIndex: 5,
                    transition: 'left 150ms ease, top 150ms ease',
                  }}
                >
                  <div style={{ fontWeight: 600, color: 'var(--text)' }}>{hoveredPt.name}</div>
                  <div style={{ color: 'var(--text-muted)' }}>
                    {prefix}
                    {hoveredPt.val}
                  </div>
                </div>
              </>
            )}

            <div
              style={{
                position: 'absolute',
                inset: 0,
                display: 'grid',
                gridTemplateColumns: `repeat(${Math.max(1, data.length)}, minmax(0, 1fr))`,
              }}
            >
              {points.map((pt, idx) => (
                <div
                  key={pt.name}
                  onMouseEnter={() => setHovered(idx)}
                  onMouseLeave={() => setHovered(null)}
                  onClick={() => setHovered((cur) => (cur === idx ? null : idx))}
                  style={{ height: '100%' }}
                />
              ))}
            </div>
          </div>

          <div
            style={{
              position: 'absolute',
              left: '2.4rem',
              right: 0,
              bottom: 0,
              height: '1.5rem',
              display: 'grid',
              gridTemplateColumns: `repeat(${Math.max(1, data.length)}, minmax(0, 1fr))`,
              alignItems: 'end',
            }}
          >
            {data.map((item) => (
              <span
                key={item.name}
                style={{ fontSize: '11px', color: 'var(--text-muted)', textAlign: 'center' }}
              >
                {item.name}
              </span>
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className={styles.card} aria-label={title}>
      <div>
        <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.15rem', fontWeight: 700, color: 'var(--text)' }}>
          {title}
        </h3>
        {subtitle && (
          <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '2px' }}>
            {subtitle}
          </p>
        )}
      </div>

      <div className={styles.chartBox}>
        <div
          style={{
            position: 'absolute',
            inset: '1.25rem 0 1.75rem 2.4rem',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            pointerEvents: 'none',
          }}
        >
          {yTicks.map((tickVal) => (
            <div
              key={tickVal}
              style={{
                borderBottom: '1px dashed var(--border)',
                position: 'relative',
              }}
            >
              <span
                style={{
                  position: 'absolute',
                  left: '-2.4rem',
                  top: '-0.55rem',
                  fontSize: '11px',
                  color: 'var(--text-muted)',
                }}
              >
                {prefix}
                {tickVal}
              </span>
            </div>
          ))}
        </div>

        <div
          style={{
            height: '100%',
            paddingLeft: '2.5rem',
            display: 'grid',
            gridTemplateColumns: `repeat(${Math.max(1, data.length)}, minmax(0, 1fr))`,
            gap: '0.6rem',
            alignItems: 'end',
          }}
        >
          {data.map((item, idx) => {
            const val = Number(item[dataKey] || 0);
            const pct = Math.max(8, Math.round((val / maxVal) * 100));
            return (
              <div
                key={item.name}
                onMouseEnter={() => setHovered(idx)}
                onMouseLeave={() => setHovered(null)}
                style={{
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'flex-end',
                  alignItems: 'center',
                  gap: '0.4rem',
                  position: 'relative',
                }}
              >
                {hovered === idx && (
                  <div
                    style={{
                      position: 'absolute',
                      top: '-0.5rem',
                      background: 'var(--surface)',
                      color: 'var(--text)',
                      border: '1px solid var(--border)',
                      borderRadius: '0.65rem',
                      padding: '0.2rem 0.5rem',
                      fontSize: '11px',
                      fontWeight: 600,
                      whiteSpace: 'nowrap',
                      boxShadow: 'var(--area-shadow-card)',
                      zIndex: 5,
                    }}
                  >
                    {item.name}: {prefix}
                    {val}
                  </div>
                )}
                <div
                  style={{
                    width: '100%',
                    maxWidth: '2.8rem',
                    height: `calc(${pct}% - 1.5rem)`,
                    backgroundColor: color,
                    borderRadius: '6px 6px 0 0',
                    opacity: hovered === idx ? 0.85 : 1,
                  }}
                />
                <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                  {item.name}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/**
 * Responsive FilterBar: inline controls on >=640px, bottom sheet on mobile.
 */
export function FilterBar({
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Search...',
  filters = [],
  onReset,
}) {
  const [sheetOpen, setSheetOpen] = useState(false);

  return (
    <>
      <div className={styles.filterBar}>
        <div className={styles.filterSearchWrap}>
          <Search size={15} className={styles.filterSearchIcon} aria-hidden="true" />
          <input
            type="search"
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            className={styles.filterInput}
          />
        </div>

        <div className={styles.desktopFilterControls}>
          {filters.map((f) => (
            <select
              key={f.key}
              aria-label={f.label}
              value={f.value}
              onChange={(e) => f.onChange(e.target.value)}
              className={styles.filterSelect}
            >
              {f.options.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          ))}
          {onReset && (
            <button
              type="button"
              onClick={onReset}
              className={`${styles.btnSecondary} ${styles.btnSm}`}
            >
              Reset
            </button>
          )}
        </div>

        {filters.length > 0 && (
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            className={`${styles.btnSecondary} ${styles.mobileFilterBtn}`}
          >
            <SlidersHorizontal size={15} aria-hidden="true" />
            <span>Filters</span>
          </button>
        )}
      </div>

      {sheetOpen && (
        <div
          className={styles.sheetOverlay}
          role="dialog"
          aria-modal="true"
          aria-label="Filters"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSheetOpen(false);
          }}
        >
          <div className={styles.sheetPanel}>
            <div className={styles.drawerFormHead}>
              <h2 className={styles.drawerFormTitle}>Filters</h2>
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                aria-label="Close filters"
                className={styles.iconBtn}
              >
                <X size={17} />
              </button>
            </div>
            <div className={styles.drawerFormBody}>
              {filters.map((f) => (
                <div key={f.key} className={styles.sheetFilterGroup}>
                  <span className={styles.fieldLabel}>{f.label}</span>
                  <div
                    className={styles.sheetOptionGrid}
                    role="radiogroup"
                    aria-label={f.label}
                  >
                    {f.options.map((opt) => {
                      const active = String(f.value ?? '') === String(opt.value ?? '');
                      return (
                        <button
                          key={String(opt.value)}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => f.onChange(opt.value)}
                          className={`${styles.sheetOptionChip} ${
                            active ? styles.sheetOptionChipActive : ''
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
            <div className={styles.drawerFormFoot}>
              {onReset && (
                <button
                  type="button"
                  onClick={() => {
                    onReset();
                    setSheetOpen(false);
                  }}
                  className={styles.btnSecondary}
                >
                  Reset
                </button>
              )}
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                className={styles.btnPrimary}
              >
                Apply
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/**
 * Responsive DataTable: horizontal scroll table on >=640px, stacked cards + "..." menu on mobile.
 */
export function DataTable({
  columns = [],
  rows = [],
  rowKey = (r) => r.id,
  renderActions,
  emptyTitle = 'No records found',
  emptyDescription = 'Try adjusting your search or filters.',
  emptyIcon,
}) {
  const [openMenuId, setOpenMenuId] = useState(null);
  const mobileCardsRef = useRef(null);

  useEffect(() => {
    if (openMenuId === null) return undefined;
    const onOutside = (e) => {
      if (mobileCardsRef.current && !mobileCardsRef.current.contains(e.target)) {
        setOpenMenuId(null);
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpenMenuId(null);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, [openMenuId]);

  if (rows.length === 0) {
    return (
      <div className={styles.card}>
        <EmptyState
          icon={emptyIcon}
          title={emptyTitle}
          description={emptyDescription}
        />
      </div>
    );
  }

  return (
    <div className={styles.tableCard}>
      {/* Desktop / Tablet Table */}
      <div className={styles.tableScroll}>
        <table className={styles.table}>
          <thead>
            <tr>
              {columns.map((col) => (
                <th key={col.key}>{col.header}</th>
              ))}
              {renderActions && <th style={{ textAlign: 'right' }}>Actions</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const key = rowKey(row);
              return (
                <tr key={key}>
                  {columns.map((col) => (
                    <td key={col.key}>
                      {col.render ? col.render(row) : row[col.key]}
                    </td>
                  ))}
                  {renderActions && (
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', flexWrap: 'wrap', gap: '0.35rem', justifyContent: 'flex-end' }}>
                        {renderActions(row)}
                      </div>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Stacked Cards */}
      <div className={styles.mobileCards} ref={mobileCardsRef}>
        {rows.map((row) => {
          const key = rowKey(row);
          const primaryCol = columns[0];
          const otherCols = columns.slice(1);
          const menuOpen = openMenuId === key;

          return (
            <article key={key} className={styles.mobileRowCard}>
              <div className={styles.mobileRowTop}>
                <div style={{ minWidth: 0, fontWeight: 700 }}>
                  {primaryCol?.render ? primaryCol.render(row) : row[primaryCol?.key]}
                </div>
                {renderActions && (
                  <div className={styles.actionMenuWrap}>
                    <button
                      type="button"
                      aria-label="Row actions"
                      aria-expanded={menuOpen}
                      onClick={() => setOpenMenuId(menuOpen ? null : key)}
                      className={styles.iconBtn}
                    >
                      <MoreHorizontal size={16} />
                    </button>
                    {menuOpen && (
                      <div
                        className={styles.popover}
                        style={{ width: '12.5rem', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}
                        onClick={() => setOpenMenuId(null)}
                      >
                        {renderActions(row)}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {otherCols.map((col) => (
                <div key={col.key} className={styles.mobileFieldRow}>
                  <span className={styles.mobileFieldLabel}>{col.header}</span>
                  <span className={styles.mobileFieldVal}>
                    {col.render ? col.render(row) : row[col.key]}
                  </span>
                </div>
              ))}
            </article>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Accessible slide-over FormDrawer (full-screen sheet on mobile).
 */
export function FormDrawer({ open, title, onClose, footer, children }) {
  useEffect(() => {
    if (!open) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className={styles.drawerFormOverlay}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className={styles.drawerFormPanel}>
        <div className={styles.drawerFormHead}>
          <h2 className={styles.drawerFormTitle}>{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className={styles.iconBtn}
          >
            <X size={18} />
          </button>
        </div>
        <div className={styles.drawerFormBody}>{children}</div>
        {footer && <div className={styles.drawerFormFoot}>{footer}</div>}
      </div>
    </div>
  );
}

/**
 * Compact CalendarView for Hub Admin reservations & schedules.
 */
export function CalendarView({ events = [], onSelectEvent }) {
  const [cursor, setCursor] = useState(() => {
    const d = events[0]?.date ? new Date(`${events[0].date}T12:00:00`) : new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const label = cursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const startDay = new Date(year, month, 1).getDay();

  const grouped = {};
  events.forEach((ev) => {
    if (!grouped[ev.date]) grouped[ev.date] = [];
    grouped[ev.date].push(ev);
  });

  const cells = [];
  for (let i = 0; i < startDay; i += 1) cells.push(null);
  for (let d = 1; d <= daysInMonth; d += 1) {
    const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    cells.push({ day: d, iso, items: grouped[iso] || [] });
  }

  return (
    <section className={styles.card} aria-label="Bookings calendar">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', gap: '0.5rem' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
          <CalendarDays size={18} style={{ color: 'var(--area-amber-dark)' }} aria-hidden="true" />
          <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem', fontWeight: 700 }}>
            {label}
          </h3>
        </div>
        <div style={{ display: 'flex', gap: '0.35rem' }}>
          <button
            type="button"
            onClick={() => setCursor(new Date(year, month - 1, 1))}
            aria-label="Previous month"
            className={styles.iconBtn}
          >
            <ChevronLeft size={16} />
          </button>
          <button
            type="button"
            onClick={() => setCursor(new Date(year, month + 1, 1))}
            aria-label="Next month"
            className={styles.iconBtn}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      <div style={{ overflowX: 'auto' }}>
        <div
          style={{
            minWidth: '620px',
            display: 'grid',
            gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
            gap: '0.4rem',
          }}
        >
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((wd) => (
            <div
              key={wd}
              style={{
                textAlign: 'center',
                fontSize: '0.72rem',
                fontWeight: 700,
                color: 'var(--text-muted)',
                paddingBottom: '0.35rem',
              }}
            >
              {wd}
            </div>
          ))}
          {cells.map((cell, idx) =>
            cell === null ? (
              <div key={`e-${idx}`} style={{ minHeight: '78px', opacity: 0.35 }} />
            ) : (
              <div
                key={cell.iso}
                style={{
                  minHeight: '78px',
                  padding: '0.4rem',
                  borderRadius: '12px',
                  border: '1px solid var(--border)',
                  background: cell.items.length > 0 ? 'var(--surface)' : 'var(--bg)',
                }}
              >
                <span style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--text-muted)' }}>
                  {cell.day}
                </span>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', marginTop: '0.25rem' }}>
                  {cell.items.map((ev) => (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => onSelectEvent?.(ev)}
                      style={{
                        border: 'none',
                        borderRadius: '8px',
                        padding: '0.25rem 0.35rem',
                        textAlign: 'left',
                        fontSize: '0.68rem',
                        fontWeight: 600,
                        background:
                          ev.status === 'Cancelled' || ev.status === 'Rejected'
                            ? 'var(--danger-bg)'
                            : ev.status === 'Pending'
                              ? 'var(--area-status-pending-bg)'
                              : 'var(--area-status-confirmed-bg)',
                        color:
                          ev.status === 'Cancelled' || ev.status === 'Rejected'
                            ? 'var(--danger)'
                            : ev.status === 'Pending'
                              ? 'var(--area-status-pending-text)'
                              : 'var(--success)',
                        cursor: 'pointer',
                      }}
                    >
                      {ev.time} · {ev.title}
                    </button>
                  ))}
                </div>
              </div>
            )
          )}
        </div>
      </div>
    </section>
  );
}
