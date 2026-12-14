import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Building2,
  Check,
  Clock,
  LayoutGrid,
  MapPin,
  Phone,
  Sparkles,
  Wrench,
} from 'lucide-react';
import CategoryChips from '../../components/hobby/CategoryChips';
import {
  HobbyErrorState,
  HobbySkeletonGrid,
} from '../../components/hobby/HobbySkeleton';
import HobbyBookingDrawer from '../../components/hobby/HobbyBookingDrawer';
import { useHobby } from '../../context/HobbyContext';
import { useRouter } from '../../context/RouterContext';
import { AVAILABLE_EQUIPMENT } from '../../data/hobbyData';
import HobbyHubLayout from './HobbyHubLayout';
import styles from './HobbyOverviewPage.module.css';

/**
 * /hobby-hub — ERD-backed Hobby Hub overview showcasing Hobby_Hubs, Hobby_Categories,
 * Listed_Bookings, Rooms, Available_Equipment, and related Books.
 */
export default function HobbyOverviewPage() {
  const {
    categories,
    hubs,
    rooms,
    listedBookings,
    loading,
    error,
    refreshHobbyHub,
  } = useHobby();
  const { navigate, searchParams } = useRouter();

  const [selectedCategory, setSelectedCategory] = useState(
    () => searchParams.get('category') || 'All'
  );
  const [selectedHubId, setSelectedHubId] = useState(() => {
    const listingId = searchParams.get('listing');
    const listing = listedBookings.find((item) => item.Listing_ID === listingId);
    return listing?.Hub_ID || searchParams.get('hub') || null;
  });
  const [bookingTarget, setBookingTarget] = useState(() => {
    const listingId = searchParams.get('listing');
    return listedBookings.find((item) => item.Listing_ID === listingId) || null;
  });
  const roomsSectionRef = useRef(null);

  useEffect(() => {
    if (searchParams.has('listing')) {
      navigate('/hobby-hub', { replace: true, scrollToTop: false });
    }
  }, [navigate, searchParams]);

  const filteredHubs = useMemo(() => {
    if (selectedCategory === 'All') return hubs;
    return hubs.filter((h) => (h.Hobby_Category_IDs || []).includes(selectedCategory));
  }, [hubs, selectedCategory]);

  // Clear selected place if category change excludes it
  useEffect(() => {
    if (selectedHubId && !filteredHubs.some((h) => h.Hub_ID === selectedHubId)) {
      setSelectedHubId(null);
    }
  }, [filteredHubs, selectedHubId]);

  const selectedHub = useMemo(
    () => filteredHubs.find((h) => h.Hub_ID === selectedHubId) || null,
    [filteredHubs, selectedHubId]
  );

  const roomsForSelectedPlace = useMemo(() => {
    if (!selectedHub) return [];
    return listedBookings.filter((lb) => {
      if (lb.Hub_ID !== selectedHub.Hub_ID) return false;
      if (selectedCategory === 'All') return true;
      return (lb.Hobby_Category_IDs || []).includes(selectedCategory);
    });
  }, [listedBookings, selectedHub, selectedCategory]);

  const handleSelectPlace = (hubId) => {
    setSelectedHubId(hubId);
    requestAnimationFrame(() => {
      roomsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const handleCloseBooking = useCallback(() => {
    setBookingTarget(null);
  }, []);

  return (
    <HobbyHubLayout>
      <div className={styles.stack}>
        {/* Hobby_Category Chips */}
        <section className={styles.section} aria-label="Filter by Hobby Category">
          <div className={styles.sectionHeader}>
            <div>
              <h2 className={styles.sectionTitle}>
                <Sparkles size={20} className={styles.titleIcon} aria-hidden="true" />
                <span>Browse by Hobby Category</span>
              </h2>
              <p className={styles.sectionSub}>
                Filter AREA Hobby Hubs and studio table listings by discipline.
              </p>
            </div>
          </div>
          <CategoryChips
            includeAll
            selectedCategory={selectedCategory}
            onSelect={(catId) => setSelectedCategory(catId)}
          />
        </section>

        {error && (
          <HobbyErrorState message={error} onRetry={() => refreshHobbyHub()} />
        )}

        {/* Step 1: Available Places (Hobby Hubs) */}
        <section className={styles.section} aria-label="Available Hobby Places">
          <div className={styles.sectionHeader}>
            <div>
              <h2 className={styles.sectionTitle}>
                <Building2 size={20} className={styles.titleIcon} aria-hidden="true" />
                <span>1. Available Places (Hobby Hubs)</span>
              </h2>
              <p className={styles.sectionSub}>
                Select a neighborhood Hobby Hub below to view its available studio rooms and shared equipment.
              </p>
            </div>
          </div>

          {loading ? (
            <HobbySkeletonGrid count={3} />
          ) : (
            <div className={styles.threeCol}>
              {filteredHubs.map((hub) => {
                const hubRooms = rooms.filter((r) => r.Hub_ID === hub.Hub_ID);
                const hubEquip = AVAILABLE_EQUIPMENT.filter((e) => e.Hub_ID === hub.Hub_ID);
                const hubCats = categories.filter((c) =>
                  (hub.Hobby_Category_IDs || []).includes(c.Category_ID)
                );
                const isSelected = hub.Hub_ID === selectedHubId;
                return (
                  <article
                    key={hub.Hub_ID}
                    className={`${styles.hubCard} ${isSelected ? styles.hubCardSelected : ''}`}
                  >
                    <div className={styles.hubCardBody}>
                      <span className={styles.bannerKicker}>
                        <MapPin size={13} aria-hidden="true" />
                        <span>{hub.Location}</span>
                      </span>
                      <h3 className={styles.hubCardTitle}>{hub.Hub_Name}</h3>
                      <p className={styles.bannerDesc}>{hub.Summary}</p>
                      <p className={styles.hubCardInfoLine}>
                        <Clock size={13} aria-hidden="true" />
                        <span>{hub.Opening_Hours}</span>
                      </p>
                      <p className={styles.hubCardInfoLine}>
                        <Phone size={13} aria-hidden="true" />
                        <span>{hub.Phone}</span>
                      </p>
                      <p className={styles.hubCardInfoLine}>
                        <Wrench size={13} aria-hidden="true" />
                        <span>
                          {hubRooms.length} available room(s) · {hubEquip.length} equipment kit(s)
                        </span>
                      </p>
                      <p className={styles.hubCardCats}>
                        {hubCats.map((c) => c.Name).join(' · ')}
                      </p>
                    </div>

                    <div className={styles.hubCardFooter}>
                      <button
                        type="button"
                        onClick={() => handleSelectPlace(hub.Hub_ID)}
                        aria-pressed={isSelected}
                        className={styles.bannerBtn}
                      >
                        {isSelected ? (
                          <>
                            <Check size={15} aria-hidden="true" />
                            <span>Viewing Rooms</span>
                          </>
                        ) : (
                          <>
                            <span>See Available Rooms</span>
                            <ArrowRight size={15} aria-hidden="true" />
                          </>
                        )}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Step 2: Available Rooms for the Selected Place */}
        <section
          ref={roomsSectionRef}
          className={styles.section}
          aria-label="Available Rooms at Selected Place"
        >
          <div className={styles.sectionHeader}>
            <div>
              <h2 className={styles.sectionTitle}>
                <LayoutGrid size={20} className={styles.titleIcon} aria-hidden="true" />
                <span>
                  {selectedHub
                    ? `2. Available Rooms — ${selectedHub.Hub_Name}`
                    : '2. Available Rooms'}
                </span>
              </h2>
              <p className={styles.sectionSub}>
                {selectedHub
                  ? `Showing studio rooms currently available at ${selectedHub.Hub_Name} (${selectedHub.Location}).`
                  : 'Select one of the available places above to browse its studio rooms.'}
              </p>
            </div>
            {selectedHub && (
              <button
                type="button"
                onClick={() => setSelectedHubId(null)}
                className={styles.clearPlaceBtn}
              >
                Change Place
              </button>
            )}
          </div>

          {!selectedHub ? (
            <div className={styles.placePromptBox}>
              <MapPin size={18} className={styles.titleIcon} aria-hidden="true" />
              <p>
                Choose an available Hobby Hub place above to inspect its studio rooms, capacities, and hourly rates.
              </p>
            </div>
          ) : roomsForSelectedPlace.length === 0 ? (
            <div className={styles.placePromptBox}>
              <p>No rooms at {selectedHub.Hub_Name} match the selected category filter.</p>
              <button
                type="button"
                onClick={() => setSelectedCategory('All')}
                className={styles.clearPlaceBtn}
              >
                Show All Categories
              </button>
            </div>
          ) : (
            <div className={styles.threeCol}>
              {roomsForSelectedPlace.map((lb) => (
                <article key={lb.Listing_ID} className={styles.hubCard}>
                  <div className={styles.hubCardBody}>
                    <span className={styles.bannerKicker}>
                      <LayoutGrid size={13} aria-hidden="true" />
                      <span>{lb.Room_Name}</span>
                    </span>
                    <h3 className={styles.hubCardTitle}>{lb.Type}</h3>
                    <p className={styles.hubCardMeta}>{lb.Hub_Name}</p>
                    <p className={styles.bannerDesc}>{lb.Description}</p>
                  </div>

                  <div className={styles.hubCardFooter}>
                    <span className={styles.hubCardStats}>
                      <strong>{lb.Available_Places}</strong> places ·{' '}
                      <strong>${lb.Price_per_hour}/hr</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => setBookingTarget(lb)}
                      className={styles.bannerBtn}
                    >
                      <span>Reserve Room</span>
                      <ArrowRight size={15} aria-hidden="true" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
      {bookingTarget && (
        <HobbyBookingDrawer
          listing={bookingTarget}
          onClose={handleCloseBooking}
        />
      )}
    </HobbyHubLayout>
  );
}
