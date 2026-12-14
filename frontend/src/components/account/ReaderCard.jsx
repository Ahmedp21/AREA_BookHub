import { useMemo, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { useArea } from '../../context/AreaContext';
import StatusBadge from './StatusBadge';
import styles from './ReaderCard.module.css';

/**
 * Digital library Reader's Card styled with the official AREA Amber & Sage gradient.
 */
export default function ReaderCard({ user, expanded = false }) {
  const { notify } = useArea();
  const [copied, setCopied] = useState(false);

  const card = user?.readerCard || {
    memberId: 'AREA-2026-0001',
    joinDate: 'Today',
    status: 'Active',
    tier: 'Neighborhood Reader',
  };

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
      </div>

    </article>
  );
}
