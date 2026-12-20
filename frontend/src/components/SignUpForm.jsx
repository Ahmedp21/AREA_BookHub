import { useState } from 'react';
import { useArea } from '../context/AreaContext';
import { useAuth } from '../context/AuthContext';
import { useRouter } from '../context/RouterContext';
import { ROLES } from '../config/roles';
import styles from './AuthForms.module.css';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Registration ("Request a reader's card") form for Readers & Members.
 */
export default function SignUpForm({
  onSwitchToSignIn,
  onOpenAdminPortal,
  showAdminPortalLink = false,
}) {
  const { signUp } = useAuth();
  const { notify } = useArea();
  const { searchParams, navigate } = useRouter();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [statusMessage, setStatusMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const nextErrors = {};

    if (!fullName.trim()) {
      nextErrors.fullName = 'Please enter your full name.';
    }

    if (!email.trim()) {
      nextErrors.email = 'Please enter your email address.';
    } else if (!EMAIL_PATTERN.test(email.trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }

    if (!phone.trim()) {
      nextErrors.phone = 'Please enter a contact phone number.';
    }

    if (!street.trim()) {
      nextErrors.street = 'Street is required.';
    }

    if (!city.trim()) {
      nextErrors.city = 'City is required.';
    }

    if (!password) {
      nextErrors.password = 'Please create a password.';
    } else if (password.length < 8) {
      nextErrors.password = 'Password must be at least 8 characters.';
    }

    if (!confirmPassword) {
      nextErrors.confirmPassword = 'Please confirm your password.';
    } else if (confirmPassword !== password) {
      nextErrors.confirmPassword = 'Passwords do not match.';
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
      const account = await signUp({
        name: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        street: street.trim(),
        city: city.trim(),
        password,
        userType: ROLES.CLIENT,
      });
      setStreet('');
      setCity('');
      notify(`Welcome to AREA, ${account.name}!`);
      const rawRedirect = searchParams.get('redirect');
      const target =
        rawRedirect && rawRedirect.startsWith('/') && !rawRedirect.startsWith('//')
          ? rawRedirect
          : '/';
      navigate(target);
    } catch (err) {
      setStatusMessage(
        err.message || 'Could not create reader card. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form noValidate onSubmit={handleSubmit} aria-label="Sign up">
      <h2 className={styles.formHeading}>Create your account</h2>

      <label className={styles.fieldGroup}>
        <span className={styles.label}>Full name</span>
        <input
          type="text"
          name="fullName"
          autoComplete="name"
          placeholder="Your name"
          value={fullName}
          onChange={(e) => {
            setFullName(e.target.value);
            if (errors.fullName) setErrors((prev) => ({ ...prev, fullName: '' }));
            setStatusMessage('');
          }}
          className={`${styles.input} ${errors.fullName ? styles.inputError : ''}`}
          aria-invalid={Boolean(errors.fullName)}
          required
        />
        {errors.fullName && (
          <p className={styles.fieldErrorText}>{errors.fullName}</p>
        )}
      </label>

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
        <span className={styles.label}>Phone</span>
        <input
          type="tel"
          name="phone"
          autoComplete="tel"
          placeholder="(555) 123-4567"
          value={phone}
          onChange={(e) => {
            setPhone(e.target.value);
            if (errors.phone) setErrors((prev) => ({ ...prev, phone: '' }));
            setStatusMessage('');
          }}
          className={`${styles.input} ${errors.phone ? styles.inputError : ''}`}
          aria-invalid={Boolean(errors.phone)}
          required
        />
        {errors.phone && <p className={styles.fieldErrorText}>{errors.phone}</p>}
      </label>

      <div className={styles.addressRow}>
        <label className={styles.fieldGroup}>
          <span className={styles.label}>Street *</span>
          <input
            type="text"
            name="street"
            autoComplete="street-address"
            placeholder="123 Main St"
            value={street}
            onChange={(e) => {
              setStreet(e.target.value);
              if (errors.street) setErrors((prev) => ({ ...prev, street: '' }));
              setStatusMessage('');
            }}
            className={`${styles.input} ${errors.street ? styles.inputError : ''}`}
            aria-invalid={Boolean(errors.street)}
            aria-required="true"
            required
          />
          {errors.street && <p className={styles.fieldErrorText}>{errors.street}</p>}
        </label>

        <label className={styles.fieldGroup}>
          <span className={styles.label}>City *</span>
          <input
            type="text"
            name="city"
            autoComplete="address-level2"
            placeholder="Cairo"
            value={city}
            onChange={(e) => {
              setCity(e.target.value);
              if (errors.city) setErrors((prev) => ({ ...prev, city: '' }));
              setStatusMessage('');
            }}
            className={`${styles.input} ${errors.city ? styles.inputError : ''}`}
            aria-invalid={Boolean(errors.city)}
            aria-required="true"
            required
          />
          {errors.city && <p className={styles.fieldErrorText}>{errors.city}</p>}
        </label>
      </div>

      <label className={styles.fieldGroup}>
        <span className={styles.label}>Password</span>
        <input
          type="password"
          name="password"
          autoComplete="new-password"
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

      <label className={styles.fieldGroup}>
        <span className={styles.label}>Confirm password</span>
        <input
          type="password"
          name="confirmPassword"
          autoComplete="new-password"
          placeholder="••••••••"
          value={confirmPassword}
          onChange={(e) => {
            setConfirmPassword(e.target.value);
            if (errors.confirmPassword) {
              setErrors((prev) => ({ ...prev, confirmPassword: '' }));
            }
            setStatusMessage('');
          }}
          className={`${styles.input} ${
            errors.confirmPassword ? styles.inputError : ''
          }`}
          aria-invalid={Boolean(errors.confirmPassword)}
          required
        />
        {errors.confirmPassword && (
          <p className={styles.fieldErrorText}>{errors.confirmPassword}</p>
        )}
      </label>

      {showAdminPortalLink && onOpenAdminPortal && (
        <p className={styles.switchRow} style={{ marginTop: '-0.2rem', marginBottom: '0.55rem' }}>
          <span>Managing a Library or Hobby Hub?</span>
          <button
            type="button"
            className={styles.secondaryActionBtn}
            onClick={onOpenAdminPortal}
          >
            Open Admin Portal
          </button>
        </p>
      )}

      {statusMessage && (
        <p role="status" className={styles.statusNotice}>
          {statusMessage}
        </p>
      )}

      <button type="submit" disabled={submitting} className={styles.primaryBtn}>
        {submitting ? 'Creating account…' : 'Create account'}
      </button>

      <p className={styles.switchRow}>
        <span>Already have an account?</span>
        <button
          type="button"
          className={styles.secondaryActionBtn}
          onClick={onSwitchToSignIn}
        >
          Sign in
        </button>
      </p>
    </form>
  );
}
