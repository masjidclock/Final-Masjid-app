import React from 'react';
import { formatSecondsToHMS, type PrayerTime } from '../utils/prayerLogic';
import {
  MISTY_CANOPY_PALETTE,
  type MistyCanopyLayoutVariant,
} from '../utils/theme5MistyCanopy';
import { SunriseIcon, SunsetIcon } from './TvIcons';
import { MistySehriIftarStrip } from './MistySehriIftarStrip';
import {
  MistyHorizonEditorialLayout,
  MistySplitMonolithLayout,
  MistyZenithDialLayout,
} from './Theme5MistyCanopyLayouts';
import {
  MistyBentoGridLayout,
  MistyCinemaPosterLayout,
  MistyLeftMonolithLayout,
  MistySkylineTopLayout,
  MistyTwinWingLayout,
} from './Theme5MistyCanopyLayoutsB';
import {
  MistyControlDeckLayout,
  MistyDiagonalCascadeLayout,
  MistyMihrabArchLayout,
  MistySunbeamPanoramaLayout,
  MistySwissLedgerLayout,
} from './Theme5MistyCanopyLayoutsC';
import {
  MistyAnalogSanctuaryLayout,
  MistyCrescentOrbitLayout,
  MistyFloatingIslandLayout,
  MistyMagazineSpreadLayout,
  MistyVerticalTimelineLayout,
} from './Theme5MistyCanopyLayoutsD';
import {
  MistyGalleryFrameLayout,
  MistyLayeredDeckLayout,
  MistyMinimalCornerLayout,
  MistyRibbonCanopyLayout,
  MistySunbeamSplitLayout,
} from './Theme5MistyCanopyLayoutsE';
import {
  MistyM3NavRailLayout,
  MistyM3PixelClockLayout,
  MistyM3SheetDrawerLayout,
  MistyM3SquircleClockLayout,
  MistyM3TonalBentoLayout,
} from './Theme5MistyCanopyMaterialA';
import {
  MistyM3ChipCloudLayout,
  MistyM3DualPaneLayout,
  MistyM3HeroCardLayout,
  MistyM3RingGaugeLayout,
  MistyM3SegmentedBarLayout,
} from './Theme5MistyCanopyMaterialB';
import {
  MistyM3AppBarLayout,
  MistyM3CalendarAgendaLayout,
  MistyM3FabSpotlightLayout,
  MistyM3SplitSurfacesLayout,
  MistyM3StackedPillsLayout,
} from './Theme5MistyCanopyMaterialC';
import {
  MistyM3ExpressiveHeroLayout,
  MistyM3FloatingToolbarLayout,
  MistyM3SideSheetLayout,
  MistyM3WavyProgressLayout,
  MistyM3WidgetGridLayout,
} from './Theme5MistyCanopyMaterialD';
import {
  MistyAppleDynamicIslandLayout,
  MistyAppleLockScreenLayout,
  MistyAppleMacDockLayout,
  MistyAppleStandByLayout,
  MistyAppleVisionWindowLayout,
} from './Theme5MistyCanopyAppleA';
import {
  MistyAppleControlCenterLayout,
  MistyAppleIosWidgetsLayout,
  MistyAppleMacSidebarLayout,
  MistyAppleTvosShelfLayout,
  MistyAppleWatchUltraLayout,
} from './Theme5MistyCanopyAppleB';
import {
  MistyAppleActivityRingsLayout,
  MistyAppleCalendarDayLayout,
  MistyAppleLiquidSheetLayout,
  MistyAppleSpotlightLayout,
  MistyAppleWeatherGlanceLayout,
} from './Theme5MistyCanopyAppleC';
import {
  MistyAppleIpadStageLayout,
  MistyAppleKeynoteHeroLayout,
  MistyAppleMenuBarFloatLayout,
  MistyAppleTahoeZenLayout,
  MistyAppleVisionOrnamentLayout,
} from './Theme5MistyCanopyAppleD';

export interface MistyCanopySlideView {
  type: string;
  label: string;
  primary: string;
  secondary?: string;
  primaryTime?: string;
  primaryPeriod?: string;
  secondaryTime?: string;
  secondaryPeriod?: string;
}

