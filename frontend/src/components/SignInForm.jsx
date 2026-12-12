import { useState } from 'react';
import { useArea } from '../context/AreaContext';
import { useAuth } from '../context/AuthContext';
import { useRouter } from '../context/RouterContext';
import {
  canRoleAccessPath,
  getDashboardPathForRole,
} from '../config/roles';
import styles from './AuthForms.module.css';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Sign-in form containing strictly Email, Password, Remember me, Forgot?,
 * Enter the library, and Request a reader's card (no User type selector).
 */
export default function SignInForm({ onSwitchToSignUp }) {
  const { signIn } = useAuth();
  const { notify } = useArea();
  const { searchParams, navigate } = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [errors, setErrors] = useState({});
  const [statusMessage, setStatusMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showForgotNote, setShowForgotNote] = useState(false);

  const validate = () => {
    const nextErrors = {};
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      nextErrors.email = 'Please enter your email address.';
    } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
      nextErrors.email = 'Please enter a valid email address.';
    }

    if (!password) {
      nextErrors.password = 'Please enter your password.';
    } else if (password.length < 6) {
      nextErrors.password = 'Password must be at least 6 characters.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatusMessage('');

    if (!validate()) return;

    setSubmitting(true);
    try {
      const account = await signIn({ email: email.trim(), password });
      notify(`Welcome back, ${account.name}`);
      const defaultTarget = getDashboardPathForRole(account);
      const rawRedirect = searchParams.get('redirect');
      const safeRedirect =
        rawRedirect && rawRedirect.startsWith('/') && !rawRedirect.startsWith('//')
          ? rawRedirect
          : '';
      const target =
        safeRedirect && canRoleAccessPath(account, safeRedirect)
          ? safeRedirect
          : defaultTarget;
      navigate(target);
    } catch (err) {
      setStatusMessage(err.message || 'Sign-in failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form noValidate onSubmit={handleSubmit} aria-label="Sign in">
      <h2 className={styles.formHeading}>Sign in</h2>

      <label className={styles.fieldGroup}>
        <span className={styles.label}>Email</span>
        <input
          type="email"
          name="email"
          autoComplete="email"
          placeholder="reader@library.com"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (errors.email) setErrors((prev) => ({ ...prev, email: '' }));
            setStatusMessage('');
          }}
          className={`${styles.input} ${errors.email ? styles.inputError : ''}`}
          aria-invalid={Boolean(errors.email)}
          required
        />
        {errors.email && <p className={styles.fieldErrorText}>{errors.email}</p>}
      </label>

      <label className={styles.fieldGroup}>
        <span className={styles.label}>Password</span>
        <input
          type="password"
          name="password"
          autoComplete="current-password"
          placeholder="••••••••"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            if (errors.password) setErrors((prev) => ({ ...prev, password: '' }));
            setStatusMessage('');
          }}
          className={`${styles.input} ${errors.password ? styles.inputError : ''}`}
          aria-invalid={Boolean(errors.password)}
          required
        />
        {errors.password && (
          <p className={styles.fieldErrorText}>{errors.password}</p>
        )}
      </label>

      <div className={styles.metaRow}>
        <label className={styles.checkboxLabel}>
          <input
            type="checkbox"
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
            className={styles.checkbox}
          />
          <span>Remember me</span>
        </label>

        <a
          href="#forgot-password"
          className={styles.forgotLink}
          onClick={(e) => {
            e.preventDefault();
            setShowForgotNote((prev) => !prev);
          }}
        >
          Forgot?
        </a>
      </div>

      {showForgotNote && (
        <div role="region" aria-label="Password assistance" className={styles.forgotBox}>
          <div className={styles.forgotBoxHeader}>
            <span>Reader Key Assistance</span>
            <button
              type="button"
              className={styles.forgotCloseBtn}
              onClick={() => setShowForgotNote(false)}
            >
              Close
            </button>
          </div>
          <p>
            Password reset is not connected to a backend service yet. Please
            contact your AREA library desk or verify your email{' '}
            {email.trim() ? `(${email.trim()}) ` : ''}once server authentication
            is enabled.
          </p>
        </div>
      )}

      {statusMessage && (
        <p role="status" className={styles.statusNotice}>
          {statusMessage}
        </p>
      )}

      <button type="submit" disabled={submitting} className={styles.primaryBtn}>
        {submitting ? 'Entering the library…' : 'Enter the library'}
      </button>

      <p className={styles.switchRow}>
        <span>New here?</span>
        <button
          type="button"
          className={styles.secondaryActionBtn}
          onClick={onSwitchToSignUp}
        >
          Request a reader&apos;s card
        </button>
      </p>
    </form>
  );
}
