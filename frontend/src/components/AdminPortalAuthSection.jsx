import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { ROLES } from '../config/roles';
import { useArea } from '../context/AreaContext';
import { accountService } from '../services/accountService';
import { getLibraries } from '../services/bookCatalogService';
import { hobbyService } from '../services/hobbyService';
import { systemAdminService } from '../services/systemAdminService';
import styles from './AdminPortalAuthSection.module.css';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function AdminPortalAuthSection({
  variant = 'vellum',
  onSwitchToSignIn,
}) {
  const { notify } = useArea();

  // Admin Registration / Verification Request state
  const [adminRole, setAdminRole] = useState(ROLES.LIBRARY_ADMIN);
  const [fullName, setFullName] = useState('');
  const [applyEmail, setApplyEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [venueMode, setVenueMode] = useState('new');
  const [existingVenueId, setExistingVenueId] = useState('lib-oakwood');
  const [venueName, setVenueName] = useState('');
  const [venueLocation, setVenueLocation] = useState('');
  const [openingHours, setOpeningHours] = useState('9:00 AM – 8:00 PM');
  const [capacity, setCapacity] = useState('24');
  const [hubType, setHubType] = useState('Hobby_Hub');
  const [notes, setNotes] = useState('');
  const [applyErrors, setApplyErrors] = useState({});
  const [applyStatusErr, setApplyStatusErr] = useState('');
  const [applyReceipt, setApplyReceipt] = useState(null);
  const [applyBusy, setApplyBusy] = useState(false);

  // Keep existing venue selector aligned when switching between Library Admin and Hub Admin
  useEffect(() => {
    if (adminRole === ROLES.LIBRARY_ADMIN) {
      setExistingVenueId(getLibraries()[0]?.Library_ID || 'lib-oakwood');
    } else {
      setExistingVenueId(hobbyService.getHubs()[0]?.Hub_ID || 'hub-willow');
    }
  }, [adminRole]);

  // Auto-populate venue info when selecting an existing venue
  useEffect(() => {
    if (venueMode !== 'existing') return;
    if (adminRole === ROLES.LIBRARY_ADMIN) {
      const lib = getLibraries().find((l) => l.Library_ID === existingVenueId);
      if (lib) {
        setVenueName(lib.Name);
        setVenueLocation(lib.Library_Location);
        setOpeningHours(lib.Opening_Hours || '8:00 AM – 9:00 PM');
      }
    } else {
      const hub = hobbyService.getHubs().find((h) => h.Hub_ID === existingVenueId);
      if (hub) {
        setVenueName(hub.Hub_Name);
        setVenueLocation(hub.Location);
        setOpeningHours(hub.Opening_Hours);
      }
    }
  }, [venueMode, existingVenueId, adminRole]);

  const validateApply = () => {
    const next = {};
    if (!fullName.trim()) next.fullName = 'Please enter administrator full name.';
    if (!applyEmail.trim() || !EMAIL_PATTERN.test(applyEmail.trim())) {
      next.applyEmail = 'Please enter a valid work email address.';
    }
    if (!phone.trim()) next.phone = 'Please enter a contact phone number.';
    if (!password || password.length < 8) {
      next.password = 'Password must be at least 8 characters.';
    }
    if (confirmPassword !== password) {
      next.confirmPassword = 'Passwords do not match.';
    }
    if (!venueName.trim()) {
      next.venueName =
        adminRole === ROLES.LIBRARY_ADMIN
          ? 'Please enter the Library name.'
          : 'Please enter the Hobby Hub name.';
    }
    if (!venueLocation.trim()) {
      next.venueLocation = 'Please enter the venue address / district.';
    }
    if (!openingHours.trim()) {
      next.openingHours = 'Please enter opening hours.';
    }
    if (!notes.trim() || notes.trim().length < 8) {
      next.notes = 'Please include short verification credentials or studio/library details.';
    }
    setApplyErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleApplySubmit = async (e) => {
    e.preventDefault();
    setApplyStatusErr('');
    if (!validateApply()) return;

    setApplyBusy(true);
    try {
      const account = await accountService.registerPendingAdmin({
        name: fullName.trim(),
        email: applyEmail.trim(),
        phone: phone.trim(),
        password,
        role: adminRole,
        venueMode,
        existingVenueId: venueMode === 'existing' ? existingVenueId : '',
        venueName: venueName.trim(),
        venueLocation: venueLocation.trim(),
        openingHours: openingHours.trim(),
        capacity: Number(capacity) || 18,
        hubType,
        notes: notes.trim(),
      });

      const venueId =
        adminRole === ROLES.LIBRARY_ADMIN
          ? account.assignedLibraryId
          : account.assignedHubIds?.[0] || '';

      const verification = systemAdminService.submitAdminVerificationRequest({
        applicantName: account.name,
        applicantEmail: account.email,
        phone: account.phone,
        type: adminRole === ROLES.LIBRARY_ADMIN ? 'Library' : 'Hobby Hub',
        venueMode,
        existingVenueId: venueMode === 'existing' ? existingVenueId : '',
        venueId,
        venueName: venueName.trim(),
        location: venueLocation.trim(),
        openingHours: openingHours.trim(),
        capacity: Number(capacity) || 18,
        hubType,
        notes: notes.trim(),
      });

      setApplyReceipt({
        id: verification.id,
        email: account.email,
        venueName: venueName.trim(),
        roleLabel:
          adminRole === ROLES.LIBRARY_ADMIN
            ? 'Library Admin'
            : 'Hobby Hub Admin',
      });
      notify('Verification request sent to System Admin!');
    } catch (err) {
      setApplyStatusErr(err.message || 'Could not submit verification request.');
    } finally {
      setApplyBusy(false);
    }
  };

  const isCard = variant === 'card';
  const venueLabel =
    adminRole === ROLES.LIBRARY_ADMIN ? 'Library' : 'Hobby Hub';
  const existingOptions =
    adminRole === ROLES.LIBRARY_ADMIN
      ? getLibraries().map((l) => ({ id: l.Library_ID, label: l.Name }))
      : hobbyService.getHubs().map((h) => ({ id: h.Hub_ID, label: h.Hub_Name }));

  return (
    <div className={`${styles.root} ${isCard ? styles.cardVariant : styles.vellumVariant}`}>
      <div className={styles.introBanner}>
        <ShieldCheck size={16} className={styles.bannerIcon} aria-hidden="true" />
        <p className={styles.bannerText}>
          Dedicated portal for <strong>Library</strong> &amp; <strong>Hobby Hub Administrators</strong>. New venues are reviewed by System Admin in the Verification Center.
        </p>
      </div>

      {applyReceipt ? (
        <div className={styles.receiptCard} role="status">
          <div className={styles.statusHead}>
            <CheckCircle2 size={18} aria-hidden="true" />
            <strong>Verification Sent to System Admin</strong>
          </div>
          <p className={styles.statusCopy}>
            Request <strong>#{applyReceipt.id}</strong> for{' '}
            <strong>{applyReceipt.venueName}</strong> ({applyReceipt.roleLabel}) has been
            sent to the System Admin Verification Center.
          </p>
          <p className={styles.statusCopy}>
            Once System Admin clicks <strong>Approve</strong>, your notification will be active
            and you can sign in with <strong>{applyReceipt.email}</strong> to open your console.
          </p>
          <div className={styles.receiptActions}>
            {onSwitchToSignIn && (
              <button
                type="button"
                onClick={onSwitchToSignIn}
                className={styles.primaryBtn}
              >
                <span>Go to Sign In</span>
                <ArrowRight size={15} aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setApplyReceipt(null)}
              className={styles.secondaryBtn}
            >
              Submit Another Application
            </button>
          </div>
        </div>
      ) : (
        <form noValidate onSubmit={handleApplySubmit} className={styles.form}>
          <div className={styles.roleSwitch} role="group" aria-label="Administrator role">
            <button
              type="button"
              onClick={() => {
                setAdminRole(ROLES.LIBRARY_ADMIN);
                setVenueName('');
                setVenueLocation('');
              }}
              aria-pressed={adminRole === ROLES.LIBRARY_ADMIN}
              className={`${styles.rolePill} ${adminRole === ROLES.LIBRARY_ADMIN ? styles.rolePillActive : ''
                }`}
            >
              Library Admin
            </button>
            <button
              type="button"
              onClick={() => {
                setAdminRole(ROLES.HUB_ADMIN);
                setVenueName('');
                setVenueLocation('');
              }}
              aria-pressed={adminRole === ROLES.HUB_ADMIN}
              className={`${styles.rolePill} ${adminRole === ROLES.HUB_ADMIN ? styles.rolePillActive : ''
                }`}
            >
              Hobby Hub Admin
            </button>
          </div>

          <div className={styles.twoCol}>
            <label className={styles.field}>
              <span className={styles.label}>Full Name *</span>
              <input
                type="text"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  setApplyErrors((p) => ({ ...p, fullName: '' }));
                }}
                placeholder="Nadia Farouk"
                className={styles.input}
              />
              {applyErrors.fullName && (
                <span className={styles.fieldError}>{applyErrors.fullName}</span>
              )}
            </label>

            <label className={styles.field}>
              <span className={styles.label}>Phone *</span>
              <input
                type="tel"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  setApplyErrors((p) => ({ ...p, phone: '' }));
                }}
                placeholder="(555) 390-2210"
                className={styles.input}
              />
              {applyErrors.phone && (
                <span className={styles.fieldError}>{applyErrors.phone}</span>
              )}
            </label>
          </div>

          <label className={styles.field}>
            <span className={styles.label}>Admin Email *</span>
            <input
              type="email"
              value={applyEmail}
              onChange={(e) => {
                setApplyEmail(e.target.value);
                setApplyErrors((p) => ({ ...p, applyEmail: '' }));
              }}
              placeholder="lead@northgatelibrary.org"
              className={styles.input}
            />
            {applyErrors.applyEmail && (
              <span className={styles.fieldError}>{applyErrors.applyEmail}</span>
            )}
          </label>

          <div className={styles.twoCol}>
            <label className={styles.field}>
              <span className={styles.label}>Password *</span>
              <input
                type="password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setApplyErrors((p) => ({ ...p, password: '' }));
                }}
                placeholder="8+ chars"
                className={styles.input}
              />
              {applyErrors.password && (
                <span className={styles.fieldError}>{applyErrors.password}</span>
              )}
            </label>

            <label className={styles.field}>
              <span className={styles.label}>Confirm Password *</span>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  setApplyErrors((p) => ({ ...p, confirmPassword: '' }));
                }}
                placeholder="••••••••"
                className={styles.input}
              />
              {applyErrors.confirmPassword && (
                <span className={styles.fieldError}>{applyErrors.confirmPassword}</span>
              )}
            </label>
          </div>

          <div className={styles.venueDivider}>
            <Building2 size={14} aria-hidden="true" />
            <span>{venueLabel} Verification Details</span>
          </div>

          <div className={styles.roleSwitch} role="group" aria-label="Venue registration mode">
            <button
              type="button"
              onClick={() => {
                setVenueMode('new');
                setVenueName('');
                setVenueLocation('');
              }}
              aria-pressed={venueMode === 'new'}
              className={`${styles.rolePill} ${venueMode === 'new' ? styles.rolePillActive : ''
                }`}
            >
              Found New {venueLabel}
            </button>
            <button
              type="button"
              onClick={() => setVenueMode('existing')}
              aria-pressed={venueMode === 'existing'}
              className={`${styles.rolePill} ${venueMode === 'existing' ? styles.rolePillActive : ''
                }`}
            >
              Manage Existing {venueLabel}
            </button>
          </div>

          {venueMode === 'existing' && (
            <label className={styles.field}>
              <span className={styles.label}>Select {venueLabel}</span>
              <select
                value={existingVenueId}
                onChange={(e) => setExistingVenueId(e.target.value)}
                className={styles.input}
              >
                {existingOptions.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
          )}

          <label className={styles.field}>
            <span className={styles.label}>{venueLabel} Name *</span>
            <input
              type="text"
              value={venueName}
              onChange={(e) => {
                setVenueName(e.target.value);
                setApplyErrors((p) => ({ ...p, venueName: '' }));
              }}
              placeholder={
                adminRole === ROLES.LIBRARY_ADMIN
                  ? 'Northgate Community Library'
                  : 'Linden Craft & Ceramics Hub'
              }
              className={styles.input}
            />
            {applyErrors.venueName && (
              <span className={styles.fieldError}>{applyErrors.venueName}</span>
            )}
          </label>

          <label className={styles.field}>
            <span className={styles.label}>Address / District *</span>
            <input
              type="text"
              value={venueLocation}
              onChange={(e) => {
                setVenueLocation(e.target.value);
                setApplyErrors((p) => ({ ...p, venueLocation: '' }));
              }}
              placeholder="118 Linden Ave, Northside"
              className={styles.input}
            />
            {applyErrors.venueLocation && (
              <span className={styles.fieldError}>{applyErrors.venueLocation}</span>
            )}
          </label>

          <div className={styles.twoCol}>
            <label className={styles.field}>
              <span className={styles.label}>Opening Hours *</span>
              <input
                type="text"
                value={openingHours}
                onChange={(e) => {
                  setOpeningHours(e.target.value);
                  setApplyErrors((p) => ({ ...p, openingHours: '' }));
                }}
                placeholder="9:00 AM – 8:00 PM"
                className={styles.input}
              />
              {applyErrors.openingHours && (
                <span className={styles.fieldError}>{applyErrors.openingHours}</span>
              )}
            </label>

            <label className={styles.field}>
              <span className={styles.label}>
                {adminRole === ROLES.HUB_ADMIN ? 'Hub Type' : 'Seat Capacity'}
              </span>
              {adminRole === ROLES.HUB_ADMIN ? (
                <select
                  value={hubType}
                  onChange={(e) => setHubType(e.target.value)}
                  className={styles.input}
                >
                  <option value="Hobby_Hub">Hobby Studio Hub</option>
                  <option value="Reading_Space_Hub">Reading Space Hub</option>
                </select>
              ) : (
                <input
                  type="number"
                  min="4"
                  max="500"
                  value={capacity}
                  onChange={(e) => setCapacity(e.target.value)}
                  className={styles.input}
                />
              )}
            </label>
          </div>

          <label className={styles.field}>
            <span className={styles.label}>Verification Credentials &amp; Notes *</span>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => {
                setNotes(e.target.value);
                setApplyErrors((p) => ({ ...p, notes: '' }));
              }}
              placeholder={
                adminRole === ROLES.LIBRARY_ADMIN
                  ? 'Library catalog license, branch code, or archive overview...'
                  : 'Studio safety info, available rooms, and shared equipment...'
              }
              className={styles.textarea}
            />
            {applyErrors.notes && (
              <span className={styles.fieldError}>{applyErrors.notes}</span>
            )}
          </label>

          {applyStatusErr && (
            <p className={styles.errorText} role="alert">
              {applyStatusErr}
            </p>
          )}

          <button type="submit" disabled={applyBusy} className={styles.primaryBtn}>
            <Send size={14} aria-hidden="true" />
            <span>
              {applyBusy ? 'Sending to System Admin…' : 'Send Verification Request'}
            </span>
          </button>
        </form>
      )}
    </div>
  );
}
