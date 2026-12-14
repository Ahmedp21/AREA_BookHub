import { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  Clock,
  LayoutGrid,
  MapPin,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
  Users,
  Wrench,
} from 'lucide-react';
import { useArea } from '../../context/AreaContext';
import { useAuth } from '../../context/AuthContext';
import { useHobby } from '../../context/HobbyContext';
import { Link, useRouter } from '../../context/RouterContext';
import { formatHour } from '../../data/catalog';
import { HOBBY_CATEGORIES } from '../../data/hobbyData';
import {
  downloadCalendarEvent,
  formatHourRange,
  hobbyService,
} from '../../services/hobbyService';
import { getNowDate, getTodayIso } from '../../utils/clock';
import AvailabilityGrid from './AvailabilityGrid';
import styles from './TableBookingForm.module.css';

function toDateStr(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * ERD-aligned Hobby_Booking creation form:
 * Selects Listed_Booking (Room + Hobby_Hub), Date, Start_Time, End_Time,
 * Booked_Places (capped by Available_Places), and Available_Equipment quantities (Booked_Quantity).
 */
export default function TableBookingForm({
  drawer = false,
  initialHubId = '',
  initialListingId = '',
}) {
  const { user, isAuthenticated } = useAuth();
  const { addToCart, notify } = useArea();
  const { hubs, rooms, listedBookings, createHobbyBooking } = useHobby();
  const { pathname, search, searchParams, navigate } = useRouter();

  const initialCat = searchParams.get('category') || 'All';
  const hubParam = initialHubId || searchParams.get('hub') || '';
  const listingParam = initialListingId || searchParams.get('listing') || '';
  const [selectedCategory, setSelectedCategory] = useState(initialCat);

  const visibleHubs = useMemo(() => {
    if (selectedCategory === 'All') return hubs;
    return hubs.filter((h) =>
      (h.Hobby_Category_IDs || []).includes(selectedCategory)
    );
  }, [hubs, selectedCategory]);

  const [selectedHubId, setSelectedHubId] = useState(() => {
    if (listingParam) {
      const match = listedBookings.find((l) => l.Listing_ID === listingParam);
      if (match) return match.Hub_ID;
    }
    if (hubParam && hubs.some((h) => h.Hub_ID === hubParam)) {
      return hubParam;
    }
    return null;
  });

  const [selectedListingId, setSelectedListingId] = useState(() => {
    if (listingParam && listedBookings.some((l) => l.Listing_ID === listingParam)) {
      return listingParam;
    }
    return null;
  });

  useEffect(() => {
    if (selectedHubId && !visibleHubs.some((h) => h.Hub_ID === selectedHubId)) {
      setSelectedHubId(null);
      setSelectedListingId(null);
    }
  }, [visibleHubs, selectedHubId]);

  const visibleListings = useMemo(() => {
    if (!selectedHubId) return [];
    return listedBookings.filter((lb) => {
      if (lb.Hub_ID !== selectedHubId) return false;
      if (selectedCategory === 'All') return true;
      return (lb.Hobby_Category_IDs || []).includes(selectedCategory);
    });
  }, [listedBookings, selectedHubId, selectedCategory]);

  useEffect(() => {
    if (
      selectedListingId &&
      !visibleListings.some((l) => l.Listing_ID === selectedListingId)
    ) {
      setSelectedListingId(null);
    }
  }, [visibleListings, selectedListingId]);

  const hub = selectedHubId
    ? hubs.find((h) => h.Hub_ID === selectedHubId) || null
    : null;
  const listing = selectedListingId
    ? visibleListings.find((lb) => lb.Listing_ID === selectedListingId) || null
    : null;
  const room = listing
    ? rooms.find((r) => r.Room_ID === listing.Room_ID) || null
    : null;

  const [selectedDate, setSelectedDate] = useState(() => {
    const d = getNowDate();
    d.setHours(0, 0, 0, 0);
    return d;
  });
  const [startHour, setStartHour] = useState(null);
  const [duration, setDuration] = useState(2);
  const [bookedPlaces, setBookedPlaces] = useState(1);
  const [equipmentQtyMap, setEquipmentQtyMap] = useState({});
  const [snapshot, setSnapshot] = useState({
    Remaining_Places: listing?.Available_Places || 0,
    fullHours: [],
    equipment: [],
  });
  const [availLoading, setAvailLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedRecord, setConfirmedRecord] = useState(null);

  const dateStr = toDateStr(selectedDate);
  const todayStr = getTodayIso();
  const isClosedDay = (hub?.closedWeekdays || []).includes(selectedDate.getDay());

  const upcomingDays = useMemo(() => {
    const today = getNowDate();
    today.setHours(0, 0, 0, 0);
    return Array.from({ length: 14 }, (_, idx) => {
      const d = new Date(today);
      d.setDate(today.getDate() + idx);
      return d;
    });
  }, []);

  useEffect(() => {
    if (!listing || !hub) {
      setAvailLoading(false);
      return undefined;
    }
    let active = true;
    setAvailLoading(true);
    hobbyService
      .getAvailabilitySnapshot({
        Listing_ID: listing.Listing_ID,
        Date: dateStr,
        Start_Hour: startHour ?? hub.startHour,
        Duration_Hours: duration,
      })
      .then((res) => {
        if (active) {
          setSnapshot(res);
          setBookedPlaces((prev) =>
            Math.max(1, Math.min(prev, Math.max(1, res.Remaining_Places)))
          );
        }
      })
      .finally(() => {
        if (active) setAvailLoading(false);
      });
    return () => {
      active = false;
    };
  }, [listing, hub, dateStr, startHour, duration]);

  const allHours = useMemo(() => {
    if (!hub) return [];
    const startH = Number(hub.startHour ?? 9);
    const endH = Number(hub.endHour ?? 20);
    return Array.from(
      { length: Math.max(1, endH - startH) },
      (_, i) => startH + i
    );
  }, [hub]);

  const isRangeFree = (start, hrs) => {
    const endH = Number(hub?.endHour ?? 20);
    if (!hub || start + hrs > endH) return false;
    for (let h = start; h < start + hrs; h += 1) {
      if (snapshot.fullHours.includes(h)) return false;
    }
    return true;
  };

  const maxDuration = (() => {
    if (startHour === null) return 1;
    let d = 1;
    while (d < 5 && isRangeFree(startHour, d + 1)) {
      d += 1;
    }
    return d;
  })();

  const handleSelectHour = (hour) => {
    if (snapshot.fullHours.includes(hour) || isClosedDay) return;
    setError('');
    if (startHour === null || hour < startHour || !isRangeFree(startHour, hour - startHour + 1)) {
      setStartHour(hour);
      setDuration(1);
    } else {
      const span = hour - startHour + 1;
      setDuration(Math.min(5, span));
    }
  };

  const setEquipmentQty = (availEqId, delta, maxQty) => {
    setEquipmentQtyMap((prev) => {
      const next = Math.max(0, Math.min(maxQty, (prev[availEqId] || 0) + delta));
      return { ...prev, [availEqId]: next };
    });
  };

  const selectedEquipmentItems = useMemo(() => {
    return (snapshot.equipment || [])
      .map((eq) => ({
        ...eq,
        Booked_Quantity: Math.min(eq.Remaining_Quantity, equipmentQtyMap[eq.Available_Equipment_ID] || 0),
      }))
      .filter((eq) => eq.Booked_Quantity > 0);
  }, [snapshot.equipment, equipmentQtyMap]);

  const roomHourlyPrice = Number(room?.Price_per_hour ?? listing?.Price_per_hour ?? 14);
  const roomSubtotal = roomHourlyPrice * duration;
  const equipHourlyTotal = selectedEquipmentItems.reduce(
    (sum, eq) => sum + eq.Price_per_hour * eq.Booked_Quantity,
    0
  );
  const equipSubtotal = equipHourlyTotal * duration;
  const totalPrice = Number((roomSubtotal + equipSubtotal).toFixed(2));
  const readableDate = selectedDate.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const validate = () => {
    if (!hub) {
      setError('Please choose an available Hobby Hub place first.');
      return false;
    }
    if (!listing || !room) {
      setError('Please choose an available studio room.');
      return false;
    }
    if (isClosedDay) {
      setError(`${hub.Hub_Name} is closed on this day. Please choose another date.`);
      return false;
    }
    if (startHour === null) {
      setError('Please select a starting hour slot.');
      return false;
    }
    if (snapshot.Remaining_Places < 1 || bookedPlaces > snapshot.Remaining_Places) {
      setError('No Available_Places remaining for that slot.');
      return false;
    }
    setError('');
    return true;
  };

  const handleConfirm = async () => {
    if (!validate()) return;
    if (!isAuthenticated) {
      notify('Please sign in to confirm your Hobby Booking', 'info');
      const returnPath = drawer
        ? `/hobby-hub?${new URLSearchParams({
            hub: selectedHubId || '',
            listing: selectedListingId || '',
          }).toString()}`
        : pathname + search;
      navigate(`/auth?mode=signin&redirect=${encodeURIComponent(returnPath)}`);
      return;
    }
    setSubmitting(true);
    try {
      const record = await createHobbyBooking({
        Listing_ID: listing.Listing_ID,
        Date: dateStr,
        Start_Hour: startHour,
        Duration_Hours: duration,
        Booked_Places: bookedPlaces,
        equipmentSelections: selectedEquipmentItems.map((eq) => ({
          Available_Equipment_ID: eq.Available_Equipment_ID,
          Booked_Quantity: eq.Booked_Quantity,
        })),
      });
      setConfirmedRecord(record);
      notify(`Hobby Booking ${record.Booking_ID} confirmed`);
    } catch (err) {
      setError(err.message || 'Unable to create Hobby Booking.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddToCart = () => {
    if (!validate()) return;
    if (!isAuthenticated) {
      notify('Sign in first', 'info');
      return;
    }
    addToCart({
      id: `hb-cart-${listing.Listing_ID}-${dateStr}-${startHour}-${Date.now()}`,
      kind: 'hobby-table',
      title: `${listing.Type} · ${hub.Hub_Name}`,
      Listing_ID: listing.Listing_ID,
      Hub_ID: hub.Hub_ID,
      Hub_Name: hub.Hub_Name,
      Room_ID: room.Room_ID,
      Room_Name: room.Name,
      Date: dateStr,
      dateLabel: readableDate,
      Start_Hour: startHour,
      Duration_Hours: duration,
      timeRange: formatHourRange(startHour, duration),
      Booked_Places: bookedPlaces,
      equipmentSelections: selectedEquipmentItems.map((eq) => ({
        Available_Equipment_ID: eq.Available_Equipment_ID,
        Equipment_ID: eq.Equipment_ID,
        Name: eq.Name,
        Booked_Quantity: eq.Booked_Quantity,
        Price_per_hour: eq.Price_per_hour,
      })),
      total: totalPrice,
    });
  };

  if (confirmedRecord) {
    return (
      <div className={styles.confirmCard} aria-live="polite">
        <div className={styles.confirmIcon} aria-hidden="true">
          <CheckCircle2 size={32} />
        </div>
        <h2 className={styles.confirmTitle}>Hobby Room Booking Confirmed</h2>
        <p className={styles.confirmRef}>
          Booking ID: <strong>{confirmedRecord.Booking_ID}</strong> · Listing{' '}
          <strong>{confirmedRecord.Listing_ID}</strong>
        </p>

        <div className={styles.summaryBox}>
          <div className={styles.summaryRow}>
            <span>Hobby Hub &amp; Room</span>
            <strong>
              {confirmedRecord.Hub_Name} · {confirmedRecord.Room_Name}
            </strong>
          </div>
          <div className={styles.summaryRow}>
            <span>Listed Booking Type</span>
            <strong>{confirmedRecord.Listing_Type}</strong>
          </div>
          <div className={styles.summaryRow}>
            <span>Date &amp; Time</span>
            <strong>
              {confirmedRecord.Date_Label} · {confirmedRecord.Start_Time} – {confirmedRecord.End_Time}
            </strong>
          </div>
          <div className={styles.summaryRow}>
            <span>Booked Places</span>
            <strong>{confirmedRecord.Booked_Places} place(s)</strong>
          </div>
          {confirmedRecord.Equipment_Bookings?.length > 0 && (
            <div className={styles.summaryRow}>
              <span>Available Equipment</span>
              <strong>
                {confirmedRecord.Equipment_Bookings.map(
                  (eq) => `${eq.Name} ×${eq.Booked_Quantity}`
                ).join(', ')}
              </strong>
            </div>
          )}
          <div className={`${styles.summaryRow} ${styles.summaryTotal}`}>
            <span>Total Price</span>
            <strong>${Number(confirmedRecord.Total_Price).toFixed(2)}</strong>
          </div>
        </div>

        <div className={styles.confirmBtns}>
          <button
            type="button"
            onClick={() => {
              downloadCalendarEvent({
                title: `${confirmedRecord.Listing_Type} at ${confirmedRecord.Hub_Name}`,
                dateISO: confirmedRecord.Date,
                startHour: confirmedRecord.Start_Hour,
                durationHours: confirmedRecord.Duration_Hours,
                location: confirmedRecord.Hub_Location || confirmedRecord.Hub_Name,
                description: `Booking_ID: ${confirmedRecord.Booking_ID}`,
              });
              notify('Calendar invite (.ics) downloaded');
            }}
            className={styles.secondaryBtn}
          >
            <CalendarPlus size={15} aria-hidden="true" />
            <span>Add to calendar</span>
          </button>
          <Link to="/account/bookings?tab=rooms" className={styles.primaryBtn}>
            View in Bookings
          </Link>
          <button
            type="button"
            onClick={() => {
              setConfirmedRecord(null);
              setStartHour(null);
              setEquipmentQtyMap({});
            }}
            className={styles.secondaryBtn}
          >
            Reserve Another Room
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`${styles.layout} ${drawer ? styles.drawerLayout : ''}`}>
      <div className={styles.mainCol}>
        {/* Step 1: Choose Available Place (Hobby Hub) */}
        <section className={styles.panel}>
          <div className={styles.panelHeaderRow}>
            <h2 className={styles.stepHeading}>
              <Building2 size={17} aria-hidden="true" />
              <span>1. Choose Available Place (Hobby Hub)</span>
            </h2>
            {hub && (
              <button
                type="button"
                onClick={() => {
                  setSelectedHubId(null);
                  setSelectedListingId(null);
                  setStartHour(null);
                  setEquipmentQtyMap({});
                  setError('');
                }}
                className={styles.changePlaceBtn}
              >
                Change Place
              </button>
            )}
          </div>

          <div className={styles.filterPills} role="group" aria-label="Filter places by Hobby Category">
            <button
              type="button"
              onClick={() => setSelectedCategory('All')}
              className={`${styles.typePill} ${selectedCategory === 'All' ? styles.typePillActive : ''}`}
            >
              All Categories
            </button>
            {HOBBY_CATEGORIES.map((cat) => (
              <button
                key={cat.Category_ID}
                type="button"
                onClick={() => setSelectedCategory(cat.Category_ID)}
                className={`${styles.typePill} ${selectedCategory === cat.Category_ID ? styles.typePillActive : ''}`}
              >
                {cat.Name}
              </button>
            ))}
          </div>

          <div className={styles.tableTypesGrid}>
            {visibleHubs.map((h) => {
              const active = h.Hub_ID === selectedHubId;
              const hubRooms = listedBookings.filter((lb) => lb.Hub_ID === h.Hub_ID);
              const lowestPrice =
                hubRooms.length > 0
                  ? Math.min(...hubRooms.map((r) => Number(r.Price_per_hour)))
                  : 12;
              return (
                <button
                  key={h.Hub_ID}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setSelectedHubId(h.Hub_ID);
                    setSelectedListingId(null);
                    setStartHour(null);
                    setEquipmentQtyMap({});
                    setError('');
                  }}
                  className={`${styles.typeCard} ${active ? styles.typeCardActive : ''}`}
                >
                  <div className={styles.typeTop}>
                    <strong className={styles.typeName}>{h.Hub_Name}</strong>
                    <span className={styles.typePrice}>From ${lowestPrice}/hr</span>
                  </div>
                  <p className={styles.typeStudio}>
                    <MapPin size={12} aria-hidden="true" style={{ display: 'inline', marginRight: 4 }} />
                    {h.Location}
                  </p>
                  <p className={styles.typeDesc}>{h.Summary}</p>
                  <div className={styles.typePills}>
                    <span className={styles.typePill}>
                      {hubRooms.length} Available Room{hubRooms.length === 1 ? '' : 's'}
                    </span>
                    <span className={styles.typePill}>{h.Opening_Hours}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Step 2: Choose Available Room at the Selected Place */}
        <section className={styles.panel}>
          <h2 className={styles.stepHeading}>
            <LayoutGrid size={17} aria-hidden="true" />
            <span>
              {hub
                ? `2. Choose Available Room — ${hub.Hub_Name}`
                : '2. Choose Available Room'}
            </span>
          </h2>

          {!hub ? (
            <div className={styles.promptBox}>
              <Sparkles size={16} aria-hidden="true" />
              <p>Select an available place above first to view its available studio rooms.</p>
            </div>
          ) : visibleListings.length === 0 ? (
            <div className={styles.promptBox}>
              <p>No rooms at {hub.Hub_Name} match the selected category filter.</p>
              <button
                type="button"
                onClick={() => setSelectedCategory('All')}
                className={styles.changePlaceBtn}
              >
                Show All Categories
              </button>
            </div>
          ) : (
            <div className={styles.tableTypesGrid}>
              {visibleListings.map((lb) => {
                const active = lb.Listing_ID === listing?.Listing_ID;
                return (
                  <button
                    key={lb.Listing_ID}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setSelectedListingId(lb.Listing_ID);
                      setStartHour(null);
                      setEquipmentQtyMap({});
                      setError('');
                    }}
                    className={`${styles.typeCard} ${active ? styles.typeCardActive : ''}`}
                  >
                    <div className={styles.typeTop}>
                      <strong className={styles.typeName}>{lb.Type}</strong>
                      <span className={styles.typePrice}>${lb.Price_per_hour}/hr</span>
                    </div>
                    <p className={styles.typeStudio}>{lb.Room_Name}</p>
                    <p className={styles.typeDesc}>{lb.Description}</p>
                    <div className={styles.typePills}>
                      <span className={styles.typePill}>
                        Available Places: {lb.Available_Places}
                      </span>
                      <span className={styles.typePill}>ID: {lb.Listing_ID}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Step 3 & Step 4 only appear after selecting a Place and Room */}
        {hub && listing && (
          <>
            {/* Step 3: Date & Availability */}
            <section className={styles.panel}>
              <div className={styles.panelHeaderRow}>
                <h2 className={styles.stepHeading}>
                  <CalendarDays size={17} aria-hidden="true" />
                  <span>3. Date, Start &amp; End Time</span>
                </h2>
            <input
              type="date"
              min={todayStr}
              value={dateStr}
              onChange={(e) => {
                if (!e.target.value) return;
                const parsed = new Date(`${e.target.value}T00:00:00`);
                if (!Number.isNaN(parsed.getTime())) {
                  setSelectedDate(parsed);
                  setStartHour(null);
                  setError('');
                }
              }}
              aria-label="Choose custom reservation date"
              className={styles.dateInput}
            />
          </div>

          <div className={styles.dateStrip}>
            {upcomingDays.map((d) => {
              const ds = toDateStr(d);
              const closed = (hub?.closedWeekdays || []).includes(d.getDay());
              const selected = ds === dateStr;
              return (
                <button
                  key={ds}
                  type="button"
                  disabled={closed}
                  onClick={() => {
                    setSelectedDate(d);
                    setStartHour(null);
                    setError('');
                  }}
                  className={`${styles.dateChip} ${
                    selected ? styles.dateChipSelected : ''
                  } ${closed ? styles.dateChipClosed : ''}`}
                >
                  <span className={styles.chipDay}>
                    {d.toLocaleDateString('en-US', { weekday: 'short' })}
                  </span>
                  <span className={styles.chipNum}>{d.getDate()}</span>
                  <span className={styles.chipMonth}>
                    {closed
                      ? 'Closed'
                      : d.toLocaleDateString('en-US', { month: 'short' })}
                  </span>
                </button>
              );
            })}
          </div>

          <AvailabilityGrid
            allHours={allHours}
            bookedHours={snapshot.fullHours}
            startHour={startHour}
            duration={duration}
            isClosedDay={isClosedDay}
            loading={availLoading}
            onSelectHour={handleSelectHour}
          />

          <div className={styles.steppersRow}>
            <div className={styles.stepperCard}>
              <div>
                <p className={styles.stepperLabel}>
                  <Clock size={14} aria-hidden="true" /> Duration
                </p>
                <p className={styles.stepperSub}>
                  {startHour === null
                    ? 'Select a start hour'
                    : formatHourRange(startHour, duration)}
                </p>
              </div>
              <div className={styles.stepperControls}>
                <button
                  type="button"
                  aria-label="Decrease duration"
                  disabled={startHour === null || duration <= 1}
                  onClick={() => setDuration((d) => Math.max(1, d - 1))}
                  className={styles.stepBtn}
                >
                  <Minus size={14} />
                </button>
                <span className={styles.stepVal}>{duration}h</span>
                <button
                  type="button"
                  aria-label="Increase duration"
                  disabled={startHour === null || duration >= maxDuration}
                  onClick={() => setDuration((d) => Math.min(maxDuration, d + 1))}
                  className={styles.stepBtn}
                >
                  <Plus size={14} />
                </button>
              </div>
            </div>

            <div className={styles.stepperCard}>
              <div>
                <p className={styles.stepperLabel}>
                  <Users size={14} aria-hidden="true" /> Places Needed
                </p>
                <p className={styles.stepperSub}>
                  {snapshot.Remaining_Places} Available Places
                </p>
              </div>
              <div className={styles.stepperControls}>
                <button
                  type="button"
                  aria-label="Decrease booked places"
                  disabled={bookedPlaces <= 1}
                  onClick={() => setBookedPlaces((p) => Math.max(1, p - 1))}
                  className={styles.stepBtn}
                >
                  <Minus size={14} />
                </button>
                <span className={styles.stepVal}>{bookedPlaces}</span>
                <button
                  type="button"
                  aria-label="Increase booked places"
                  disabled={bookedPlaces >= Math.max(1, snapshot.Remaining_Places)}
                  onClick={() =>
                    setBookedPlaces((p) =>
                      Math.min(Math.max(1, snapshot.Remaining_Places), p + 1)
                    )
                  }
                  className={styles.stepBtn}
                >
                  <Plus size={14} />
                </button>
              </div>
            </div>
          </div>
        </section>

            {/* Step 4: Available_Equipment with Booked_Quantity */}
            <section className={styles.panel}>
              <h2 className={styles.stepHeading}>
                <Wrench size={17} aria-hidden="true" />
                <span>4. Available Equipment (Booked Quantity)</span>
              </h2>

              {snapshot.equipment.length === 0 ? (
                <p className={styles.stepperSub}>No equipment rentals listed at this hub.</p>
              ) : (
                <div className={styles.addonsGrid}>
                  {snapshot.equipment.map((eq) => {
                    const qty = Math.min(
                      eq.Remaining_Quantity,
                      equipmentQtyMap[eq.Available_Equipment_ID] || 0
                    );
                    return (
                      <div
                        key={eq.Available_Equipment_ID}
                        className={`${styles.addonCard} ${
                          qty > 0 ? styles.addonCardChecked : ''
                        }`}
                      >
                        <div className={styles.addonInfo}>
                          <strong>{eq.Name}</strong>
                          <span>
                            ${eq.Price_per_hour}/hr · {eq.Remaining_Quantity} of {eq.Quantity} available
                          </span>
                        </div>
                        <div className={styles.stepperControls}>
                          <button
                            type="button"
                            aria-label={`Remove ${eq.Name}`}
                            disabled={qty <= 0}
                            onClick={() =>
                              setEquipmentQty(eq.Available_Equipment_ID, -1, eq.Remaining_Quantity)
                            }
                            className={styles.stepBtn}
                          >
                            <Minus size={14} />
                          </button>
                          <span className={styles.stepVal}>{qty}</span>
                          <button
                            type="button"
                            aria-label={`Add ${eq.Name}`}
                            disabled={qty >= eq.Remaining_Quantity}
                            onClick={() =>
                              setEquipmentQty(eq.Available_Equipment_ID, 1, eq.Remaining_Quantity)
                            }
                            className={styles.stepBtn}
                          >
                            <Plus size={14} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}
      </div>

      {/* Summary sidebar */}
      <aside className={styles.summaryCol} aria-label="Booking summary">
        <div className={styles.summaryCard}>
          <h2 className={styles.summaryTitle}>Hobby Room Booking Summary</h2>
          <div className={styles.summaryList}>
            <div className={styles.summaryRow}>
              <span>Place (Hobby Hub)</span>
              <strong>{hub ? hub.Hub_Name : 'Select a place first'}</strong>
            </div>
            <div className={styles.summaryRow}>
              <span>Available Room</span>
              <strong>{listing ? `${room?.Name} (${listing.Type})` : 'Select a room'}</strong>
            </div>
            {hub && listing && (
              <>
                <div className={styles.summaryRow}>
                  <span>Date</span>
                  <strong>{readableDate}</strong>
                </div>
                <div className={styles.summaryRow}>
                  <span>Time</span>
                  <strong>
                    {startHour === null
                      ? 'Select start slot'
                      : `${formatHour(startHour)} – ${formatHour(startHour + duration)} (${duration}h)`}
                  </strong>
                </div>
                <div className={styles.summaryRow}>
                  <span>Booked Places</span>
                  <strong>{bookedPlaces} place(s)</strong>
                </div>
                <div className={styles.summaryRow}>
                  <span>
                    Room ({duration}h × ${roomHourlyPrice}/hr)
                  </span>
                  <span>${roomSubtotal.toFixed(2)}</span>
                </div>
                {selectedEquipmentItems.map((eq) => (
                  <div key={eq.Available_Equipment_ID} className={styles.summaryRow}>
                    <span>
                      {eq.Name} (×{eq.Booked_Quantity} × {duration}h)
                    </span>
                    <span>
                      ${(eq.Price_per_hour * eq.Booked_Quantity * duration).toFixed(2)}
                    </span>
                  </div>
                ))}
              </>
            )}
          </div>

          {hub && listing ? (
            <>
              <div className={styles.summaryTotalBar}>
                <span>Total Price</span>
                <strong>${totalPrice.toFixed(2)}</strong>
              </div>

              {error && (
                <p className={styles.errorAlert} role="alert">
                  {error}
                </p>
              )}

              <div className={styles.summaryActions}>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleConfirm}
                  className={styles.primaryBtn}
                >
                  {submitting
                    ? 'Confirming…'
                    : isAuthenticated
                      ? 'Confirm Hobby Booking'
                      : 'Sign in to Confirm'}
                </button>
                <button
                  type="button"
                  onClick={handleAddToCart}
                  className={styles.secondaryBtn}
                >
                  <ShoppingBag size={15} aria-hidden="true" />
                  <span>Add to Cart</span>
                </button>
              </div>
            </>
          ) : (
            <div className={styles.promptBox}>
              <p>
                {hub
                  ? `Now choose an available room at ${hub.Hub_Name} to pick your date, hours, and equipment.`
                  : 'Choose an available Hobby Hub place in Step 1, then pick an available room in Step 2.'}
              </p>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
