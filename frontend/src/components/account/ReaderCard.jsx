import { useMemo, useState } from 'react';
import { Check, Copy, QrCode, ScanBarcode, ShieldCheck } from 'lucide-react';
import { useArea } from '../../context/AreaContext';
import StatusBadge from './StatusBadge';
import styles from './ReaderCard.module.css';

function buildBarcodeBars(seedText) {
  const bars = [];
  for (let i = 0; i < 34; i += 1) {
    const code = seedText.charCodeAt(i % seedText.length) + i * 7;
    const width = (code % 3) + 1;
    bars.push({ x: i * 5.2, width: width * 1.15, opacity: code % 5 === 0 ? 0.65 : 0.94 });
  }
  return bars;
}

function buildQrCells(seedText) {
  const cells = [];
  for (let r = 0; r < 7; r += 1) {
    for (let c = 0; c < 7; c += 1) {
      const isCorner =
        (r < 2 && c < 2) || (r < 2 && c > 4) || (r > 4 && c < 2);
      const code = seedText.charCodeAt((r * 7 + c) % seedText.length) + r * 3 + c * 5;
      if (isCorner || code % 2 === 0) {
        cells.push({ r, c });
      }
    }
  }
  return cells;
}

/**
 * Digital library Reader's Card styled with the official AREA Amber & Sage gradient.
 */
export default function ReaderCard({ user, expanded = false }) {
  const { notify } = useArea();
  const [copied, setCopied] = useState(false);
  const [codeMode, setCodeMode] = useState('barcode');

  const card = user?.readerCard || {
    memberId: 'AREA-2026-0001',
    joinDate: 'Today',
    status: 'Active',
    tier: 'Neighborhood Reader',
    homeBranch: 'Central Oakwood Library',
    borrowLimit: 6,
  };

  const bars = useMemo(() => buildBarcodeBars(card.memberId), [card.memberId]);
  const qrCells = useMemo(() => buildQrCells(card.memberId), [card.memberId]);
  const initials = useMemo(() => {
    const parts = String(user?.name || 'AREA Reader').trim().split(/\s+/);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return String(user?.name || 'AR').slice(0, 2).toUpperCase();
  }, [user?.name]);

  const handleCopyId = async () => {
    try {
      await navigator.clipboard.writeText(card.memberId);
      setCopied(true);
      notify('Member ID copied to clipboard');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      notify(`Member ID: ${card.memberId}`);
    }
  };

  return (
    <article
      className={`${styles.card} ${expanded ? styles.cardExpanded : ''}`}
      aria-label="Digital Reader's Card"
    >
      <div className={styles.glowOrb} aria-hidden="true" />

      <div className={styles.topRow}>
        <div className={styles.brandGroup}>
          {user?.avatarUrl ? (
            <img
              src={user.avatarUrl}
              alt={user.name || 'Reader avatar'}
              className={styles.avatarImg}
            />
          ) : (
            <div className={styles.avatarCircle} aria-hidden="true">
              {initials}
            </div>
          )}
          <div>
            <p className={styles.kicker}>AREA · Reader&apos;s Card</p>
            <p className={styles.tier}>{card.tier}</p>
          </div>
        </div>
        <StatusBadge status={card.status} />
      </div>

      <div className={styles.memberSection}>
        <div>
          <span className={styles.fieldLabel}>Cardholder</span>
          <h3 className={styles.memberName}>{user?.name || 'AREA Reader'}</h3>
        </div>
        <div className={styles.idRow}>
          <div>
            <span className={styles.fieldLabel}>Member ID</span>
            <p className={styles.memberId}>{card.memberId}</p>
          </div>
          <button
            type="button"
            onClick={handleCopyId}
            className={styles.copyBtn}
            aria-label={`Copy member ID ${card.memberId}`}
          >
            {copied ? <Check size={14} /> : <Copy size={14} />}
            <span>{copied ? 'Copied' : 'Copy ID'}</span>
          </button>
        </div>
      </div>

      <div className={styles.metaGrid}>
        <div>
          <span className={styles.fieldLabel}>Member Since</span>
          <p className={styles.metaValue}>{card.joinDate}</p>
        </div>
        <div>
          <span className={styles.fieldLabel}>Home Branch</span>
          <p className={styles.metaValue}>{card.homeBranch}</p>
        </div>
        <div>
          <span className={styles.fieldLabel}>Borrow Limit</span>
          <p className={styles.metaValue}>{card.borrowLimit} books</p>
        </div>
      </div>

      <div className={styles.codeStrip}>
        <div className={styles.codeVisual}>
          {codeMode === 'barcode' ? (
            <svg
              viewBox="0 0 180 38"
              className={styles.barcodeSvg}
              role="img"
              aria-label={`Library barcode for ${card.memberId}`}
            >
              {bars.map((bar, idx) => (
                <rect
                  key={idx}
                  x={bar.x}
                  y={2}
                  width={bar.width}
                  height={34}
                  rx={0.6}
                  fill="currentColor"
                  opacity={bar.opacity}
                />
              ))}
            </svg>
          ) : (
            <svg
              viewBox="0 0 42 42"
              className={styles.qrSvg}
              role="img"
              aria-label={`Library QR pass for ${card.memberId}`}
            >
              {qrCells.map((cell, idx) => (
                <rect
                  key={idx}
                  x={cell.c * 6}
                  y={cell.r * 6}
                  width={4.8}
                  height={4.8}
                  rx={1}
                  fill="currentColor"
                />
              ))}
            </svg>
          )}
          <span className={styles.codeCaption}>
            <ShieldCheck size={13} aria-hidden="true" />
            <span>Scan at desk or quiet table check-in</span>
          </span>
        </div>

        <button
          type="button"
          onClick={() =>
            setCodeMode((prev) => (prev === 'barcode' ? 'qr' : 'barcode'))
          }
          className={styles.toggleCodeBtn}
          aria-label={
            codeMode === 'barcode' ? 'Switch to QR code' : 'Switch to barcode'
          }
        >
          {codeMode === 'barcode' ? (
            <>
              <QrCode size={14} />
              <span>QR</span>
            </>
          ) : (
            <>
              <ScanBarcode size={14} />
              <span>Barcode</span>
            </>
          )}
        </button>
      </div>
    </article>
  );
}
