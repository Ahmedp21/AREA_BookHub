import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { useArea } from '../context/AreaContext';
import { useAuth } from '../context/AuthContext';
import { useRouter } from '../context/RouterContext';
import { PUBLIC_SIGNUP_USER_TYPES } from '../config/roles';
import styles from './AuthForms.module.css';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const USER_TYPES = [
  { value: 'client', label: 'Client (Reader)' },
  { value: 'provider', label: 'Book Provider' },
];

/**
 * Registration ("Request a reader's card") form featuring the required
 * AREA User Type selector dropdown.
 */
export default function SignUpForm({ onSwitchToSignIn, onOpenAdminPortal }) {
  const { signUp } = useAuth();
  const { notify } = useArea();
  const { searchParams, navigate } = useRouter();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [userType, setUserType] = useState('client');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [errors, setErrors] = useState({});
  const [statusMessage, setStatusMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const selectedOption = USER_TYPES.find((item) => item.value === userType);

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

    if (!userType) {
      nextErrors.userType = 'Please choose a user type.';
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
        password,
        userType,
      });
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
      <h2 className={styles.formHeading}>Request a reader&apos;s card</h2>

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

      <div className={styles.fieldGroup} ref={dropdownRef}>
        <label id="signup-user-type-label" className={styles.label}>
          User type
        </label>
        <div className={styles.selectContainer}>
          <button
            type="button"
            role="combobox"
            aria-labelledby="signup-user-type-label"
            aria-expanded={dropdownOpen}
            aria-haspopup="listbox"
            className={`${styles.selectTrigger} ${
              dropdownOpen ? styles.selectTriggerOpen : ''
            }`}
            onClick={() => setDropdownOpen((open) => !open)}
          >
            <span className={!selectedOption ? styles.selectPlaceholder : ''}>
              {selectedOption ? selectedOption.label : 'Select user type'}
            </span>
            <ChevronDown
              size={16}
              className={`${styles.selectChevron} ${
                dropdownOpen ? styles.selectChevronOpen : ''
              }`}
              aria-hidden="true"
            />
          </button>

          {dropdownOpen && (
            <ul
              role="listbox"
              aria-labelledby="signup-user-type-label"
              className={styles.selectMenu}
            >
              {USER_TYPES.map((option) => {
                const isSelected = option.value === userType;
                return (
                  <li
                    key={option.value}
                    role="option"
                    tabIndex={0}
                    aria-selected={isSelected}
                    className={`${styles.selectOption} ${
                      isSelected ? styles.selectOptionSelected : ''
                    }`}
                    onClick={() => {
                      setUserType(option.value);
                      setDropdownOpen(false);
                      setStatusMessage('');
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setUserType(option.value);
                        setDropdownOpen(false);
                        setStatusMessage('');
                      }
                    }}
                  >
                    <span>{option.label}</span>
                    {isSelected && (
                      <Check size={15} className={styles.selectCheck} aria-hidden="true" />
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          {/* Hidden native select for semantic form representation */}
          <select
            name="userType"
            value={userType}
            onChange={(e) => setUserType(e.target.value)}
            aria-hidden="true"
            tabIndex={-1}
            style={{
              position: 'absolute',
              width: 1,
              height: 1,
              overflow: 'hidden',
              clip: 'rect(0, 0, 0, 0)',
              border: 0,
            }}
          >
            {USER_TYPES.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        {errors.userType && (
          <p className={styles.fieldErrorText}>{errors.userType}</p>
        )}
      </div>

      {onOpenAdminPortal && (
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
        {submitting ? "Creating reader's card…" : "Request reader's card"}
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
