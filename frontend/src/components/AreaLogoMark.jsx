/**
 * Pure-SVG geometric AREA emblem (open book folios + warm amber reading arch + botanical leaf).
 * Supports both the navbar/footer badge variant and monochrome amber foil cover engraving.
 */
export default function AreaLogoMark({
  size = 40,
  variant = 'brand',
  className = '',
}) {
  const isFoil = variant === 'amber';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {!isFoil ? (
        <>
          <rect
            x="1.5"
            y="1.5"
            width="37"
            height="37"
            rx="10"
            fill="var(--area-brown)"
            stroke="#D5851F"
            strokeWidth="1.5"
          />
          <rect
            x="4"
            y="4"
            width="32"
            height="32"
            rx="7.5"
            stroke="#E9A14B"
            strokeOpacity="0.35"
            strokeWidth="0.85"
          />
        </>
      ) : (
        <circle
          cx="20"
          cy="20"
          r="18"
          stroke="#D5851F"
          strokeOpacity="0.55"
          strokeWidth="1.15"
        />
      )}

      {/* Open book left and right folio pages */}
      <path
        d="M9.5 27.5V15.5C9.5 14.3 10.4 13.4 11.6 13.6C14.7 14.1 17.6 15.2 20 17C22.4 15.2 25.3 14.1 28.4 13.6C29.6 13.4 30.5 14.3 30.5 15.5V27.5C30.5 28.4 29.7 29.1 28.8 29C25.5 28.5 22.5 29.3 20 30.8C17.5 29.3 14.5 28.5 11.2 29C10.3 29.1 9.5 28.4 9.5 27.5Z"
        stroke={isFoil ? '#D5851F' : '#F2E8DA'}
        strokeWidth="1.8"
        strokeLinejoin="round"
        fill={isFoil ? 'none' : 'rgba(242, 232, 218, 0.08)'}
      />

      {/* Center book spine crease */}
      <path
        d="M20 17V30.5"
        stroke="#D5851F"
        strokeWidth="1.7"
        strokeLinecap="round"
      />

      {/* Rising amber warmth / lamp halo */}
      <path
        d="M15.2 12.2C16.4 9.9 18.1 8.8 20 8.8C21.9 8.8 23.6 9.9 24.8 12.2"
        stroke={isFoil ? '#E9A14B' : '#D5851F'}
        strokeWidth="1.6"
        strokeLinecap="round"
      />

      {/* Subtle botanical leaf crest above center spine */}
      <path
        d="M20 13.8C20 11.3 21.8 9.6 24.1 9.6C24.1 11.9 22.4 13.8 20 13.8Z"
        fill={isFoil ? '#D5851F' : '#87A96B'}
      />
      <circle
        cx="20"
        cy="7.4"
        r="1.3"
        fill="#E9A14B"
      />
    </svg>
  );
}
