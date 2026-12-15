import { useState } from 'react';
import {
  ArrowRight,
  Building2,
  Eye,
  EyeOff,
  KeyRound,
  Sparkles,
  Users,
} from 'lucide-react';
import { useArea } from '../../context/AreaContext';
import { useAuth } from '../../context/AuthContext';
import { Link } from '../../context/RouterContext';
import { ROLES } from '../../config/roles';
import { DEMO_CREDENTIALS } from '../../services/accountService';
import AdminPortalAuthSection from '../AdminPortalAuthSection';
import styles from './AuthForm.module.css';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const USER_TYPES = [
  { value: ROLES.CLIENT, label: 'Client (Neighborhood Reader)' },
];

/**
 * Reusable accessible Sign-In / Sign-Up form for the Account section.
 */
export default function AuthForm({
  mode = 'signin',
  redirectNotice = '',
  onSwitchMode,
  onSuccess,
}) {
  const { signIn, signUp } = useAuth();
  const { notify } = useArea();
  const isSignUp = mode === 'signup';
  const [portal, setPortal] = useState('reader');
  const isAdminPortal = isSignUp && portal === 'admins';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [userType, setUserType] = useState(ROLES.CLIENT);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const next = {};
    if (isSignUp && !name.trim()) {
      next.name = 'Please enter your full name.';
    }
    if (!email.trim()) {
      next.email = 'Please enter your email address.';
    } else if (!EMAIL_PATTERN.test(email.trim())) {
      next.email = 'Please enter a valid email address.';
    }
    if (!password) {
      next.password = 'Please enter your password.';
    } else if (password.length < (isSignUp ? 8 : 6)) {
      next.password = isSignUp
        ? 'Password must be at least 8 characters.'
        : 'Password must be at least 6 characters.';
    }
    if (isSignUp) {
      if (!confirmPassword) {
        next.confirmPassword = 'Please confirm your password.';
      } else if (confirmPassword !== password) {
        next.confirmPassword = 'Passwords do not match.';
      }
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      const account = isSignUp
        ? await signUp({ name, email, password, userType })
        : await signIn({ email, password });
      notify(
        isSignUp
          ? `Welcome to AREA, ${account.name}!`
          : `Welcome back, ${account.name}`
      );
      onSuccess?.(account);
    } catch (err) {
      setFormError(err.message || 'Authentication failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoSignIn = async () => {
    setFormError('');
    setErrors({});
    setSubmitting(true);
    try {
      const account = await signIn(DEMO_CREDENTIALS);
      notify(`Signed in as ${account.name}`);
      onSuccess?.(account);
    } catch (err) {
      setFormError(err.message || 'Could not sign in to demo account.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <p className={styles.kicker}>
          {isAdminPortal ? 'AREA · Library & Hub Admins' : 'AREA · Reader Portal'}
        </p>
        <h1 className={styles.title}>
          {isAdminPortal
            ? 'Administrator Application'
            : isSignUp
              ? "Request a Reader's Card"
              : 'Sign In to Your Account'}
        </h1>
        <p className={styles.subtitle}>
          {isAdminPortal
            ? 'Sign in to an approved venue console or submit your Library / Hub details for System Admin verification.'
            : redirectNotice ||
              (isSignUp
                ? 'Create your neighborhood library pass for reading tables, books, and hobby studios.'
                : 'Access your digital reader card, quiet table reservations, and book lendings.')}
        </p>
      </div>

      {isSignUp && (
        <div
          className={styles.portalSwitch}
          role="tablist"
          aria-label="Choose reader or administrator registration"
        >
          <button
            type="button"
            role="tab"
            aria-selected={!isAdminPortal}
            onClick={() => setPortal('reader')}
            className={`${styles.portalTab} ${!isAdminPortal ? styles.portalTabActive : ''}`}
          >
            <Users size={15} aria-hidden="true" />
            <span>Readers &amp; Members</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={isAdminPortal}
            onClick={() => setPortal('admins')}
            className={`${styles.portalTab} ${isAdminPortal ? styles.portalTabActive : ''}`}
          >
            <Building2 size={15} aria-hidden="true" />
            <span>Administrators</span>
          </button>
        </div>
      )}

      {isAdminPortal ? (
        <AdminPortalAuthSection
          variant="card"
          initialAction={mode}
          onSuccess={onSuccess}
        />
      ) : (
        <>
          {!isSignUp && (
        <div className={styles.demoBox}>
          <div className={styles.demoCopy}>
            <p className={styles.demoTitle}>
              <Sparkles size={15} aria-hidden="true" />
              <span>Preview with a populated reader account</span>
            </p>
            <p className={styles.demoHint}>
              Demo: <code>{DEMO_CREDENTIALS.email}</code> /{' '}
              <code>{DEMO_CREDENTIALS.password}</code>
            </p>
          </div>
          <button
            type="button"
            onClick={handleDemoSignIn}
            disabled={submitting}
            className={styles.demoBtn}
          >
            Use Demo Account
          </button>
        </div>
      )}

      {formError && (
        <div className={styles.errorAlert} role="alert">
          {formError}
        </div>
      )}

      <form noValidate onSubmit={handleSubmit} className={styles.form}>
        {isSignUp && (
          <label className={styles.field}>
            <span>Full name</span>
            <input
              type="text"
              name="name"
              autoComplete="name"
              placeholder="Clara Vance"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (errors.name) setErrors((p) => ({ ...p, name: '' }));
              }}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? 'auth-name-err' : undefined}
              required
            />
            {errors.name && (
              <span id="auth-name-err" className={styles.fieldError} role="alert">
                {errors.name}
              </span>
            )}
          </label>
        )}

        <label className={styles.field}>
          <span>Email address</span>
          <input
            type="email"
            name="email"
            autoComplete="email"
            placeholder="reader@area.library"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (errors.email) setErrors((p) => ({ ...p, email: '' }));
            }}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? 'auth-email-err' : undefined}
            required
          />
          {errors.email && (
            <span id="auth-email-err" className={styles.fieldError} role="alert">
              {errors.email}
            </span>
          )}
        </label>

        <label className={styles.field}>
          <span>Password</span>
          <div className={styles.passwordWrap}>
            <input
              type={showPassword ? 'text' : 'password'}
              name="password"
              autoComplete={isSignUp ? 'new-password' : 'current-password'}
              placeholder="••••••••"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (errors.password) setErrors((p) => ({ ...p, password: '' }));
              }}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? 'auth-pass-err' : undefined}
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className={styles.eyeBtn}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          {errors.password && (
            <span id="auth-pass-err" className={styles.fieldError} role="alert">
              {errors.password}
            </span>
          )}
        </label>

        {isSignUp && (
          <>
            <label className={styles.field}>
              <span>Confirm password</span>
              <input
                type={showPassword ? 'text' : 'password'}
                name="confirmPassword"
                autoComplete="new-password"
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (errors.confirmPassword) {
                    setErrors((p) => ({ ...p, confirmPassword: '' }));
                  }
                }}
                aria-invalid={Boolean(errors.confirmPassword)}
                aria-describedby={
                  errors.confirmPassword ? 'auth-confirm-err' : undefined
                }
                required
              />
              {errors.confirmPassword && (
                <span
                  id="auth-confirm-err"
                  className={styles.fieldError}
                  role="alert"
                >
                  {errors.confirmPassword}
                </span>
              )}
            </label>

            <label className={styles.field}>
              <span>Membership role</span>
              <select
                name="userType"
                value={userType}
                onChange={(e) => setUserType(e.target.value)}
              >
                {USER_TYPES.map((role) => (
                  <option key={role.value} value={role.value}>
                    {role.label}
                  </option>
                ))}
              </select>
            </label>
          </>
        )}

        <button type="submit" disabled={submitting} className={styles.submitBtn}>
          <KeyRound size={16} aria-hidden="true" />
          <span>
            {submitting
              ? isSignUp
                ? 'Creating card…'
                : 'Signing in…'
              : isSignUp
                ? "Create Reader's Card"
                : 'Sign In'}
          </span>
          <ArrowRight size={16} aria-hidden="true" />
        </button>
      </form>

      <div className={styles.footer}>
        <p className={styles.switchText}>
          {isSignUp ? 'Already have a reader card?' : 'New to AREA?'}{' '}
          <button
            type="button"
            onClick={() => onSwitchMode?.(isSignUp ? 'signin' : 'signup')}
            className={styles.switchBtn}
          >
            {isSignUp ? 'Sign in here' : 'Create an account'}
          </button>
        </p>
        <Link
          to={`/auth?mode=${isSignUp ? 'signup' : 'signin'}`}
          className={styles.lampLink}
        >
          Or enter via The Reading Room lamp scene
        </Link>
      </div>
        </>
      )}
    </div>
  );
}
