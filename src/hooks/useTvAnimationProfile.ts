import { useEffect, useMemo, useState } from 'react';
import {
  getRuntimeTvPerformanceTier,
  getTvAnimationProfile,
  subscribeTvPerformanceTier,
  type TvAnimationProfile,
  type TvPerformanceTier,
} from '../utils/tvPerformanceProfile';

export interface UseTvAnimationProfileResult {
  tier: TvPerformanceTier;
  profile: TvAnimationProfile;
  isEcoSmooth: boolean;
  isAndroidTv: boolean;
}

/**
 * Standard React hook for all TV-aware animations.
 * Subscribes to the live adaptive performance tier (`desktop` | `tv-standard` | `tv-eco-smooth`)
 * so any component automatically adapts for TCL T6D while keeping full quality on TCL T6C & desktop.
 */
export function useTvAnimationProfile(): UseTvAnimationProfileResult {
  const [tier, setTier] = useState<TvPerformanceTier>(() => getRuntimeTvPerformanceTier());

  useEffect(() => subscribeTvPerformanceTier(setTier), []);

  return useMemo(() => {
    const profile = getTvAnimationProfile(tier);
    return {
      tier,
      profile,
      isEcoSmooth: profile.ecoSmooth,
      isAndroidTv: profile.isAndroidTv,
    };
  }, [tier]);
}
