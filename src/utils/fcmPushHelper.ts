export const FCM_NOTIFICATION_CHANNEL_ID = 'masjid_alerts_v2';
export const FCM_TOKEN_REFRESH_INTERVAL_MS = 24 * 60 * 60 * 1000; // 24 hours
export const FCM_MAX_REGISTERED_TOKENS = 500;

export type FcmDevicePlatform = 'web' | 'pwa' | 'android';

export interface FcmRegisteredDevice {
  token: string;
  platform: FcmDevicePlatform;
  brand: string;
  alertsEnabled: boolean;
  registeredAt: number;
  updatedAt: number;
}

export interface FcmPayloadInput {
  token: string;
  alertId: string;
  title: string;
  body: string;
  tag?: string;
  url?: string;
  sentAtMs?: number;
}

export interface FcmV1MessageEnvelope {
  message: {
    token: string;
    notification: {
      title: string;
      body: string;
    };
    data: {
      id: string;
      title: string;
      body: string;
      tag: string;
      channelId: string;
      url: string;
      sentAt: string;
    };
    android: {
      priority: 'HIGH';
      ttl: string;
      notification: {
        channel_id: string;
        visibility: 'PUBLIC';
        notification_priority: 'PRIORITY_MAX';
        sound: 'default';
        default_vibrate_timings: true;
        tag: string;
      };
    };
    webpush: {
      headers: {
        Urgency: 'high';
        TTL: string;
      };
      notification: {
        title: string;
        body: string;
        icon: string;
        badge: string;
        tag: string;
        renotify: true;
      };
      fcm_options: {
        link: string;
      };
    };
  };
}

/**
 * Validates an FCM registration token string.
 * Real FCM tokens are URL-safe Base64/ASCII strings (typically 100-300 chars, containing colons/hyphens/underscores).
 */
export function isValidFcmToken(token: unknown): token is string {
  if (typeof token !== 'string') return false;
  const trimmed = token.trim();
  if (trimmed.length < 32 || trimmed.length > 512) return false;
  return /^[A-Za-z0-9:_\-.]+$/.test(trimmed);
}

/**
 * Normalizes platform string to an allowlisted value.
 */
export function sanitizeFcmPlatform(platform: unknown): FcmDevicePlatform {
  const normalized = String(platform || '').trim().toLowerCase();
  if (normalized === 'android') return 'android';
  if (normalized === 'pwa') return 'pwa';
  return 'web';
}

/**
 * Sanitizes device brand label for safe storage (bounded length, printable ASCII/Unicode).
 */
export function sanitizeDeviceBrand(brand: unknown): string {
  const cleaned = String(brand || '')
    .replace(/[\r\n\t<>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned.slice(0, 80) || 'Android / Web';
}

/**
 * Builds a canonical Firebase Cloud Messaging HTTP v1 message payload.
 * Uses Android HIGH priority + WebPush high Urgency so FCM delivers through Doze
 * and when the app is closed/swiped from Recent Apps without requiring unrestricted battery.
 */
export function buildFcmV1MessagePayload(input: FcmPayloadInput): FcmV1MessageEnvelope {
  const token = String(input.token || '').trim();
  const alertId = String(input.alertId || `alert-${Date.now()}`).trim().slice(0, 160);
  const title = String(input.title || 'Jama Masjid Alerts').trim().slice(0, 200);
  const body = String(input.body || '').trim().slice(0, 500);
  const tag = String(input.tag || alertId).trim().slice(0, 128);
  const url =
    typeof input.url === 'string' && input.url.startsWith('/') && !input.url.startsWith('//')
      ? input.url.slice(0, 128)
      : '/?mobile=1';
  const sentAt = String(input.sentAtMs ?? Date.now());

  return {
    message: {
      token,
      notification: {
        title,
        body,
      },
      data: {
        id: alertId,
        title,
        body,
        tag,
        channelId: FCM_NOTIFICATION_CHANNEL_ID,
        url,
        sentAt,
      },
      android: {
        priority: 'HIGH',
        ttl: '3600s',
        notification: {
          channel_id: FCM_NOTIFICATION_CHANNEL_ID,
          visibility: 'PUBLIC',
          notification_priority: 'PRIORITY_MAX',
          sound: 'default',
          default_vibrate_timings: true,
          tag,
        },
      },
      webpush: {
        headers: {
          Urgency: 'high',
          TTL: '3600',
        },
        notification: {
          title,
          body,
          icon: 'data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E',
          badge: 'data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E',
          tag,
          renotify: true,
        },
        fcm_options: {
          link: url,
        },
      },
    },
  };
}

/**
 * Determines whether the client should re-register its FCM token with the backend
 * (on first sync, when the token rotates, or once every 24 hours).
 */
export function shouldRefreshFcmToken(params: {
  currentToken: string;
  lastSyncedToken: string | null;
  lastSyncedAtMs: number;
  nowMs?: number;
  refreshIntervalMs?: number;
}): boolean {
  if (!isValidFcmToken(params.currentToken)) return false;
  if (!params.lastSyncedToken || params.lastSyncedToken !== params.currentToken) return true;
  if (!Number.isFinite(params.lastSyncedAtMs) || params.lastSyncedAtMs <= 0) return true;
  const now = params.nowMs ?? Date.now();
  const interval = params.refreshIntervalMs ?? FCM_TOKEN_REFRESH_INTERVAL_MS;
  return now - params.lastSyncedAtMs >= interval;
}

/**
 * Identifies permanent FCM HTTP v1 delivery failures whose registration token
 * should be automatically pruned from the backend registry.
 */
export function isPermanentFcmError(statusCode: number, errorBody: string): boolean {
  const upper = String(errorBody || '').toUpperCase();
  if (
    upper.includes('UNREGISTERED') ||
    upper.includes('NOT_FOUND') ||
    upper.includes('SENDER_ID_MISMATCH') ||
    upper.includes('INVALID_ARGUMENT')
  ) {
    return true;
  }
  return statusCode === 404 || statusCode === 410;
}
