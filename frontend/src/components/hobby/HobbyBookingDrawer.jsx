import { useEffect } from 'react';
import { X } from 'lucide-react';
import { useHobby } from '../../context/HobbyContext';
import BookingModalStyles from '../BookingModal.module.css';
import TableBookingForm from './TableBookingForm';

export default function HobbyBookingDrawer({ listing, onClose }) {
  const { hubs, rooms } = useHobby();
  const hub = hubs.find((item) => item.Hub_ID === listing.Hub_ID);
  const room = rooms.find((item) => item.Room_ID === listing.Room_ID);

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
        aria-label={`Reserve ${listing.Type}`}
      >
        <header className={BookingModalStyles.drawerHeader}>
          <div>
            <p className={BookingModalStyles.eyebrow}>
              {hub?.Location || 'Hobby Hub'}
            </p>
            <h2 className={BookingModalStyles.title}>{listing.Type}</h2>
            <p className={BookingModalStyles.address}>
              {hub?.Hub_Name || listing.Hub_Name} · {room?.Name || listing.Room_Name}
              {' · '}
              {listing.Available_Places} places · ${listing.Price_per_hour}/hr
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
            initialHubId={listing.Hub_ID}
            initialListingId={listing.Listing_ID}
          />
        </div>
      </section>
    </div>
  );
}
