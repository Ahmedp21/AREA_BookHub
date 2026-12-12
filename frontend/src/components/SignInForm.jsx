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

  const [view, setView] = useState('signin'); // 'signin' | 'forgot'
  const [resetEmail, setResetEmail] = useState('');
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [resetConfirmPassword, setResetConfirmPassword] = useState('');
  const [resetErrors, setResetErrors] = useState({});
  const [resetting, setResetting] = useState(false);
  const [resetSuccess, setResetSuccess] = useState(false);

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

  const validateReset = () => {
    const nextErrors = {};
    const trimmedEmail = resetEmail.trim();

    if (!trimmedEmail) {
      nextErrors.email = 'Please enter your email address.';
    } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
      nextErrors.email = 'Please enter a valid email address.';
    }

    if (!resetNewPassword) {
      nextErrors.newPassword = 'Please create a new password.';
    } else if (resetNewPassword.length < 8) {
      nextErrors.newPassword = 'Password must be at least 8 characters.';
    }

    if (!resetConfirmPassword) {
      nextErrors.confirmPassword = 'Please confirm your new password.';
    } else if (resetConfirmPassword !== resetNewPassword) {
      nextErrors.confirmPassword = 'Passwords do not match.';
    }

    setResetErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleResetSubmit = async (e) => {
    e.preventDefault();
    if (!validateReset()) return;

    setResetting(true);
    try {
      // TODO: Replace this simulated delay with the real backend reset-password API call.
      // The backend must verify email ownership (e.g. via signed token/OTP) before changing the password.
      await new Promise((resolve) => setTimeout(resolve, 600));
      setResetEmail('');
      setResetNewPassword('');
      setResetConfirmPassword('');
      setResetErrors({});
      setResetSuccess(true);
    } finally {
      setResetting(false);
    }
  };

  const handleBackToSignIn = () => {
    setResetEmail('');
    setResetNewPassword('');
    setResetConfirmPassword('');
    setResetErrors({});
    setResetSuccess(false);
    setResetting(false);
    setView('signin');
  };

  if (view === 'forgot') {
    return (
      <div aria-label="Reset password">
        <h2 className={styles.formHeading}>Reset your password</h2>
        <p className={styles.resetSubtitle}>
          Enter your email and choose a new password.
        </p>

        {resetSuccess ? (
          <p role="status" className={styles.successNotice}>
            Your password has been reset. You can now sign in.
          </p>
        ) : (
          <form noValidate onSubmit={handleResetSubmit}>
            <label className={styles.fieldGroup}>
              <span className={styles.label}>Email</span>
              <input
                type="email"
                name="resetEmail"
                autoComplete="email"
                placeholder="reader@library.com"
                value={resetEmail}
                onChange={(e) => {
                  setResetEmail(e.target.value);
                  if (resetErrors.email) setResetErrors((prev) => ({ ...prev, email: '' }));
                }}
                className={`${styles.input} ${resetErrors.email ? styles.inputError : ''}`}
                aria-invalid={Boolean(resetErrors.email)}
                required
              />
              {resetErrors.email && (
                <p className={styles.fieldErrorText}>{resetErrors.email}</p>
              )}
            </label>

            <label className={styles.fieldGroup}>
              <span className={styles.label}>New password</span>
              <input
                type="password"
                name="resetNewPassword"
                autoComplete="new-password"
                placeholder="••••••••"
                value={resetNewPassword}
                onChange={(e) => {
                  setResetNewPassword(e.target.value);
                  if (resetErrors.newPassword) {
                    setResetErrors((prev) => ({ ...prev, newPassword: '' }));
                  }
                }}
                className={`${styles.input} ${resetErrors.newPassword ? styles.inputError : ''}`}
                aria-invalid={Boolean(resetErrors.newPassword)}
                required
              />
              {resetErrors.newPassword && (
                <p className={styles.fieldErrorText}>{resetErrors.newPassword}</p>
              )}
            </label>

            <label className={styles.fieldGroup}>
              <span className={styles.label}>Confirm new password</span>
              <input
                type="password"
                name="resetConfirmPassword"
                autoComplete="new-password"
                placeholder="••••••••"
                value={resetConfirmPassword}
                onChange={(e) => {
                  setResetConfirmPassword(e.target.value);
                  if (resetErrors.confirmPassword) {
                    setResetErrors((prev) => ({ ...prev, confirmPassword: '' }));
                  }
                }}
                className={`${styles.input} ${resetErrors.confirmPassword ? styles.inputError : ''}`}
                aria-invalid={Boolean(resetErrors.confirmPassword)}
                required
              />
              {resetErrors.confirmPassword && (
                <p className={styles.fieldErrorText}>{resetErrors.confirmPassword}</p>
              )}
            </label>

            <button type="submit" disabled={resetting} className={styles.primaryBtn}>
              {resetting ? 'Resetting password…' : 'Reset password'}
            </button>
          </form>
        )}

        <p className={styles.switchRow}>
          <button
            type="button"
            className={styles.secondaryActionBtn}
            onClick={handleBackToSignIn}
          >
            Back to sign in
          </button>
        </p>
      </div>
    );
  }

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
            setResetEmail('');
            setResetNewPassword('');
            setResetConfirmPassword('');
            setResetErrors({});
            setResetSuccess(false);
            setView('forgot');
          }}
        >
          Forgot password?
        </a>
      </div>

      {statusMessage && (
        <p role="status" className={styles.statusNotice}>
          {statusMessage}
        </p>
      )}

      <button type="submit" disabled={submitting} className={styles.primaryBtn}>
        {submitting ? 'Signing in…' : 'Sign in'}
      </button>

      <p className={styles.switchRow}>
        <span>New here?</span>
        <button
          type="button"
          className={styles.secondaryActionBtn}
          onClick={onSwitchToSignUp}
        >
          Create an account
        </button>
      </p>
    </form>
  );
}
