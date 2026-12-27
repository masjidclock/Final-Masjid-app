import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import {
  resolveSingleWeatherAnimation,
  WeatherAnimationTransitionController,
  type WeatherAnimationResolution,
  type WeatherAnimationResolutionInput,
  type WeatherTransitionSnapshot,
} from '../utils/weatherAnimationLogic';

export interface UseWeatherAnimationManagerResult
  extends WeatherAnimationResolution,
    WeatherTransitionSnapshot {}

/**
 * React hook for the Unified Weather Animation Manager.
 * Continuously evaluates live weather conditions + temperature (<=12°C auto-snowfall,
 * clear-sky-only fireflies) and drives smooth non-overlapping transitions via
 * WeatherAnimationTransitionController without interrupting running animations on identical ticks.
 */
export function useWeatherAnimationManager(
  input: WeatherAnimationResolutionInput
): UseWeatherAnimationManagerResult {
  const resolution = useMemo(
    () => resolveSingleWeatherAnimation(input),
    [
      input.weatherEffectsEnabled,
      input.weatherConditionMode,
      input.liveWeatherCode,
      input.temperatureCelsius,
      input.particleStyle,
      input.enableDust,
      input.manualDemoCondition,
      input.horizonPhase,
      input.activePrayerEn,
      input.currentPrayerIndex,
    ]
  );

  const controllerRef = useRef<WeatherAnimationTransitionController | null>(null);
  if (controllerRef.current === null) {
    controllerRef.current = new WeatherAnimationTransitionController(resolution.activeAnimation);
  }
  const controller = controllerRef.current;

  useEffect(() => {
    controller.activate();
    return () => {
      controller.deactivate();
    };
  }, [controller]);

  useEffect(() => {
    controller.setTarget(resolution.activeAnimation);
  }, [controller, resolution.activeAnimation]);

  const transition = useSyncExternalStore(
    controller.subscribe,
    controller.getSnapshot,
    controller.getSnapshot
  );

  return {
    ...resolution,
    ...transition,
  };
}
