// Generated cover art for a model card: the same name always gives the same
// picture. Pure SVG, no images to load, works on server and client.

function hash(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function rand(seed) {
  let s = seed || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

// Hue pairs that sit well on the dark site.
const PALETTES = [
  [258, 190], [280, 330], [200, 160], [235, 300], [170, 250],
  [320, 20], [210, 265], [30, 330], [150, 200], [265, 215],
];

const KIND = {
  'text-to-image': 'image', 'image-editing': 'image',
  'text-to-video': 'video', 'image-to-video': 'video', 'video-to-video': 'video',
  'lip-sync': 'face', audio: 'audio', motion: 'motion',
};

export default function ModelArt({ name = '', category = '', seedExtra = '' }) {
  const seed = hash(`${name}|${seedExtra}`);
  const r = rand(seed);
  const [h1, h2] = PALETTES[seed % PALETTES.length];
  const id = `ma${seed.toString(36)}${category.length}`;
  const kind = KIND[category] || 'image';
  const variant = (seed >>> 4) % 4;
  const c1 = `hsl(${h1} 85% 62%)`;
  const c2 = `hsl(${h2} 85% 58%)`;
  const c3 = `hsl(${(h1 + h2) / 2} 70% 40%)`;

  const bx = 60 + r() * 200, by = 40 + r() * 120;
  const cx = 160 + r() * 140, cy = 80 + r() * 100;

  let pattern = null;
  if (variant === 0) {
    // Flowing bands
    pattern = Array.from({ length: 7 }, (_, i) => {
      const y = 30 + i * 26 + r() * 10;
      const a = 14 + r() * 22;
      return (
        <path key={i} d={`M-10 ${y} C 80 ${y - a}, 160 ${y + a}, 240 ${y} S 360 ${y - a}, 410 ${y}`}
          fill="none" stroke={i % 2 ? c1 : c2} strokeOpacity={0.18 + i * 0.05} strokeWidth={1.5 + r() * 2.5} />
      );
    });
  } else if (variant === 1) {
    // Offset rings
    pattern = Array.from({ length: 8 }, (_, i) => (
      <circle key={i} cx={cx} cy={cy} r={18 + i * 17} fill="none" stroke={i % 2 ? c2 : c1}
        strokeOpacity={0.5 - i * 0.05} strokeWidth={i === 2 ? 3 : 1.2} />
    ));
  } else if (variant === 2) {
    // Facets
    pattern = Array.from({ length: 9 }, (_, i) => {
      const x = r() * 400, y = r() * 250, s = 40 + r() * 90;
      return <polygon key={i} points={`${x},${y} ${x + s},${y + s * 0.3} ${x + s * 0.3},${y + s}`}
        fill={i % 2 ? c1 : c2} fillOpacity={0.08 + r() * 0.2} />;
    });
  } else {
    // Dot field, fading out from a bright centre
    pattern = (
      <>
        <defs>
          <pattern id={`${id}p`} width="16" height="16" patternUnits="userSpaceOnUse">
            <circle cx="8" cy="8" r="2" fill={c2} />
          </pattern>
          <radialGradient id={`${id}m`} cx={cx / 400} cy={cy / 250} r="0.55">
            <stop offset="0" stopColor="#fff" stopOpacity=".9" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
          <mask id={`${id}k`}><rect width="400" height="250" fill={`url(#${id}m)`} /></mask>
        </defs>
        <rect width="400" height="250" fill={`url(#${id}p)`} mask={`url(#${id}k)`} />
        <circle cx={cx} cy={cy} r="46" fill="none" stroke={c1} strokeOpacity=".5" />
      </>
    );
  }

  let motif = null;
  if (kind === 'video') {
    motif = (
      <g>
        <rect x="0" y="0" width="400" height="16" fill="#000" fillOpacity=".35" />
        <rect x="0" y="234" width="400" height="16" fill="#000" fillOpacity=".35" />
        {Array.from({ length: 20 }, (_, i) => (
          <g key={i} fill="#fff" fillOpacity=".18">
            <rect x={6 + i * 20} y="5" width="9" height="6" rx="1.5" />
            <rect x={6 + i * 20} y="239" width="9" height="6" rx="1.5" />
          </g>
        ))}
        <circle cx="200" cy="125" r="24" fill="#06070d" fillOpacity=".45" stroke="#fff" strokeOpacity=".5" />
        <path d="M193 113 L212 125 L193 137 Z" fill="#fff" fillOpacity=".9" />
      </g>
    );
  } else if (kind === 'audio') {
    motif = (
      <g>
        {Array.from({ length: 38 }, (_, i) => {
          const hgt = 8 + Math.abs(Math.sin(i * 0.55 + seed)) * 70 * (0.5 + r() * 0.6);
          return <rect key={i} x={12 + i * 10} y={125 - hgt / 2} width="5" height={hgt} rx="2.5" fill={i % 3 ? c1 : c2} fillOpacity=".75" />;
        })}
      </g>
    );
  } else if (kind === 'face') {
    motif = (
      <g fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="2">
        <ellipse cx="200" cy="118" rx="44" ry="54" />
        <path d="M178 142 Q200 158 222 142" />
        <path d="M184 146 Q200 152 216 146" strokeOpacity=".35" />
        <circle cx="184" cy="108" r="3" fill="#fff" fillOpacity=".6" />
        <circle cx="216" cy="108" r="3" fill="#fff" fillOpacity=".6" />
      </g>
    );
  } else if (kind === 'motion') {
    motif = (
      <g fill="none" stroke="#fff" strokeOpacity=".6" strokeWidth="3" strokeLinecap="round">
        <circle cx="200" cy="70" r="12" />
        <path d="M200 84 L196 140 M196 140 L178 190 M196 140 L222 186 M198 100 L170 122 M198 100 L232 92" />
        <path d="M150 200 Q200 214 250 200" strokeOpacity=".25" strokeDasharray="4 6" />
      </g>
    );
  }

  return (
    <svg viewBox="0 0 400 250" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={`${id}a`} cx={bx / 400} cy={by / 250} r="0.7">
          <stop offset="0" stopColor={c1} stopOpacity=".85" />
          <stop offset="1" stopColor={c1} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}b`} cx={cx / 400} cy={cy / 250} r="0.6">
          <stop offset="0" stopColor={c2} stopOpacity=".75" />
          <stop offset="1" stopColor={c2} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}c`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#0b0d1a" />
          <stop offset="1" stopColor={c3} stopOpacity=".35" />
        </linearGradient>
      </defs>
      <rect width="400" height="250" fill={`url(#${id}c)`} />
      <rect width="400" height="250" fill={`url(#${id}a)`} />
      <rect width="400" height="250" fill={`url(#${id}b)`} />
      {pattern}
      {motif}
    </svg>
  );
}
