export interface DeviceBrandInfo {
  manufacturer: string;
  model: string;
  sdkInt: number;
  brandDisplayName: string;
  isXiaomiFamily: boolean;
  isMotorola: boolean;
  isSamsung: boolean;
  requiresOemAutoStart: boolean;
  oemSettingsHintHi: string;
  oemSettingsHintEn: string;
}

export interface BackgroundAlertReadinessInput {
  brandInfo: DeviceBrandInfo;
  batteryOptimizationIgnored: boolean | null;
  alertsEnabled: boolean;
  nativeBridgeAvailable: boolean;
  fcmStatus?: 'registered' | 'unconfigured_vapid' | 'permission_needed' | 'unsupported' | 'disabled' | 'error' | null;
}

export interface BackgroundAlertReadiness {
  status: 'ready' | 'disabled' | 'web_only';
  needsBatteryWhitelist: boolean;
  needsAutoStart: boolean;
  showOptionalTroubleshooting: boolean;
  badgeText: string;
  summaryHi: string;
  summaryEn: string;
}

/**
 * Parses raw Android bridge brand string ("MANUFACTURER|MODEL|SDK_INT")
 * into structured OEM detection flags for background alert handling.
 */
export function parseDeviceBrandInfo(rawBrand: string | null | undefined): DeviceBrandInfo {
  const cleaned = String(rawBrand || '').trim();
  const parts = cleaned.split('|');
  const manufacturer = (parts[0] || '').trim();
  const model = (parts[1] || '').trim();
  const parsedSdk = Number.parseInt((parts[2] || '').trim(), 10);
  const sdkInt = Number.isFinite(parsedSdk) && parsedSdk > 0 ? parsedSdk : 0;

  const combinedLower = `${manufacturer} ${model}`.toLowerCase();
  const isXiaomiFamily = /\b(xiaomi|poco|redmi|miui|hyperos|blackshark)\b/i.test(combinedLower);
  const isMotorola = /\b(motorola|moto)\b/i.test(combinedLower);
  const isSamsung = /\b(samsung|galaxy|sm-)\b/i.test(combinedLower);
  const isAggressiveOem =
    isXiaomiFamily ||
    /\b(oppo|realme|oneplus|vivo|iqoo|huawei|honor|tecno|infinix|itel|transsion)\b/i.test(combinedLower);

  const formatBrandWithModel = (prefix: string, fallback: string) => {
    if (!model) return fallback;
    if (model.toLowerCase().startsWith(prefix.toLowerCase())) return model;
    return `${prefix} (${model})`;
  };

  let brandDisplayName = 'Android Device';
  if (isXiaomiFamily) {
    if (/\bpoco\b/i.test(combinedLower)) {
      brandDisplayName = formatBrandWithModel('POCO', 'POCO (MIUI / HyperOS)');
    } else if (/\bredmi\b/i.test(combinedLower)) {
      brandDisplayName = formatBrandWithModel('Redmi', 'Redmi (MIUI / HyperOS)');
    } else {
      brandDisplayName = formatBrandWithModel('Xiaomi', 'Xiaomi (MIUI / HyperOS)');
    }
  } else if (isSamsung) {
    brandDisplayName = formatBrandWithModel('Samsung', 'Samsung Galaxy');
  } else if (isMotorola) {
    brandDisplayName = formatBrandWithModel('Motorola', 'Motorola');
  } else if (manufacturer) {
    const capMfr = manufacturer.charAt(0).toUpperCase() + manufacturer.slice(1);
    brandDisplayName = model && !model.toLowerCase().startsWith(manufacturer.toLowerCase())
      ? `${capMfr} ${model}`
      : model || capMfr;
  }

  let oemSettingsHintHi =
    'नमाज़ के तय अलर्ट सामान्य Battery Optimization के साथ चलते हैं। यदि कभी देरी हो तभी नीचे की वैकल्पिक सेटिंग खोलें।';
  let oemSettingsHintEn =
    'Scheduled prayer alerts work with standard Battery Optimization. Use these optional settings only if alerts are delayed.';

  if (isXiaomiFamily) {
    oemSettingsHintHi =
      'वैकल्पिक (ज़रूरी नहीं): Xiaomi / POCO पर सामान्य Battery Optimization में भी तय नमाज़ अलर्ट चलते हैं। यदि बंद ऐप में अलर्ट देर से आएँ, तभी Autostart या Battery सेटिंग बदलें।';
    oemSettingsHintEn =
      'Optional (not required): Scheduled prayer alerts run with normal Battery Optimization on Xiaomi / POCO. Adjust Autostart or Battery only if notifications arrive late.';
  } else if (isSamsung) {
    oemSettingsHintHi =
      'वैकल्पिक (ज़रूरी नहीं): Samsung पर सामान्य बैटरी सेटिंग में अलर्ट काम करते हैं। अगर ऐप "Deep Sleeping Apps" में चला जाए तभी यहाँ से जांचें।';
    oemSettingsHintEn =
      'Optional (not required): Alerts work with standard battery settings on Samsung. Check only if the app was placed into Deep Sleeping Apps.';
  } else if (isAggressiveOem) {
    oemSettingsHintHi =
      'वैकल्पिक (ज़रूरी नहीं): सामान्य बैटरी सेटिंग में अलर्ट काम करते हैं। यदि ऐप बंद करने पर अलर्ट देर से आएँ तभी नीचे की सेटिंग जांचें।';
    oemSettingsHintEn =
      'Optional (not required): Alerts work with normal battery settings. Adjust Autostart/Battery only if alerts are delayed after closing the app.';
  } else if (isMotorola) {
    oemSettingsHintHi =
      'Motorola पर सामान्य Battery Optimization के साथ सभी अलर्ट बिना किसी अतिरिक्त सेटिंग के काम करते हैं।';
    oemSettingsHintEn =
      'All alerts work normally on Motorola with standard Battery Optimization enabled.';
  }

  return {
    manufacturer,
    model,
    sdkInt,
    brandDisplayName,
    isXiaomiFamily,
    isMotorola,
    isSamsung,
    requiresOemAutoStart: isAggressiveOem,
    oemSettingsHintHi,
    oemSettingsHintEn,
  };
}

