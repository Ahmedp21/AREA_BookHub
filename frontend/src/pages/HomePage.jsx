import {
  ArrowDown,
  ArrowRight,
  BookMarked,
  BookOpen,
  LampDesk,
  Leaf,
  Paintbrush,
  ShoppingBag,
  Sparkles,
  Tag,
} from 'lucide-react';
import libraryHeroImg from '../assets/library-hero.jpg';
import areaLogo from '../assets/AREA_logo_transparent.png';
import QuoteBook from '../components/home/QuoteBook';
import RecommendationsSection from '../components/home/RecommendationsSection';
import { useAuth } from '../context/AuthContext';
import { Link } from '../context/RouterContext';
import styles from './HomePage.module.css';

const SERVICES = [
  {
    title: 'Read Online',
    description: 'Open digital books instantly from your personal shelf.',
    to: '/books?tab=read',
    icon: BookOpen,
    tone: 'amber',
    cta: 'Open digital shelf',
  },
  {
    title: 'Buy Books',
    description: 'Browse new releases and curated editions from libraries and private sellers.',
    to: '/books?tab=buy',
    icon: ShoppingBag,
    tone: 'amber',
    cta: 'Browse editions',
  },
  {
    title: 'Borrow & Reserve',
    description: 'Reserve physical or digital copies for a set lending period.',
    to: '/books?tab=borrow',
    icon: BookMarked,
    tone: 'sage',
    cta: 'Reserve a copy',
  },
  {
    title: 'Book a Reading Space',
    description: 'Find and reserve a quiet reading place by the hour.',
    to: '/reading-spaces',
    icon: LampDesk,
    tone: 'amber',
    cta: 'Explore spaces',
  },
  {
    title: 'Reserve a Hobby Room',
    description: 'Choose a creative hobby room, date, time, and available equipment.',
    to: '/hobby-hub',
    icon: Paintbrush,
    tone: 'sage',
    cta: 'Visit Hobby Hub',
  },
  {
    title: 'Sell Your Books',
    description: 'List books for sale or weekly rent as a Private seller.',
    to: '/sell',
    icon: Tag,
    tone: 'amber',
    cta: 'List a book',
  },
];

export default function HomePage() {
  const { isAuthenticated, user } = useAuth();
  const firstName = user?.name?.trim().split(/\s+/)[0] || 'Reader';

  return (
    <div className={styles.page}>
      {/* Full-Width Shaded Hero starting at y = 0 with overlay header & Quote Card */}
      <section className={styles.hero} aria-label="AREA Hero">
        <img
          src={libraryHeroImg}
          alt="Warm wooden library interior with tall bookshelves, green armchairs, long reading table, and sunlit arched windows"
          width={1600}
          height={960}
          className={styles.heroImage}
        />
        <div className={styles.heroScrim} aria-hidden="true" />
        <div className={styles.heroScrimBottom} aria-hidden="true" />

        <div className={styles.heroContent}>
          <div className={styles.heroCopy}>
            <p className={styles.eyebrow}>
              <Leaf size={14} className={styles.eyebrowIcon} aria-hidden="true" />
              <span>A HOME FOR CURIOUS MINDS</span>
            </p>
            <h1 className={styles.heroTitle}>AREA</h1>
            <p className={styles.heroSubtitle}>
              Activities · Reading · Entertainment · Aspire
            </p>
            <p className={styles.heroDesc}>
              Between the pages and beyond the shelves. Your{' '}
              <span className={styles.heroDescAccent}>AREA</span> to discover
              yourself: a cozy space for books, ideas, and the things that make
              you, you.
            </p>
            {isAuthenticated && (
              <p className={styles.heroWelcome}>Welcome, {firstName}</p>
            )}
            <div className={styles.heroActions}>
              <a href="#what-would-you-like-to-do" className={styles.heroCta}>
                <span>Explore AREA</span>
                <ArrowDown size={16} aria-hidden="true" />
              </a>
            </div>
          </div>

          {isAuthenticated && (
            <div className={styles.quoteDock}>
              <QuoteBook
                key={user?.email?.trim().toLowerCase() || 'authenticated-user'}
                userEmail={user?.email}
              />
            </div>
          )}
        </div>
      </section>

      {/* Services Section */}
      <section id="what-would-you-like-to-do" className={styles.servicesSection}>
        <div className={styles.sectionHeader}>
          <h2 className={styles.sectionTitle}>
            <Sparkles size={20} className={styles.titleIcon} aria-hidden="true" />
            <span>What would you like to do?</span>
          </h2>
          <p className={styles.sectionSubtitle}>
            Whether you are here for activities, reading, entertainment, or quiet focus, choose where to begin.
          </p>
        </div>

        <div className={styles.servicesGrid}>
          {SERVICES.map((service) => {
            const Icon = service.icon;
            return (
              <Link key={service.title} to={service.to} className={styles.serviceCard}>
                <div>
                  <div
                    className={`${styles.serviceIconWrap} ${
                      service.tone === 'sage'
                        ? styles.serviceIconSage
                        : styles.serviceIconAmber
                    }`}
                  >
                    <Icon size={20} />
                  </div>
                  <h3 className={styles.serviceTitle}>{service.title}</h3>
                  <p className={styles.serviceDesc}>{service.description}</p>
                </div>

                <span className={styles.serviceCta}>
                  <span>{service.cta}</span>
                  <ArrowRight size={14} className={styles.serviceArrow} aria-hidden="true" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* About AREA Section */}
      <section className={styles.aboutSection}>
        <div className={styles.aboutInner}>
          <div className={styles.aboutIntro}>
            <h2 className={styles.aboutTitle}>About AREA</h2>
            <p className={styles.aboutDesc}>
              <strong>AREA</strong> stands for{' '}
              <strong>Activities · Reading · Entertainment · Aspire</strong>. It brings
              together local libraries, quiet study hubs, creative hobby rooms, and
              neighborhood book listings in one warm platform—so you can read deeply,
              join hands-on activities, enjoy unhurried entertainment, and aspire together.
            </p>
          </div>
          <img
            src={areaLogo}
            alt="AREA"
            className={styles.aboutLogo}
            width="991"
            height="288"
            loading="lazy"
          />
        </div>
      </section>

      {/* Recommendations Section */}
      <RecommendationsSection />
    </div>
  );
}
