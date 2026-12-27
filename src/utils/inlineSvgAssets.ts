/**
 * Pure inline SVG data URI assets used across the app so zero binary image/media files
 * are required in the repository while keeping all UI views, posters, and slides crisp.
 */

const encodeSvg = (svg: string): string =>
  `data:image/svg+xml;utf8,${encodeURIComponent(svg.replace(/\s+/g, ' ').trim())}`;

export const MASJID_LOGO_SVG_URI = encodeSvg(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0b4a34"/>
      <stop offset="100%" stop-color="#04261a"/>
    </linearGradient>
    <linearGradient id="gold" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#f7d358"/>
      <stop offset="100%" stop-color="#d49b1a"/>
    </linearGradient>
  </defs>
  <circle cx="64" cy="64" r="60" fill="url(#g)" stroke="url(#gold)" stroke-width="4"/>
  <path d="M64 26c-3 8-14 14-14 26h28c0-12-11-18-14-26z" fill="url(#gold)"/>
  <rect x="62.5" y="18" width="3" height="9" rx="1.5" fill="url(#gold)"/>
  <circle cx="64" cy="17" r="3" fill="url(#gold)"/>
  <rect x="34" y="54" width="60" height="36" rx="4" fill="#f7f2e3"/>
  <path d="M54 90V72a10 10 0 0 1 20 0v18z" fill="#0b4a34"/>
  <rect x="26" y="42" width="10" height="48" rx="2" fill="url(#gold)"/>
  <path d="M31 32l-5 10h10z" fill="url(#gold)"/>
  <rect x="92" y="42" width="10" height="48" rx="2" fill="url(#gold)"/>
  <path d="M97 32l-5 10h10z" fill="url(#gold)"/>
  <rect x="22" y="90" width="84" height="6" rx="3" fill="url(#gold)"/>
</svg>
`);

export const BG_NIGHT_SVG_URI = encodeSvg(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720">
  <defs>
    <radialGradient id="sky" cx="50%" cy="20%" r="85%">
      <stop offset="0%" stop-color="#0d3b2b"/>
      <stop offset="55%" stop-color="#062118"/>
      <stop offset="100%" stop-color="#020c09"/>
    </radialGradient>
    <radialGradient id="glow" cx="72%" cy="22%" r="35%">
      <stop offset="0%" stop-color="#f5c518" stop-opacity="0.18"/>
      <stop offset="100%" stop-color="#f5c518" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1280" height="720" fill="url(#sky)"/>
  <rect width="1280" height="720" fill="url(#glow)"/>
  <path d="M0 640 L120 640 L120 560 L150 530 L180 560 L180 640 L360 640 C360 540 460 470 640 470 C820 470 920 540 920 640 L1100 640 L1100 560 L1130 530 L1160 560 L1160 640 L1280 640 L1280 720 L0 720 Z" fill="#03120c" opacity="0.72"/>
</svg>
`);

export const BG_COUNTDOWN_SVG_URI = encodeSvg(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720">
  <defs>
    <radialGradient id="cd" cx="50%" cy="45%" r="75%">
      <stop offset="0%" stop-color="#14533d"/>
      <stop offset="55%" stop-color="#07261c"/>
      <stop offset="100%" stop-color="#020a07"/>
    </radialGradient>
  </defs>
  <rect width="1280" height="720" fill="url(#cd)"/>
  <circle cx="640" cy="360" r="240" fill="none" stroke="#f5c518" stroke-opacity="0.12" stroke-width="2"/>
  <circle cx="640" cy="360" r="320" fill="none" stroke="#f5c518" stroke-opacity="0.06" stroke-width="1"/>
</svg>
`);

export const BG_NAMAZ_SVG_URI = encodeSvg(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720">
  <defs>
    <linearGradient id="nm" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#083024"/>
      <stop offset="50%" stop-color="#041913"/>
      <stop offset="100%" stop-color="#010907"/>
    </linearGradient>
  </defs>
  <rect width="1280" height="720" fill="url(#nm)"/>
</svg>
`);

export const BG_SEHRI_SVG_URI = encodeSvg(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720">
  <defs>
    <linearGradient id="sh" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#0b1b3a"/>
      <stop offset="55%" stop-color="#142d52"/>
      <stop offset="100%" stop-color="#2c2e48"/>
    </linearGradient>
  </defs>
  <rect width="1280" height="720" fill="url(#sh)"/>
  <circle cx="960" cy="170" r="56" fill="#fef3c7" opacity="0.22"/>
</svg>
`);

export const BG_IFTAR_SVG_URI = encodeSvg(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720">
  <defs>
    <linearGradient id="if" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#1f172b"/>
      <stop offset="48%" stop-color="#6b341c"/>
      <stop offset="100%" stop-color="#c06c28"/>
    </linearGradient>
  </defs>
  <rect width="1280" height="720" fill="url(#if)"/>
  <circle cx="640" cy="490" r="90" fill="#fde68a" opacity="0.28"/>
</svg>
`);