/**
 * Evaluates notification readiness without forcing users to disable Android Battery Optimization.
 * Scheduled prayer reminders use AlarmManager.setAlarmClock() (OS alarm exemption) and remote
 * push notifications use high-priority FCM, so standard Battery Optimization is always "ready".
 */
export function evaluateBackgroundAlertReadiness(
  input: BackgroundAlertReadinessInput
): BackgroundAlertReadiness {
  if (!input.alertsEnabled) {
    return {
      status: 'disabled',
      needsBatteryWhitelist: false,
      needsAutoStart: false,
      showOptionalTroubleshooting: false,
      badgeText: 'Alerts Off',
      summaryHi: 'अलर्ट अभी बंद हैं। नमाज़ और ऐलान के अलर्ट पाने के लिए ऊपर से अलर्ट चालू करें।',
      summaryEn: 'Alerts are currently disabled. Enable alerts above to receive notifications.',
    };
  }

  if (!input.nativeBridgeAvailable) {
    const fcmActive = input.fcmStatus === 'registered';
    return {
      status: 'web_only',
      needsBatteryWhitelist: false,
      needsAutoStart: false,
      showOptionalTroubleshooting: false,
      badgeText: fcmActive ? 'FCM Push Ready' : 'Web Alerts Ready',
      summaryHi: fcmActive
        ? 'Firebase Cloud Messaging (FCM) सक्रिय है — ऐप बंद होने या स्क्रीन लॉक होने पर भी अलर्ट मिलेंगे।'
        : 'नमाज़ और ऐलान अलर्ट चालू हैं। सामान्य बैटरी सेटिंग के साथ काम करते हैं।',
      summaryEn: fcmActive
        ? 'Firebase Cloud Messaging (FCM) is active — alerts arrive even when closed or screen is locked.'
        : 'Prayer and announcement alerts are active with standard battery optimization.',
    };
  }

  const isUnrestricted = input.batteryOptimizationIgnored === true;

  return {
    status: 'ready',
    // Unrestricted battery is NEVER compulsory for normal push or scheduled AlarmClock alerts
    needsBatteryWhitelist: false,
    needsAutoStart: false,
    showOptionalTroubleshooting: true,
    badgeText: isUnrestricted ? 'Ready • Unrestricted' : 'Ready • Battery Optimized',
    summaryHi:
      'तय नमाज़ अलर्ट (AlarmClock) सामान्य Battery Optimization के साथ भी बंद ऐप और लॉक स्क्रीन पर काम करते हैं — Unrestricted Battery ज़रूरी नहीं है।',
    summaryEn:
      'Scheduled prayer reminders (AlarmClock) work on closed apps and locked screens with standard Battery Optimization — Unrestricted Battery is not required.',
  };
}

/**
 * Pure mirror of BootReceiver.scheduleNextPrayerAlarmClock(Context)'s weekly IST scanner.
 * Scans offsets 1..1440 (next 24 hours) over the 10080-minute weekly schedule map and
 * returns the minute offset of the next DISTINCT alert start (skipping catch-up duplicates
 * that share the exact same message as the preceding minute).
 * Returns null if no upcoming alert exists in the next 24 hours.
 */
export function computeNextPrayerAlarmOffsetMinutes(
  scheduleMap: Record<string, string | null | undefined>,
  nowWeekMin: number
): { offsetMinutes: number; targetWeekMin: number; message: string } | null {
  const baseMin = ((Math.trunc(nowWeekMin) % 10080) + 10080) % 10080;
  for (let offset = 1; offset <= 1440; offset++) {
    const checkMin = (baseMin + offset) % 10080;
    const msg = scheduleMap[String(checkMin)];
    if (!msg || msg.length === 0) continue;
    const prevMin = (baseMin + offset - 1) % 10080;
    const prevMsg = scheduleMap[String(prevMin)];
    if (!prevMsg || prevMsg !== msg) {
      return {
        offsetMinutes: offset,
        targetWeekMin: checkMin,
        message: msg,
      };
    }
  }
  return null;
}
