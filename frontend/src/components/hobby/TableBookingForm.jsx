import { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  Clock,
  CreditCard,
  LayoutGrid,
  MapPin,
  Minus,
  Plus,
  RotateCcw,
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
import {
  downloadCalendarEvent,
  formatHourRange,
  hobbyService,
} from '../../services/hobbyService';
import { getNowDate, getTodayIso } from '../../utils/clock';
import {
  DEFAULT_PAYMENT_METHOD,
  PAYMENT_METHOD_OPTIONS,
} from '../../utils/paymentMethods';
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
 * one place, and Available_Equipment quantities (Booked_Quantity).
 */
export default function TableBookingForm({
  drawer = false,
  initialHubId = '',
  initialListingId = '',
}) {
  const { user, isAuthenticated } = useAuth();
  const { addToCart, notify } = useArea();
  const { categories, hubs, rooms, listedBookings, createHobbyBooking } = useHobby();
  const { pathname, search, searchParams, navigate } = useRouter();

  const initialCat = searchParams.get('category') || 'All';
  const hubParam = initialHubId || searchParams.get('hub') || '';
  const listingParam = initialListingId || searchParams.get('listing') || '';
  const [selectedCategory, setSelectedCategory] = useState(initialCat);

  const visibleHubs = useMemo(() => {
    if (selectedCategory === 'All') return hubs;
    return hubs.filter((h) =>
      (h.hobbyCategoryIds || []).includes(selectedCategory)
    );
  }, [hubs, selectedCategory]);

  const [selectedHubId, setSelectedHubId] = useState(() => {
    if (listingParam) {
      const match = listedBookings.find((l) => l.listingId === listingParam);
      if (match) return match.hubId;
    }
    if (hubParam && hubs.some((h) => h.hubId === hubParam)) {
      return hubParam;
    }
    return null;
  });

  const [selectedListingId, setSelectedListingId] = useState(() => {
    if (listingParam && listedBookings.some((l) => l.listingId === listingParam)) {
      return listingParam;
    }
    return null;
  });

  useEffect(() => {
    if (selectedHubId && !visibleHubs.some((h) => h.hubId === selectedHubId)) {
      setSelectedHubId(null);
      setSelectedListingId(null);
    }
  }, [visibleHubs, selectedHubId]);

  const visibleListings = useMemo(() => {
    if (!selectedHubId) return [];
    return listedBookings.filter((lb) => {
      if (lb.hubId !== selectedHubId) return false;
      if (selectedCategory === 'All') return true;
      return (lb.hobbyCategoryIds || []).includes(selectedCategory);
    });
  }, [listedBookings, selectedHubId, selectedCategory]);

  useEffect(() => {
    if (
      selectedListingId &&
      !visibleListings.some((l) => l.listingId === selectedListingId)
    ) {
      setSelectedListingId(null);
    }
  }, [visibleListings, selectedListingId]);

  const hub = selectedHubId
    ? hubs.find((h) => h.hubId === selectedHubId) || null
    : null;
  const listing = selectedListingId
    ? visibleListings.find((lb) => lb.listingId === selectedListingId) || null
    : null;
  const room = listing
    ? rooms.find((r) => r.roomId === listing.roomId) || null
    : null;

  const [selectedDate, setSelectedDate] = useState(() => {
    const d = getNowDate();
    d.setHours(0, 0, 0, 0);
    return d;
  });
  const [startHour, setStartHour] = useState(null);
  const [duration, setDuration] = useState(2);
  const roomCapacity = Math.max(
    1,
    Number(
      room?.capacity ?? listing?.roomCapacity ?? listing?.availablePlaces ?? 1
    ) || 1
  );
  const bookedPlaces = roomCapacity;
  const [equipmentQtyMap, setEquipmentQtyMap] = useState({});
  const [snapshot, setSnapshot] = useState({
    remainingPlaces: listing?.availablePlaces || 0,
    fullHours: [],
    equipment: [],
    isClosed: false,
  });
  const [availableDays, setAvailableDays] = useState([]);
  const [datesLoading, setDatesLoading] = useState(false);
  const [availLoading, setAvailLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState(DEFAULT_PAYMENT_METHOD);
  const [error, setError] = useState('');
  const [confirmedRecord, setConfirmedRecord] = useState(null);

  const dateStr = toDateStr(selectedDate);
  const todayStr = getTodayIso();
  const availableDateStrings = useMemo(
    () => availableDays.map((d) => toDateStr(d)),
    [availableDays]
  );
  const displayDays = useMemo(() => {
    const base = getNowDate();
    base.setHours(0, 0, 0, 0);
    const byIso = new Map();
    for (let offset = 0; offset < 14; offset += 1) {
      const day = new Date(base);
      day.setDate(base.getDate() + offset);
      byIso.set(toDateStr(day), day);
    }
    availableDays.forEach((day) => {
      const iso = toDateStr(day);
      if (!byIso.has(iso)) {
        byIso.set(iso, day);
      }
    });
    return Array.from(byIso.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, day]) => day);
  }, [availableDays]);
  const firstAvailableDateStr = availableDateStrings[0] || todayStr;
  const lastAvailableDateStr =
    availableDateStrings[availableDateStrings.length - 1] || todayStr;
  const isExplicitListedDate = availableDateStrings.includes(dateStr);
  const isClosedDay =
    !datesLoading &&
    (Boolean(snapshot.isClosed) || !isExplicitListedDate);

  useEffect(() => {
    if (!listing || !hub) {
      setAvailableDays([]);
      setDatesLoading(false);
      return undefined;
    }
    let active = true;
    setDatesLoading(true);
    hobbyService
      .getListingAvailableDates(listing.listingId)
      .then((days) => {
        if (!active) return;
        const nextDays = Array.isArray(days) ? days : [];
        setAvailableDays(nextDays);
        setStartHour(null);
        setDuration(2);
        setEquipmentQtyMap({});
        setError('');
        if (nextDays.length > 0) {
          setSelectedDate((current) => {
            const currentStr = toDateStr(current);
            return nextDays.some((d) => toDateStr(d) === currentStr)
              ? current
              : nextDays[0];
          });
        }
        setDatesLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setAvailableDays([]);
        setDatesLoading(false);
      });
    return () => {
      active = false;
    };
  }, [listing, hub]);

  useEffect(() => {
    if (!listing || !hub) {
      setAvailLoading(false);
      return undefined;
    }
    if (datesLoading) {
      setAvailLoading(true);
      return undefined;
    }
    if (availableDateStrings.length === 0) {
      setAvailLoading(false);
      setSnapshot({
        listingId: listing.listingId,
        availablePlacesTotal: listing.availablePlaces || 0,
        remainingPlaces: 0,
        slotHours: [],
        fullHours: [],
        equipment: [],
        isClosed: true,
      });
      return undefined;
    }
    let active = true;
    setAvailLoading(true);
    hobbyService
      .getAvailabilitySnapshot({
        listingId: listing.listingId,
        date: dateStr,
        startHour: startHour ?? hub.startHour,
        durationHours: duration,
      })
      .then((res) => {
        if (active) {
          setSnapshot(res);
        }
      })
      .catch((err) => {
        if (active) {
          setSnapshot({
            listingId: listing.listingId,
            availablePlacesTotal: listing.availablePlaces || 0,
            remainingPlaces: 0,
            slotHours: [],
            fullHours: [],
            equipment: [],
            isClosed: !err?.isNetworkError,
          });
          setError(err?.isNetworkError ? err?.message || 'Unable to load room availability.' : '');
        }
      })
      .finally(() => {
        if (active) setAvailLoading(false);
      });
    return () => {
      active = false;
    };
  }, [
    listing,
    hub,
    dateStr,
    startHour,
    duration,
    datesLoading,
    availableDateStrings.length,
  ]);

  const allHours = useMemo(() => {
    if (Array.isArray(snapshot.slotHours) && snapshot.slotHours.length > 0) {
      return snapshot.slotHours;
    }
    if (!hub) return [];
    const startH = Number(hub.startHour ?? 9);
    const endH = Number(hub.endHour ?? 20);
    return Array.from(
      { length: Math.max(1, endH - startH) },
      (_, i) => startH + i
    );
  }, [hub, snapshot.slotHours]);

  const isRangeFree = (start, hrs) => {
    const endH =
      allHours.length > 0
        ? allHours[allHours.length - 1] + 1
        : Number(hub?.endHour ?? 20);
    if (!hub || start + hrs > endH) return false;
    for (let h = start; h < start + hrs; h += 1) {
      if (!allHours.includes(h) || snapshot.fullHours.includes(h)) return false;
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

  const handleStartFreshReservation = () => {
    const firstDay =
      availableDays.length > 0
        ? new Date(availableDays[0])
        : (() => {
            const today = getNowDate();
            today.setHours(0, 0, 0, 0);
            return today;
          })();
    setSelectedDate(firstDay);
    setStartHour(null);
    setDuration(2);
    setEquipmentQtyMap({});
    setError('');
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
        bookedQuantity: Math.min(eq.remainingQuantity, equipmentQtyMap[eq.availableEquipmentId] || 0),
      }))
      .filter((eq) => eq.bookedQuantity > 0);
  }, [snapshot.equipment, equipmentQtyMap]);
  const hasReservationSelection =
    dateStr !== firstAvailableDateStr ||
    startHour !== null ||
    selectedEquipmentItems.length > 0;

  const roomHourlyPrice = Number(room?.pricePerHour ?? listing?.pricePerHour ?? 14);
  const roomSubtotal = roomHourlyPrice * duration;
  const equipHourlyTotal = selectedEquipmentItems.reduce(
    (sum, eq) => sum + eq.pricePerHour * eq.bookedQuantity,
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
    if (datesLoading) {
      setError('Loading the hub schedule. Please try again in a moment.');
      return false;
    }
    if (availableDateStrings.length === 0) {
      setError('This room has no scheduled dates available right now.');
      return false;
    }
    if (!availableDateStrings.includes(dateStr)) {
      setError('The hub has no scheduled session on this date. Please choose an available date.');
      return false;
    }
    if (isClosedDay) {
      setError(`${hub.hubName} is closed on this day. Please choose another date.`);
      return false;
    }
    if (startHour === null) {
      setError('Please select a starting hour slot.');
      return false;
    }
    if (snapshot.remainingPlaces < 1) {
      setError('This room is already reserved for the selected time. Please pick another slot.');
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
        listingId: listing.listingId,
        date: dateStr,
        startHour: startHour,
        durationHours: duration,
        bookedPlaces: bookedPlaces,
        equipmentSelections: selectedEquipmentItems.map((eq) => ({
          availableEquipmentId: eq.availableEquipmentId,
          bookedQuantity: eq.bookedQuantity,
        })),
        paymentMethod,
      });
      setConfirmedRecord(record);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('area:bookings-updated'));
      }
      notify(`Hobby Booking ${record.bookingId} confirmed`);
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
      id: `hb-cart-${listing.listingIdByDate?.[dateStr] || listing.listingId}-${dateStr}-${startHour}-${Date.now()}`,
      kind: 'hobby-table',
      title: `${listing.type} · ${hub.hubName}`,
      listingId: listing.listingIdByDate?.[dateStr] || listing.listingId,
      hubId: hub.hubId,
      hubName: hub.hubName,
      roomId: room.roomId,
      roomName: room.name,
      date: dateStr,
      dateLabel: readableDate,
      startHour: startHour,
      durationHours: duration,
      timeRange: formatHourRange(startHour, duration),
      bookedPlaces: bookedPlaces,
      equipmentSelections: selectedEquipmentItems.map((eq) => ({
        availableEquipmentId: eq.availableEquipmentId,
        equipmentId: eq.equipmentId,
        name: eq.name,
        bookedQuantity: eq.bookedQuantity,
        pricePerHour: eq.pricePerHour,
      })),
      paymentMethod,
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
          Booking ID: <strong>{confirmedRecord.bookingId}</strong> · Listing{' '}
          <strong>{confirmedRecord.listingId}</strong>
        </p>

        <div className={styles.summaryBox}>
          <div className={styles.summaryRow}>
            <span>Hobby Hub &amp; Room</span>
            <strong>
              {confirmedRecord.hubName} · {confirmedRecord.roomName}
            </strong>
          </div>
          <div className={styles.summaryRow}>
            <span>Listed Booking Type</span>
            <strong>{confirmedRecord.listingType}</strong>
          </div>
          <div className={styles.summaryRow}>
            <span>Date &amp; Time</span>
            <strong>
              {confirmedRecord.dateLabel} · {confirmedRecord.startTime} – {confirmedRecord.endTime}
            </strong>
          </div>
          <div className={styles.summaryRow}>
            <span>Room Reservation</span>
            <strong>
              Entire room
              {confirmedRecord.roomCapacity
                ? ` (${confirmedRecord.roomCapacity} places)`
                : ''}
            </strong>
          </div>
          {confirmedRecord.equipmentBookings?.length > 0 && (
            <div className={styles.summaryRow}>
              <span>Available Equipment</span>
              <strong>
                {confirmedRecord.equipmentBookings.map(
                  (eq) => `${eq.name} ×${eq.bookedQuantity}`
                ).join(', ')}
              </strong>
            </div>
          )}
          <div className={styles.summaryRow}>
            <span>Payment Method</span>
            <strong>{confirmedRecord.paymentMethod || paymentMethod}</strong>
          </div>
          <div className={styles.summaryRow}>
            <span>Transaction</span>
            <strong>
              {confirmedRecord.transactionRecorded
                ? `Recorded (Order #${confirmedRecord.orderId})`
                : 'Pending backend Order/Transaction link'}
            </strong>
          </div>
          <div className={`${styles.summaryRow} ${styles.summaryTotal}`}>
            <span>Total Price</span>
            <strong>${Number(confirmedRecord.totalPrice).toFixed(2)}</strong>
          </div>
        </div>

        <div className={styles.confirmBtns}>
          <button
            type="button"
            onClick={() => {
              downloadCalendarEvent({
                title: `${confirmedRecord.listingType} at ${confirmedRecord.hubName}`,
                dateISO: confirmedRecord.date,
                startHour: confirmedRecord.startHour,
                durationHours: confirmedRecord.durationHours,
                location: confirmedRecord.hubLocation || confirmedRecord.hubName,
                description: `Booking_ID: ${confirmedRecord.bookingId}`,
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
            {categories.map((cat) => (
              <button
                key={cat.categoryId}
                type="button"
                onClick={() => setSelectedCategory(cat.categoryId)}
                className={`${styles.typePill} ${selectedCategory === cat.categoryId ? styles.typePillActive : ''}`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          <div className={styles.tableTypesGrid}>
            {visibleHubs.map((h) => {
              const active = h.hubId === selectedHubId;
              const hubRooms = listedBookings.filter((lb) => lb.hubId === h.hubId);
              const lowestPrice =
                hubRooms.length > 0
                  ? Math.min(...hubRooms.map((r) => Number(r.pricePerHour)))
                  : 12;
              return (
                <button
                  key={h.hubId}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setSelectedHubId(h.hubId);
                    setSelectedListingId(null);
                    setStartHour(null);
                    setEquipmentQtyMap({});
                    setError('');
                  }}
                  className={`${styles.typeCard} ${active ? styles.typeCardActive : ''}`}
                >
                  <div className={styles.typeTop}>
                    <strong className={styles.typeName}>{h.hubName}</strong>
                    <span className={styles.typePrice}>From ${lowestPrice}/hr</span>
                  </div>
                  <p className={styles.typeStudio}>
                    <MapPin size={12} aria-hidden="true" style={{ display: 'inline', marginRight: 4 }} />
                    {h.location}
                  </p>
                  <p className={styles.typeDesc}>{h.summary}</p>
                  <div className={styles.typePills}>
                    <span className={styles.typePill}>
                      {hubRooms.length} Available Room{hubRooms.length === 1 ? '' : 's'}
                    </span>
                    <span className={styles.typePill}>{h.openingHours}</span>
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
                ? `2. Choose Available Room — ${hub.hubName}`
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
              <p>No rooms at {hub.hubName} match the selected category filter.</p>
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
                const active = lb.listingId === listing?.listingId;
                return (
                  <button
                    key={lb.listingId}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setSelectedListingId(lb.listingId);
                      setStartHour(null);
                      setEquipmentQtyMap({});
                      setError('');
                    }}
                    className={`${styles.typeCard} ${active ? styles.typeCardActive : ''}`}
                  >
                    <div className={styles.typeTop}>
                      <strong className={styles.typeName}>{lb.type}</strong>
                      <span className={styles.typePrice}>${lb.pricePerHour}/hr</span>
                    </div>
                    <p className={styles.typeStudio}>{lb.roomName}</p>
                    <p className={styles.typeDesc}>{lb.description}</p>
                    <div className={styles.typePills}>
                      <span className={styles.typePill}>
                        Capacity: {lb.roomCapacity ?? lb.availablePlaces} · whole room
                      </span>
                      <span className={styles.typePill}>ID: {lb.listingId}</span>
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
              min={firstAvailableDateStr}
              max={lastAvailableDateStr}
              value={dateStr}
              disabled={datesLoading || availableDateStrings.length === 0}
              onChange={(e) => {
                const nextValue = e.target.value;
                if (!nextValue) return;
                if (!availableDateStrings.includes(nextValue)) {
                  setError(
                    'The hub has no scheduled session on this date. Please choose an available date.'
                  );
                  return;
                }
                const parsed = new Date(`${nextValue}T00:00:00`);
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

          {datesLoading ? (
            <p className={styles.dateHint}>Loading available dates…</p>
          ) : (
            <>
              {availableDays.length === 0 && (
                <p className={styles.dateHint}>
                  No dates are listed by {hub.hubName} for this room right now. Unlisted dates are closed.
                </p>
              )}
              <div className={styles.dateStrip}>
                {displayDays.map((d) => {
                  const ds = toDateStr(d);
                  const isOpenListed = availableDateStrings.includes(ds);
                  const selected = isOpenListed && ds === dateStr;
                  return (
                    <button
                      key={ds}
                      type="button"
                      disabled={!isOpenListed}
                      title={
                        isOpenListed
                          ? undefined
                          : 'Closed — date not listed by this Hobby Hub'
                      }
                      aria-label={
                        isOpenListed
                          ? ds
                          : `${ds} — Closed, not listed by ${hub.hubName}`
                      }
                      onClick={() => {
                        if (!isOpenListed) return;
                        setSelectedDate(d);
                        setStartHour(null);
                        setError('');
                      }}
                      className={`${styles.dateChip} ${
                        selected ? styles.dateChipSelected : ''
                      } ${!isOpenListed ? styles.dateChipClosed : ''}`}
                    >
                      <span className={styles.chipDay}>
                        {d.toLocaleDateString('en-US', { weekday: 'short' })}
                      </span>
                      <span className={styles.chipNum}>{d.getDate()}</span>
                      <span className={styles.chipMonth}>
                        {d.toLocaleDateString('en-US', { month: 'short' })}
                      </span>
                      {!isOpenListed && (
                        <span className={styles.chipClosedTag}>Closed</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </>
          )}

          <AvailabilityGrid
            allHours={allHours}
            bookedHours={snapshot.fullHours}
            startHour={startHour}
            duration={duration}
            isClosedDay={isClosedDay}
            closedMessage={
              availableDateStrings.length === 0
                ? 'This room has no dates listed by the Hobby Hub right now.'
                : 'This date is closed because it is not listed by this Hobby Hub. Please choose an open listed date.'
            }
            loading={datesLoading || availLoading}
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

            <div className={`${styles.stepperCard} ${styles.roomInfoCard}`}>
              <div className={styles.roomInfoItem}>
                <p className={styles.stepperLabel}>
                  <Users size={14} aria-hidden="true" /> Room Capacity
                </p>
                <p className={styles.roomInfoValue}>
                  {room?.capacity ?? listing?.roomCapacity ?? listing?.availablePlaces ?? 0} places
                </p>
              </div>
              <div className={styles.roomInfoItem}>
                <p className={styles.stepperLabel}>Price per Hour</p>
                <p className={styles.roomInfoValue}>${roomHourlyPrice}/hr</p>
              </div>
            </div>
          </div>
          {hasReservationSelection && (
            <div className={styles.freshReservationActions}>
              <button
                type="button"
                disabled={submitting}
                onClick={handleStartFreshReservation}
                className={styles.secondaryBtn}
              >
                <RotateCcw size={15} aria-hidden="true" />
                <span>Start Fresh Reservation</span>
              </button>
            </div>
          )}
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
                      eq.remainingQuantity,
                      equipmentQtyMap[eq.availableEquipmentId] || 0
                    );
                    return (
                      <div
                        key={eq.availableEquipmentId}
                        className={`${styles.addonCard} ${
                          qty > 0 ? styles.addonCardChecked : ''
                        }`}
                      >
                        <div className={styles.addonInfo}>
                          <strong>{eq.name}</strong>
                          <span>
                            ${eq.pricePerHour}/hr · {eq.remainingQuantity} of {eq.quantity} available
                          </span>
                        </div>
                        <div className={styles.stepperControls}>
                          <button
                            type="button"
                            aria-label={`Remove ${eq.name}`}
                            disabled={qty <= 0}
                            onClick={() =>
                              setEquipmentQty(eq.availableEquipmentId, -1, eq.remainingQuantity)
                            }
                            className={styles.stepBtn}
                          >
                            <Minus size={14} />
                          </button>
                          <span className={styles.stepVal}>{qty}</span>
                          <button
                            type="button"
                            aria-label={`Add ${eq.name}`}
                            disabled={qty >= eq.remainingQuantity}
                            onClick={() =>
                              setEquipmentQty(eq.availableEquipmentId, 1, eq.remainingQuantity)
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
              <strong>{hub ? hub.hubName : 'Select a place first'}</strong>
            </div>
            <div className={styles.summaryRow}>
              <span>Available Room</span>
              <strong>{listing ? `${room?.name} (${listing.type})` : 'Select a room'}</strong>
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
                  <span>
                    Room ({duration}h × ${roomHourlyPrice}/hr)
                  </span>
                  <span>${roomSubtotal.toFixed(2)}</span>
                </div>
                {selectedEquipmentItems.map((eq) => (
                  <div key={eq.availableEquipmentId} className={styles.summaryRow}>
                    <span>
                      {eq.name} (×{eq.bookedQuantity} × {duration}h)
                    </span>
                    <span>
                      ${(eq.pricePerHour * eq.bookedQuantity * duration).toFixed(2)}
                    </span>
                  </div>
                ))}
              </>
            )}
          </div>

          {hub && listing ? (
            <>
              <label className={styles.paymentField}>
                <span>
                  <CreditCard size={14} aria-hidden="true" /> Payment Method
                </span>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className={styles.paymentSelect}
                >
                  {PAYMENT_METHOD_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>

              <div className={styles.summaryTotalBar}>
                <span>Total ({paymentMethod})</span>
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
                  ? `Now choose an available room at ${hub.hubName} to pick your date, hours, and equipment.`
                  : 'Choose an available Hobby Hub place in Step 1, then pick an available room in Step 2.'}
              </p>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