export interface Theme5MistyCanopyMainScreenProps {
  masjidName: string;
  gregText: string;
  hijriText: string;
  sunrise: string;
  sunset: string;
  weatherIcon: React.ReactNode;
  weatherTempText: string;
  weatherLabel: string;
  isEn: boolean;
  clockTimeStr: string;
  clockSecStr: string;
  clockPeriodStr: string;
  prayers: PrayerTime[];
  curIndex: number;
  nxtIndex: number;
  isJumahActiveFriday: boolean;
  jumahPrayer: PrayerTime;
  nextEventPrayerName: string;
  nextEventType: 'ATHAN' | 'JAMAAT';
  nextEventSeconds: number;
  nextEventProgressPct: number;
  nextEventTime: string;
  nextEventPeriod: string;
  currentPrayerName: string;
  currentWindowStart: string;
  currentWindowEnd: string;
  activeSlideLabel: string;
  activeSlideRows: Array<{ label: string; time: string; period?: string; accent?: 'gold' | 'mint' | 'amber' }>;
  ramadanSehriEnd?: string;
  ramadanIftar?: string;
  isRamadanActive?: boolean;
  fmt12: (hhmm: string) => { time: string; period: string };
  hasTicker: boolean;
  ambientOverlaySlot: React.ReactNode;
  onClockClick?: () => void;
  layoutVariant?: MistyCanopyLayoutVariant;
}

/**
 * Redesigned Theme-5 "Misty Canopy" Main TV Screen (960x540 16:9 stage).
 *
 * Completely distinct architectural layout from Themes 1–4 and Botanical Velvet:
 *  - Minimal floating header with unboxed metadata & hairline utility strip
 *  - Open asymmetric hero stage leaving the glowing misty pine sunbeams unobstructed
 *  - Single smoked-pine Sanctuary glass rail on the right (Up Next + Jumu'ah/Window info)
 *  - Full-width 5-column horizontal Horizon Prayer Dock grounded along the dark pine silhouette
 */
