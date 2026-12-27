import React from 'react';

export interface MobileSplashScreenProps {
  fadingOut: boolean;
  onDismiss: () => void;
  onAnimationReady?: () => void;
}

export const MOBILE_SPLASH_AUTO_DISMISS_MS = 3500;
export const MOBILE_SPLASH_DASHBOARD_PREMOUNT_MS = 2950;
export const MOBILE_SPLASH_FADE_MS = 420;

const SPARKLE_NODES: ReadonlyArray<{
  cls: string;
  left: string;
  top: string;
  size: string;
}> = [
  { cls: 'masjid-sp-1', left: '45.5%', top: '13%', size: '4.4%' },
  { cls: 'masjid-sp-2', left: '21.75%', top: '27.75%', size: '3.8%' },
  { cls: 'masjid-sp-3', left: '76%', top: '27.75%', size: '3.8%' },
  { cls: 'masjid-sp-4', left: '61.25%', top: '34%', size: '4.8%' },
  { cls: 'masjid-sp-5', left: '40.5%', top: '43.25%', size: '3.8%' },
  { cls: 'masjid-sp-6', left: '69.25%', top: '54.5%', size: '4.8%' },
];

export const MobileSplashScreen: React.FC<MobileSplashScreenProps> = React.memo(
  ({ fadingOut, onDismiss, onAnimationReady }) => {
    const [animReady, setAnimReady] = React.useState(false);

    React.useEffect(() => {
      let raf1 = 0;
      let raf2 = 0;
      let startTimer: ReturnType<typeof setTimeout> | null = null;
      raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => {
          startTimer = setTimeout(() => {
            setAnimReady(true);
            onAnimationReady?.();
          }, 50);
        });
      });
      return () => {
        cancelAnimationFrame(raf1);
        cancelAnimationFrame(raf2);
        if (startTimer) clearTimeout(startTimer);
      };
    }, [onAnimationReady]);

    return (
      <div
        data-testid="mobile-splash-screen"
        data-anim-ready={animReady ? 'true' : 'false'}
        role="presentation"
        aria-label="Jama Masjid App Splash Screen"
        onClick={onDismiss}
        className={`masjid-mobile-splash-screen ${animReady ? 'masjid-splash-ready' : ''} fixed inset-0 z-[200] flex flex-col items-center justify-center select-none cursor-pointer overflow-hidden transition-[opacity,transform] duration-[420ms] ease-in-out ${
          fadingOut ? 'opacity-0 scale-[1.015] pointer-events-none' : 'opacity-100 scale-100'
        }`}
      >
        {/* Layer 1: GPU-only ambient warm golden glow */}
        <div className="masjid-mobile-splash-glow" aria-hidden="true" />

        <div className="masjid-mobile-splash-emblem-wrap">
          {/* Layer 2: 100% GPU-Composited Two-Half Clockwise Golden C-Ring (zero CPU stroke-dashoffset repaint) */}
          <div
            data-testid="mobile-splash-ring-arc"
            className="masjid-splash-ring-stage"
            aria-hidden="true"
          >
            {/* Right Half: 0deg -> 180deg clockwise */}
            <div className="masjid-splash-ring-half masjid-splash-ring-half-a">
              <div className="masjid-splash-ring-rotor masjid-splash-ring-rotor-a">
                <svg
                  className="masjid-splash-ring-svg"
                  viewBox="0 0 280 280"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <defs>
                    <linearGradient
                      id="ms-goldRingGrad"
                      x1="140"
                      y1="18"
                      x2="140"
                      y2="262"
                      gradientUnits="userSpaceOnUse"
                    >
                      <stop offset="0%" stopColor="#FFC21A" />
                      <stop offset="55%" stopColor="#F9B310" />
                      <stop offset="100%" stopColor="#F29F05" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M 140 18.5 A 121.5 121.5 0 0 1 137.5 261.5"
                    fill="none"
                    stroke="url(#ms-goldRingGrad)"
                    strokeWidth="21"
                    strokeLinecap="butt"
                  />
                </svg>
              </div>
            </div>

            {/* Left Half: 180deg -> 322deg clockwise */}
            <div className="masjid-splash-ring-half masjid-splash-ring-half-b">
              <div className="masjid-splash-ring-rotor masjid-splash-ring-rotor-b">
                <svg
                  className="masjid-splash-ring-svg"
                  viewBox="0 0 280 280"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <defs>
                    <linearGradient
                      id="ms-goldRingGradB"
                      x1="140"
                      y1="18"
                      x2="140"
                      y2="262"
                      gradientUnits="userSpaceOnUse"
                    >
                      <stop offset="0%" stopColor="#FFC21A" />
                      <stop offset="55%" stopColor="#F9B310" />
                      <stop offset="100%" stopColor="#F29F05" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M 148.5 261.2 A 121.5 121.5 0 0 1 65.2 44.3"
                    fill="none"
                    stroke="url(#ms-goldRingGradB)"
                    strokeWidth="21"
                    strokeLinecap="butt"
                  />
                </svg>
              </div>
            </div>
          </div>

          {/* Layer 3: Isolated GPU Dark Emerald Bottom Crescent */}
          <div className="masjid-splash-gpu-layer masjid-mobile-splash-crescent" aria-hidden="true">
            <svg
              className="masjid-mobile-splash-emblem-svg"
              viewBox="0 0 400 400"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M 94 222
                   A 111 111 0 0 0 316 222
                   A 117 101 0 0 1 94 222 Z"
                fill="#074423"
              />
            </svg>
          </div>

          {/* Layer 4: Isolated GPU Mosque Architecture (rasterized ONCE, animated purely via GPU transform + opacity) */}
          <div className="masjid-splash-gpu-layer masjid-mobile-splash-mosque">
            <svg
              data-testid="mobile-splash-emblem"
              className="masjid-mobile-splash-emblem-svg"
              viewBox="0 0 400 400"
              xmlns="http://www.w3.org/2000/svg"
              role="img"
              aria-label="Jama Masjid Emblem"
            >
              <defs>
                {/* Bulbous Onion Dome 3D Emerald Shading */}
                <linearGradient id="ms-domeGreenGrad" x1="172" y1="185" x2="262" y2="270" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#1E7B46" />
                  <stop offset="48%" stopColor="#0E5A31" />
                  <stop offset="100%" stopColor="#073D20" />
                </linearGradient>

                {/* Minaret Shaft Shading */}
                <linearGradient id="ms-minaretWallGrad" x1="122" y1="0" x2="148" y2="0" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#FFFFFF" />
                  <stop offset="68%" stopColor="#EFF2F0" />
                  <stop offset="100%" stopColor="#DCE2DE" />
                </linearGradient>

                {/* Terracotta Cupola Roof Shading */}
                <linearGradient id="ms-terracottaGrad" x1="196" y1="175" x2="238" y2="195" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#DF543B" />
                  <stop offset="60%" stopColor="#C63D26" />
                  <stop offset="100%" stopColor="#9B2917" />
                </linearGradient>

                {/* Clip Path Inside Inner Circle for Bottom Masjid Facade */}
                <clipPath id="ms-innerRingClip">
                  <circle cx="205" cy="228" r="113" />
                </clipPath>

                {/* Clip Path for Bulbous Onion Dome Ribs */}
                <clipPath id="ms-onionDomeClip">
                  <path
                    d="M 217 195
                       C 214 203, 198 209, 186 221
                       C 172 235, 172 255, 182 269
                       L 252 269
                       C 262 255, 262 235, 248 221
                       C 236 209, 220 203, 217 195 Z"
                  />
                </clipPath>
              </defs>

              {/* Bottom Masjid Facade (Clipped cleanly to inner ring curve) */}
              <g clipPath="url(#ms-innerRingClip)">
                {/* Left Side Wing */}
                <polygon points="104,284 148,277 148,356 104,356" fill="#E3E8E4" />
                <polygon points="102,282 148,275 148,280 102,287" fill="#0B5A30" />
                <path d="M 122 332 L 122 304 Q 130 293 138 304 L 138 332 Z" fill="#094D28" />

                {/* Main Angled Prayer Hall Wing */}
                <polygon points="148,277 278,302 278,356 148,356" fill="#F4F6F4" />
                {/* Green Parapet Cornice */}
                <polygon points="148,275 280,300 280,306 148,281" fill="#0B5A30" />
                <polygon points="148,281 280,306 280,309 148,284" fill="#9E2A22" />

                {/* Pointed Islamic Facade Arches */}
                <path d="M 157 345 L 157 308 Q 164 297 171 308 L 171 345 Z" fill="#094D28" />
                <path d="M 180 348 L 180 312 Q 187 301 194 312 L 194 348 Z" fill="#094D28" />
                <path d="M 203 350 L 203 316 Q 210 305 217 316 L 217 350 Z" fill="#094D28" />
                <path d="M 226 352 L 226 320 Q 233 309 240 320 L 240 352 Z" fill="#094D28" />
                <path d="M 249 354 L 249 324 Q 256 313 263 324 L 263 354 Z" fill="#094D28" />
              </g>

              {/* TWO-TIER CLERESTORY DRUM BELOW DOME */}
              <g>
                {/* Lower Drum Tier */}
                <rect x="180" y="281" width="74" height="12" rx="1" fill="#EFF2F0" />
                <rect x="179" y="280" width="76" height="2.2" fill="#0B5A30" />
                {/* Lower Drum Windows */}
                <g fill="#1F2421">
                  <rect x="183" y="284" width="4" height="7" rx="1.5" />
                  <rect x="191" y="284" width="4.5" height="7" rx="1.5" />
                  <rect x="200" y="284" width="5" height="7" rx="1.5" />
                  <rect x="209.5" y="284" width="5" height="7" rx="1.5" />
                  <rect x="219" y="284" width="5" height="7" rx="1.5" />
                  <rect x="228.5" y="284" width="5" height="7" rx="1.5" />
                  <rect x="237.5" y="284" width="4.5" height="7" rx="1.5" />
                  <rect x="246" y="284" width="4" height="7" rx="1.5" />
                </g>

                {/* Upper Drum Tier */}
                <rect x="178" y="269" width="78" height="11.5" rx="1" fill="#F8FAF9" />
                {/* Red & Green Dome Base Collar Rings */}
                <rect x="178" y="268.5" width="78" height="2.5" fill="#B52B21" />
                <rect x="179" y="266.5" width="76" height="2" fill="#0B5A30" />
                {/* Upper Drum Arched Windows */}
                <g fill="#1F2421">
                  <rect x="181.5" y="272.5" width="4" height="6.5" rx="2" />
                  <rect x="189.5" y="272.5" width="4.5" height="6.5" rx="2" />
                  <rect x="198.5" y="272.5" width="5" height="6.5" rx="2" />
                  <rect x="208" y="272.5" width="5.5" height="6.5" rx="2" />
                  <rect x="218" y="272.5" width="5.5" height="6.5" rx="2" />
                  <rect x="228" y="272.5" width="5" height="6.5" rx="2" />
                  <rect x="237" y="272.5" width="4.5" height="6.5" rx="2" />
                  <rect x="245.5" y="272.5" width="4" height="6.5" rx="2" />
                </g>
              </g>

              {/* BULBOUS ONION / OGEE GREEN DOME */}
              <g>
                {/* Main Bulbous Onion Silhouette */}
                <path
                  d="M 217 195
                     C 214 203, 198 209, 186 221
                     C 172 235, 172 255, 182 269
                     L 252 269
                     C 262 255, 262 235, 248 221
                     C 236 209, 220 203, 217 195 Z"
                  fill="url(#ms-domeGreenGrad)"
                />

                {/* White Vertical Melon Ribs & Subtle Groove Shadows Clipped to Onion Dome */}
                <g clipPath="url(#ms-onionDomeClip)" fill="none">
                  {/* Subtle dark groove lines beside ribs */}
                  <path d="M 217 196 C 209 208, 182 225, 184 269" stroke="#06351B" strokeWidth="3.2" />
                  <path d="M 217 196 C 212 211, 196 229, 197 269" stroke="#06351B" strokeWidth="3.2" />
                  <path d="M 217 196 C 216 213, 211 232, 211 269" stroke="#06351B" strokeWidth="3.2" />
                  <path d="M 217 196 C 219 213, 224 232, 224 269" stroke="#06351B" strokeWidth="3.2" />
                  <path d="M 217 196 C 223 211, 238 229, 237 269" stroke="#06351B" strokeWidth="3.2" />
                  <path d="M 217 196 C 226 208, 252 225, 250 269" stroke="#06351B" strokeWidth="3.2" />

                  {/* Crisp White Vertical Rib Highlights */}
                  <path d="M 217 196 C 208 208, 181 225, 183 269" stroke="#F4F7F5" strokeWidth="1.6" />
                  <path d="M 217 196 C 211 211, 195 229, 196 269" stroke="#F4F7F5" strokeWidth="1.8" />
                  <path d="M 217 196 C 215 213, 210 232, 210 269" stroke="#F4F7F5" strokeWidth="1.9" />
                  <path d="M 217 196 C 218 213, 223 232, 223 269" stroke="#F4F7F5" strokeWidth="1.9" />
                  <path d="M 217 196 C 222 211, 237 229, 236 269" stroke="#F4F7F5" strokeWidth="1.8" />
                  <path d="M 217 196 C 225 208, 251 225, 249 269" stroke="#F4F7F5" strokeWidth="1.6" />
                </g>

                {/* Lantern Neck & Terracotta Tiled Cupola Cap */}
                <rect x="206" y="191" width="22" height="5" rx="1" fill="#F2F4F3" />
                <rect x="205" y="190" width="24" height="1.8" fill="#0B5A30" />
                <g fill="#1F2421">
                  <rect x="208" y="192.2" width="3" height="3.2" rx="0.8" />
                  <rect x="213" y="192.2" width="3.2" height="3.2" rx="0.8" />
                  <rect x="218" y="192.2" width="3.2" height="3.2" rx="0.8" />
                  <rect x="223" y="192.2" width="3" height="3.2" rx="0.8" />
                </g>

                {/* Flared Terracotta Tiled Roof Cap */}
                <path d="M 217 181 L 198 189.5 L 236 189.5 Z" fill="url(#ms-terracottaGrad)" />
                <line x1="203" y1="186.8" x2="231" y2="186.8" stroke="#7A1D10" strokeWidth="0.9" />
                <line x1="208" y1="184.2" x2="226" y2="184.2" stroke="#7A1D10" strokeWidth="0.9" />
                <rect x="197.5" y="189.2" width="39" height="1.6" rx="0.8" fill="#0B5A30" />

                {/* White Tiered Finial Spire & Upward-Facing Silver Crescent */}
                <rect x="215.8" y="167" width="2.4" height="14" fill="#BDC4C0" />
                <ellipse cx="217" cy="179" rx="4.2" ry="2.2" fill="#ECEFED" stroke="#BDC4C0" strokeWidth="0.6" />
                <ellipse cx="217" cy="174.5" rx="3.2" ry="2.4" fill="#F7F9F8" stroke="#BDC4C0" strokeWidth="0.6" />
                <path d="M 217 167 L 214.5 172 L 219.5 172 Z" fill="#B52B21" />
                {/* Upward-Facing Silver Crescent */}
                <path d="M 213.2 162.5 A 4.4 4.4 0 1 0 220.8 162.5 A 3.4 3.4 0 1 1 213.2 162.5 Z" fill="#AEB5B1" />
              </g>

              {/* TALL LEFT MINARET */}
              <g>
                {/* Lower Shaft */}
                <rect x="124" y="232" width="22" height="51" fill="url(#ms-minaretWallGrad)" />
                <line x1="124" y1="258" x2="146" y2="258" stroke="#D2D8D4" strokeWidth="0.9" />

                {/* Lower Balcony */}
                <g>
                  <polygon points="120,231 150,231 146,235 124,235" fill="#0B5A30" />
                  <rect x="118.5" y="224" width="33" height="7" rx="1.2" fill="#F5F7F6" stroke="#0B5A30" strokeWidth="1.2" />
                  <g fill="#0B5A30">
                    <rect x="121" y="225.5" width="2.5" height="4" rx="0.5" />
                    <rect x="125.5" y="225.5" width="2.5" height="4" rx="0.5" />
                    <rect x="130" y="225.5" width="2.5" height="4" rx="0.5" />
                    <rect x="134.5" y="225.5" width="2.5" height="4" rx="0.5" />
                    <rect x="139" y="225.5" width="2.5" height="4" rx="0.5" />
                    <rect x="143.5" y="225.5" width="2.5" height="4" rx="0.5" />
                    <rect x="147.5" y="225.5" width="2" height="4" rx="0.5" />
                  </g>
                  {/* Lower Pavilion Arches */}
                  <rect x="123" y="213" width="24" height="11" fill="#EFF2F0" />
                  <path d="M 125 224 L 125 217 Q 127.5 214.5 130 217 L 130 224 Z" fill="#1E2421" />
                  <path d="M 132.5 224 L 132.5 217 Q 135 214.5 137.5 217 L 137.5 224 Z" fill="#1E2421" />
                  <path d="M 140 224 L 140 217 Q 142.5 214.5 145 217 L 145 224 Z" fill="#1E2421" />
                  {/* Lower Eave */}
                  <polygon points="118,213 152,213 148,209.5 122,209.5" fill="#0B5A30" />
                  <rect x="122" y="208" width="26" height="1.8" fill="#9E2A22" />
                </g>

                {/* Loudspeaker Horn Mounted on Lower Balcony */}
                <g transform="translate(148, 218)">
                  <rect x="-4" y="-2" width="5" height="4" rx="1" fill="#4A524E" />
                  <polygon points="0,-3 7,-7.5 7,7.5 0,3" fill="#2A302D" />
                  <ellipse cx="7.5" cy="0" rx="5.2" ry="7.8" fill="#525A56" stroke="#1E2320" strokeWidth="1.2" />
                  <ellipse cx="7.5" cy="0" rx="3.4" ry="5.4" fill="#1A1F1C" />
                  <circle cx="7.2" cy="0" r="1.6" fill="#7D8681" />
                </g>

                {/* Middle Shaft */}
                <rect x="125.5" y="166" width="19" height="42" fill="url(#ms-minaretWallGrad)" />
                <line x1="125.5" y1="187" x2="144.5" y2="187" stroke="#D2D8D4" strokeWidth="0.9" />

                {/* Upper Balcony */}
                <g>
                  <polygon points="121.5,165 148.5,165 144.5,168.5 125.5,168.5" fill="#0B5A30" />
                  <rect x="120" y="158.5" width="30" height="6.5" rx="1.2" fill="#F5F7F6" stroke="#0B5A30" strokeWidth="1.2" />
                  <g fill="#0B5A30">
                    <rect x="122.5" y="160" width="2.2" height="3.5" rx="0.4" />
                    <rect x="126.5" y="160" width="2.2" height="3.5" rx="0.4" />
                    <rect x="130.5" y="160" width="2.2" height="3.5" rx="0.4" />
                    <rect x="134.5" y="160" width="2.2" height="3.5" rx="0.4" />
                    <rect x="138.5" y="160" width="2.2" height="3.5" rx="0.4" />
                    <rect x="142.5" y="160" width="2.2" height="3.5" rx="0.4" />
                    <rect x="146" y="160" width="2" height="3.5" rx="0.4" />
                  </g>
                  {/* Upper Pavilion Arches */}
                  <rect x="124" y="148" width="22" height="10.5" fill="#EFF2F0" />
                  <path d="M 126 158.5 L 126 152 Q 128.2 149.5 130.5 152 L 130.5 158.5 Z" fill="#1E2421" />
                  <path d="M 132.8 158.5 L 132.8 152 Q 135 149.5 137.2 152 L 137.2 158.5 Z" fill="#1E2421" />
                  <path d="M 139.5 158.5 L 139.5 152 Q 141.8 149.5 144 152 L 144 158.5 Z" fill="#1E2421" />
                  {/* Upper Eave */}
                  <polygon points="119.5,148 150.5,148 146.5,144.5 123.5,144.5" fill="#0B5A30" />
                  <rect x="123.5" y="143" width="23" height="1.8" fill="#9E2A22" />
                </g>

                {/* Upper Neck with Red Chevron / Zigzag Band */}
                <rect x="127" y="109" width="16" height="34" fill="url(#ms-minaretWallGrad)" />
                <g fill="none" stroke="#9E2A22" strokeWidth="2.2" strokeLinejoin="miter">
                  <polyline points="127,121 130.2,117.5 133.4,121 136.6,117.5 139.8,121 143,117.5" />
                  <polyline points="127,126.5 130.2,123 133.4,126.5 136.6,123 139.8,126.5 143,123" />
                  <polyline points="127,132 130.2,128.5 133.4,132 136.6,128.5 139.8,132 143,128.5" />
                </g>

                {/* Top Minaret Lantern & Cupola */}
                <rect x="124" y="105.5" width="22" height="3.5" rx="1" fill="#0B5A30" />
                <rect x="125" y="103.8" width="20" height="1.8" fill="#9E2A22" />
                <rect x="126.5" y="96" width="17" height="7.8" fill="#EFF2F0" />
                <g fill="#1E2421">
                  <rect x="128.5" y="97.5" width="2.6" height="5" rx="1" />
                  <rect x="133.7" y="97.5" width="2.6" height="5" rx="1" />
                  <rect x="138.9" y="97.5" width="2.6" height="5" rx="1" />
                </g>
                <polygon points="123.5,96 146.5,96 143.5,93 126.5,93" fill="#0B5A30" />
                <rect x="126.5" y="91.4" width="17" height="1.8" fill="#9E2A22" />

                {/* Top Minaret Dome & Spire */}
                <path d="M 127.5 91.4 C 127.5 83.5, 142.5 83.5, 142.5 91.4 Z" fill="#EFF2F0" stroke="#BFC6C2" strokeWidth="0.6" />
                <rect x="134.1" y="75" width="1.8" height="9" fill="#9E2A22" />
                <ellipse cx="135" cy="82.5" rx="2.6" ry="1.5" fill="#9E2A22" />
                <circle cx="135" cy="78.5" r="1.8" fill="#ECEFED" stroke="#9E2A22" strokeWidth="0.7" />
                <path d="M 135 72 L 133.5 76 L 136.5 76 Z" fill="#9E2A22" />
              </g>
            </svg>
          </div>

          {/* Layer 5: Six Isolated GPU Four-Point Emerald Sparkles */}
          {SPARKLE_NODES.map((sp) => (
            <div
              key={sp.cls}
              aria-hidden="true"
              className={`masjid-mobile-splash-sparkle ${sp.cls}`}
              style={{ left: sp.left, top: sp.top, width: sp.size, height: sp.size }}
            >
              <svg viewBox="0 0 20 20" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
                <path d="M 10 1 Q 10 10 19 10 Q 10 10 10 19 Q 10 10 1 10 Q 10 10 10 1 Z" fill="#0A4F2B" />
              </svg>
            </div>
          ))}
        </div>

        <div className="masjid-mobile-splash-title-block">
          <h1 className="masjid-mobile-splash-title">Jama Masjid App</h1>
        </div>
      </div>
    );
  }
);

MobileSplashScreen.displayName = 'MobileSplashScreen';
