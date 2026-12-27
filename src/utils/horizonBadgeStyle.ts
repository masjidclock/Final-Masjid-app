import type { MasjidHorizonVariant } from './masjidHorizonTheme';

export interface HorizonPrayerBadgeVisual {
  background: string;
  borderColor: string;
  color: string;
  boxShadow: string;
  dotColor: string;
}

/**
 * Resolves harmonized, high-contrast badge styling for the bottom prayer row's
 * NEXT ("अगली") and CURRENT ("मौजूदा") badge pills on Masjid Horizon Dynamic (Theme-4).
 *
 * - CURRENT ("मौजूदा"): deep emerald-teal jewel glass that harmonizes cleanly with the
 *   sapphire-blue prayer card across all 5 phases and visually pairs with the live emerald dot.
 * - NEXT ("अगली"): phase-matched luminous gradient tailored to each prayer's hero highlight card
 *   (starlight sky for Isha, dawn indigo for Fajr, midday gold for Dhuhr, warm amber for Asr,
 *   and sunset crimson-coral for Maghrib).
 */
export function resolveHorizonPrayerBadgeStyle(
  variant: MasjidHorizonVariant,
  isCurrent: boolean
): HorizonPrayerBadgeVisual {
  if (isCurrent) {
    return {
      background: 'linear-gradient(135deg, #057A55 0%, #064E3B 100%)',
      borderColor: '#6EE7B7',
      color: '#FFFFFF',
      boxShadow:
        '0 4px 14px rgba(5, 150, 105, 0.42), inset 0 1px 0 rgba(255, 255, 255, 0.28)',
      dotColor: '#6EE7B7',
    };
  }

  switch (variant) {
    case 'fajr':
      return {
        background: 'linear-gradient(135deg, #4F46E5 0%, #2563EB 100%)',
        borderColor: '#BFDBFE',
        color: '#FFFFFF',
        boxShadow:
          '0 4px 14px rgba(79, 70, 229, 0.48), inset 0 1px 0 rgba(255, 255, 255, 0.34)',
        dotColor: '#BFDBFE',
      };
    case 'dhuhr':
      return {
        background: 'linear-gradient(135deg, #D97706 0%, #92400E 100%)',
        borderColor: '#FEF08A',
        color: '#FFFFFF',
        boxShadow:
          '0 4px 14px rgba(217, 119, 6, 0.50), inset 0 1px 0 rgba(255, 255, 255, 0.38)',
        dotColor: '#FEF08A',
      };
    case 'asr':
      return {
        background: 'linear-gradient(135deg, #EA580C 0%, #9A3412 100%)',
        borderColor: '#FED7AA',
        color: '#FFFFFF',
        boxShadow:
          '0 4px 14px rgba(234, 88, 12, 0.48), inset 0 1px 0 rgba(255, 255, 255, 0.34)',
        dotColor: '#FED7AA',
      };
    case 'maghrib':
      return {
        background: 'linear-gradient(135deg, #E11D48 0%, #9F1239 100%)',
        borderColor: '#FECDD3',
        color: '#FFFFFF',
        boxShadow:
          '0 4px 14px rgba(225, 29, 72, 0.48), inset 0 1px 0 rgba(255, 255, 255, 0.34)',
        dotColor: '#FECDD3',
      };
    case 'isha':
    default:
      return {
        background: 'linear-gradient(135deg, #0284C7 0%, #1D4ED8 100%)',
        borderColor: '#BAE6FD',
        color: '#FFFFFF',
        boxShadow:
          '0 4px 14px rgba(2, 132, 199, 0.48), inset 0 1px 0 rgba(255, 255, 255, 0.34)',
        dotColor: '#BAE6FD',
      };
  }
}
