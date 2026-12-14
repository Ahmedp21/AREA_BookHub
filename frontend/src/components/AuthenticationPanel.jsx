import { useState } from 'react';
import { Building2, Users } from 'lucide-react';
import AdminPortalAuthSection from './AdminPortalAuthSection';
import SignInForm from './SignInForm';
import SignUpForm from './SignUpForm';
import styles from './AuthenticationPanel.module.css';

/**
 * Floating AREA vellum authentication card positioned so the antique lamp
 * and interactive pull cord remain unobstructed on desktop and mobile.
 */
export default function AuthenticationPanel({ lit, mode, onSwitchMode }) {
  const [portal, setPortal] = useState('reader');
  const isSignUp = mode === 'signup';
  const isAdminPortal = isSignUp && portal === 'admins';

  const subtitle = isAdminPortal
    ? lit
      ? 'Library & Hobby Hub Administrator Desk.'
      : 'Pull the lamp cord to enter the Admin Desk.'
    : isSignUp
      ? lit
        ? 'Your next chapter begins here.'
        : 'Request your card while the room rests.'
      : lit
        ? 'The lamp is lit. Welcome back.'
        : 'The lamp is unlit. Pull the cord for light.';

  return (
    <div className={styles.panelWrapper}>
      <section
        aria-label={
          isAdminPortal
            ? 'Library and Hub Administrators'
            : isSignUp
              ? 'Reader registration'
              : 'Reader sign in'
        }
        aria-hidden={!lit}
        inert={!lit}
        className={`${styles.card} ${isSignUp ? styles.cardWide : ''} ${lit ? styles.cardLit : styles.cardHidden
          }`}
      >
        <fieldset disabled={!lit} className={styles.cardFieldset}>
          <header>
            <div className={styles.eyebrowRow}>
              <p className={styles.eyebrow}>AREA · Books &amp; Hobbies</p>
              <span
                className={`${styles.lampBadge} ${lit ? styles.lampBadgeLit : ''}`}
                aria-live="polite"
              >
                <span className={`${styles.lampDot} ${lit ? styles.lampDotLit : ''}`} />
                {lit ? 'Lamp On' : 'Lamp Off'}
              </span>
            </div>

            <h1 className={styles.title}>The Reading Room</h1>
            <p className={styles.subtitle}>{subtitle}</p>
          </header>

          {isSignUp && (
            <div
              className={styles.portalSwitch}
              role="tablist"
              aria-label="Account portal type"
            >
              <button
                type="button"
                role="tab"
                aria-selected={!isAdminPortal}
                onClick={() => setPortal('reader')}
                className={`${styles.portalTab} ${!isAdminPortal ? styles.portalTabActive : ''
                  }`}
              >
                <Users size={14} aria-hidden="true" />
                <span>Readers &amp; Members</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={isAdminPortal}
                onClick={() => setPortal('admins')}
                className={`${styles.portalTab} ${isAdminPortal ? styles.portalTabActive : ''
                  }`}
              >
                <Building2 size={14} aria-hidden="true" />
                <span>Library &amp; Hub Admins</span>
              </button>
            </div>
          )}

          <div className={styles.ornament} aria-hidden="true" />

          <div key={`${isSignUp ? portal : 'signin'}-${mode}`} className={styles.formStage}>
            {!isSignUp ? (
              <SignInForm onSwitchToSignUp={() => onSwitchMode('signup')} />
            ) : isAdminPortal ? (
              <AdminPortalAuthSection
                variant="vellum"
                onSwitchToSignIn={() => onSwitchMode('signin')}
              />
            ) : (
              <SignUpForm
                onSwitchToSignIn={() => onSwitchMode('signin')}
                onOpenAdminPortal={() => setPortal('admins')}
                showAdminPortalLink={isAdminPortal}
              />
            )}
          </div>
        </fieldset>
      </section>
    </div>
  );
}
