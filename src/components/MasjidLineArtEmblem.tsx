import React from 'react';

export const GoogleGIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5 shrink-0' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.49 12.27c0-.79-.07-1.55-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.45 1.14-4.06 1.14-3.12 0-5.77-2.11-6.71-4.95H1.29v3.1A12 12 0 0 0 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.29 14.28A7.2 7.2 0 0 1 4.91 12c0-.79.14-1.56.38-2.28v-3.1H1.29A12 12 0 0 0 0 12c0 1.94.46 3.77 1.29 5.38l4-3.1z"
    />
    <path
      fill="#EA4335"
      d="M12 4.77c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0 7.31 0 3.25 2.69 1.29 6.62l4 3.1c.94-2.84 3.59-4.95 6.71-4.95z"
    />
  </svg>
);

/**
 * Minimalist single-stroke Mosque Dome & Warm Crescent line-art illustration
 * crafted for the full-screen Jama Masjid login experience across Day, Golden, and Night themes.
 */
export const MasjidLineArtEmblem: React.FC<{
  skyTheme: 'day' | 'golden' | 'night';
  className?: string;
}> = ({ skyTheme, className = 'w-40 h-32' }) => {
  const strokeColor = skyTheme === 'night' ? '#F3F4F6' : '#0F172A';
  const accentFill = skyTheme === 'night' ? '#3B92D6' : '#1767B4';

  return (
    <svg
      viewBox="0 0 200 148"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Minimal blue crescent accent */}
      <circle cx="100" cy="34" r="14" fill={accentFill} opacity="0.92" />
      <circle
        cx="106"
        cy="30"
        r="11.5"
        fill={skyTheme === 'night' ? '#0A1428' : '#EFF6FD'}
      />

      {/* Continuous organic single-stroke Mosque Dome, Minarets & Arch */}
      <path
        d="M34 124H166"
        stroke={strokeColor}
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      {/* Left slender minaret */}
      <path
        d="M52 124V76C52 72 55 68 58 65C61 68 64 72 64 76V124"
        stroke={strokeColor}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M58 58V65"
        stroke={strokeColor}
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      {/* Right slender minaret */}
      <path
        d="M136 124V76C136 72 139 68 142 65C145 68 148 72 148 76V124"
        stroke={strokeColor}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M142 58V65"
        stroke={strokeColor}
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      {/* Central scalloped dome & arched doorway */}
      <path
        d="M68 124V94C68 75 84 64 100 54C116 64 132 75 132 94V124"
        stroke={strokeColor}
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M88 124V104C88 96 94 91 100 87C106 91 112 96 112 104V124"
        stroke={strokeColor}
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Subtle geometric finial dot */}
      <circle cx="100" cy="51" r="2.2" fill={strokeColor} />
    </svg>
  );
};
