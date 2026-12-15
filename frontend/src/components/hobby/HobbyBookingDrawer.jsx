import { useEffect } from 'react';
import { X } from 'lucide-react';
import { useHobby } from '../../context/HobbyContext';
import BookingModalStyles from '../BookingModal.module.css';
import TableBookingForm from './TableBookingForm';

export default function HobbyBookingDrawer({ listing, onClose }) {
  const { hubs, rooms } = useHobby();
  const hub = hubs.find((item) => item.hubId === listing.hubId);
  const room = rooms.find((item) => item.roomId === listing.roomId);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  return (
    <div className={BookingModalStyles.backdrop}>
      <div
        className={BookingModalStyles.overlayClick}
        onClick={onClose}
        aria-hidden="true"
      />
      <section
        className={BookingModalStyles.drawer}
        role="dialog"
        aria-modal="true"
        aria-label={`Reserve ${listing.type}`}
      >
        <header className={BookingModalStyles.drawerHeader}>
          <div>
            <p className={BookingModalStyles.eyebrow}>
              {hub?.location || 'Hobby Hub'}
            </p>
            <h2 className={BookingModalStyles.title}>{listing.type}</h2>
            <p className={BookingModalStyles.address}>
              {hub?.hubName || listing.hubName} · {room?.name || listing.roomName}
              {' · '}
              {listing.availablePlaces} places · ${listing.pricePerHour}/hr
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={BookingModalStyles.closeBtn}
            aria-label="Close room booking"
          >
            <X size={18} />
          </button>
        </header>
        <div className={BookingModalStyles.drawerBody}>
          <TableBookingForm
            drawer
            initialHubId={listing.hubId}
            initialListingId={listing.listingId}
          />
        </div>
      </section>
    </div>
  );
}
