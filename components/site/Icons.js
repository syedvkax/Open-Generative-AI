// Small line icons for the website. 24×24, inherit currentColor.
const P = {
  image: <><rect x="3" y="4" width="18" height="16" rx="3" /><circle cx="9" cy="10" r="2" /><path d="M21 16l-5-5-9 9" /></>,
  video: <><rect x="2.5" y="5" width="14" height="14" rx="3" /><path d="M16.5 10l5-3v10l-5-3" /></>,
  audio: <><path d="M4 10v4M8 7v10M12 4v16M16 8v8M20 11v2" /></>,
  lips: <><path d="M3 12c2-3 5-5 9-2 4-3 7-1 9 2-2 4-5 6-9 6s-7-2-9-6z" /><path d="M3 12h18" /></>,
  film: <><rect x="3" y="3" width="18" height="18" rx="3" /><path d="M7 3v18M17 3v18M3 8h4M3 16h4M17 8h4M17 16h4" /></>,
  megaphone: <><path d="M3 10v4a1 1 0 001 1h3l6 4V5L7 9H4a1 1 0 00-1 1z" /><path d="M17 8a5 5 0 010 8" /></>,
  scissors: <><circle cx="6" cy="6" r="3" /><circle cx="6" cy="18" r="3" /><path d="M8.5 7.5L20 18M8.5 16.5L20 6" /></>,
  layers: <><path d="M12 3l9 5-9 5-9-5 9-5z" /><path d="M3 13l9 5 9-5" /></>,
  motion: <><circle cx="13" cy="4.5" r="2" /><path d="M9 21l2.5-6.5L14 17v4M7 11l3-3 4 1 3 3M11.5 14.5L13 9" /></>,
  shop: <><path d="M4 8h16l-1 12H5L4 8z" /><path d="M9 8V6a3 3 0 016 0v2" /></>,
  phone: <><rect x="6" y="2.5" width="12" height="19" rx="3" /><path d="M10 18h4" /></>,
  play: <><rect x="2.5" y="5" width="19" height="14" rx="4" /><path d="M10 9l5 3-5 3V9z" /></>,
  briefcase: <><rect x="3" y="7" width="18" height="13" rx="2.5" /><path d="M9 7V5a2 2 0 012-2h2a2 2 0 012 2v2M3 13h18" /></>,
  globe: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18" /></>,
  search: <><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></>,
  check: <><path d="M5 12.5l4.5 4.5L19 7.5" /></>,
  chevron: <><path d="M6 9l6 6 6-6" /></>,
};

export default function Icon({ name, size = 20, strokeWidth = 1.8, className, style }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round"
      aria-hidden="true" focusable="false" className={className} style={style}>
      {P[name]}
    </svg>
  );
}

export function LogoMark({ className }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="tiLogo" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7c5cff" />
          <stop offset="1" stopColor="#22d3ee" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill="url(#tiLogo)" />
      <circle cx="11" cy="12" r="3.4" fill="#fff" fillOpacity=".95" />
      <circle cx="21" cy="12" r="3.4" fill="#fff" fillOpacity=".75" />
      <circle cx="16" cy="21" r="3.4" fill="#fff" />
      <path d="M11 12L16 21L21 12" stroke="#fff" strokeOpacity=".5" strokeWidth="1.2" fill="none" />
    </svg>
  );
}