export const BG_MISTY_CANOPY_SVG_URI = encodeSvg(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720">
  <defs>
    <linearGradient id="mc" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#10251f"/>
      <stop offset="45%" stop-color="#1c3f35"/>
      <stop offset="100%" stop-color="#091512"/>
    </linearGradient>
    <radialGradient id="mist" cx="50%" cy="25%" r="60%">
      <stop offset="0%" stop-color="#b7e4c7" stop-opacity="0.2"/>
      <stop offset="100%" stop-color="#b7e4c7" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1280" height="720" fill="url(#mc)"/>
  <rect width="1280" height="720" fill="url(#mist)"/>
</svg>
`);

export const SPLASH_POSTER_SVG_URI = BG_NIGHT_SVG_URI;

export const POSTER_QR_PLACEHOLDER_SVG_URI = encodeSvg(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240">
  <rect width="240" height="240" rx="16" fill="#ffffff"/>
  <rect x="20" y="20" width="60" height="60" rx="6" fill="none" stroke="#0b4a34" stroke-width="10"/>
  <rect x="38" y="38" width="24" height="24" rx="2" fill="#0b4a34"/>
  <rect x="160" y="20" width="60" height="60" rx="6" fill="none" stroke="#0b4a34" stroke-width="10"/>
  <rect x="178" y="38" width="24" height="24" rx="2" fill="#0b4a34"/>
  <rect x="20" y="160" width="60" height="60" rx="6" fill="none" stroke="#0b4a34" stroke-width="10"/>
  <rect x="38" y="178" width="24" height="24" rx="2" fill="#0b4a34"/>
  <rect x="100" y="26" width="14" height="14" fill="#0b4a34"/>
  <rect x="122" y="26" width="14" height="14" fill="#0b4a34"/>
  <rect x="100" y="48" width="14" height="14" fill="#0b4a34"/>
  <rect x="100" y="100" width="40" height="40" rx="8" fill="#0b4a34"/>
  <circle cx="120" cy="120" r="11" fill="#f5c518"/>
  <rect x="160" y="100" width="18" height="18" fill="#0b4a34"/>
  <rect x="188" y="100" width="18" height="18" fill="#0b4a34"/>
  <rect x="160" y="130" width="18" height="18" fill="#0b4a34"/>
  <rect x="196" y="148" width="24" height="24" fill="#0b4a34"/>
  <rect x="160" y="182" width="22" height="22" fill="#0b4a34"/>
  <rect x="198" y="188" width="22" height="22" fill="#0b4a34"/>
  <rect x="104" y="164" width="18" height="18" fill="#0b4a34"/>
  <rect x="128" y="192" width="18" height="18" fill="#0b4a34"/>
  <text x="120" y="228" font-family="sans-serif" font-size="11" font-weight="700" text-anchor="middle" fill="#0b4a34">QR Placeholder</text>
</svg>
`);

export const POSTER_PHONE_PLACEHOLDER_SVG_URI = encodeSvg(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 560">
  <defs>
    <linearGradient id="ph" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#f7d794"/>
      <stop offset="42%" stop-color="#fff8e7"/>
      <stop offset="100%" stop-color="#e8f5ee"/>
    </linearGradient>
  </defs>
  <rect width="260" height="560" fill="url(#ph)"/>
  <circle cx="205" cy="70" r="24" fill="#f5c518" opacity="0.65"/>
  <text x="130" y="102" font-family="sans-serif" font-size="15" font-weight="800" text-anchor="middle" fill="#0b4a34">Jama Masjid App</text>
  <text x="130" y="138" font-family="sans-serif" font-size="30" font-weight="800" text-anchor="middle" fill="#1e293b">04:26 PM</text>
  <rect x="18" y="176" width="224" height="92" rx="16" fill="#ffffff" stroke="#d1fae5" stroke-width="2"/>
  <text x="34" y="210" font-family="sans-serif" font-size="13" font-weight="700" fill="#0b4a34">MAGHRIB</text>
  <text x="34" y="242" font-family="sans-serif" font-size="22" font-weight="800" fill="#0f172a">05:14 PM</text>
  <rect x="18" y="286" width="106" height="72" rx="14" fill="#ecfdf5"/>
  <text x="71" y="316" font-family="sans-serif" font-size="11" font-weight="700" text-anchor="middle" fill="#065f46">FAJR</text>
  <text x="71" y="340" font-family="sans-serif" font-size="14" font-weight="800" text-anchor="middle" fill="#0f172a">05:10 AM</text>
  <rect x="136" y="286" width="106" height="72" rx="14" fill="#ecfdf5"/>
  <text x="189" y="316" font-family="sans-serif" font-size="11" font-weight="700" text-anchor="middle" fill="#065f46">DHUHR</text>
  <text x="189" y="340" font-family="sans-serif" font-size="14" font-weight="800" text-anchor="middle" fill="#0f172a">01:00 PM</text>
  <rect x="18" y="372" width="106" height="72" rx="14" fill="#ecfdf5"/>
  <text x="71" y="402" font-family="sans-serif" font-size="11" font-weight="700" text-anchor="middle" fill="#065f46">ASR</text>
  <text x="71" y="426" font-family="sans-serif" font-size="14" font-weight="800" text-anchor="middle" fill="#0f172a">03:35 PM</text>
  <rect x="136" y="372" width="106" height="72" rx="14" fill="#fef3c7"/>
  <text x="189" y="402" font-family="sans-serif" font-size="11" font-weight="700" text-anchor="middle" fill="#92400e">ISHA</text>
  <text x="189" y="426" font-family="sans-serif" font-size="14" font-weight="800" text-anchor="middle" fill="#0f172a">07:15 PM</text>
  <rect x="0" y="508" width="260" height="52" fill="#0b4a34"/>
  <text x="130" y="540" font-family="sans-serif" font-size="12" font-weight="700" text-anchor="middle" fill="#f7d358">Home • Calendar • Alerts</text>
</svg>
`);
