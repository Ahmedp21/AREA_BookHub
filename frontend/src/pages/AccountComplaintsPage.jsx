import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  MessageSquareWarning,
  Send,
} from 'lucide-react';
import AccountLayout from '../components/account/AccountLayout';
import EmptyState from '../components/account/EmptyState';
import StatusBadge from '../components/account/StatusBadge';
import { useArea } from '../context/AreaContext';
import { useAuth } from '../context/AuthContext';
import { useHobby } from '../context/HobbyContext';
import { systemAdminService } from '../services/systemAdminService';
import styles from './AccountComplaintsPage.module.css';

const COMPLAINT_TYPES = [
  'Condition Mismatch',
  'Noise / Quiet Policy',
  'Billing',
  'Booking / Space Issue',
  'Delivery / Order Issue',
  'Other',
];

const PRIORITIES = ['Low', 'Medium', 'High'];

const STATUS_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'Open', label: 'Open' },
  { id: 'In review', label: 'In review' },
  { id: 'Resolved', label: 'Resolved' },
];

export default function AccountComplaintsPage() {
  const { user, bookings, orders, rentals, sellerListings } = useAuth();
  const { tableBookings } = useHobby();
  const { notify } = useArea();

  const [complaints, setComplaints] = useState([]);
  const [filter, setFilter] = useState('all');

  const [selectedPreset, setSelectedPreset] = useState('custom');
  const [customTarget, setCustomTarget] = useState('');
  const [type, setType] = useState(COMPLAINT_TYPES[0]);
  const [priority, setPriority] = useState('Medium');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState('');
  const [submittedNotice, setSubmittedNotice] = useState('');

  const loadMyComplaints = useCallback(() => {
    if (!user?.email) {
      setComplaints([]);
      return;
    }
    setComplaints(systemAdminService.getUserComplaints(user.email));
  }, [user?.email]);

  useEffect(() => {
    loadMyComplaints();
    const onSync = () => loadMyComplaints();
    window.addEventListener('area:complaints-updated', onSync);
    window.addEventListener('storage', onSync);
    window.addEventListener('focus', onSync);
    return () => {
      window.removeEventListener('area:complaints-updated', onSync);
      window.removeEventListener('storage', onSync);
      window.removeEventListener('focus', onSync);
    };
  }, [loadMyComplaints]);

  // Offer user's own orders, rentals, space bookings, hobby bookings, and listings as quick-pick targets
  const relatedTargets = useMemo(() => {
    const items = [];
    (orders || []).forEach((o) => {
      const ref = o.Order_ID || o.id;
      const title = o.Items?.[0]?.Title || o.title || 'Book Order';
      items.push({
        value: `Order #${ref}: "${title}"`,
        label: `Order #${ref} · ${title}`,
      });
    });
    (rentals || []).forEach((r) => {
      items.push({
        value: `Rental: "${r.Title}" (${r.Listing_ID})`,
        label: `Rental · ${r.Title}`,
      });
    });
    (bookings || []).forEach((b) => {
      items.push({
        value: `Reading Space: ${b.locationName} (${b.dateLabel})`,
        label: `Reading Space · ${b.locationName} (${b.dateLabel})`,
      });
    });
    (tableBookings || []).forEach((hb) => {
      items.push({
        value: `Hobby Booking #${hb.Booking_ID}: ${hb.Hub_Name}`,
        label: `Hobby Room · ${hb.Hub_Name} (${hb.Room_Name})`,
      });
    });
    (sellerListings || []).forEach((sl) => {
      const title = sl.Title || sl.title || sl.Listing_ID;
      items.push({
        value: `Listing: "${title}"`,
        label: `My Listing · ${title}`,
      });
    });
    return items;
  }, [orders, rentals, bookings, tableBookings, sellerListings]);

  const filteredComplaints = useMemo(() => {
    if (filter === 'all') return complaints;
    return complaints.filter((c) => c.status === filter);
  }, [complaints, filter]);

  const openCount = useMemo(
    () =>
      complaints.filter((c) => c.status === 'Open' || c.status === 'In review')
        .length,
    [complaints]
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    setFormError('');
    setSubmittedNotice('');

    const finalTarget =
      selectedPreset === 'custom' ? customTarget.trim() : selectedPreset;

    try {
      const created = systemAdminService.submitUserComplaint({
        reporterEmail: user?.email,
        reporterName: user?.name,
        target: finalTarget,
        type,
        priority,
        description,
      });
      loadMyComplaints();
      setCustomTarget('');
      setSelectedPreset('custom');
      setDescription('');
      setPriority('Medium');
      setSubmittedNotice(
        `Complaint ${created.id} sent to System Admin. Track updates below.`
      );
      notify('Complaint sent to System Admin');
    } catch (err) {
      setFormError(err.message || 'Could not submit your complaint.');
    }
  };

  return (
    <AccountLayout
      title="Complaints & Support"
      subtitle="Submit an issue directly to AREA System Administration and follow live review updates."
    >
      <div className={styles.grid}>
        {/* Left: Submit Complaint Form */}
        <section className={styles.card} aria-label="Submit a complaint">
          <div className={styles.cardHeader}>
            <h2 className={styles.cardTitle}>
              <MessageSquareWarning size={19} aria-hidden="true" />
              <span>File a New Complaint</span>
            </h2>
            <p className={styles.cardSub}>
              Every submission goes directly to the System Admin moderation queue with an audit trail.
            </p>
          </div>

          <form onSubmit={handleSubmit} className={styles.form}>
            {relatedTargets.length > 0 && (
              <label className={styles.field}>
                <span className={styles.label}>Related Activity (optional)</span>
                <select
                  value={selectedPreset}
                  onChange={(e) => setSelectedPreset(e.target.value)}
                  className={styles.input}
                >
                  <option value="custom">Enter a custom subject or listing...</option>
                  {relatedTargets.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </label>
            )}

            {selectedPreset === 'custom' && (
              <label className={styles.field}>
                <span className={styles.label}>Subject / Listing / Venue *</span>
                <input
                  type="text"
                  value={customTarget}
                  onChange={(e) => setCustomTarget(e.target.value)}
                  placeholder='e.g. Listing: "Letters to a Young Novelist" or Riverside Desk #4'
                  className={styles.input}
                />
              </label>
            )}

            <div className={styles.rowTwo}>
              <label className={styles.field}>
                <span className={styles.label}>Complaint Type</span>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                  className={styles.input}
                >
                  {COMPLAINT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </label>

              <label className={styles.field}>
                <span className={styles.label}>Priority</span>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className={styles.input}
                >
                  {PRIORITIES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className={styles.field}>
              <span className={styles.label}>Description *</span>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe what happened so a System Administrator can investigate and resolve it..."
                className={styles.textarea}
              />
            </label>

            {formError && (
              <p className={styles.errorAlert} role="alert">
                <AlertTriangle size={15} aria-hidden="true" />
                <span>{formError}</span>
              </p>
            )}

            {submittedNotice && (
              <p className={styles.successAlert} role="status">
                <CheckCircle2 size={15} aria-hidden="true" />
                <span>{submittedNotice}</span>
              </p>
            )}

            <button type="submit" className={styles.submitBtn}>
              <Send size={15} aria-hidden="true" />
              <span>Send Complaint to System Admin</span>
            </button>
          </form>
        </section>

        {/* Right: Submitted Complaints History & Admin Audit Trail */}
        <section className={styles.card} aria-label="Your submitted complaints">
          <div className={styles.listHeader}>
            <div>
              <h2 className={styles.cardTitle}>My Complaints ({complaints.length})</h2>
              <p className={styles.cardSub}>
                {openCount} active · synced with System Admin review status
              </p>
            </div>
          </div>

          <div className={styles.filterBar} role="tablist" aria-label="Filter complaints by status">
            {STATUS_FILTERS.map((tab) => {
              const count =
                tab.id === 'all'
                  ? complaints.length
                  : complaints.filter((c) => c.status === tab.id).length;
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(tab.id)}
                  className={`${styles.filterBtn} ${active ? styles.filterBtnActive : ''}`}
                >
                  <span>{tab.label}</span>
                  <span className={styles.filterCount}>{count}</span>
                </button>
              );
            })}
          </div>

          {filteredComplaints.length === 0 ? (
            <EmptyState
              icon={MessageSquareWarning}
              title={
                filter === 'all'
                  ? 'No complaints submitted yet'
                  : `No "${filter}" complaints`
              }
              description="If you ever run into a book condition mismatch, billing question, or space issue, submit it using the form."
            />
          ) : (
            <div className={styles.ticketList}>
              {filteredComplaints.map((ticket) => (
                <article key={ticket.id} className={styles.ticketCard}>
                  <div className={styles.ticketTop}>
                    <div>
                      <p className={styles.ticketTarget}>{ticket.target}</p>
                      <p className={styles.ticketMeta}>
                        <span>{ticket.type}</span>
                        <span>·</span>
                        <span>Priority: {ticket.priority}</span>
                        <span>·</span>
                        <span className={styles.ticketTime}>
                          <Clock size={12} aria-hidden="true" />
                          <span>{ticket.createdAt}</span>
                        </span>
                      </p>
                    </div>
                    <StatusBadge status={ticket.status} />
                  </div>

                  <p className={styles.ticketDesc}>{ticket.description}</p>

                  {Array.isArray(ticket.auditTrail) && ticket.auditTrail.length > 0 && (
                    <div className={styles.auditBox}>
                      <p className={styles.auditTitle}>Admin Audit Trail</p>
                      <ul className={styles.auditList}>
                        {ticket.auditTrail.map((entry, idx) => (
                          <li key={idx}>{entry}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </AccountLayout>
  );
}
