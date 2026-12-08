import { useRef } from 'react';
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
import AboutSnapshot from '../components/home/AboutSnapshot';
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
    description: 'Browse new releases and curated second-hand editions.',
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
    title: 'Reserve a Hobby Space',
    description: 'Choose a creative space, date, time, and available tools.',
    to: '/hobby-hub',
    icon: Paintbrush,
    tone: 'sage',
    cta: 'Visit Hobby Hub',
  },
  {
    title: 'Sell Your Books',
    description: 'List books for sale with your price, description, and condition.',
    to: '/sell',
    icon: Tag,
    tone: 'amber',
    cta: 'List a book',
  },
];

export default function HomePage() {
  const { isAuthenticated, user } = useAuth();
  const heroRef = useRef(null);
  const firstName = user?.name?.trim().split(/\s+/)[0] || 'Reader';

  return (
    <div className={styles.page}>
      {/* Hero Section */}
      <section className={styles.hero} ref={heroRef}>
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
            {isAuthenticated ? (
              <>
                <p className={styles.eyebrow}>
                  <Leaf size={14} className={styles.eyebrowIcon} />
                  <span>WELCOME TO</span>
                </p>
                <h1 className={styles.heroTitle}>AREA</h1>
                <p className={styles.heroSubtitle}>Welcome, {firstName}</p>
              </>
            ) : (
              <>
                <p className={styles.eyebrow}>
                  <Leaf size={14} className={styles.eyebrowIcon} />
                  <span>A HOME FOR CURIOUS MINDS</span>
                </p>
                <h1 className={`${styles.heroTitle} ${styles.heroTitleWelcome}`}>
                  Welcome to AREA
                </h1>
                <p className={styles.heroSubtitle}>Read · Learn · Grow</p>
              </>
            )}

            <p className={styles.heroDesc}>
              Between the pages and beyond the shelves. A cozy space for books,
              ideas, and the things that make you, you.
            </p>
            <div className={styles.heroActions}>
              <a href="#what-would-you-like-to-do" className={styles.heroCta}>
                <span>Explore AREA</span>
                <ArrowDown size={16} />
              </a>
            </div>
          </div>
        </div>

        <QuoteBook heroRef={heroRef} />
      </section>

      {/* Services Section */}
      <section id="what-would-you-like-to-do" className={styles.servicesSection}>
        <div className={styles.sectionHeader}>
          <h2 className={styles.sectionTitle}>
            <Sparkles size={20} className={styles.titleIcon} />
            <span>What would you like to do?</span>
          </h2>
          <p className={styles.sectionSubtitle}>
            Whether you are here to read, borrow, study, or create, choose where to begin.
          </p>
        </div>

        <div className={styles.servicesGrid}>
          {SERVICES.map((service) => {
            const Icon = service.icon;
            return (
              <Link key={service.title} to={service.to} className={styles.serviceCard}>
                <div>
                  <div
                    className={`${styles.serviceIconWrap} ${service.tone === 'sage'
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
                  <ArrowRight size={14} className={styles.serviceArrow} />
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
              AREA connects readers, local libraries, hobby enthusiasts, venue
              providers, and independent book sellers in one warm neighborhood
              platform. Whether you want to curl up with a digital title, reserve
              a quiet study table, or spend an afternoon crafting with
              ready-to-use tools, everything is organized in one place.
            </p>
          </div>

          <AboutSnapshot />
        </div>
      </section>

      {/* Recommendations Section */}
      <RecommendationsSection />
    </div>
  );
}
