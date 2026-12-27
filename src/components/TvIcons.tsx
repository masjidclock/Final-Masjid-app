import React, { useId } from 'react';
import {
  Sun,
  Cloud,
  CloudFog,
  CloudRain,
  CloudLightning,
  Snowflake,
} from 'lucide-react';
import type { WeatherCondition } from './MasjidThemePack';

export const SunriseIcon = React.memo(({ className = 'w-5 h-5' }: { className?: string }) => {
  const gradId = useId();
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFF785" />
          <stop offset="100%" stopColor="#FFA000" />
        </linearGradient>
      </defs>
      <path d="M2.5 19h19" stroke="#FFC933" strokeWidth="2.2" strokeLinecap="round" />
      <path
        d="M6.5 19a5.5 5.5 0 0 1 11 0Z"
        fill={`url(#${gradId})`}
        stroke="#FFC933"
        strokeWidth="1.2"
      />
      <path
        d="M4 14l2 1m14-1l-2 1M5 9l2 1.8m12-1.8l-2 1.8"
        stroke="#FFD54F"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <path
        d="M12 11.5V3m-3.2 3.2L12 3l3.2 3.2"
        stroke="#FFF9A6"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
});

export const SunsetIcon = React.memo(({ className = 'w-5 h-5' }: { className?: string }) => {
  const gradId = useId();
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFB075" />
          <stop offset="100%" stopColor="#FF4D00" />
        </linearGradient>
      </defs>
      <path d="M2.5 19h19" stroke="#FF7A30" strokeWidth="2.2" strokeLinecap="round" />
      <path
        d="M6.5 19a5.5 5.5 0 0 1 11 0Z"
        fill={`url(#${gradId})`}
        stroke="#FF7A30"
        strokeWidth="1.2"
      />
      <path
        d="M4 14l2 1m14-1l-2 1M5 9l2 1.8m12-1.8l-2 1.8"
        stroke="#FF9E66"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <path
        d="M12 3v8.5m-3.2-3.2L12 11.5l3.2-3.2"
        stroke="#FFD1B3"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
});

export const WeatherConditionGlyph = React.memo(function WeatherConditionGlyph({
  condition,
  className = 'w-4 h-4',
}: {
  condition: WeatherCondition;
  className?: string;
}) {
  switch (condition) {
    case 'clear':
      return <Sun className={`${className} text-amber-300`} />;
    case 'cloudy':
      return <Cloud className={`${className} text-slate-200`} />;
    case 'mist':
      return <CloudFog className={`${className} text-slate-200`} />;
    case 'rain':
      return <CloudRain className={`${className} text-sky-300`} />;
    case 'storm':
      return <CloudLightning className={`${className} text-indigo-300`} />;
    case 'snow':
      return <Snowflake className={`${className} text-cyan-200`} />;
  }
});
