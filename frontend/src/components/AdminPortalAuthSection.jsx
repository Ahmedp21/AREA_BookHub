import { useState } from 'react';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { HUB_TYPES, ROLES } from '../config/roles';
import { useArea } from '../context/AreaContext';
import { accountService } from '../services/accountService';
import { systemAdminService } from '../services/systemAdminService';
import formStyles from './AuthForms.module.css';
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
  const [venueName, setVenueName] = useState('');
  const [venueLocations, setVenueLocations] = useState(['', '']);
  const [openingHours, setOpeningHours] = useState('9:00 AM – 8:00 PM');
  const [hubType, setHubType] = useState(HUB_TYPES.HOBBY);
  const [notes, setNotes] = useState('');
  const [applyErrors, setApplyErrors] = useState({});
  const [applyStatusErr, setApplyStatusErr] = useState('');
  const [applyReceipt, setApplyReceipt] = useState(null);
  const [applyBusy, setApplyBusy] = useState(false);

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
          : `Please enter the ${hubType === HUB_TYPES.READING_SPACE ? 'Reading Space' : 'Hobby Hub'} name.`;
    }
    if (!venueLocations[0].trim()) {
      next.venueLocation = 'Please enter the primary venue location.';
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
      const locations = venueLocations.map((location) => location.trim()).filter(Boolean);
      const venueOpeningHours = openingHours.trim();
      const account = await accountService.registerPendingAdmin({
        name: fullName.trim(),
        email: applyEmail.trim(),
        phone: phone.trim(),
        password,
        role: adminRole,
        venueMode: 'new',
        venueName: venueName.trim(),
        venueLocation: locations[0],
        venueLocations: locations,
        openingHours: venueOpeningHours,
        capacity: 18,
        hubType,
        notes: notes.trim(),
      });

      const venueId =
        adminRole === ROLES.LIBRARY_ADMIN
          ? account.assignedLibraryId
          : account.assignedHubIds?.[0] || '';
      const roleLabel =
        adminRole === ROLES.LIBRARY_ADMIN
          ? 'Library Admin'
          : hubType === HUB_TYPES.READING_SPACE
            ? 'Reading Space Admin'
            : 'Hobby Hub Admin';

      if (account.backendAccount) {
        setApplyReceipt({
          id: account.id || '',
          email: account.email,
          venueName: venueName.trim(),
          roleLabel,
          backendCreated: true,
        });
        notify('Administrator account created!');
      } else {
        const verification = systemAdminService.submitAdminVerificationRequest({
          applicantName: account.name,
          applicantEmail: account.email,
          phone: account.phone,
          type:
            adminRole === ROLES.LIBRARY_ADMIN
              ? 'Library'
              : hubType === HUB_TYPES.READING_SPACE
                ? 'Reading Space'
                : 'Hobby Hub',
          venueMode: 'new',
          venueId,
          venueName: venueName.trim(),
          location: locations[0],
          locations,
          openingHours: venueOpeningHours,
          capacity: 18,
          hubType,
          notes: notes.trim(),
        });

        setApplyReceipt({
          id: verification.id,
          email: account.email,
          venueName: venueName.trim(),
          roleLabel,
          backendCreated: false,
        });
        notify('Verification request sent to System Admin!');
      }
    } catch (err) {
      setApplyStatusErr(err.message || 'Could not submit verification request.');
    } finally {
      setApplyBusy(false);
    }
  };

  const isCard = variant === 'card';
  const venueLabel =
    adminRole === ROLES.LIBRARY_ADMIN
      ? 'Library'
      : hubType === HUB_TYPES.READING_SPACE
        ? 'Reading Space'
        : 'Hobby Hub';
  const adminPortalValue =
    adminRole === ROLES.LIBRARY_ADMIN
      ? 'library'
      : hubType === HUB_TYPES.READING_SPACE
        ? 'reading-space'
        : 'hobby-hub';

  const handleAdminPortalChange = (value) => {
    if (value === 'library') {
      setAdminRole(ROLES.LIBRARY_ADMIN);
    } else {
      setAdminRole(ROLES.HUB_ADMIN);
      setHubType(
        value === 'reading-space' ? HUB_TYPES.READING_SPACE : HUB_TYPES.HOBBY
      );
    }
    setVenueName('');
    setVenueLocations(['', '']);
    setApplyErrors({});
    setApplyStatusErr('');
  };

  return (
    <div className={`${styles.root} ${isCard ? styles.cardVariant : styles.vellumVariant}`}>
      <label className={styles.field} style={{ marginBottom: '0.15rem' }}>
        <span className={styles.label}>Admin Portal *</span>
        <select
          value={adminPortalValue}
          onChange={(e) => handleAdminPortalChange(e.target.value)}
          className={styles.input}
          aria-label="Administrator type"
          required
        >
          <option value="library">Library Admin</option>
          <option value="hobby-hub">Hobby Hub Admin</option>
          <option value="reading-space">Reading Space Admin</option>
        </select>
      </label>

      <h2 className={styles.formTitle}>{venueLabel} Admin Application</h2>
      <div className={styles.introBanner}>
        <ShieldCheck size={16} className={styles.bannerIcon} aria-hidden="true" />
        <p className={styles.bannerText}>
          {venueLabel} administrators use the standard AREA sign-in and enter their own console. New venues are reviewed by System Admin.
        </p>
      </div>

      {applyReceipt ? (
        <div className={styles.receiptCard} role="status">
          <div className={styles.statusHead}>
            <CheckCircle2 size={18} aria-hidden="true" />
            <strong>
              {applyReceipt.backendCreated
                ? 'Administrator Account Created'
                : 'Verification Sent to System Admin'}
            </strong>
          </div>
          {applyReceipt.backendCreated ? (
            <>
              <p className={styles.statusCopy}>
                Your <strong>{applyReceipt.roleLabel}</strong> account for{' '}
                <strong>{applyReceipt.venueName}</strong> is active.
              </p>
              <p className={styles.statusCopy}>
                You can now sign in with <strong>{applyReceipt.email}</strong> to
                open your console.
              </p>
            </>
          ) : (
            <>
              <p className={styles.statusCopy}>
                Request <strong>#{applyReceipt.id}</strong> for{' '}
                <strong>{applyReceipt.venueName}</strong> ({applyReceipt.roleLabel}) has been
                sent to the System Admin Verification Center.
              </p>
              <p className={styles.statusCopy}>
                Once System Admin clicks <strong>Approve</strong>, your notification will be active
                and you can sign in with <strong>{applyReceipt.email}</strong> to open your console.
              </p>
            </>
          )}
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
                  : hubType === HUB_TYPES.READING_SPACE
                    ? 'Riverside Mezzanine Reading Hub'
                    : 'Linden Craft & Ceramics Hub'
              }
              className={styles.input}
            />
            {applyErrors.venueName && (
              <span className={styles.fieldError}>{applyErrors.venueName}</span>
            )}
          </label>

          <div className={styles.twoCol}>
            <label className={styles.field}>
              <span className={styles.label}>Location 1 *</span>
              <input
                type="text"
                value={venueLocations[0]}
                required
                onChange={(e) => {
                  setVenueLocations((previous) => [e.target.value, previous[1]]);
                  setApplyErrors((previous) => ({ ...previous, venueLocation: '' }));
                }}
                placeholder="118 Linden Ave, Northside"
                className={styles.input}
              />
              {applyErrors.venueLocation && (
                <span className={styles.fieldError}>{applyErrors.venueLocation}</span>
              )}
            </label>

            <label className={styles.field}>
              <span className={styles.label}>Location 2 (optional)</span>
              <input
                type="text"
                value={venueLocations[1]}
                onChange={(e) =>
                  setVenueLocations((previous) => [previous[0], e.target.value])
                }
                placeholder="Additional branch or venue location"
                className={styles.input}
              />
            </label>
          </div>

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
              required
            />
            {applyErrors.openingHours && (
              <span className={styles.fieldError}>{applyErrors.openingHours}</span>
            )}
          </label>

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
                  : hubType === HUB_TYPES.READING_SPACE
                    ? 'Quiet-space standards, available rooms, and seating details...'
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

          {onSwitchToSignIn && (
            <p className={formStyles.switchRow}>
              <span>Already have an account?</span>
              <button
                type="button"
                className={formStyles.secondaryActionBtn}
                onClick={onSwitchToSignIn}
              >
                Sign in
              </button>
            </p>
          )}
        </form>
      )}
    </div>
  );
}
