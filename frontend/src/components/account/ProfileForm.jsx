import { useEffect, useState } from 'react';
import { Bell, Lock, LogOut, Save, ShieldAlert, UserCheck } from 'lucide-react';
import { useArea } from '../../context/AreaContext';
import ConfirmDialog from './ConfirmDialog';
import StatusBadge from './StatusBadge';
import styles from './ProfileForm.module.css';

const AVATAR_TONES = [
  { id: 'sage', label: 'Sage' },
  { id: 'amber', label: 'Amber' },
  { id: 'brown', label: 'Walnut' },
  { id: 'blue', label: 'Sky' },
];

/**
 * Profile & Settings form: edit contact info, avatar, password,
 * notification preferences, sign out, and delete account.
 */
export default function ProfileForm({
  user,
  initials,
  onSaveProfile,
  onChangePassword,
  onSavePreferences,
  onSignOut,
  onDeleteAccount,
}) {
  const { notify } = useArea();

  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [address, setAddress] = useState(user?.address || '');
  const [avatarColor, setAvatarColor] = useState(user?.avatarColor || 'sage');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || '');
  const [profileError, setProfileError] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const [prefs, setPrefs] = useState(
    user?.preferences || {
      bookingReminders: true,
      dueDateAlerts: true,
      newArrivals: false,
      hobbyEvents: false,
    }
  );
  const [savingPrefs, setSavingPrefs] = useState(false);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!user) return;
    setName(user.name || '');
    setEmail(user.email || '');
    setPhone(user.phone || '');
    setAddress(user.address || '');
    setAvatarColor(user.avatarColor || 'sage');
    setAvatarUrl(user.avatarUrl || '');
    if (user.preferences) setPrefs(user.preferences);
  }, [user]);

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setProfileError('');
    if (!name.trim()) {
      setProfileError('Display name is required.');
      return;
    }

    setSavingProfile(true);
    try {
      await onSaveProfile({ name, email, phone, address, avatarColor, avatarUrl });
      notify('Profile updated');
    } catch (err) {
      setProfileError(err.message || 'Could not update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPasswordError('');
    if (!currentPassword || !newPassword) {
      setPasswordError('Please complete all password fields.');
      return;
    }
    if (newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }

    setSavingPassword(true);
    try {
      await onChangePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      notify('Password updated successfully');
    } catch (err) {
      setPasswordError(err.message || 'Could not update password.');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleTogglePref = async (key) => {
    const nextPrefs = { ...prefs, [key]: !prefs[key] };
    setPrefs(nextPrefs);
    setSavingPrefs(true);
    try {
      await onSavePreferences(nextPrefs);
      notify('Notification preferences saved');
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleDeleteConfirm = async () => {
    setDeleting(true);
    try {
      await onDeleteAccount();
      setDeleteOpen(false);
      notify('Account deleted');
    } catch (err) {
      notify(err.message || 'Could not delete your account.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const accountStatus = user?.accountStatus || user?.readerCard?.status || 'Active';

  return (
    <div className={styles.stack}>
      {/* Profile Details Card */}
      <form onSubmit={handleProfileSubmit} className={styles.card}>
        <div className={styles.cardHeader}>
          <div className={styles.cardHeaderTop}>
            <h2 className={styles.heading}>
              <UserCheck size={18} aria-hidden="true" />
              <span>Profile Details</span>
            </h2>
            <StatusBadge status={accountStatus} />
          </div>
          <p className={styles.subheading}>
            Keep your reader contact details and avatar up to date.
          </p>
        </div>

        <div className={styles.avatarRow}>
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={`${name || 'Reader'} avatar`}
              className={styles.avatarImg}
            />
          ) : (
            <div
              className={`${styles.avatarCircle} ${styles[`tone_${avatarColor}`]}`}
              aria-hidden="true"
            >
              {initials}
            </div>
          )}

          <div className={styles.avatarControls}>
            <span className={styles.label}>Badge color</span>
            <div className={styles.toneRow} role="radiogroup" aria-label="Avatar badge color">
              {AVATAR_TONES.map((tone) => (
                <button
                  key={tone.id}
                  type="button"
                  role="radio"
                  aria-checked={avatarColor === tone.id}
                  onClick={() => setAvatarColor(tone.id)}
                  className={`${styles.toneChip} ${
                    avatarColor === tone.id ? styles.toneChipActive : ''
                  }`}
                >
                  <span
                    className={`${styles.toneDot} ${styles[`tone_${tone.id}`]}`}
                    aria-hidden="true"
                  />
                  <span>{tone.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {profileError && (
          <p className={styles.errorText} role="alert">
            {profileError}
          </p>
        )}

        <div className={styles.fieldGrid}>
          <label className={styles.field}>
            <span>Full name</span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </label>
          <label className={styles.field}>
            <span>Email address</span>
            <input
              type="email"
              value={email}
              readOnly
              aria-readonly="true"
              title="Email address cannot be changed"
              className={styles.readonlyField}
            />
          </label>
          <label className={styles.field}>
            <span>Phone number</span>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="(555) 000-0000"
            />
          </label>
          <label className={styles.field}>
            <span>Address</span>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Street, building, apartment"
            />
          </label>
          <label className={`${styles.field} ${styles.fieldFull}`}>
            <span>Avatar image URL (optional)</span>
            <input
              type="url"
              value={avatarUrl}
              onChange={(e) => setAvatarUrl(e.target.value)}
              placeholder="https://…"
            />
          </label>
        </div>

        <div className={styles.cardFooter}>
          <button
            type="submit"
            disabled={savingProfile}
            className={styles.primaryBtn}
          >
            <Save size={15} aria-hidden="true" />
            <span>{savingProfile ? 'Saving…' : 'Save Profile'}</span>
          </button>
        </div>
      </form>

      {/* Change Password & Notifications Grid */}
      <div className={styles.twoCol}>
        <form onSubmit={handlePasswordSubmit} className={styles.card}>
          <div className={styles.cardHeader}>
            <h2 className={styles.heading}>
              <Lock size={18} aria-hidden="true" />
              <span>Change Password</span>
            </h2>
            <p className={styles.subheading}>
              Use at least 8 characters to keep your reader account secure.
            </p>
          </div>

          {passwordError && (
            <p className={styles.errorText} role="alert">
              {passwordError}
            </p>
          )}

          <label className={styles.field}>
            <span>Current password</span>
            <input
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
          </label>
          <label className={styles.field}>
            <span>New password</span>
            <input
              type="password"
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </label>
          <label className={styles.field}>
            <span>Confirm new password</span>
            <input
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </label>

          <div className={styles.cardFooter}>
            <button
              type="submit"
              disabled={savingPassword}
              className={styles.secondaryBtn}
            >
              {savingPassword ? 'Updating…' : 'Update Password'}
            </button>
          </div>
        </form>

        <section className={styles.card} aria-label="Notification preferences">
          <div className={styles.cardHeader}>
            <h2 className={styles.heading}>
              <Bell size={18} aria-hidden="true" />
              <span>Notifications</span>
            </h2>
            <p className={styles.subheading}>
              Choose which gentle reminders arrive from AREA.
            </p>
          </div>

          <div className={styles.prefList}>
            {[
              {
                key: 'bookingReminders',
                title: 'Reading space reminders',
                desc: 'Quiet table confirmations and 24-hour nudges.',
              },
              {
                key: 'dueDateAlerts',
                title: 'Due date & hold alerts',
                desc: 'Know when borrowed books are due or holds are ready.',
              },
              {
                key: 'newArrivals',
                title: 'New shelf arrivals',
                desc: 'Monthly digest of curated editions & magazines.',
              },
              {
                key: 'hobbyEvents',
                title: 'Hobby Hub workshops',
                desc: 'Open studio nights for watercolor, stitch, and ink.',
              },
            ].map((item) => (
              <label key={item.key} className={styles.prefRow}>
                <div>
                  <p className={styles.prefTitle}>{item.title}</p>
                  <p className={styles.prefDesc}>{item.desc}</p>
                </div>
                <input
                  type="checkbox"
                  checked={Boolean(prefs[item.key])}
                  disabled={savingPrefs}
                  onChange={() => handleTogglePref(item.key)}
                  className={styles.toggleCheck}
                />
              </label>
            ))}
          </div>
        </section>
      </div>

      {/* Session & Danger Zone */}
      <section className={`${styles.card} ${styles.dangerCard}`} aria-label="Account session and deletion">
        <div className={styles.dangerRow}>
          <div>
            <h2 className={styles.heading}>
              <ShieldAlert size={18} aria-hidden="true" />
              <span>Session &amp; Account</span>
            </h2>
            <p className={styles.subheading}>
              Sign out on this device or permanently remove your AREA account.
            </p>
          </div>
          <div className={styles.dangerActions}>
            <button type="button" onClick={onSignOut} className={styles.secondaryBtn}>
              <LogOut size={15} aria-hidden="true" />
              <span>Sign Out</span>
            </button>
            <button
              type="button"
              onClick={() => setDeleteOpen(true)}
              className={styles.deleteBtn}
            >
              Delete Account
            </button>
          </div>
        </div>
      </section>

      <ConfirmDialog
        open={deleteOpen}
        title="Delete your AREA account?"
        message="This permanently removes your reader profile, active reservations, and saved books from this device. This action cannot be undone."
        confirmLabel="Yes, delete account"
        cancelLabel="Keep my account"
        danger
        busy={deleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteOpen(false)}
      />
    </div>
  );
}
