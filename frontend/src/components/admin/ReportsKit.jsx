import { useMemo, useState } from 'react';
import styles from './AdminTheme.module.css';

/**
 * GUI-only statistical report building blocks shared by the admin portals.
 * All aggregations (count / min / max / avg / group-by) are computed on the
 * client from data the portals already load — no backend calls.
 */

export function formatNumber(value, digits = 0) {
  const n = Number(value);
  if (!Number.isFinite(n)) return '—';
  return n.toLocaleString('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export function formatMoney(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return '—';
  return `$${n.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/** Numeric summary (count / sum / min / max / avg) of a list of values. */
export function summarize(values) {
  const nums = (Array.isArray(values) ? values : [])
    .map(Number)
    .filter((n) => Number.isFinite(n));
  if (nums.length === 0) return { count: 0, sum: 0, min: 0, max: 0, avg: 0 };
  const sum = nums.reduce((a, b) => a + b, 0);
  return {
    count: nums.length,
    sum,
    min: Math.min(...nums),
    max: Math.max(...nums),
    avg: sum / nums.length,
  };
}

/** group-by helper: returns a Map of key -> rows[]. */
export function groupRows(rows, keyFn) {
  const map = new Map();
  for (const row of rows) {
    const key = keyFn(row) || '—';
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(row);
  }
  return map;
}

const reportTitleStyle = {
  margin: 0,
  fontFamily: 'var(--font-display)',
  fontSize: '1.25rem',
  fontWeight: 700,
  color: 'var(--text)',
};

const tileStyle = {
  display: 'flex',
  flexDirection: 'column',
  gap: '0.25rem',
  minWidth: 0,
  padding: '0.85rem 1rem',
  borderRadius: 16,
  border: '1px solid var(--border)',
  background: 'var(--surface-2)',
};

const tileLabelStyle = {
  fontSize: '0.72rem',
  fontWeight: 700,
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
  color: 'var(--text-muted)',
};

const tileValueStyle = {
  fontFamily: 'var(--font-display)',
  fontSize: '1.5rem',
  fontWeight: 700,
  color: 'var(--text)',
  lineHeight: 1.1,
};

const tileHintStyle = { fontSize: '0.78rem', color: 'var(--text-muted)' };

const headerRowStyle = {
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'flex-end',
  justifyContent: 'space-between',
  gap: '0.85rem',
  marginBottom: '1rem',
};

const sortLabelStyle = {
  display: 'flex',
  alignItems: 'center',
  gap: '0.5rem',
  fontSize: '0.8rem',
  color: 'var(--text-muted)',
};

/** Managerial report: a header plus a responsive grid of numeric stat tiles. */
export function ManagerialReport({ title, subtitle, items = [] }) {
  return (
    <section className={styles.card}>
      <header style={{ marginBottom: '1rem' }}>
        <h2 style={reportTitleStyle}>{title}</h2>
        {subtitle && <p className={styles.pageSub}>{subtitle}</p>}
      </header>
      <div className={styles.statsGrid}>
        {items.map((item) => (
          <div key={item.label} style={tileStyle}>
            <span style={tileLabelStyle}>{item.label}</span>
            <span style={tileValueStyle}>{item.value}</span>
            {item.hint && <span style={tileHintStyle}>{item.hint}</span>}
          </div>
        ))}
      </div>
    </section>
  );
}

/**
 * Detailed report: a group-by table sorted by a single chosen column.
 * groups: [{ id, label, caption, columns, rows, rowKey }]
 * columns: [{ key, header, align, render, sortValue }]
 */
export function DetailedReport({ title, subtitle, groups = [], defaultGroupId }) {
  const [groupId, setGroupId] = useState(defaultGroupId || groups[0]?.id);

  const active = groups.find((g) => g.id === groupId) || groups[0];
  const columns = active?.columns || [];
  const sourceRows = active?.rows || [];
  const [sortKey, setSortKey] = useState(columns[0]?.key);

  const activeSortKey = columns.some((c) => c.key === sortKey) ? sortKey : columns[0]?.key;
  const sortCol = columns.find((c) => c.key === activeSortKey);

  const rows = useMemo(() => {
    const list = [...sourceRows];
    if (!sortCol) return list;
    list.sort((a, b) => {
      const av = sortCol.sortValue ? sortCol.sortValue(a) : a[sortCol.key];
      const bv = sortCol.sortValue ? sortCol.sortValue(b) : b[sortCol.key];
      if (typeof av === 'number' && typeof bv === 'number') return bv - av;
      return String(bv).localeCompare(String(av));
    });
    return list;
  }, [sourceRows, sortCol]);

  return (
    <section className={styles.card}>
      <header style={headerRowStyle}>
        <div>
          <h2 style={reportTitleStyle}>{title}</h2>
          {(active?.caption || subtitle) && (
            <p className={styles.pageSub}>{active?.caption || subtitle}</p>
          )}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem' }}>
          {groups.length > 1 && (
            <label style={sortLabelStyle}>
              <span>Group by</span>
              <select
                className={styles.filterSelect}
                value={active?.id}
                onChange={(e) => setGroupId(e.target.value)}
              >
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.label}
                  </option>
                ))}
              </select>
            </label>
          )}
          {columns.length > 0 && (
            <label style={sortLabelStyle}>
              <span>Sort by</span>
              <select
                className={styles.filterSelect}
                value={activeSortKey}
                onChange={(e) => setSortKey(e.target.value)}
              >
                {columns.map((col) => (
                  <option key={col.key} value={col.key}>
                    {col.header}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      </header>

      <div style={{ overflowX: 'auto' }}>
        <table className={styles.table}>
          <thead>
            <tr>
              {columns.map((col) => (
                <th key={col.key} style={{ textAlign: col.align || 'left' }}>
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length || 1}>No data available.</td>
              </tr>
            ) : (
              rows.map((row, i) => (
                <tr key={active?.rowKey ? active.rowKey(row) : i}>
                  {columns.map((col) => (
                    <td key={col.key} style={{ textAlign: col.align || 'left' }}>
                      {col.render ? col.render(row) : row[col.key]}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