export const Theme5MistyCanopyMainScreen: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function Theme5MistyCanopyMainScreen(props) {
    const {
      masjidName,
      gregText,
      hijriText,
      sunrise,
      sunset,
      weatherIcon,
      weatherTempText,
      weatherLabel,
      isEn,
      clockTimeStr,
      clockSecStr,
      clockPeriodStr,
      prayers,
      curIndex,
      nxtIndex,
      isJumahActiveFriday,
      jumahPrayer,
      nextEventPrayerName,
      nextEventType,
      nextEventSeconds,
      nextEventProgressPct,
      nextEventTime,
      nextEventPeriod,
      currentPrayerName,
      currentWindowStart,
      currentWindowEnd,
      activeSlideLabel,
      activeSlideRows,
      ramadanSehriEnd,
      ramadanIftar,
      isRamadanActive = false,
      fmt12,
      hasTicker,
      ambientOverlaySlot,
      onClockClick,
      layoutVariant = 'canopy',
    } = props;

    if (layoutVariant === 'split_monolith') {
      return <MistySplitMonolithLayout {...props} />;
    }
    if (layoutVariant === 'zenith_dial') {
      return <MistyZenithDialLayout {...props} />;
    }
    if (layoutVariant === 'horizon_editorial') {
      return <MistyHorizonEditorialLayout {...props} />;
    }
    if (layoutVariant === 'left_monolith') {
      return <MistyLeftMonolithLayout {...props} />;
    }
    if (layoutVariant === 'top_cards_bottom_clock') {
      return <MistySkylineTopLayout {...props} />;
    }
    if (layoutVariant === 'bento_grid') {
      return <MistyBentoGridLayout {...props} />;
    }
    if (layoutVariant === 'twin_wing') {
      return <MistyTwinWingLayout {...props} />;
    }
    if (layoutVariant === 'cinema_poster') {
      return <MistyCinemaPosterLayout {...props} />;
    }
    if (layoutVariant === 'mihrab_arch') {
      return <MistyMihrabArchLayout {...props} />;
    }
    if (layoutVariant === 'diagonal_cascade') {
      return <MistyDiagonalCascadeLayout {...props} />;
    }
    if (layoutVariant === 'swiss_ledger') {
      return <MistySwissLedgerLayout {...props} />;
    }
    if (layoutVariant === 'sunbeam_panorama') {
      return <MistySunbeamPanoramaLayout {...props} />;
    }
    if (layoutVariant === 'control_deck') {
      return <MistyControlDeckLayout {...props} />;
    }
    if (layoutVariant === 'vertical_timeline') {
      return <MistyVerticalTimelineLayout {...props} />;
    }
    if (layoutVariant === 'crescent_orbit') {
      return <MistyCrescentOrbitLayout {...props} />;
    }
    if (layoutVariant === 'floating_island') {
      return <MistyFloatingIslandLayout {...props} />;
    }
    if (layoutVariant === 'magazine_spread') {
      return <MistyMagazineSpreadLayout {...props} />;
    }
    if (layoutVariant === 'analog_sanctuary') {
      return <MistyAnalogSanctuaryLayout {...props} />;
    }
    if (layoutVariant === 'sunbeam_split') {
      return <MistySunbeamSplitLayout {...props} />;
    }
    if (layoutVariant === 'minimal_corner') {
      return <MistyMinimalCornerLayout {...props} />;
    }
    if (layoutVariant === 'ribbon_canopy') {
      return <MistyRibbonCanopyLayout {...props} />;
    }
    if (layoutVariant === 'layered_deck') {
      return <MistyLayeredDeckLayout {...props} />;
    }
    if (layoutVariant === 'gallery_frame') {
      return <MistyGalleryFrameLayout {...props} />;
    }
    if (layoutVariant === 'm3_pixel_clock') {
      return <MistyM3PixelClockLayout {...props} />;
    }
    if (layoutVariant === 'm3_nav_rail') {
      return <MistyM3NavRailLayout {...props} />;
    }
    if (layoutVariant === 'm3_tonal_bento') {
      return <MistyM3TonalBentoLayout {...props} />;
    }
    if (layoutVariant === 'm3_squircle_clock') {
      return <MistyM3SquircleClockLayout {...props} />;
    }
    if (layoutVariant === 'm3_sheet_drawer') {
      return <MistyM3SheetDrawerLayout {...props} />;
    }
    if (layoutVariant === 'm3_segmented_bar') {
      return <MistyM3SegmentedBarLayout {...props} />;
    }
    if (layoutVariant === 'm3_hero_card') {
      return <MistyM3HeroCardLayout {...props} />;
    }
    if (layoutVariant === 'm3_ring_gauge') {
      return <MistyM3RingGaugeLayout {...props} />;
    }
    if (layoutVariant === 'm3_chip_cloud') {
      return <MistyM3ChipCloudLayout {...props} />;
    }
    if (layoutVariant === 'm3_dual_pane') {
      return <MistyM3DualPaneLayout {...props} />;
    }
    if (layoutVariant === 'm3_app_bar') {
      return <MistyM3AppBarLayout {...props} />;
    }
    if (layoutVariant === 'm3_stacked_pills') {
      return <MistyM3StackedPillsLayout {...props} />;
    }
    if (layoutVariant === 'm3_split_surfaces') {
      return <MistyM3SplitSurfacesLayout {...props} />;
    }
    if (layoutVariant === 'm3_fab_spotlight') {
      return <MistyM3FabSpotlightLayout {...props} />;
    }
    if (layoutVariant === 'm3_calendar_agenda') {
      return <MistyM3CalendarAgendaLayout {...props} />;
    }
    if (layoutVariant === 'm3_wavy_progress') {
      return <MistyM3WavyProgressLayout {...props} />;
    }
    if (layoutVariant === 'm3_floating_toolbar') {
      return <MistyM3FloatingToolbarLayout {...props} />;
    }
    if (layoutVariant === 'm3_widget_grid') {
      return <MistyM3WidgetGridLayout {...props} />;
    }
    if (layoutVariant === 'm3_side_sheet') {
      return <MistyM3SideSheetLayout {...props} />;
    }
    if (layoutVariant === 'm3_expressive_hero') {
      return <MistyM3ExpressiveHeroLayout {...props} />;
    }
    if (layoutVariant === 'apple_standby') {
      return <MistyAppleStandByLayout {...props} />;
    }
    if (layoutVariant === 'apple_dynamic_island') {
      return <MistyAppleDynamicIslandLayout {...props} />;
    }
    if (layoutVariant === 'apple_vision_window') {
      return <MistyAppleVisionWindowLayout {...props} />;
    }
    if (layoutVariant === 'apple_macos_dock') {
      return <MistyAppleMacDockLayout {...props} />;
    }
    if (layoutVariant === 'apple_ios_lockscreen') {
      return <MistyAppleLockScreenLayout {...props} />;
    }
    if (layoutVariant === 'apple_control_center') {
      return <MistyAppleControlCenterLayout {...props} />;
    }
    if (layoutVariant === 'apple_watch_ultra') {
      return <MistyAppleWatchUltraLayout {...props} />;
    }
    if (layoutVariant === 'apple_tvos_shelf') {
      return <MistyAppleTvosShelfLayout {...props} />;
    }
    if (layoutVariant === 'apple_macos_sidebar') {
      return <MistyAppleMacSidebarLayout {...props} />;
    }
    if (layoutVariant === 'apple_ios_widgets') {
      return <MistyAppleIosWidgetsLayout {...props} />;
    }
    if (layoutVariant === 'apple_liquid_sheet') {
      return <MistyAppleLiquidSheetLayout {...props} />;
    }
    if (layoutVariant === 'apple_weather_glance') {
      return <MistyAppleWeatherGlanceLayout {...props} />;
    }
    if (layoutVariant === 'apple_spotlight') {
      return <MistyAppleSpotlightLayout {...props} />;
    }
    if (layoutVariant === 'apple_calendar_day') {
      return <MistyAppleCalendarDayLayout {...props} />;
    }
    if (layoutVariant === 'apple_activity_rings') {
      return <MistyAppleActivityRingsLayout {...props} />;
    }
    if (layoutVariant === 'apple_vision_ornament') {
      return <MistyAppleVisionOrnamentLayout {...props} />;
    }
    if (layoutVariant === 'apple_ipad_stage') {
      return <MistyAppleIpadStageLayout {...props} />;
    }
    if (layoutVariant === 'apple_keynote_hero') {
      return <MistyAppleKeynoteHeroLayout {...props} />;
    }
    if (layoutVariant === 'apple_menubar_float') {
      return <MistyAppleMenuBarFloatLayout {...props} />;
    }
    if (layoutVariant === 'apple_tahoe_zen') {
      return <MistyAppleTahoeZenLayout {...props} />;
    }

    const p = MISTY_CANOPY_PALETTE;
    const sunriseFmt = fmt12(sunrise);
    const sunsetFmt = fmt12(sunset);
    const nextPrayerObj =
      isJumahActiveFriday && nxtIndex === 1 ? jumahPrayer : prayers[nxtIndex] ?? prayers[0];
    const nextAdhanFmt = fmt12(nextPrayerObj?.adhan ?? '00:00');
    const nextJamaatFmt = fmt12(nextPrayerObj?.jamaat ?? '00:00');
    const curStartFmt = currentWindowStart ? fmt12(currentWindowStart) : null;
    const curEndFmt = currentWindowEnd ? fmt12(currentWindowEnd) : null;
    const clampedPct = Math.max(0, Math.min(100, nextEventProgressPct));

    const eventTypeText =
      nextEventType === 'ATHAN'
        ? isEn
          ? 'Adhan'
          : 'अज़ान'
        : isEn
        ? "Jama'at"
        : 'जमात';

    const secondaryInfoRows =
      activeSlideRows.length > 0
        ? activeSlideRows
        : isRamadanActive && ramadanSehriEnd && ramadanIftar
        ? [
            { label: isEn ? 'Sehri Ends' : 'सहरी ख़त्म', ...fmt12(ramadanSehriEnd), accent: 'mint' as const },
            { label: isEn ? 'Iftar Time' : 'इफ़्तार', ...fmt12(ramadanIftar), accent: 'amber' as const },
          ]
        : [
            {
              label: isEn ? "Jumu'ah Adhan" : 'जुम्मा अज़ान',
              ...fmt12(jumahPrayer.adhan),
              accent: 'gold' as const,
            },
            {
              label: isEn ? "Jumu'ah Jama'at" : 'जुम्मा जमात',
              ...fmt12(jumahPrayer.jamaat),
              accent: 'mint' as const,
            },
          ];

    return (
      <div
        data-testid="theme5-misty-canopy-main"
        className="w-full h-full flex flex-col justify-between relative z-10"
        style={{
          paddingLeft: '24px',
          paddingRight: '24px',
          paddingTop: '16px',
          paddingBottom: hasTicker ? '46px' : '16px',
        }}
      >
        {/* 1. Floating Minimal Header (unboxed metadata on left, hairline strip on right) */}
        <header className="flex items-center justify-between shrink-0 h-[50px]">
          <div className="flex items-center gap-[12px] min-w-0">
            <img
              src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"
              
              alt="Masjid logo"
              decoding="sync"
              loading="eager"
              className="h-[46px] w-auto aspect-[0.827] object-contain shrink-0"
              style={{ filter: 'drop-shadow(0 3px 10px rgba(0, 0, 0, 0.55))' }}
            />
            <div className="flex flex-col justify-center min-w-0">
              <h1
                className="font-bold tracking-tight truncate max-w-[440px]"
                style={{
                  fontSize: '19px',
                  lineHeight: '22px',
                  color: p.textMain,
                  textShadow: '0 2px 12px rgba(0, 0, 0, 0.65)',
                }}
              >
                {masjidName}
              </h1>
              <div
                data-testid="tv-header-calendar"
                className="flex items-center gap-[7px] text-[13px] leading-tight whitespace-nowrap"
                style={{
                  color: p.textMuted,
                  textShadow: '0 1px 8px rgba(0, 0, 0, 0.68)',
                }}
              >
                <span className="font-medium">{gregText}</span>
                <span aria-hidden="true" style={{ color: p.mistMint }}>
                  ·
                </span>
                <span className="font-semibold" style={{ color: p.sunGold }}>
                  {hijriText}
                </span>
              </div>
            </div>
          </div>

          {/* Unified translucent horizon info strip (Sunrise · Sunset · Weather) */}
          <div
            data-weather-surface="header-pill"
            data-weather-surface-id="header-misty-strip"
            className="flex items-center shrink-0 border"
            style={{
              height: '46px',
              borderRadius: '14px',
              background: p.glassSurfaceStrong,
              borderColor: p.glassBorder,
              backdropFilter: p.backdropFilter,
              WebkitBackdropFilter: p.backdropFilter,
              boxShadow: '0 10px 26px -10px rgba(0, 0, 0, 0.56)',
            }}
          >
            <div className="flex items-center gap-[9px] px-[13px] h-full shrink-0">
              <div
                className="flex items-center justify-center shrink-0"
                style={{ width: '22px', height: '22px', minWidth: '22px' }}
              >
                <SunriseIcon className="w-[20px] h-[20px] block" />
              </div>
              <div className="flex flex-col justify-center">
                <span
                  className="text-[10.5px] font-semibold leading-[13px] mb-[2px] whitespace-nowrap"
                  style={{ color: p.sunGold }}
                >
                  {isEn ? 'Sunrise' : 'तुलू'}
                </span>
                <span
                  className="text-[14px] font-bold leading-[15px] tabular-nums whitespace-nowrap"
                  style={{ color: p.textMain }}
                >
                  {sunriseFmt.time}{' '}
                  <span className="text-[9.5px] font-medium" style={{ color: p.textMuted }}>
                    {sunriseFmt.period}
                  </span>
                </span>
              </div>
            </div>

            <div className="w-px h-[24px] shrink-0" style={{ backgroundColor: p.glassBorder }} />

            <div className="flex items-center gap-[9px] px-[13px] h-full shrink-0">
              <div
                className="flex items-center justify-center shrink-0"
                style={{ width: '22px', height: '22px', minWidth: '22px' }}
              >
                <SunsetIcon className="w-[20px] h-[20px] block" />
              </div>
              <div className="flex flex-col justify-center">
                <span
                  className="text-[10.5px] font-semibold leading-[13px] mb-[2px] whitespace-nowrap"
                  style={{ color: p.autumnAmber }}
                >
                  {isEn ? 'Sunset' : 'ग़ुरूब'}
                </span>
                <span
                  className="text-[14px] font-bold leading-[15px] tabular-nums whitespace-nowrap"
                  style={{ color: p.textMain }}
                >
                  {sunsetFmt.time}{' '}
                  <span className="text-[9.5px] font-medium" style={{ color: p.textMuted }}>
                    {sunsetFmt.period}
                  </span>
                </span>
              </div>
            </div>

            <div className="w-px h-[24px] shrink-0" style={{ backgroundColor: p.glassBorder }} />

            <div className="flex items-center gap-[9px] px-[13px] h-full shrink-0">
              <div
                className="flex items-center justify-center shrink-0"
                style={{ width: '22px', height: '22px', minWidth: '22px' }}
              >
                {weatherIcon}
              </div>
              <div className="flex flex-col justify-center">
                <span
                  className="text-[10.5px] font-semibold leading-[13px] mb-[2px] truncate max-w-[78px]"
                  style={{ color: p.mistMint }}
                >
                  {weatherLabel}
                </span>
                <span
                  className="text-[14px] font-bold leading-[15px] tabular-nums whitespace-nowrap"
                  style={{ color: p.textMain }}
                >
                  {weatherTempText}
                </span>
              </div>
            </div>
          </div>
        </header>

        {/* 2. Asymmetric Open Hero Stage (glowing sunbeams shine freely through the left/center) */}
        <section className="relative flex-1 min-h-0 flex items-center justify-between gap-[26px] py-[10px]">
          {/* Left Dominant Focal Anchor: Massive luminous live clock + countdown beam */}
          <div className="flex-1 min-w-0 flex flex-col justify-center pl-[4px]">
            <div
              className="flex items-center gap-[8px] text-[13px] font-semibold tracking-wide mb-[6px]"
              style={{
                color: p.mistMint,
                textShadow: '0 2px 10px rgba(0, 0, 0, 0.78)',
              }}
            >
              <span>
                {isEn ? `Current · ${currentPrayerName}` : `अभी · ${currentPrayerName}`}
              </span>
              {curStartFmt && curEndFmt && (
                <>
                  <span aria-hidden="true" style={{ color: p.textSubtle }}>
                    /
                  </span>
                  <span className="tabular-nums font-medium" style={{ color: p.textMuted }}>
                    {curStartFmt.time} {curStartFmt.period} – {curEndFmt.time} {curEndFmt.period}
                  </span>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={onClockClick}
              title={isEn ? 'Live clock' : 'लाइव घड़ी'}
              className="text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F4D372]/70 rounded-xl w-fit transition-transform duration-200 hover:scale-[1.01]"
            >
              <div
                className="flex items-end gap-[12px] leading-none"
                style={{ textShadow: '0 6px 28px rgba(0, 0, 0, 0.68)' }}
              >
                <span
                  className="font-semibold tabular-nums tracking-[-0.03em]"
                  style={{ fontSize: '102px', lineHeight: '86px', color: p.textMain }}
                >
                  {clockTimeStr}
                </span>
                <div className="flex flex-col items-start justify-end gap-[4px] pb-[4px] shrink-0">
                  <span
                    className="font-bold tabular-nums tracking-tight"
                    style={{ fontSize: '23px', lineHeight: '22px', color: p.sunGold }}
                  >
                    {clockPeriodStr}
                  </span>
                  <span
                    className="font-semibold tabular-nums"
                    style={{ fontSize: '29px', lineHeight: '26px', color: p.mistMint }}
                  >
                    :{clockSecStr}
                  </span>
                </div>
              </div>
            </button>

            {/* Hairline countdown strip beneath the clock */}
            <div className="mt-[22px] max-w-[468px]">
              <div className="flex items-baseline justify-between gap-[12px] mb-[8px]">
                <span
                  className="text-[14.5px] font-semibold tracking-wide truncate"
                  style={{
                    color: p.textMain,
                    textShadow: '0 2px 10px rgba(0, 0, 0, 0.78)',
                  }}
                >
                  {nextEventPrayerName} {eventTypeText}{' '}
                  <span className="font-normal" style={{ color: p.textMuted }}>
                    {isEn ? 'in' : 'में'}
                  </span>
                </span>
                <span
                  className="text-[30px] leading-none font-bold tabular-nums tracking-tight shrink-0"
                  style={{
                    color: p.sunGold,
                    textShadow: '0 2px 16px rgba(0, 0, 0, 0.78)',
                  }}
                >
                  {formatSecondsToHMS(nextEventSeconds)}
                </span>
              </div>

              <div
                className="w-full h-[5px] rounded-full overflow-hidden"
                style={{ backgroundColor: 'rgba(244, 250, 246, 0.16)' }}
              >
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${clampedPct}%`,
                    background: `linear-gradient(90deg, ${p.mistMint} 0%, ${p.sunChartreuse} 55%, ${p.sunGold} 100%)`,
                    boxShadow: '0 0 12px rgba(124, 232, 198, 0.55)',
                    transition: 'width 450ms ease',
                  }}
                />
              </div>

              <div className="mt-[12px]">
                <MistySehriIftarStrip
                  ramadanSehriEnd={ramadanSehriEnd}
                  ramadanIftar={ramadanIftar}
                  fmt12={fmt12}
                  isEn={isEn}
                  variant="glass"
                />
              </div>
            </div>
          </div>

          {/* Right Smoked-Pine Sanctuary Rail (single-elevation glass surface, no nested card boxes) */}
          <aside
            data-weather-surface="side-card"
            data-weather-surface-id="misty-sanctuary-rail"
            className="w-[344px] shrink-0 border flex flex-col justify-between px-[22px] py-[19px]"
            style={{
              height: '238px',
              borderRadius: '22px',
              backgroundColor: p.glassSurfaceStrong,
              backgroundImage: p.nextCardGradient,
              borderColor: p.glassBorder,
              backdropFilter: p.backdropFilter,
              WebkitBackdropFilter: p.backdropFilter,
              boxShadow: p.cardShadow,
            }}
          >
            {/* Top: Next Prayer Spotlight */}
            <div>
              <div className="flex items-center gap-[7px] mb-[4px]">
                <span
                  aria-hidden="true"
                  className="inline-block w-[3px] h-[12px] rounded-full"
                  style={{ backgroundColor: p.sunGold }}
                />
                <span className="text-[11.5px] font-semibold tracking-[0.06em]" style={{ color: p.sunGold }}>
                  {isEn ? 'Next Prayer' : 'अगली नमाज़'}
                </span>
              </div>

              <div
                className="font-bold tracking-tight truncate mb-[12px]"
                style={{ fontSize: '30px', lineHeight: '34px', color: p.textMain }}
              >
                {isEn ? nextPrayerObj.en : nextPrayerObj.name}
              </div>

              <div className="grid grid-cols-2 gap-[16px]">
                <div className="flex flex-col">
                  <span className="text-[11px] font-medium mb-[2px]" style={{ color: p.textSubtle }}>
                    {isEn ? 'Adhan' : 'अज़ान'}
                  </span>
                  <div className="flex items-baseline gap-[4px] tabular-nums">
                    <span className="text-[26px] font-bold leading-none" style={{ color: p.textMain }}>
                      {nextAdhanFmt.time}
                    </span>
                    <span className="text-[11px] font-semibold" style={{ color: p.textMuted }}>
                      {nextAdhanFmt.period}
                    </span>
                  </div>
                </div>
                <div className="flex flex-col">
                  <span className="text-[11px] font-medium mb-[2px]" style={{ color: p.textSubtle }}>
                    {isEn ? "Jama'at" : 'जमात'}
                  </span>
                  <div className="flex items-baseline gap-[4px] tabular-nums">
                    <span className="text-[26px] font-bold leading-none" style={{ color: p.sunGold }}>
                      {nextJamaatFmt.time}
                    </span>
                    <span className="text-[11px] font-semibold" style={{ color: p.mistMint }}>
                      {nextJamaatFmt.period}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Subtle hairline divider */}
            <div className="w-full h-px" style={{ backgroundColor: p.glassBorder }} />

            {/* Bottom: Secondary dynamic info (Jumu'ah / Sehri-Iftar / Active Slide) */}
            <div className="flex flex-col gap-[6px]">
              <span className="text-[11px] font-semibold tracking-[0.06em]" style={{ color: p.mistMint }}>
                {activeSlideLabel}
              </span>
              <div className="grid grid-cols-2 gap-[14px]">
                {secondaryInfoRows.slice(0, 2).map((row) => (
                  <div key={row.label} className="flex flex-col min-w-0">
                    <span className="text-[11px] truncate" style={{ color: p.textSubtle }}>
                      {row.label}
                    </span>
                    <div className="flex items-baseline gap-[3px] tabular-nums">
                      <span
                        className="text-[19px] font-bold leading-tight"
                        style={{
                          color:
                            row.accent === 'amber'
                              ? p.autumnAmber
                              : row.accent === 'gold'
                              ? p.sunGold
                              : p.textMain,
                        }}
                      >
                        {row.time}
                      </span>
                      {row.period && (
                        <span className="text-[10px] font-semibold" style={{ color: p.textMuted }}>
                          {row.period}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </aside>

          {/* Single shared AmbientCard overlay stage (Time Alert / Prohibited / Reflection) */}
          {ambientOverlaySlot}
        </section>

        {/* 3. Full-Width 5-Prayer Horizon Dock anchored across the bottom pine silhouette */}
        <nav
          aria-label={isEn ? 'Daily prayer schedule' : 'दैनिक नमाज़ समय-सारणी'}
          className="grid grid-cols-5 gap-[10px] shrink-0"
          style={{ height: '104px' }}
        >
          {prayers.slice(0, 5).map((rawPrayer, idx) => {
            const pItem = isJumahActiveFriday && idx === 1 ? jumahPrayer : rawPrayer;
            const isCur = idx === curIndex;
            const isNxt = idx === nxtIndex;
            const adhanFmt = fmt12(pItem.adhan);
            const jamaatFmt = fmt12(pItem.jamaat);

            const bg = isNxt
              ? p.glassSurfaceNext
              : isCur
              ? p.glassSurfaceCurrent
              : p.glassSurface;
            const borderColor = isNxt
              ? p.nextCardBorder
              : isCur
              ? p.currentCardBorder
              : p.glassBorder;
            const shadow = isNxt ? p.nextCardShadow : p.cardShadow;

            return (
              <div
                key={pItem.en || idx}
                data-weather-surface="prayer-card"
                data-weather-surface-id={`misty-prayer-${idx}`}
                className="relative border flex flex-col justify-between px-[12px] py-[11px] overflow-hidden"
                style={{
                  borderRadius: '16px',
                  backgroundColor: bg,
                  backgroundImage: isNxt ? p.nextCardGradient : p.surfaceGradient,
                  borderColor,
                  backdropFilter: p.dockBackdropFilter,
                  WebkitBackdropFilter: p.dockBackdropFilter,
                  boxShadow: shadow,
                  transform: isNxt ? 'translate3d(0, -4px, 0)' : 'translate3d(0, 0, 0)',
                  transition: 'transform 320ms cubic-bezier(0.16, 1, 0.3, 1), border-color 320ms ease',
                }}
              >
                {/* Thin top accent glow line strictly for current / next prayer */}
                {(isCur || isNxt) && (
                  <div
                    className="absolute left-[14px] right-[14px] top-0 h-[2px] rounded-b-full"
                    style={{
                      backgroundColor: isNxt ? p.sunGold : p.mistMint,
                      boxShadow: isNxt
                        ? '0 0 12px rgba(244, 211, 114, 0.85)'
                        : '0 0 10px rgba(124, 232, 198, 0.75)',
                    }}
                  />
                )}

                <div className="flex items-baseline justify-between gap-[6px]">
                  <span
                    className="font-bold tracking-tight truncate"
                    style={{
                      fontSize: '19px',
                      lineHeight: '22px',
                      color: isNxt ? p.sunGold : isCur ? p.mistMint : p.textMain,
                    }}
                  >
                    {isEn ? pItem.en : pItem.name}
                  </span>
                  {(isNxt || isCur) && (
                    <span
                      className="text-[10.5px] font-semibold tracking-wide shrink-0"
                      style={{ color: isNxt ? p.sunGold : p.mistMint }}
                    >
                      {isNxt ? (isEn ? 'Next' : 'अगली') : isEn ? 'Now' : 'अभी'}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-[6px] items-end">
                  <div className="flex flex-col leading-none">
                    <span className="text-[10px] font-medium mb-[4px]" style={{ color: p.textSubtle }}>
                      {isEn ? 'Adhan' : 'अज़ान'}
                    </span>
                    <div className="flex items-baseline gap-[2px] tabular-nums whitespace-nowrap">
                      <span className="text-[20px] font-bold" style={{ color: p.textMain }}>
                        {adhanFmt.time}
                      </span>
                      <span className="text-[8.5px] font-medium" style={{ color: p.textMuted }}>
                        {adhanFmt.period}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-col leading-none text-right">
                    <span className="text-[10px] font-medium mb-[4px]" style={{ color: p.textSubtle }}>
                      {isEn ? "Jama'at" : 'जमात'}
                    </span>
                    <div className="flex items-baseline justify-end gap-[2px] tabular-nums whitespace-nowrap">
                      <span
                        className="text-[23px] font-extrabold"
                        style={{ color: isNxt ? p.sunGold : p.textMain }}
                      >
                        {jamaatFmt.time}
                      </span>
                      <span className="text-[8.5px] font-semibold" style={{ color: p.textMuted }}>
                        {jamaatFmt.period}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </nav>
      </div>
    );
  }
);
