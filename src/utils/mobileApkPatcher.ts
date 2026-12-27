import crypto from 'crypto';
import {
  adler32,
  buildFileChooserClientInit,
  buildFileChooserGetDefaultVideoPoster,
  buildFileChooserOnShowFileChooser,
  buildMainActivityAttachFileChooser,
  buildMainActivityOnActivityResult,
  DalvikAsm,
  DecodedDexSummary,
  F_FCC_THIS0,
  F_MA_FILE_UPLOAD_CALLBACK,
  Fixup,
  getInsnLength,
  M_MA_ATTACH_FILE_CHOOSER,
  parseAndVerifyDex,
  parseCodeWithOrigRefs,
  ParsedCodeItem,
  ParsedEncodedMethod,
  ParsedFieldRef,
  ParsedMethodRef,
  ParsedProtoKey,
  rewriteInsnsWithPredicate,
} from './apkDexPatcher.ts';

// =============================================================================
// Mobile APK (com.masjid.alerts.app) Structural DEX 035 & Manifest Upgrader
// Battery-friendly closed-app notification architecture (Xiaomi / POCO / Samsung / Motorola):
//  1. AlarmManager.setAlarmClock() for exact scheduled prayer alerts & 5s closed-app tests
//     (works with standard Android Battery Optimization ON & Battery Saver ON — zero foreground service!)
//  2. Gentle 15-minute (900,000 ms) setAndAllowWhileIdle() notice sync (30x fewer wakeups vs 30s polling)
//  3. Brief 5s max PARTIAL_WAKE_LOCK ("MasjidAlerts:BgWake") + goAsync() released immediately in cleanup
//  4. High-priority lock-screen NotificationChannel ("masjid_alerts_v2") + BigTextStyle
//     + PRIORITY_MAX + VISIBILITY_PUBLIC + CATEGORY_ALARM (zero deprecated SCREEN_DIM_WAKE_LOCK)
//  5. MainActivity onPause / onStop / onDestroy / onWindowFocusChanged / onCreate re-arming
//  6. Native WebChromeClient.onShowFileChooser + Activity.onActivityResult for PPT/PPTX & Image uploads
//  7. Optional @JavascriptInterface OEM troubleshooting shortcuts (never compulsory)
//  8. Clean AndroidManifest.xml without compulsory REQUEST_IGNORE_BATTERY_OPTIMIZATIONS or FOREGROUND_SERVICE
// =============================================================================

export const MOBILE_APK_VERSION_CODE = 59;
export const MOBILE_BACKGROUND_SYNC_INTERVAL_MS = 900_000; // 15 minutes (battery-friendly Doze batching)
export const MOBILE_ALERT_CHANNEL_ID = 'masjid_alerts_v2';
export const MOBILE_FIRESTORE_ALERT_URL =
  'https://firestore.googleapis.com/v1/projects/static-phosphene-3wpgt/databases/ai-studio-masjidtvandroidt-199c8415-9d40-4401-8f32-2d003332d71e/documents/masjid_configs/default?key=AIzaSyB5zKv4OqlQ8OeZMEel1prC6ltL6SvClQc&mask.fieldPaths=payload.alert#/api/native-alert';
const MOBILE_FIRESTORE_LINE_REGEX = 'stringValue": "|                  "stringValue": "|"$';

const F_BR_APP_CONTEXT: ParsedFieldRef = {
  cls: 'Lcom/masjid/tv/BootReceiver;',
  type: 'Landroid/content/Context;',
  name: 'appContext',
};
const F_BR_PENDING_RESULT: ParsedFieldRef = {
  cls: 'Lcom/masjid/tv/BootReceiver;',
  type: 'Landroid/content/BroadcastReceiver$PendingResult;',
  name: 'pendingResult',
};
const F_BR_BG_WAKELOCK: ParsedFieldRef = {
  cls: 'Lcom/masjid/tv/BootReceiver;',
  type: 'Landroid/os/PowerManager$WakeLock;',
  name: 'bgWakeLock',
};
const F_BRIDGE_CONTEXT: ParsedFieldRef = {
  cls: 'Lcom/masjid/tv/MainActivity$AndroidStorageBridge;',
  type: 'Landroid/content/Context;',
  name: 'context',
};

const M_BR_SCHEDULE_ALARM: ParsedMethodRef = {
  cls: 'Lcom/masjid/tv/BootReceiver;',
  name: 'scheduleAlarm',
  ret: 'V',
  params: ['Landroid/content/Context;', 'J'],
};
const M_BR_SCHEDULE_NEXT_ALARM_CLOCK: ParsedMethodRef = {
  cls: 'Lcom/masjid/tv/BootReceiver;',
  name: 'scheduleNextPrayerAlarmClock',
  ret: 'V',
  params: ['Landroid/content/Context;'],
};
const M_BR_POST_NOTIFICATION: ParsedMethodRef = {
  cls: 'Lcom/masjid/tv/BootReceiver;',
  name: 'postNotification',
  ret: 'V',
  params: ['Landroid/content/Context;', 'Ljava/lang/String;', 'Ljava/lang/String;'],
};

function readUleb128(buf: Buffer, pos: number): { value: number; next: number } {
  let result = 0;
  let shift = 0;
  let p = pos;
  while (true) {
    const b = buf[p++];
    result |= (b & 0x7f) << shift;
    if ((b & 0x80) === 0) break;
    shift += 7;
  }
  return { value: result >>> 0, next: p };
}

function writeUleb128(value: number): number[] {
  const out: number[] = [];
  let v = value >>> 0;
  do {
    let b = v & 0x7f;
    v >>>= 7;
    if (v !== 0) b |= 0x80;
    out.push(b);
  } while (v !== 0);
  return out;
}

function writeSleb128(value: number): number[] {
  const out: number[] = [];
  let v = value | 0;
  let more = true;
  while (more) {
    let b = v & 0x7f;
    v >>= 7;
    const signBit = (b & 0x40) !== 0;
    if ((v === 0 && !signBit) || (v === -1 && signBit)) {
      more = false;
    } else {
      b |= 0x80;
    }
    out.push(b);
  }
  return out;
}

function encodeMutf8String(str: string): Buffer {
  const bytes: number[] = [];
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    if (c !== 0 && c <= 0x7f) {
      bytes.push(c);
    } else if (c <= 0x7ff) {
      bytes.push(0xc0 | (0x1f & (c >> 6)));
      bytes.push(0x80 | (0x3f & c));
    } else {
      bytes.push(0xe0 | (0x0f & (c >> 12)));
      bytes.push(0x80 | (0x3f & (c >> 6)));
      bytes.push(0x80 | (0x3f & c));
    }
  }
  bytes.push(0);
  return Buffer.concat([Buffer.from(writeUleb128(str.length)), Buffer.from(bytes)]);
}

function compareDexStrings(a: string, b: string): number {
  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i++) {
    const ca = a.charCodeAt(i);
    const cb = b.charCodeAt(i);
    if (ca !== cb) return ca < cb ? -1 : 1;
  }
  return a.length - b.length;
}

// =============================================================================
// 1. BootReceiver.scheduleNextPrayerAlarmClock(Context ctx)
//    Scans MasjidTVPrefs weekly IST minutes (offset 1..1440) for the next
//    distinct prayer/Athan/Jamaat start minute and schedules an OS-whitelisted
//    AlarmManager.setAlarmClock(AlarmClockInfo, PendingIntent) which survives
//    Doze & Xiaomi/POCO MIUI/HyperOS PowerKeeper after app swipe-close.
// =============================================================================
function buildScheduleNextPrayerAlarmClock(): { code: ParsedCodeItem; extraRefs: Fixup[] } {
  const a = new DalvikAsm();
  // regs=13 (locals v0..v11; param ctx=v12), ins=1, outs=4
  a.label('tryStart');
  a.ifEqz(12, 'done');

  // prefs = ctx.getSharedPreferences("MasjidTVPrefs", 0) -> v0
  a.constString(0, 'MasjidTVPrefs');
  a.const4(1, 0);
  a.invokeVirtual([12, 0, 1], {
    cls: 'Landroid/content/Context;',
    name: 'getSharedPreferences',
    ret: 'Landroid/content/SharedPreferences;',
    params: ['Ljava/lang/String;', 'I'],
  });
  a.moveResultObject(0);
  a.ifEqz(0, 'done');

  // Respect masjid_alerts_enabled == "0"
  a.constString(1, 'masjid_alerts_enabled');
  a.constString(2, '1');
  a.invokeInterface([0, 1, 2], {
    cls: 'Landroid/content/SharedPreferences;',
    name: 'getString',
    ret: 'Ljava/lang/String;',
    params: ['Ljava/lang/String;', 'Ljava/lang/String;'],
  });
  a.moveResultObject(1);
  a.constString(2, '0');
  a.invokeVirtual([2, 1], {
    cls: 'Ljava/lang/String;',
    name: 'equals',
    ret: 'Z',
    params: ['Ljava/lang/Object;'],
  });
  a.moveResult(2);
  a.ifNez(2, 'done');

  // nowMs = System.currentTimeMillis() -> v2,v3
  a.invokeStatic([], {
    cls: 'Ljava/lang/System;',
    name: 'currentTimeMillis',
    ret: 'J',
    params: [],
  });
  a.moveResultWide(2);

  // curMinEpoch = nowMs / 60000L -> v4,v5
  a.constWide32(6, 60000);
  a.divLong(4, 2, 6);

  // nowWeekMin = (int)((curMinEpoch + 330L) % 10080L) -> v2
  a.constWide16(6, 330);
  a.addLong(6, 4, 6);
  a.constWide16(8, 10080);
  a.remLong(6, 6, 8);
  a.longToInt(2, 6);

  // offset = 1 (v3), limit = 1440 (v6)
  a.const4(3, 1);
  a.const16(6, 1440);

  a.label('loopTop');
  a.ifGt(3, 6, 'done');

  // checkMin = (nowWeekMin + offset) % 10080 -> v8
  a.addInt(8, 2, 3);
  a.remIntLit16(8, 8, 10080);
  a.invokeStatic([8], {
    cls: 'Ljava/lang/String;',
    name: 'valueOf',
    ret: 'Ljava/lang/String;',
    params: ['I'],
  });
  a.moveResultObject(9);
  a.const4(10, 0);
  a.invokeInterface([0, 9, 10], {
    cls: 'Landroid/content/SharedPreferences;',
    name: 'getString',
    ret: 'Ljava/lang/String;',
    params: ['Ljava/lang/String;', 'Ljava/lang/String;'],
  });
  a.moveResultObject(9); // msg
  a.ifEqz(9, 'loopNext');
  a.invokeVirtual([9], {
    cls: 'Ljava/lang/String;',
    name: 'length',
    ret: 'I',
    params: [],
  });
  a.moveResult(10);
  a.ifEqz(10, 'loopNext');

  // prevMin = (nowWeekMin + offset - 1) % 10080 -> v10
  a.addIntLit8(10, 3, -1);
  a.addInt(10, 2, 10);
  a.remIntLit16(10, 10, 10080);
  a.invokeStatic([10], {
    cls: 'Ljava/lang/String;',
    name: 'valueOf',
    ret: 'Ljava/lang/String;',
    params: ['I'],
  });
  a.moveResultObject(10);
  a.const4(11, 0);
  a.invokeInterface([0, 10, 11], {
    cls: 'Landroid/content/SharedPreferences;',
    name: 'getString',
    ret: 'Ljava/lang/String;',
    params: ['Ljava/lang/String;', 'Ljava/lang/String;'],
  });
  a.moveResultObject(10); // prevMsg
  a.ifEqz(10, 'scheduleFound');
  a.invokeVirtual([9, 10], {
    cls: 'Ljava/lang/String;',
    name: 'equals',
    ret: 'Z',
    params: ['Ljava/lang/Object;'],
  });
  a.moveResult(11);
  a.ifEqz(11, 'scheduleFound');

  a.label('loopNext');
  a.addIntLit8(3, 3, 1);
  a.goto16('loopTop');

  // Found next distinct alert at offset=v3; curMinEpoch=v4,v5
  a.label('scheduleFound');
  a.intToLong(6, 3); // v6,v7 = (long)offset
  a.addLong(4, 4, 6); // v4,v5 = curMinEpoch + offset
  a.constWide32(6, 60000);
  a.mulLong(4, 4, 6);
  a.constWide16(6, 1000);
  a.addLong(4, 4, 6); // v4,v5 = nextTriggerMs (1s into target minute)

  a.constString(0, 'alarm');
  a.invokeVirtual([12, 0], {
    cls: 'Landroid/content/Context;',
    name: 'getSystemService',
    ret: 'Ljava/lang/Object;',
    params: ['Ljava/lang/String;'],
  });
  a.moveResultObject(0);
  a.ifEqz(0, 'done');
  a.checkCast(0, 'Landroid/app/AlarmManager;');

  // showIntent = PendingIntent.getActivity(ctx, 2001, new Intent(ctx, MainActivity.class), 0x0c000000) -> v6
  a.newInstance(1, 'Landroid/content/Intent;');
  a.constClass(2, 'Lcom/masjid/tv/MainActivity;');
  a.invokeDirect([1, 12, 2], {
    cls: 'Landroid/content/Intent;',
    name: '<init>',
    ret: 'V',
    params: ['Landroid/content/Context;', 'Ljava/lang/Class;'],
  });
  a.const16(2, 2001);
  a.constHigh16(3, 0x0c000000);
  a.invokeStatic([12, 2, 1, 3], {
    cls: 'Landroid/app/PendingIntent;',
    name: 'getActivity',
    ret: 'Landroid/app/PendingIntent;',
    params: ['Landroid/content/Context;', 'I', 'Landroid/content/Intent;', 'I'],
  });
  a.moveResultObject(6);

  // broadcastPi = PendingIntent.getBroadcast(ctx, 2002, new Intent(ctx, BootReceiver.class), 0x0c000000) -> v7
  a.newInstance(1, 'Landroid/content/Intent;');
  a.constClass(2, 'Lcom/masjid/tv/BootReceiver;');
  a.invokeDirect([1, 12, 2], {
    cls: 'Landroid/content/Intent;',
    name: '<init>',
    ret: 'V',
    params: ['Landroid/content/Context;', 'Ljava/lang/Class;'],
  });
  a.const16(2, 2002);
  a.constHigh16(3, 0x0c000000);
  a.invokeStatic([12, 2, 1, 3], {
    cls: 'Landroid/app/PendingIntent;',
    name: 'getBroadcast',
    ret: 'Landroid/app/PendingIntent;',
    params: ['Landroid/content/Context;', 'I', 'Landroid/content/Intent;', 'I'],
  });
  a.moveResultObject(7);

  // info = new AlarmManager.AlarmClockInfo(nextTriggerMs, showIntent) -> v1
  a.newInstance(1, 'Landroid/app/AlarmManager$AlarmClockInfo;');
  a.invokeDirect([1, 4, 5, 6], {
    cls: 'Landroid/app/AlarmManager$AlarmClockInfo;',
    name: '<init>',
    ret: 'V',
    params: ['J', 'Landroid/app/PendingIntent;'],
  });
  a.invokeVirtual([0, 1, 7], {
    cls: 'Landroid/app/AlarmManager;',
    name: 'setAlarmClock',
    ret: 'V',
    params: ['Landroid/app/AlarmManager$AlarmClockInfo;', 'Landroid/app/PendingIntent;'],
  });

  a.label('tryEnd');
  a.goto8('done');
  a.label('catchAll');
  a.moveException(0);
  a.addTry('tryStart', 'tryEnd', 'Ljava/lang/Throwable;', 'catchAll');

  a.label('done');
  a.returnVoid();
  return a.build(13, 1, 4);
}

// =============================================================================
// 2. BootReceiver.scheduleAlarm(Context ctx, long delayMs)
//    Uses AlarmManager.setAlarmClock() for short test/immediate delays (<=15s)
//    so 5s Closed-App Test Alerts fire reliably on Xiaomi/POCO even when swiped
//    from Recent Apps; uses setExactAndAllowWhileIdle() -> setAndAllowWhileIdle()
//    fallback for 30s periodic Firestore notice polling.
// =============================================================================
function buildMobileScheduleAlarm(): { code: ParsedCodeItem; extraRefs: Fixup[] } {
  const a = new DalvikAsm();
  // regs=10 (locals v0..v6; params ctx=v7, delayMs=v8,v9), ins=3, outs=5
  a.label('tryOuterStart');
  a.ifEqz(7, 'done');
  a.constString(0, 'alarm');
  a.invokeVirtual([7, 0], {
    cls: 'Landroid/content/Context;',
    name: 'getSystemService',
    ret: 'Ljava/lang/Object;',
    params: ['Ljava/lang/String;'],
  });
  a.moveResultObject(0);
  a.ifEqz(0, 'done');
  a.checkCast(0, 'Landroid/app/AlarmManager;');

  // triggerAt = System.currentTimeMillis() + delayMs -> v2,v3
  a.invokeStatic([], {
    cls: 'Ljava/lang/System;',
    name: 'currentTimeMillis',
    ret: 'J',
    params: [],
  });
  a.moveResultWide(2);
  a.addLong2Addr(2, 8);

  // broadcastPi = PendingIntent.getBroadcast(ctx, 1001, new Intent(ctx, BootReceiver.class), 0x0c000000) -> v4
  a.newInstance(1, 'Landroid/content/Intent;');
  a.constClass(5, 'Lcom/masjid/tv/BootReceiver;');
  a.invokeDirect([1, 7, 5], {
    cls: 'Landroid/content/Intent;',
    name: '<init>',
    ret: 'V',
    params: ['Landroid/content/Context;', 'Ljava/lang/Class;'],
  });
  a.const16(5, 1001);
  a.constHigh16(6, 0x0c000000);
  a.invokeStatic([7, 5, 1, 6], {
    cls: 'Landroid/app/PendingIntent;',
    name: 'getBroadcast',
    ret: 'Landroid/app/PendingIntent;',
    params: ['Landroid/content/Context;', 'I', 'Landroid/content/Intent;', 'I'],
  });
  a.moveResultObject(4);

  // If delayMs <= 15000L, schedule via AlarmManager.setAlarmClock() (MIUI/HyperOS bypass)
  a.constWide16(5, 15000);
  a.cmpLong(1, 8, 5);
  a.ifGtz(1, 'periodicAlarm');

  a.label('tryShortStart');
  a.newInstance(1, 'Landroid/content/Intent;');
  a.constClass(5, 'Lcom/masjid/tv/MainActivity;');
  a.invokeDirect([1, 7, 5], {
    cls: 'Landroid/content/Intent;',
    name: '<init>',
    ret: 'V',
    params: ['Landroid/content/Context;', 'Ljava/lang/Class;'],
  });
  a.const16(5, 2003);
  a.constHigh16(6, 0x0c000000);
  a.invokeStatic([7, 5, 1, 6], {
    cls: 'Landroid/app/PendingIntent;',
    name: 'getActivity',
    ret: 'Landroid/app/PendingIntent;',
    params: ['Landroid/content/Context;', 'I', 'Landroid/content/Intent;', 'I'],
  });
  a.moveResultObject(5);

  a.newInstance(1, 'Landroid/app/AlarmManager$AlarmClockInfo;');
  a.invokeDirect([1, 2, 3, 5], {
    cls: 'Landroid/app/AlarmManager$AlarmClockInfo;',
    name: '<init>',
    ret: 'V',
    params: ['J', 'Landroid/app/PendingIntent;'],
  });
  a.invokeVirtual([0, 1, 4], {
    cls: 'Landroid/app/AlarmManager;',
    name: 'setAlarmClock',
    ret: 'V',
    params: ['Landroid/app/AlarmManager$AlarmClockInfo;', 'Landroid/app/PendingIntent;'],
  });
  a.label('tryShortEnd');
  a.goto16('done');
  a.label('catchShort');
  a.moveException(1);
  a.addTry('tryOuterStart', 'tryShortStart', 'Ljava/lang/Throwable;', 'catchOuter');
  a.addTry('tryShortStart', 'tryShortEnd', 'Ljava/lang/Throwable;', 'catchShort');

  // Periodic background notice sync: use battery-friendly setAndAllowWhileIdle() (Doze-respecting)
  // Exact prayer reminders are handled separately by AlarmManager.setAlarmClock().
  a.label('periodicAlarm');
  a.label('tryIdleStart');
  a.const4(1, 0); // AlarmManager.RTC_WAKEUP = 0
  a.invokeVirtual([0, 1, 2, 3, 4], {
    cls: 'Landroid/app/AlarmManager;',
    name: 'setAndAllowWhileIdle',
    ret: 'V',
    params: ['I', 'J', 'Landroid/app/PendingIntent;'],
  });
  a.label('tryIdleEnd');
  a.goto8('done');

  a.label('catchOuter');
  a.moveException(0);
  a.addTry('tryIdleStart', 'tryIdleEnd', 'Ljava/lang/Throwable;', 'catchOuter');

  a.label('done');
  a.returnVoid();
  return a.build(10, 3, 5);
}

// =============================================================================
// 3. BootReceiver.postNotification(Context ctx, String title, String body)
//    - Battery-friendly: NO deprecated SCREEN_DIM_WAKE_LOCK!
//    - Relies on high-priority NotificationChannel "masjid_alerts_v2"
//      (IMPORTANCE_HIGH, VISIBILITY_PUBLIC, vibration, lights, bypassDnd)
//    - PRIORITY_MAX, VISIBILITY_PUBLIC, CATEGORY_ALARM, BigTextStyle, ringtone
// =============================================================================
function buildMobilePostNotification(): { code: ParsedCodeItem; extraRefs: Fixup[] } {
  const a = new DalvikAsm();
  // regs=10 (locals v0..v6; params ctx=v7, title=v8, body=v9), ins=3, outs=4
  a.label('notifStart');
  a.ifEqz(7, 'done');

  // NotificationManager + NotificationChannel "masjid_alerts_v2"
  a.constString(0, 'notification');
  a.invokeVirtual([7, 0], {
    cls: 'Landroid/content/Context;',
    name: 'getSystemService',
    ret: 'Ljava/lang/Object;',
    params: ['Ljava/lang/String;'],
  });
  a.moveResultObject(0);
  a.ifEqz(0, 'done');
  a.checkCast(0, 'Landroid/app/NotificationManager;');

  a.constString(1, MOBILE_ALERT_CHANNEL_ID);
  a.sgetInt(2, {
    cls: 'Landroid/os/Build$VERSION;',
    type: 'I',
    name: 'SDK_INT',
  });
  a.const16(3, 26);
  a.ifLt(2, 3, 'legacyBuilder');

  // API 26+: configure NotificationChannel with lockscreen public visibility, vibration, lights, bypassDnd
  a.newInstance(2, 'Landroid/app/NotificationChannel;');
  a.constString(3, 'Jama Masjid Alerts');
  a.const4(4, 4); // IMPORTANCE_HIGH
  a.invokeDirect([2, 1, 3, 4], {
    cls: 'Landroid/app/NotificationChannel;',
    name: '<init>',
    ret: 'V',
    params: ['Ljava/lang/String;', 'Ljava/lang/CharSequence;', 'I'],
  });
  a.const4(3, 1); // Notification.VISIBILITY_PUBLIC = 1
  a.invokeVirtual([2, 3], {
    cls: 'Landroid/app/NotificationChannel;',
    name: 'setLockscreenVisibility',
    ret: 'V',
    params: ['I'],
  });
  a.const4(3, 1);
  a.invokeVirtual([2, 3], {
    cls: 'Landroid/app/NotificationChannel;',
    name: 'enableVibration',
    ret: 'V',
    params: ['Z'],
  });
  a.const4(3, 1);
  a.invokeVirtual([2, 3], {
    cls: 'Landroid/app/NotificationChannel;',
    name: 'enableLights',
    ret: 'V',
    params: ['Z'],
  });
  a.label('tryDndStart');
  a.const4(3, 1);
  a.invokeVirtual([2, 3], {
    cls: 'Landroid/app/NotificationChannel;',
    name: 'setBypassDnd',
    ret: 'V',
    params: ['Z'],
  });
  a.label('tryDndEnd');
  a.goto8('createChannel');
  a.label('catchDnd');
  a.moveException(3);
  a.addTry('notifStart', 'tryDndStart', 'Ljava/lang/Throwable;', 'catchOuter');
  a.addTry('tryDndStart', 'tryDndEnd', 'Ljava/lang/Throwable;', 'catchDnd');

  a.label('createChannel');
  a.invokeVirtual([0, 2], {
    cls: 'Landroid/app/NotificationManager;',
    name: 'createNotificationChannel',
    ret: 'V',
    params: ['Landroid/app/NotificationChannel;'],
  });

  a.newInstance(2, 'Landroid/app/Notification$Builder;');
  a.invokeDirect([2, 7, 1], {
    cls: 'Landroid/app/Notification$Builder;',
    name: '<init>',
    ret: 'V',
    params: ['Landroid/content/Context;', 'Ljava/lang/String;'],
  });
  a.goto16('configureBuilder');

  a.label('legacyBuilder');
  a.newInstance(2, 'Landroid/app/Notification$Builder;');
  a.invokeDirect([2, 7], {
    cls: 'Landroid/app/Notification$Builder;',
    name: '<init>',
    ret: 'V',
    params: ['Landroid/content/Context;'],
  });

  a.label('configureBuilder');
  a.const32(3, 0x7f030000); // app launcher icon
  a.invokeVirtual([2, 3], {
    cls: 'Landroid/app/Notification$Builder;',
    name: 'setSmallIcon',
    ret: 'Landroid/app/Notification$Builder;',
    params: ['I'],
  });
  a.invokeVirtual([2, 8], {
    cls: 'Landroid/app/Notification$Builder;',
    name: 'setContentTitle',
    ret: 'Landroid/app/Notification$Builder;',
    params: ['Ljava/lang/CharSequence;'],
  });
  a.invokeVirtual([2, 9], {
    cls: 'Landroid/app/Notification$Builder;',
    name: 'setContentText',
    ret: 'Landroid/app/Notification$Builder;',
    params: ['Ljava/lang/CharSequence;'],
  });

  // BigTextStyle so full Hindi/Urdu prayer announcement is readable on lock screen
  a.newInstance(3, 'Landroid/app/Notification$BigTextStyle;');
  a.invokeDirect([3], {
    cls: 'Landroid/app/Notification$BigTextStyle;',
    name: '<init>',
    ret: 'V',
    params: [],
  });
  a.invokeVirtual([3, 9], {
    cls: 'Landroid/app/Notification$BigTextStyle;',
    name: 'bigText',
    ret: 'Landroid/app/Notification$BigTextStyle;',
    params: ['Ljava/lang/CharSequence;'],
  });
  a.moveResultObject(3);
  a.invokeVirtual([2, 3], {
    cls: 'Landroid/app/Notification$Builder;',
    name: 'setStyle',
    ret: 'Landroid/app/Notification$Builder;',
    params: ['Landroid/app/Notification$Style;'],
  });

  a.const4(3, 1);
  a.invokeVirtual([2, 3], {
    cls: 'Landroid/app/Notification$Builder;',
    name: 'setAutoCancel',
    ret: 'Landroid/app/Notification$Builder;',
    params: ['Z'],
  });
  a.const4(3, -1); // Notification.DEFAULT_ALL
  a.invokeVirtual([2, 3], {
    cls: 'Landroid/app/Notification$Builder;',
    name: 'setDefaults',
    ret: 'Landroid/app/Notification$Builder;',
    params: ['I'],
  });
  a.const4(3, 2); // Notification.PRIORITY_MAX = 2
  a.invokeVirtual([2, 3], {
    cls: 'Landroid/app/Notification$Builder;',
    name: 'setPriority',
    ret: 'Landroid/app/Notification$Builder;',
    params: ['I'],
  });
  a.const4(3, 1); // Notification.VISIBILITY_PUBLIC = 1
  a.invokeVirtual([2, 3], {
    cls: 'Landroid/app/Notification$Builder;',
    name: 'setVisibility',
    ret: 'Landroid/app/Notification$Builder;',
    params: ['I'],
  });
  a.constString(3, 'alarm'); // Notification.CATEGORY_ALARM
  a.invokeVirtual([2, 3], {
    cls: 'Landroid/app/Notification$Builder;',
    name: 'setCategory',
    ret: 'Landroid/app/Notification$Builder;',
    params: ['Ljava/lang/String;'],
  });

  // Content intent opens MainActivity
  a.newInstance(3, 'Landroid/content/Intent;');
  a.constClass(4, 'Lcom/masjid/tv/MainActivity;');
  a.invokeDirect([3, 7, 4], {
    cls: 'Landroid/content/Intent;',
    name: '<init>',
    ret: 'V',
    params: ['Landroid/content/Context;', 'Ljava/lang/Class;'],
  });
  a.const4(4, 0);
  a.constHigh16(5, 0x0c000000);
  a.invokeStatic([7, 4, 3, 5], {
    cls: 'Landroid/app/PendingIntent;',
    name: 'getActivity',
    ret: 'Landroid/app/PendingIntent;',
    params: ['Landroid/content/Context;', 'I', 'Landroid/content/Intent;', 'I'],
  });
  a.moveResultObject(3);
  a.invokeVirtual([2, 3], {
    cls: 'Landroid/app/Notification$Builder;',
    name: 'setContentIntent',
    ret: 'Landroid/app/Notification$Builder;',
    params: ['Landroid/app/PendingIntent;'],
  });

  a.invokeVirtual([2], {
    cls: 'Landroid/app/Notification$Builder;',
    name: 'build',
    ret: 'Landroid/app/Notification;',
    params: [],
  });
  a.moveResultObject(2);

  a.invokeStatic([], {
    cls: 'Ljava/lang/System;',
    name: 'currentTimeMillis',
    ret: 'J',
    params: [],
  });
  a.moveResultWide(3);
  a.longToInt(3, 3);
  a.invokeVirtual([0, 3, 2], {
    cls: 'Landroid/app/NotificationManager;',
    name: 'notify',
    ret: 'V',
    params: ['I', 'Landroid/app/Notification;'],
  });

  // Play default notification tone in guarded block so OEM muted channels still chime
  a.label('tryToneStart');
  a.const4(3, 2); // RingtoneManager.TYPE_NOTIFICATION
  a.invokeStatic([3], {
    cls: 'Landroid/media/RingtoneManager;',
    name: 'getDefaultUri',
    ret: 'Landroid/net/Uri;',
    params: ['I'],
  });
  a.moveResultObject(3);
  a.invokeStatic([7, 3], {
    cls: 'Landroid/media/RingtoneManager;',
    name: 'getRingtone',
    ret: 'Landroid/media/Ringtone;',
    params: ['Landroid/content/Context;', 'Landroid/net/Uri;'],
  });
  a.moveResultObject(3);
  a.ifEqz(3, 'tryToneEnd');
  a.invokeVirtual([3], {
    cls: 'Landroid/media/Ringtone;',
    name: 'play',
    ret: 'V',
    params: [],
  });
  a.label('tryToneEnd');
  a.goto8('tryOuterEnd');
  a.label('catchTone');
  a.moveException(3);
  a.addTry('createChannel', 'tryToneStart', 'Ljava/lang/Throwable;', 'catchOuter');
  a.addTry('tryToneStart', 'tryToneEnd', 'Ljava/lang/Throwable;', 'catchTone');

  a.label('tryOuterEnd');
  a.goto8('done');
  a.label('catchOuter');
  a.moveException(0);

  a.label('done');
  a.returnVoid();
  return a.build(10, 3, 4);
}

// =============================================================================
// 4. BootReceiver.onReceive(Context ctx, Intent intent)
//    - Acquires 20s PARTIAL_WAKE_LOCK ("MasjidAlerts:BgWake")
//    - Re-arms BOTH 30s alarm AND next-prayer AlarmManager.setAlarmClock()
//    - Checks masjid_alerts_enabled
//    - Fires queued __PENDING_BODY__ (5s closed-app test alert!) if present
//    - Fires due local weekly IST prayer alert if not already posted
//    - Calls goAsync() before launching Thread(this).start() so MIUI/HyperOS
//      does NOT freeze the process during Firestore REST alert polling
// =============================================================================
function buildMobileBootOnReceive(): { code: ParsedCodeItem; extraRefs: Fixup[] } {
  const a = new DalvikAsm();
  // regs=12 (locals v0..v8; params this=v9, ctx=v10, intent=v11), ins=3, outs=4
  a.label('tryOuterStart');
  a.ifEqz(10, 'done');

  // 1. Acquire 20s PARTIAL_WAKE_LOCK ("MasjidAlerts:BgWake")
  a.label('tryWlStart');
  a.constString(0, 'power');
  a.invokeVirtual([10, 0], {
    cls: 'Landroid/content/Context;',
    name: 'getSystemService',
    ret: 'Ljava/lang/Object;',
    params: ['Ljava/lang/String;'],
  });
  a.moveResultObject(0);
  a.instanceOf(1, 0, 'Landroid/os/PowerManager;');
  a.ifEqz(1, 'tryWlEnd');
  a.checkCast(0, 'Landroid/os/PowerManager;');
  a.const4(1, 1); // PARTIAL_WAKE_LOCK
  a.constString(2, 'MasjidAlerts:BgWake');
  a.invokeVirtual([0, 1, 2], {
    cls: 'Landroid/os/PowerManager;',
    name: 'newWakeLock',
    ret: 'Landroid/os/PowerManager$WakeLock;',
    params: ['I', 'Ljava/lang/String;'],
  });
  a.moveResultObject(0);
  a.ifEqz(0, 'tryWlEnd');
  a.const4(1, 0);
  a.invokeVirtual([0, 1], {
    cls: 'Landroid/os/PowerManager$WakeLock;',
    name: 'setReferenceCounted',
    ret: 'V',
    params: ['Z'],
  });
  a.constWide16(1, 5000); // Brief 5s safety cap; always released immediately in BootReceiver.run() cleanup
  a.invokeVirtual([0, 1, 2], {
    cls: 'Landroid/os/PowerManager$WakeLock;',
    name: 'acquire',
    ret: 'V',
    params: ['J'],
  });
  a.iputObject(0, 9, F_BR_BG_WAKELOCK);
  a.label('tryWlEnd');
  a.goto8('afterWl');
  a.label('catchWl');
  a.moveException(0);
  a.addTry('tryWlStart', 'tryWlEnd', 'Ljava/lang/Throwable;', 'catchWl');

  a.label('afterWl');
  // 2. Re-arm battery-friendly 15-min background notice sync AND exact next-prayer AlarmClock
  a.constWide32(0, MOBILE_BACKGROUND_SYNC_INTERVAL_MS);
  a.invokeStatic([10, 0, 1], M_BR_SCHEDULE_ALARM);
  a.invokeStatic([10], M_BR_SCHEDULE_NEXT_ALARM_CLOCK);

  // 3. Open MasjidTVPrefs
  a.constString(0, 'MasjidTVPrefs');
  a.const4(1, 0);
  a.invokeVirtual([10, 0, 1], {
    cls: 'Landroid/content/Context;',
    name: 'getSharedPreferences',
    ret: 'Landroid/content/SharedPreferences;',
    params: ['Ljava/lang/String;', 'I'],
  });
  a.moveResultObject(0); // prefs = v0

  // 4. Respect masjid_alerts_enabled == "0"
  a.constString(1, 'masjid_alerts_enabled');
  a.constString(2, '1');
  a.invokeInterface([0, 1, 2], {
    cls: 'Landroid/content/SharedPreferences;',
    name: 'getString',
    ret: 'Ljava/lang/String;',
    params: ['Ljava/lang/String;', 'Ljava/lang/String;'],
  });
  a.moveResultObject(1);
  a.constString(2, '0');
  a.invokeVirtual([2, 1], {
    cls: 'Ljava/lang/String;',
    name: 'equals',
    ret: 'Z',
    params: ['Ljava/lang/Object;'],
  });
  a.moveResult(2);
  a.ifNez(2, 'releaseAndReturn');

  // 5. Check queued 5s closed-app test alert (__PENDING_BODY__)
  a.constString(1, '__PENDING_BODY__');
  a.constString(2, '');
  a.invokeInterface([0, 1, 2], {
    cls: 'Landroid/content/SharedPreferences;',
    name: 'getString',
    ret: 'Ljava/lang/String;',
    params: ['Ljava/lang/String;', 'Ljava/lang/String;'],
  });
  a.moveResultObject(1); // pendingBody
  a.ifEqz(1, 'checkWeeklySchedule');
  a.invokeVirtual([1], {
    cls: 'Ljava/lang/String;',
    name: 'length',
    ret: 'I',
    params: [],
  });
  a.moveResult(2);
  a.ifEqz(2, 'checkWeeklySchedule');

  // Clear __PENDING_BODY__ immediately and post notification
  a.invokeInterface([0], {
    cls: 'Landroid/content/SharedPreferences;',
    name: 'edit',
    ret: 'Landroid/content/SharedPreferences$Editor;',
    params: [],
  });
  a.moveResultObject(2);
  a.constString(3, '__PENDING_BODY__');
  a.constString(4, '');
  a.invokeInterface([2, 3, 4], {
    cls: 'Landroid/content/SharedPreferences$Editor;',
    name: 'putString',
    ret: 'Landroid/content/SharedPreferences$Editor;',
    params: ['Ljava/lang/String;', 'Ljava/lang/String;'],
  });
  a.invokeInterface([2], {
    cls: 'Landroid/content/SharedPreferences$Editor;',
    name: 'apply',
    ret: 'V',
    params: [],
  });
  a.constString(2, '__NOTIFY_TITLE__');
  a.constString(3, 'Jama Masjid Alerts');
  a.invokeInterface([0, 2, 3], {
    cls: 'Landroid/content/SharedPreferences;',
    name: 'getString',
    ret: 'Ljava/lang/String;',
    params: ['Ljava/lang/String;', 'Ljava/lang/String;'],
  });
  a.moveResultObject(2);
  a.invokeStatic([10, 2, 1], M_BR_POST_NOTIFICATION);

  // 6. Check local weekly IST prayer schedule
  a.label('checkWeeklySchedule');
  a.invokeStatic([], {
    cls: 'Ljava/lang/System;',
    name: 'currentTimeMillis',
    ret: 'J',
    params: [],
  });
  a.moveResultWide(2);
  a.constWide32(4, 60000);
  a.divLong2Addr(2, 4);
  a.constWide16(4, 330);
  a.addLong2Addr(2, 4);
  a.constWide16(4, 10080);
  a.remLong2Addr(2, 4);
  a.longToInt(1, 2); // nowWeekMin -> v1
  a.invokeStatic([1], {
    cls: 'Ljava/lang/String;',
    name: 'valueOf',
    ret: 'Ljava/lang/String;',
    params: ['I'],
  });
  a.moveResultObject(1);
  a.const4(2, 0);
  a.invokeInterface([0, 1, 2], {
    cls: 'Landroid/content/SharedPreferences;',
    name: 'getString',
    ret: 'Ljava/lang/String;',
    params: ['Ljava/lang/String;', 'Ljava/lang/String;'],
  });
  a.moveResultObject(2); // msg
  a.ifEqz(2, 'startWorker');

  a.constString(3, '__PENDING_READY__');
  a.const4(4, 0);
  a.invokeInterface([0, 3, 4], {
    cls: 'Landroid/content/SharedPreferences;',
    name: 'getString',
    ret: 'Ljava/lang/String;',
    params: ['Ljava/lang/String;', 'Ljava/lang/String;'],
  });
  a.moveResultObject(4);
  a.invokeVirtual([2, 4], {
    cls: 'Ljava/lang/String;',
    name: 'equals',
    ret: 'Z',
    params: ['Ljava/lang/Object;'],
  });
  a.moveResult(4);
  a.ifNez(4, 'startWorker');

  a.invokeInterface([0], {
    cls: 'Landroid/content/SharedPreferences;',
    name: 'edit',
    ret: 'Landroid/content/SharedPreferences$Editor;',
    params: [],
  });
  a.moveResultObject(4);
  a.invokeInterface([4, 3, 2], {
    cls: 'Landroid/content/SharedPreferences$Editor;',
    name: 'putString',
    ret: 'Landroid/content/SharedPreferences$Editor;',
    params: ['Ljava/lang/String;', 'Ljava/lang/String;'],
  });
  a.invokeInterface([4], {
    cls: 'Landroid/content/SharedPreferences$Editor;',
    name: 'apply',
    ret: 'V',
    params: [],
  });
  a.constString(3, 'Jama Masjid Alerts');
  a.invokeStatic([10, 3, 2], M_BR_POST_NOTIFICATION);

  // 7. Keep process alive with goAsync() and launch background Firestore poll thread
  a.label('startWorker');
  a.invokeVirtual([10], {
    cls: 'Landroid/content/Context;',
    name: 'getApplicationContext',
    ret: 'Landroid/content/Context;',
    params: [],
  });
  a.moveResultObject(1);
  a.ifNez(1, 'storeAppCtx');
  a.moveObject(1, 10);
  a.label('storeAppCtx');
  a.iputObject(1, 9, F_BR_APP_CONTEXT);

  a.label('tryGoAsyncStart');
  a.invokeVirtual([9], {
    cls: 'Landroid/content/BroadcastReceiver;',
    name: 'goAsync',
    ret: 'Landroid/content/BroadcastReceiver$PendingResult;',
    params: [],
  });
  a.moveResultObject(1);
  a.iputObject(1, 9, F_BR_PENDING_RESULT);
  a.label('tryGoAsyncEnd');
  a.goto8('launchThread');
  a.label('catchGoAsync');
  a.moveException(1);
  a.addTry('afterWl', 'tryGoAsyncStart', 'Ljava/lang/Throwable;', 'catchOuter');
  a.addTry('tryGoAsyncStart', 'tryGoAsyncEnd', 'Ljava/lang/Throwable;', 'catchGoAsync');

  a.label('launchThread');
  a.newInstance(2, 'Ljava/lang/Thread;');
  a.invokeDirect([2, 9], {
    cls: 'Ljava/lang/Thread;',
    name: '<init>',
    ret: 'V',
    params: ['Ljava/lang/Runnable;'],
  });
  a.invokeVirtual([2], {
    cls: 'Ljava/lang/Thread;',
    name: 'start',
    ret: 'V',
    params: [],
  });

  a.label('tryOuterEnd');
  a.goto8('done');

  a.label('catchOuter');
  a.moveException(0);
  a.addTry('launchThread', 'tryOuterEnd', 'Ljava/lang/Throwable;', 'catchOuter');

  a.label('releaseAndReturn');
  a.label('tryRelStart');
  a.igetObject(0, 9, F_BR_BG_WAKELOCK);
  a.ifEqz(0, 'tryRelEnd');
  a.invokeVirtual([0], {
    cls: 'Landroid/os/PowerManager$WakeLock;',
    name: 'isHeld',
    ret: 'Z',
    params: [],
  });
  a.moveResult(1);
  a.ifEqz(1, 'tryRelEnd');
  a.invokeVirtual([0], {
    cls: 'Landroid/os/PowerManager$WakeLock;',
    name: 'release',
    ret: 'V',
    params: [],
  });
  a.label('tryRelEnd');
  a.goto8('done');
  a.label('catchRel');
  a.moveException(0);
  a.addTry('tryRelStart', 'tryRelEnd', 'Ljava/lang/Throwable;', 'catchRel');

  a.label('done');
  a.returnVoid();
  return a.build(12, 3, 4);
}

// =============================================================================
// 5. BootReceiver.run()
//    Preserves exact Firestore REST payload.alert polling + dedup via
//    __LAST_ALERT_ID__, AND ALWAYS finishes goAsync() PendingResult and
//    releases bgWakeLock in cleanup so MIUI/Android never flag wake lock leaks.
// =============================================================================
function buildMobileBootRun(): { code: ParsedCodeItem; extraRefs: Fixup[] } {
  const a = new DalvikAsm();
  // regs=9 (locals v0..v7; this=v8), ins=1, outs=3
  a.label('tryWorkStart');
  a.igetObject(0, 8, F_BR_APP_CONTEXT);
  a.ifEqz(0, 'cleanup');

  // Check masjid_alerts_enabled before network poll
  a.constString(1, 'MasjidTVPrefs');
  a.const4(2, 0);
  a.invokeVirtual([0, 1, 2], {
    cls: 'Landroid/content/Context;',
    name: 'getSharedPreferences',
    ret: 'Landroid/content/SharedPreferences;',
    params: ['Ljava/lang/String;', 'I'],
  });
  a.moveResultObject(1);
  a.constString(2, 'masjid_alerts_enabled');
  a.constString(3, '1');
  a.invokeInterface([1, 2, 3], {
    cls: 'Landroid/content/SharedPreferences;',
    name: 'getString',
    ret: 'Ljava/lang/String;',
    params: ['Ljava/lang/String;', 'Ljava/lang/String;'],
  });
  a.moveResultObject(2);
  a.constString(3, '0');
  a.invokeVirtual([3, 2], {
    cls: 'Ljava/lang/String;',
    name: 'equals',
    ret: 'Z',
    params: ['Ljava/lang/Object;'],
  });
  a.moveResult(2);
  a.ifNez(2, 'cleanup');

  // Open HTTPS connection to Firestore payload.alert endpoint
  a.newInstance(1, 'Ljava/net/URL;');
  a.constString(2, MOBILE_FIRESTORE_ALERT_URL);
  a.invokeDirect([1, 2], {
    cls: 'Ljava/net/URL;',
    name: '<init>',
    ret: 'V',
    params: ['Ljava/lang/String;'],
  });
  a.invokeVirtual([1], {
    cls: 'Ljava/net/URL;',
    name: 'openConnection',
    ret: 'Ljava/net/URLConnection;',
    params: [],
  });
  a.moveResultObject(1);
  a.const16(2, 8000);
  a.invokeVirtual([1, 2], {
    cls: 'Ljava/net/URLConnection;',
    name: 'setConnectTimeout',
    ret: 'V',
    params: ['I'],
  });
  a.invokeVirtual([1, 2], {
    cls: 'Ljava/net/URLConnection;',
    name: 'setReadTimeout',
    ret: 'V',
    params: ['I'],
  });
  a.invokeVirtual([1], {
    cls: 'Ljava/net/URLConnection;',
    name: 'getInputStream',
    ret: 'Ljava/io/InputStream;',
    params: [],
  });
  a.moveResultObject(1);
  a.newInstance(2, 'Ljava/io/InputStreamReader;');
  a.constString(3, 'UTF-8');
  a.invokeDirect([2, 1, 3], {
    cls: 'Ljava/io/InputStreamReader;',
    name: '<init>',
    ret: 'V',
    params: ['Ljava/io/InputStream;', 'Ljava/lang/String;'],
  });
  a.newInstance(1, 'Ljava/io/BufferedReader;');
  a.invokeDirect([1, 2], {
    cls: 'Ljava/io/BufferedReader;',
    name: '<init>',
    ret: 'V',
    params: ['Ljava/io/Reader;'],
  });

  // Extract 3 stringValue entries: id (v3), title (v4), body (v5)
  a.const4(3, 0);
  a.const4(4, 0);
  a.const4(5, 0);
  a.constString(7, '');

  a.label('readLoop');
  a.invokeVirtual([1], {
    cls: 'Ljava/io/BufferedReader;',
    name: 'readLine',
    ret: 'Ljava/lang/String;',
    params: [],
  });
  a.moveResultObject(6);
  a.ifEqz(6, 'afterRead');
  a.constString(2, MOBILE_FIRESTORE_LINE_REGEX);
  a.invokeVirtual([6, 2, 7], {
    cls: 'Ljava/lang/String;',
    name: 'replaceAll',
    ret: 'Ljava/lang/String;',
    params: ['Ljava/lang/String;', 'Ljava/lang/String;'],
  });
  a.moveResultObject(2);
  a.invokeVirtual([6, 2], {
    cls: 'Ljava/lang/String;',
    name: 'equals',
    ret: 'Z',
    params: ['Ljava/lang/Object;'],
  });
  a.moveResult(6);
  a.ifNez(6, 'readLoop');
  a.ifNez(3, 'checkTitleSlot');
  a.moveObject(3, 2);
  a.goto8('readLoop');
  a.label('checkTitleSlot');
  a.ifNez(4, 'storeBodySlot');
  a.moveObject(4, 2);
  a.goto8('readLoop');
  a.label('storeBodySlot');
  a.moveObject(5, 2);

  a.label('afterRead');
  a.invokeVirtual([1], {
    cls: 'Ljava/io/BufferedReader;',
    name: 'close',
    ret: 'V',
    params: [],
  });
  a.ifEqz(3, 'cleanup');
  a.ifEqz(4, 'cleanup');
  a.ifEqz(5, 'cleanup');

  a.constString(1, 'MasjidTVPrefs');
  a.const4(2, 0);
  a.invokeVirtual([0, 1, 2], {
    cls: 'Landroid/content/Context;',
    name: 'getSharedPreferences',
    ret: 'Landroid/content/SharedPreferences;',
    params: ['Ljava/lang/String;', 'I'],
  });
  a.moveResultObject(1);
  a.constString(2, '__LAST_ALERT_ID__');
  a.constString(6, '');
  a.invokeInterface([1, 2, 6], {
    cls: 'Landroid/content/SharedPreferences;',
    name: 'getString',
    ret: 'Ljava/lang/String;',
    params: ['Ljava/lang/String;', 'Ljava/lang/String;'],
  });
  a.moveResultObject(6);
  a.invokeVirtual([6, 3], {
    cls: 'Ljava/lang/String;',
    name: 'equals',
    ret: 'Z',
    params: ['Ljava/lang/Object;'],
  });
  a.moveResult(6);
  a.ifNez(6, 'cleanup');

  a.invokeInterface([1], {
    cls: 'Landroid/content/SharedPreferences;',
    name: 'edit',
    ret: 'Landroid/content/SharedPreferences$Editor;',
    params: [],
  });
  a.moveResultObject(6);
  a.invokeInterface([6, 2, 3], {
    cls: 'Landroid/content/SharedPreferences$Editor;',
    name: 'putString',
    ret: 'Landroid/content/SharedPreferences$Editor;',
    params: ['Ljava/lang/String;', 'Ljava/lang/String;'],
  });
  a.invokeInterface([6], {
    cls: 'Landroid/content/SharedPreferences$Editor;',
    name: 'apply',
    ret: 'V',
    params: [],
  });
  a.invokeStatic([0, 4, 5], M_BR_POST_NOTIFICATION);

  a.label('tryWorkEnd');
  a.goto8('cleanup');
  a.label('catchWork');
  a.moveException(0);
  a.addTry('tryWorkStart', 'tryWorkEnd', 'Ljava/lang/Throwable;', 'catchWork');

  // Guaranteed cleanup: finish goAsync() PendingResult + release PARTIAL_WAKE_LOCK
  a.label('cleanup');
  a.label('tryPrStart');
  a.igetObject(0, 8, F_BR_PENDING_RESULT);
  a.ifEqz(0, 'tryPrEnd');
  a.invokeVirtual([0], {
    cls: 'Landroid/content/BroadcastReceiver$PendingResult;',
    name: 'finish',
    ret: 'V',
    params: [],
  });
  a.const4(0, 0);
  a.iputObject(0, 8, F_BR_PENDING_RESULT);
  a.label('tryPrEnd');
  a.goto8('tryWlRelStart');
  a.label('catchPr');
  a.moveException(0);
  a.addTry('tryPrStart', 'tryPrEnd', 'Ljava/lang/Throwable;', 'catchPr');

  a.label('tryWlRelStart');
  a.igetObject(0, 8, F_BR_BG_WAKELOCK);
  a.ifEqz(0, 'tryWlRelEnd');
  a.invokeVirtual([0], {
    cls: 'Landroid/os/PowerManager$WakeLock;',
    name: 'isHeld',
    ret: 'Z',
    params: [],
  });
  a.moveResult(1);
  a.ifEqz(1, 'clearWlField');
  a.invokeVirtual([0], {
    cls: 'Landroid/os/PowerManager$WakeLock;',
    name: 'release',
    ret: 'V',
    params: [],
  });
  a.label('clearWlField');
  a.const4(0, 0);
  a.iputObject(0, 8, F_BR_BG_WAKELOCK);
  a.label('tryWlRelEnd');
  a.goto8('done');
  a.label('catchWlRel');
  a.moveException(0);
  a.addTry('tryWlRelStart', 'tryWlRelEnd', 'Ljava/lang/Throwable;', 'catchWlRel');

  a.label('done');
  a.returnVoid();
  return a.build(9, 1, 3);
}

// =============================================================================
// 6. MainActivity Lifecycle Re-arming (onCreate, onWindowFocusChanged, onPause, onStop, onDestroy)
// =============================================================================
function buildMobileLifecycleReArm(
  superName: 'onPause' | 'onStop' | 'onDestroy'
): { code: ParsedCodeItem; extraRefs: Fixup[] } {
  const a = new DalvikAsm();
  // regs=4 (locals v0..v2; this=v3), ins=1, outs=3
  a.invokeSuper([3], {
    cls: 'Landroid/app/Activity;',
    name: superName,
    ret: 'V',
    params: [],
  });
  a.invokeStatic([3], M_BR_SCHEDULE_NEXT_ALARM_CLOCK);
  a.constWide32(0, MOBILE_BACKGROUND_SYNC_INTERVAL_MS);
  a.invokeStatic([3, 0, 1], M_BR_SCHEDULE_ALARM);
  a.returnVoid();
  return a.build(4, 1, 3);
}

function buildMobileOnWindowFocusChanged(): { code: ParsedCodeItem; extraRefs: Fixup[] } {
  const a = new DalvikAsm();
  // regs=4 (locals v0,v1; this=v2, hasFocus=v3), ins=2, outs=3
  a.invokeSuper([2, 3], {
    cls: 'Landroid/app/Activity;',
    name: 'onWindowFocusChanged',
    ret: 'V',
    params: ['Z'],
  });
  a.invokeStatic([2], M_BR_SCHEDULE_NEXT_ALARM_CLOCK);
  a.constWide32(0, MOBILE_BACKGROUND_SYNC_INTERVAL_MS);
  a.invokeStatic([2, 0, 1], M_BR_SCHEDULE_ALARM);
  a.returnVoid();
  return a.build(4, 2, 3);
}

function upgradeMobileMainActivityOnCreate(
  orig: { code: ParsedCodeItem; fixups: Fixup[] }
): { code: ParsedCodeItem; fixups: Fixup[] } {
  // Keep every existing WebView / notification permission / scheduleAlarm call intact,
  // strip only any duplicate scheduleNextPrayerAlarmClock / attachFileChooserClient + trailing return-void,
  // and append attachFileChooserClient() + BootReceiver.scheduleNextPrayerAlarmClock(this) before returning.
  const rewritten = rewriteInsnsWithPredicate(orig, (_pc, op, _len, fx) => {
    if (op === 0x0e) return true;
    if (
      fx &&
      fx.type === 'method' &&
      ((fx.value.cls === 'Lcom/masjid/tv/BootReceiver;' && fx.value.name === 'scheduleNextPrayerAlarmClock') ||
        (fx.value.cls === 'Lcom/masjid/tv/MainActivity;' && fx.value.name === 'attachFileChooserClient'))
    ) {
      return true;
    }
    return false;
  });

  const newInsns = [...rewritten.code.insns];
  const newFixups = [...rewritten.fixups];
  const thisReg = rewritten.thisReg;
  const idxAttach = newInsns.length + 1;
  newInsns.push(0x1070, 0, thisReg & 0xf); // invoke-direct {this}, MainActivity.attachFileChooserClient()V
  newFixups.push({ type: 'method', wordIdx: idxAttach, value: M_MA_ATTACH_FILE_CHOOSER });
  const idxCall = newInsns.length + 1;
  newInsns.push(0x1071, 0, thisReg & 0xf); // invoke-static {this}, BootReceiver.scheduleNextPrayerAlarmClock(Context)V
  newFixups.push({ type: 'method', wordIdx: idxCall, value: M_BR_SCHEDULE_NEXT_ALARM_CLOCK });
  newInsns.push(0x000e); // return-void

  return {
    code: {
      registersSize: rewritten.code.registersSize,
      insSize: rewritten.code.insSize,
      outsSize: Math.max(rewritten.code.outsSize, 3),
      insns: newInsns,
      tries: rewritten.code.tries,
      remapped: true,
    },
    fixups: newFixups,
  };
}

// =============================================================================
// 7. MainActivity$AndroidStorageBridge New @JavascriptInterface OEM Methods
// =============================================================================
function buildBridgeGetDeviceBrand(): { code: ParsedCodeItem; extraRefs: Fixup[] } {
  const a = new DalvikAsm();
  // regs=4 (locals v0..v2; this=v3), ins=1, outs=2
  a.label('tryStart');
  a.newInstance(0, 'Ljava/lang/StringBuilder;');
  a.invokeDirect([0], {
    cls: 'Ljava/lang/StringBuilder;',
    name: '<init>',
    ret: 'V',
    params: [],
  });
  a.sgetObject(1, { cls: 'Landroid/os/Build;', type: 'Ljava/lang/String;', name: 'MANUFACTURER' });
  a.invokeVirtual([0, 1], {
    cls: 'Ljava/lang/StringBuilder;',
    name: 'append',
    ret: 'Ljava/lang/StringBuilder;',
    params: ['Ljava/lang/String;'],
  });
  a.constString(1, '|');
  a.invokeVirtual([0, 1], {
    cls: 'Ljava/lang/StringBuilder;',
    name: 'append',
    ret: 'Ljava/lang/StringBuilder;',
    params: ['Ljava/lang/String;'],
  });
  a.sgetObject(2, { cls: 'Landroid/os/Build;', type: 'Ljava/lang/String;', name: 'MODEL' });
  a.invokeVirtual([0, 2], {
    cls: 'Ljava/lang/StringBuilder;',
    name: 'append',
    ret: 'Ljava/lang/StringBuilder;',
    params: ['Ljava/lang/String;'],
  });
  a.invokeVirtual([0, 1], {
    cls: 'Ljava/lang/StringBuilder;',
    name: 'append',
    ret: 'Ljava/lang/StringBuilder;',
    params: ['Ljava/lang/String;'],
  });
  a.sgetInt(2, { cls: 'Landroid/os/Build$VERSION;', type: 'I', name: 'SDK_INT' });
  a.invokeVirtual([0, 2], {
    cls: 'Ljava/lang/StringBuilder;',
    name: 'append',
    ret: 'Ljava/lang/StringBuilder;',
    params: ['I'],
  });
  a.invokeVirtual([0], {
    cls: 'Ljava/lang/StringBuilder;',
    name: 'toString',
    ret: 'Ljava/lang/String;',
    params: [],
  });
  a.moveResultObject(0);
  a.returnObject(0);
  a.label('tryEnd');

  a.label('catchAll');
  a.moveException(0);
  a.addTry('tryStart', 'tryEnd', 'Ljava/lang/Throwable;', 'catchAll');
  a.constString(0, '');
  a.returnObject(0);
  return a.build(4, 1, 2);
}

function buildBridgeIsBatteryOptimizationIgnored(): { code: ParsedCodeItem; extraRefs: Fixup[] } {
  const a = new DalvikAsm();
  // regs=4 (locals v0..v2; this=v3), ins=1, outs=2
  a.label('tryStart');
  a.sgetInt(0, { cls: 'Landroid/os/Build$VERSION;', type: 'I', name: 'SDK_INT' });
  a.const16(1, 23);
  a.ifLt(0, 1, 'retTrue');

  a.igetObject(0, 3, F_BRIDGE_CONTEXT);
  a.ifEqz(0, 'retUnknown');
  a.constString(1, 'power');
  a.invokeVirtual([0, 1], {
    cls: 'Landroid/content/Context;',
    name: 'getSystemService',
    ret: 'Ljava/lang/Object;',
    params: ['Ljava/lang/String;'],
  });
  a.moveResultObject(1);
  a.instanceOf(2, 1, 'Landroid/os/PowerManager;');
  a.ifEqz(2, 'retUnknown');
  a.checkCast(1, 'Landroid/os/PowerManager;');
  a.invokeVirtual([0], {
    cls: 'Landroid/content/Context;',
    name: 'getPackageName',
    ret: 'Ljava/lang/String;',
    params: [],
  });
  a.moveResultObject(2);
  a.invokeVirtual([1, 2], {
    cls: 'Landroid/os/PowerManager;',
    name: 'isIgnoringBatteryOptimizations',
    ret: 'Z',
    params: ['Ljava/lang/String;'],
  });
  a.moveResult(0);
  a.ifNez(0, 'retTrue');
  a.constString(0, 'false');
  a.returnObject(0);

  a.label('retTrue');
  a.constString(0, 'true');
  a.returnObject(0);

  a.label('tryEnd');
  a.label('catchAll');
  a.moveException(0);
  a.addTry('tryStart', 'tryEnd', 'Ljava/lang/Throwable;', 'catchAll');

  a.label('retUnknown');
  a.constString(0, 'unknown');
  a.returnObject(0);
  return a.build(4, 1, 2);
}

function buildBridgeRequestIgnoreBatteryOptimizations(): { code: ParsedCodeItem; extraRefs: Fixup[] } {
  const a = new DalvikAsm();
  // regs=5 (locals v0..v3; this=v4), ins=1, outs=3
  a.igetObject(0, 4, F_BRIDGE_CONTEXT);
  a.ifEqz(0, 'done');

  // Try direct per-app battery exemption dialog first
  a.label('tryDirectStart');
  a.newInstance(1, 'Ljava/lang/StringBuilder;');
  a.invokeDirect([1], {
    cls: 'Ljava/lang/StringBuilder;',
    name: '<init>',
    ret: 'V',
    params: [],
  });
  a.constString(2, 'package:');
  a.invokeVirtual([1, 2], {
    cls: 'Ljava/lang/StringBuilder;',
    name: 'append',
    ret: 'Ljava/lang/StringBuilder;',
    params: ['Ljava/lang/String;'],
  });
  a.invokeVirtual([0], {
    cls: 'Landroid/content/Context;',
    name: 'getPackageName',
    ret: 'Ljava/lang/String;',
    params: [],
  });
  a.moveResultObject(2);
  a.invokeVirtual([1, 2], {
    cls: 'Ljava/lang/StringBuilder;',
    name: 'append',
    ret: 'Ljava/lang/StringBuilder;',
    params: ['Ljava/lang/String;'],
  });
  a.invokeVirtual([1], {
    cls: 'Ljava/lang/StringBuilder;',
    name: 'toString',
    ret: 'Ljava/lang/String;',
    params: [],
  });
  a.moveResultObject(1);
  a.invokeStatic([1], {
    cls: 'Landroid/net/Uri;',
    name: 'parse',
    ret: 'Landroid/net/Uri;',
    params: ['Ljava/lang/String;'],
  });
  a.moveResultObject(1);

  a.newInstance(2, 'Landroid/content/Intent;');
  a.constString(3, 'android.settings.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS');
  a.invokeDirect([2, 3, 1], {
    cls: 'Landroid/content/Intent;',
    name: '<init>',
    ret: 'V',
    params: ['Ljava/lang/String;', 'Landroid/net/Uri;'],
  });
  a.constHigh16(3, 0x10000000); // FLAG_ACTIVITY_NEW_TASK
  a.invokeVirtual([2, 3], {
    cls: 'Landroid/content/Intent;',
    name: 'addFlags',
    ret: 'Landroid/content/Intent;',
    params: ['I'],
  });
  a.invokeVirtual([0, 2], {
    cls: 'Landroid/content/Context;',
    name: 'startActivity',
    ret: 'V',
    params: ['Landroid/content/Intent;'],
  });
  a.label('tryDirectEnd');
  a.returnVoid();

  a.label('catchDirect');
  a.moveException(1);
  a.addTry('tryDirectStart', 'tryDirectEnd', 'Ljava/lang/Throwable;', 'catchDirect');

  // Fallback: global Ignore Battery Optimization Settings list
  a.label('tryFallbackStart');
  a.newInstance(1, 'Landroid/content/Intent;');
  a.constString(2, 'android.settings.IGNORE_BATTERY_OPTIMIZATION_SETTINGS');
  a.invokeDirect([1, 2], {
    cls: 'Landroid/content/Intent;',
    name: '<init>',
    ret: 'V',
    params: ['Ljava/lang/String;'],
  });
  a.constHigh16(2, 0x10000000);
  a.invokeVirtual([1, 2], {
    cls: 'Landroid/content/Intent;',
    name: 'addFlags',
    ret: 'Landroid/content/Intent;',
    params: ['I'],
  });
  a.invokeVirtual([0, 1], {
    cls: 'Landroid/content/Context;',
    name: 'startActivity',
    ret: 'V',
    params: ['Landroid/content/Intent;'],
  });
  a.label('tryFallbackEnd');
  a.goto8('done');
  a.label('catchFallback');
  a.moveException(1);
  a.addTry('tryFallbackStart', 'tryFallbackEnd', 'Ljava/lang/Throwable;', 'catchFallback');

  a.label('done');
  a.returnVoid();
  return a.build(5, 1, 3);
}

function buildBridgeOpenAutoStartSettings(): { code: ParsedCodeItem; extraRefs: Fixup[] } {
  const a = new DalvikAsm();
  // regs=6 (locals v0..v4; this=v5), ins=1, outs=3
  a.igetObject(0, 5, F_BRIDGE_CONTEXT);
  a.ifEqz(0, 'done');

  const oemTargets: Array<{ tag: string; pkg: string; cls: string }> = [
    {
      tag: 'miuiAuto',
      pkg: 'com.miui.securitycenter',
      cls: 'com.miui.permcenter.autostart.AutoStartManagementActivity',
    },
    {
      tag: 'miuiPower',
      pkg: 'com.miui.powerkeeper',
      cls: 'com.miui.powerkeeper.ui.HiddenAppsConfigActivity',
    },
    {
      tag: 'oppoAuto',
      pkg: 'com.coloros.safecenter',
      cls: 'com.coloros.safecenter.permission.startup.StartupAppListActivity',
    },
    {
      tag: 'vivoAuto',
      pkg: 'com.iqoo.secure',
      cls: 'com.iqoo.secure.ui.phoneoptimize.AddWhiteListActivity',
    },
  ];

  for (const target of oemTargets) {
    a.label(`try_${target.tag}_s`);
    a.newInstance(1, 'Landroid/content/Intent;');
    a.invokeDirect([1], {
      cls: 'Landroid/content/Intent;',
      name: '<init>',
      ret: 'V',
      params: [],
    });
    a.newInstance(2, 'Landroid/content/ComponentName;');
    a.constString(3, target.pkg);
    a.constString(4, target.cls);
    a.invokeDirect([2, 3, 4], {
      cls: 'Landroid/content/ComponentName;',
      name: '<init>',
      ret: 'V',
      params: ['Ljava/lang/String;', 'Ljava/lang/String;'],
    });
    a.invokeVirtual([1, 2], {
      cls: 'Landroid/content/Intent;',
      name: 'setComponent',
      ret: 'Landroid/content/Intent;',
      params: ['Landroid/content/ComponentName;'],
    });
    if (target.tag === 'miuiPower') {
      a.constString(2, 'package_name');
      a.invokeVirtual([0], {
        cls: 'Landroid/content/Context;',
        name: 'getPackageName',
        ret: 'Ljava/lang/String;',
        params: [],
      });
      a.moveResultObject(3);
      a.invokeVirtual([1, 2, 3], {
        cls: 'Landroid/content/Intent;',
        name: 'putExtra',
        ret: 'Landroid/content/Intent;',
        params: ['Ljava/lang/String;', 'Ljava/lang/String;'],
      });
      a.constString(2, 'package_label');
      a.constString(3, 'Jama Masjid App');
      a.invokeVirtual([1, 2, 3], {
        cls: 'Landroid/content/Intent;',
        name: 'putExtra',
        ret: 'Landroid/content/Intent;',
        params: ['Ljava/lang/String;', 'Ljava/lang/String;'],
      });
    }
    a.constHigh16(2, 0x10000000); // FLAG_ACTIVITY_NEW_TASK
    a.invokeVirtual([1, 2], {
      cls: 'Landroid/content/Intent;',
      name: 'addFlags',
      ret: 'Landroid/content/Intent;',
      params: ['I'],
    });
    a.invokeVirtual([0, 1], {
      cls: 'Landroid/content/Context;',
      name: 'startActivity',
      ret: 'V',
      params: ['Landroid/content/Intent;'],
    });
    a.label(`try_${target.tag}_e`);
    a.returnVoid();
    a.label(`catch_${target.tag}`);
    a.moveException(1);
    a.addTry(`try_${target.tag}_s`, `try_${target.tag}_e`, 'Ljava/lang/Throwable;', `catch_${target.tag}`);
  }

  // Universal fallback: App Details Settings screen
  a.label('tryFallbackStart');
  a.newInstance(1, 'Ljava/lang/StringBuilder;');
  a.invokeDirect([1], {
    cls: 'Ljava/lang/StringBuilder;',
    name: '<init>',
    ret: 'V',
    params: [],
  });
  a.constString(2, 'package:');
  a.invokeVirtual([1, 2], {
    cls: 'Ljava/lang/StringBuilder;',
    name: 'append',
    ret: 'Ljava/lang/StringBuilder;',
    params: ['Ljava/lang/String;'],
  });
  a.invokeVirtual([0], {
    cls: 'Landroid/content/Context;',
    name: 'getPackageName',
    ret: 'Ljava/lang/String;',
    params: [],
  });
  a.moveResultObject(2);
  a.invokeVirtual([1, 2], {
    cls: 'Ljava/lang/StringBuilder;',
    name: 'append',
    ret: 'Ljava/lang/StringBuilder;',
    params: ['Ljava/lang/String;'],
  });
  a.invokeVirtual([1], {
    cls: 'Ljava/lang/StringBuilder;',
    name: 'toString',
    ret: 'Ljava/lang/String;',
    params: [],
  });
  a.moveResultObject(1);
  a.invokeStatic([1], {
    cls: 'Landroid/net/Uri;',
    name: 'parse',
    ret: 'Landroid/net/Uri;',
    params: ['Ljava/lang/String;'],
  });
  a.moveResultObject(1);
  a.newInstance(2, 'Landroid/content/Intent;');
  a.constString(3, 'android.settings.APPLICATION_DETAILS_SETTINGS');
  a.invokeDirect([2, 3, 1], {
    cls: 'Landroid/content/Intent;',
    name: '<init>',
    ret: 'V',
    params: ['Ljava/lang/String;', 'Landroid/net/Uri;'],
  });
  a.constHigh16(3, 0x10000000);
  a.invokeVirtual([2, 3], {
    cls: 'Landroid/content/Intent;',
    name: 'addFlags',
    ret: 'Landroid/content/Intent;',
    params: ['I'],
  });
  a.invokeVirtual([0, 2], {
    cls: 'Landroid/content/Context;',
    name: 'startActivity',
    ret: 'V',
    params: ['Landroid/content/Intent;'],
  });
  a.label('tryFallbackEnd');
  a.goto8('done');
  a.label('catchFallback');
  a.moveException(1);
  a.addTry('tryFallbackStart', 'tryFallbackEnd', 'Ljava/lang/Throwable;', 'catchFallback');

  a.label('done');
  a.returnVoid();
  return a.build(6, 1, 3);
}

function buildBridgeScheduleAlarmsNow(): { code: ParsedCodeItem; extraRefs: Fixup[] } {
  const a = new DalvikAsm();
  // regs=4 (locals v0..v2; this=v3), ins=1, outs=3
  a.label('tryStart');
  a.igetObject(0, 3, F_BRIDGE_CONTEXT);
  a.ifEqz(0, 'tryEnd');
  a.invokeStatic([0], M_BR_SCHEDULE_NEXT_ALARM_CLOCK);
  a.constWide32(1, MOBILE_BACKGROUND_SYNC_INTERVAL_MS);
  a.invokeStatic([0, 1, 2], M_BR_SCHEDULE_ALARM);
  a.label('tryEnd');
  a.goto8('done');
  a.label('catchAll');
  a.moveException(0);
  a.addTry('tryStart', 'tryEnd', 'Ljava/lang/Throwable;', 'catchAll');
  a.label('done');
  a.returnVoid();
  return a.build(4, 1, 3);
}

/**
 * @JavascriptInterface openExternalUrl(String url)
 * Launches an in-app Chrome Partial Custom Tab bottom-sheet popup directly over MainActivity
 * (using pure Android framework Bundle + Intent extras, zero AAR dependency) for valid
 * https:// or http:// URLs so Google Sign-In stays inside the app experience without jumping
 * out to full-screen browser tabs.
 */
function buildBridgeOpenExternalUrl(): { code: ParsedCodeItem; extraRefs: Fixup[] } {
  const a = new DalvikAsm();
  // regs=7 (locals v0..v4; this=v5, url=v6), ins=2, outs=3
  a.label('tryStart');
  a.ifEqz(6, 'tryEnd');
  a.igetObject(0, 5, F_BRIDGE_CONTEXT);
  a.ifEqz(0, 'tryEnd');
  // Security check: only allow https:// or http:// URLs
  a.constString(1, 'https://');
  a.invokeVirtual([6, 1], {
    cls: 'Ljava/lang/String;',
    name: 'startsWith',
    ret: 'Z',
    params: ['Ljava/lang/String;'],
  });
  a.moveResult(2);
  a.ifNez(2, 'launchUrl');
  a.constString(1, 'http://');
  a.invokeVirtual([6, 1], {
    cls: 'Ljava/lang/String;',
    name: 'startsWith',
    ret: 'Z',
    params: ['Ljava/lang/String;'],
  });
  a.moveResult(2);
  a.ifEqz(2, 'tryEnd');

  a.label('launchUrl');
  a.invokeStatic([6], {
    cls: 'Landroid/net/Uri;',
    name: 'parse',
    ret: 'Landroid/net/Uri;',
    params: ['Ljava/lang/String;'],
  });
  a.moveResultObject(1);
  a.newInstance(2, 'Landroid/content/Intent;');
  a.constString(3, 'android.intent.action.VIEW');
  a.invokeDirect([2, 3, 1], {
    cls: 'Landroid/content/Intent;',
    name: '<init>',
    ret: 'V',
    params: ['Ljava/lang/String;', 'Landroid/net/Uri;'],
  });

  // Attach Chrome Custom Tab session bundle so Chrome opens an in-app overlay instead of a browser tab
  a.newInstance(3, 'Landroid/os/Bundle;');
  a.invokeDirect([3], {
    cls: 'Landroid/os/Bundle;',
    name: '<init>',
    ret: 'V',
    params: [],
  });
  a.constString(1, 'android.support.customtabs.extra.SESSION');
  a.const4(4, 0);
  a.invokeVirtual([3, 1, 4], {
    cls: 'Landroid/os/Bundle;',
    name: 'putBinder',
    ret: 'V',
    params: ['Ljava/lang/String;', 'Landroid/os/IBinder;'],
  });
  a.invokeVirtual([2, 3], {
    cls: 'Landroid/content/Intent;',
    name: 'putExtras',
    ret: 'Landroid/content/Intent;',
    params: ['Landroid/os/Bundle;'],
  });

  // Style & Partial Custom Tab bottom-sheet popup height (~1320px resizable in-app dialog)
  a.constString(3, 'android.support.customtabs.extra.TOOLBAR_COLOR');
  a.const32(4, 0xff0d111a | 0);
  a.invokeVirtual([2, 3, 4], {
    cls: 'Landroid/content/Intent;',
    name: 'putExtra',
    ret: 'Landroid/content/Intent;',
    params: ['Ljava/lang/String;', 'I'],
  });
  a.constString(3, 'android.support.customtabs.extra.ENABLE_URLBAR_HIDING');
  a.const4(4, 1);
  a.invokeVirtual([2, 3, 4], {
    cls: 'Landroid/content/Intent;',
    name: 'putExtra',
    ret: 'Landroid/content/Intent;',
    params: ['Ljava/lang/String;', 'Z'],
  });
  a.constString(3, 'android.support.customtabs.extra.SHARE_MENU_ITEM');
  a.const4(4, 0);
  a.invokeVirtual([2, 3, 4], {
    cls: 'Landroid/content/Intent;',
    name: 'putExtra',
    ret: 'Landroid/content/Intent;',
    params: ['Ljava/lang/String;', 'Z'],
  });
  a.constString(3, 'android.support.customtabs.extra.TITLE_VISIBILITY');
  a.const4(4, 0);
  a.invokeVirtual([2, 3, 4], {
    cls: 'Landroid/content/Intent;',
    name: 'putExtra',
    ret: 'Landroid/content/Intent;',
    params: ['Ljava/lang/String;', 'I'],
  });
  a.constString(3, 'androidx.browser.customtabs.extra.INITIAL_ACTIVITY_HEIGHT_PX');
  a.const16(4, 1320);
  a.invokeVirtual([2, 3, 4], {
    cls: 'Landroid/content/Intent;',
    name: 'putExtra',
    ret: 'Landroid/content/Intent;',
    params: ['Ljava/lang/String;', 'I'],
  });
  a.constString(3, 'androidx.browser.customtabs.extra.ACTIVITY_HEIGHT_RESIZE_BEHAVIOR');
  a.const4(4, 1);
  a.invokeVirtual([2, 3, 4], {
    cls: 'Landroid/content/Intent;',
    name: 'putExtra',
    ret: 'Landroid/content/Intent;',
    params: ['Ljava/lang/String;', 'I'],
  });

  // Launch via Activity.startActivityForResult (requestCode=2048) to activate Partial Custom Tab sheet inside our app task
  a.instanceOf(1, 0, 'Landroid/app/Activity;');
  a.ifEqz(1, 'fallbackNewTask');
  a.checkCast(0, 'Landroid/app/Activity;');
  a.const16(3, 2048);
  a.invokeVirtual([0, 2, 3], {
    cls: 'Landroid/app/Activity;',
    name: 'startActivityForResult',
    ret: 'V',
    params: ['Landroid/content/Intent;', 'I'],
  });
  a.goto8('tryEnd');

  a.label('fallbackNewTask');
  a.constHigh16(3, 0x10000000); // FLAG_ACTIVITY_NEW_TASK
  a.invokeVirtual([2, 3], {
    cls: 'Landroid/content/Intent;',
    name: 'addFlags',
    ret: 'Landroid/content/Intent;',
    params: ['I'],
  });
  a.invokeVirtual([0, 2], {
    cls: 'Landroid/content/Context;',
    name: 'startActivity',
    ret: 'V',
    params: ['Landroid/content/Intent;'],
  });
  a.label('tryEnd');
  a.goto8('done');
  a.label('catchAll');
  a.moveException(0);
  a.addTry('tryStart', 'tryEnd', 'Ljava/lang/Throwable;', 'catchAll');
  a.label('done');
  a.returnVoid();
  return a.build(7, 2, 3);
}

/**
 * @JavascriptInterface saveTextFile(String fileName, String content)
 * Saves UTF-8 text/CSV files directly into the phone's public Downloads/ folder
 * using Android 10–15 (API 29+) MediaStore Downloads API with zero storage permissions.
 * Returns "SAVED_DOWNLOADS" on success, or "" on API < 29 / error so JS cleanly falls back.
 */
function buildBridgeSaveTextFile(): { code: ParsedCodeItem; extraRefs: Fixup[] } {
  const a = new DalvikAsm();
  // regs=9 (locals v0..v5; params this=v6, fileName=v7, content=v8), ins=3, outs=3
  a.label('tryStart');
  a.ifEqz(7, 'retEmpty');
  a.ifEqz(8, 'retEmpty');
  a.igetObject(0, 6, F_BRIDGE_CONTEXT); // v0 = Context
  a.ifEqz(0, 'retEmpty');

  // Guard API >= 29 (Android 10+) for permissionless MediaStore Downloads write
  a.sgetInt(1, {
    cls: 'Landroid/os/Build$VERSION;',
    name: 'SDK_INT',
    type: 'I',
  });
  a.const16(2, 29);
  a.ifLt(1, 2, 'retEmpty');

  // ContentValues cv = new ContentValues();
  a.newInstance(1, 'Landroid/content/ContentValues;');
  a.invokeDirect([1], {
    cls: 'Landroid/content/ContentValues;',
    name: '<init>',
    ret: 'V',
    params: [],
  });
  a.constString(2, '_display_name');
  a.invokeVirtual([1, 2, 7], {
    cls: 'Landroid/content/ContentValues;',
    name: 'put',
    ret: 'V',
    params: ['Ljava/lang/String;', 'Ljava/lang/String;'],
  });
  a.constString(2, 'mime_type');
  a.constString(3, 'text/csv');
  a.invokeVirtual([1, 2, 3], {
    cls: 'Landroid/content/ContentValues;',
    name: 'put',
    ret: 'V',
    params: ['Ljava/lang/String;', 'Ljava/lang/String;'],
  });
  a.constString(2, 'relative_path');
  a.constString(3, 'Download/');
  a.invokeVirtual([1, 2, 3], {
    cls: 'Landroid/content/ContentValues;',
    name: 'put',
    ret: 'V',
    params: ['Ljava/lang/String;', 'Ljava/lang/String;'],
  });

  // ContentResolver cr = context.getContentResolver();
  a.invokeVirtual([0], {
    cls: 'Landroid/content/Context;',
    name: 'getContentResolver',
    ret: 'Landroid/content/ContentResolver;',
    params: [],
  });
  a.moveResultObject(2); // v2 = ContentResolver
  a.ifEqz(2, 'retEmpty');

  // Uri uri = cr.insert(Uri.parse("content://media/external/downloads"), cv);
  a.constString(3, 'content://media/external/downloads');
  a.invokeStatic([3], {
    cls: 'Landroid/net/Uri;',
    name: 'parse',
    ret: 'Landroid/net/Uri;',
    params: ['Ljava/lang/String;'],
  });
  a.moveResultObject(3); // v3 = downloadsUri
  a.invokeVirtual([2, 3, 1], {
    cls: 'Landroid/content/ContentResolver;',
    name: 'insert',
    ret: 'Landroid/net/Uri;',
    params: ['Landroid/net/Uri;', 'Landroid/content/ContentValues;'],
  });
  a.moveResultObject(4); // v4 = insertedUri
  a.ifEqz(4, 'retEmpty');

  // OutputStream out = cr.openOutputStream(uri);
  a.invokeVirtual([2, 4], {
    cls: 'Landroid/content/ContentResolver;',
    name: 'openOutputStream',
    ret: 'Ljava/io/OutputStream;',
    params: ['Landroid/net/Uri;'],
  });
  a.moveResultObject(5); // v5 = out
  a.ifEqz(5, 'retEmpty');

  // byte[] bytes = content.getBytes("UTF-8"); out.write(bytes); out.flush(); out.close();
  a.constString(3, 'UTF-8');
  a.invokeVirtual([8, 3], {
    cls: 'Ljava/lang/String;',
    name: 'getBytes',
    ret: '[B',
    params: ['Ljava/lang/String;'],
  });
  a.moveResultObject(3);
  a.invokeVirtual([5, 3], {
    cls: 'Ljava/io/OutputStream;',
    name: 'write',
    ret: 'V',
    params: ['[B'],
  });
  a.invokeVirtual([5], {
    cls: 'Ljava/io/OutputStream;',
    name: 'flush',
    ret: 'V',
    params: [],
  });
  a.invokeVirtual([5], {
    cls: 'Ljava/io/OutputStream;',
    name: 'close',
    ret: 'V',
    params: [],
  });

  a.constString(0, 'SAVED_DOWNLOADS');
  a.returnObject(0);
  a.label('tryEnd');

  a.label('catchAll');
  a.moveException(0);
  a.addTry('tryStart', 'tryEnd', 'Ljava/lang/Throwable;', 'catchAll');

  a.label('retEmpty');
  a.constString(0, '');
  a.returnObject(0);
  return a.build(9, 3, 3);
}

// =============================================================================
// Full Mobile DEX 035 Structural Upgrader (Idempotent & ART-Verified)
// =============================================================================
export function upgradeMobileDexAlerts(inputDex: Buffer): Buffer {
  const origStrCnt = inputDex.readUInt32LE(56);
  const origStrOff = inputDex.readUInt32LE(60);
  const origStrings: string[] = [];
  for (let i = 0; i < origStrCnt; i++) {
    const o = inputDex.readUInt32LE(origStrOff + i * 4);
    const u = readUleb128(inputDex, o);
    origStrings.push(inputDex.subarray(u.next, inputDex.indexOf(0, u.next)).toString('utf8'));
  }

  const origTypeCnt = inputDex.readUInt32LE(64);
  const origTypeOff = inputDex.readUInt32LE(68);
  const origTypes: string[] = [];
  for (let i = 0; i < origTypeCnt; i++) {
    origTypes.push(origStrings[inputDex.readUInt32LE(origTypeOff + i * 4)]);
  }

  const origProtoCnt = inputDex.readUInt32LE(72);
  const origProtoOff = inputDex.readUInt32LE(76);
  const origProtos: ParsedProtoKey[] = [];
  for (let i = 0; i < origProtoCnt; i++) {
    const rIdx = inputDex.readUInt32LE(origProtoOff + i * 12 + 4);
    const pOff = inputDex.readUInt32LE(origProtoOff + i * 12 + 8);
    const params: string[] = [];
    if (pOff !== 0) {
      const plen = inputDex.readUInt32LE(pOff);
      for (let j = 0; j < plen; j++) params.push(origTypes[inputDex.readUInt16LE(pOff + 4 + j * 2)]);
    }
    origProtos.push({ ret: origTypes[rIdx], params });
  }

  const origFieldCnt = inputDex.readUInt32LE(80);
  const origFieldOff = inputDex.readUInt32LE(84);
  const origFields: ParsedFieldRef[] = [];
  for (let i = 0; i < origFieldCnt; i++) {
    const c = origTypes[inputDex.readUInt16LE(origFieldOff + i * 8)];
    const t = origTypes[inputDex.readUInt16LE(origFieldOff + i * 8 + 2)];
    const n = origStrings[inputDex.readUInt32LE(origFieldOff + i * 8 + 4)];
    origFields.push({ cls: c, type: t, name: n });
  }

  const origMethCnt = inputDex.readUInt32LE(88);
  const origMethOff = inputDex.readUInt32LE(92);
  const origMethods: ParsedMethodRef[] = [];
  for (let i = 0; i < origMethCnt; i++) {
    const c = origTypes[inputDex.readUInt16LE(origMethOff + i * 8)];
    const p = origProtos[inputDex.readUInt16LE(origMethOff + i * 8 + 2)];
    const n = origStrings[inputDex.readUInt32LE(origMethOff + i * 8 + 4)];
    origMethods.push({ cls: c, name: n, ret: p.ret, params: p.params });
  }

  interface InternalFieldDef {
    field: ParsedFieldRef;
    accessFlags: number;
  }
  interface InternalMethodDef {
    method: ParsedMethodRef;
    accessFlags: number;
    code: ParsedCodeItem | null;
    fixups: Fixup[];
    annotations: string[];
  }
  interface InternalClassDef {
    cls: string;
    accessFlags: number;
    superCls: string | null;
    interfaces: string[];
    sourceFile: string | null;
    staticFields: InternalFieldDef[];
    instanceFields: InternalFieldDef[];
    directMethods: InternalMethodDef[];
    virtualMethods: InternalMethodDef[];
  }

  const origClsCnt = inputDex.readUInt32LE(96);
  const origClsOff = inputDex.readUInt32LE(100);
  const classes: InternalClassDef[] = [];

  for (let i = 0; i < origClsCnt; i++) {
    const base = origClsOff + i * 32;
    const cIdx = inputDex.readUInt32LE(base);
    const acc = inputDex.readUInt32LE(base + 4);
    const scIdx = inputDex.readUInt32LE(base + 8);
    const ifOff = inputDex.readUInt32LE(base + 12);
    const sfIdx = inputDex.readUInt32LE(base + 16);
    const annOff = inputDex.readUInt32LE(base + 20);
    const cdOff = inputDex.readUInt32LE(base + 24);

    const interfaces: string[] = [];
    if (ifOff !== 0) {
      const ilen = inputDex.readUInt32LE(ifOff);
      for (let j = 0; j < ilen; j++) interfaces.push(origTypes[inputDex.readUInt16LE(ifOff + 4 + j * 2)]);
    }

    const methodAnns = new Map<number, string[]>();
    if (annOff !== 0) {
      const mAnnCnt = inputDex.readUInt32LE(annOff + 8);
      for (let j = 0; j < mAnnCnt; j++) {
        const midx = inputDex.readUInt32LE(annOff + 16 + j * 8);
        const setOff = inputDex.readUInt32LE(annOff + 16 + j * 8 + 4);
        const setSz = inputDex.readUInt32LE(setOff);
        const annTypes: string[] = [];
        for (let k = 0; k < setSz; k++) {
          const itemOff = inputDex.readUInt32LE(setOff + 4 + k * 4);
          annTypes.push(origTypes[readUleb128(inputDex, itemOff + 1).value]);
        }
        methodAnns.set(midx, annTypes);
      }
    }

    const staticFields: InternalFieldDef[] = [];
    const instanceFields: InternalFieldDef[] = [];
    const directMethods: InternalMethodDef[] = [];
    const virtualMethods: InternalMethodDef[] = [];

    if (cdOff !== 0) {
      let p = cdOff;
      const sfCnt = readUleb128(inputDex, p); p = sfCnt.next;
      const ifCnt = readUleb128(inputDex, p); p = ifCnt.next;
      const dmCnt = readUleb128(inputDex, p); p = dmCnt.next;
      const vmCnt = readUleb128(inputDex, p); p = vmCnt.next;

      let curField = 0;
      for (let j = 0; j < sfCnt.value; j++) {
        const d = readUleb128(inputDex, p);
        const a = readUleb128(inputDex, d.next);
        p = a.next;
        curField += d.value;
        staticFields.push({ field: origFields[curField], accessFlags: a.value });
      }
      curField = 0;
      for (let j = 0; j < ifCnt.value; j++) {
        const d = readUleb128(inputDex, p);
        const a = readUleb128(inputDex, d.next);
        p = a.next;
        curField += d.value;
        instanceFields.push({ field: origFields[curField], accessFlags: a.value });
      }
      let curMethod = 0;
      for (let j = 0; j < dmCnt.value; j++) {
        const d = readUleb128(inputDex, p);
        const a = readUleb128(inputDex, d.next);
        const co = readUleb128(inputDex, a.next);
        p = co.next;
        curMethod += d.value;
        let code: ParsedCodeItem | null = null;
        let fixups: Fixup[] = [];
        if (co.value !== 0) {
          const parsed = parseCodeWithOrigRefs(inputDex, co.value, origStrings, origTypes, origFields, origMethods);
          code = parsed.code;
          fixups = parsed.fixups;
        }
        directMethods.push({
          method: origMethods[curMethod],
          accessFlags: a.value,
          code,
          fixups,
          annotations: methodAnns.get(curMethod) || [],
        });
      }
      curMethod = 0;
      for (let j = 0; j < vmCnt.value; j++) {
        const d = readUleb128(inputDex, p);
        const a = readUleb128(inputDex, d.next);
        const co = readUleb128(inputDex, a.next);
        p = co.next;
        curMethod += d.value;
        let code: ParsedCodeItem | null = null;
        let fixups: Fixup[] = [];
        if (co.value !== 0) {
          const parsed = parseCodeWithOrigRefs(inputDex, co.value, origStrings, origTypes, origFields, origMethods);
          code = parsed.code;
          fixups = parsed.fixups;
        }
        virtualMethods.push({
          method: origMethods[curMethod],
          accessFlags: a.value,
          code,
          fixups,
          annotations: methodAnns.get(curMethod) || [],
        });
      }
    }

    classes.push({
      cls: origTypes[cIdx],
      accessFlags: acc,
      superCls: scIdx === 0xffffffff ? null : origTypes[scIdx],
      interfaces,
      sourceFile: sfIdx === 0xffffffff ? null : origStrings[sfIdx],
      staticFields,
      instanceFields,
      directMethods,
      virtualMethods,
    });
  }

  const upsertMethod = (list: InternalMethodDef[], entry: InternalMethodDef) => {
    const idx = list.findIndex(
      (m) =>
        m.method.name === entry.method.name &&
        m.method.ret === entry.method.ret &&
        m.method.params.length === entry.method.params.length &&
        m.method.params.every((p, k) => p === entry.method.params[k])
    );
    if (idx >= 0) list[idx] = entry;
    else list.push(entry);
  };
  const upsertField = (list: InternalFieldDef[], entry: InternalFieldDef) => {
    const idx = list.findIndex((f) => f.field.name === entry.field.name && f.field.type === entry.field.type);
    if (idx >= 0) list[idx] = entry;
    else list.push(entry);
  };

  // 1. Upgrade BootReceiver
  const bootCls = classes.find((c) => c.cls === 'Lcom/masjid/tv/BootReceiver;');
  if (!bootCls) throw new Error('BootReceiver not found in Mobile classes.dex');
  if (!bootCls.interfaces.includes('Ljava/lang/Runnable;')) {
    bootCls.interfaces.push('Ljava/lang/Runnable;');
  }
  upsertField(bootCls.instanceFields, { field: F_BR_APP_CONTEXT, accessFlags: 0x2 });
  upsertField(bootCls.instanceFields, { field: F_BR_PENDING_RESULT, accessFlags: 0x2 });
  upsertField(bootCls.instanceFields, { field: F_BR_BG_WAKELOCK, accessFlags: 0x2 });

  const builtNextClock = buildScheduleNextPrayerAlarmClock();
  upsertMethod(bootCls.directMethods, {
    method: M_BR_SCHEDULE_NEXT_ALARM_CLOCK,
    accessFlags: 0x9, // public static
    code: builtNextClock.code,
    fixups: builtNextClock.extraRefs,
    annotations: [],
  });

  const builtSchedAlarm = buildMobileScheduleAlarm();
  upsertMethod(bootCls.directMethods, {
    method: M_BR_SCHEDULE_ALARM,
    accessFlags: 0x9, // public static
    code: builtSchedAlarm.code,
    fixups: builtSchedAlarm.extraRefs,
    annotations: [],
  });

  const builtPostNotif = buildMobilePostNotification();
  upsertMethod(bootCls.directMethods, {
    method: M_BR_POST_NOTIFICATION,
    accessFlags: 0x9, // public static
    code: builtPostNotif.code,
    fixups: builtPostNotif.extraRefs,
    annotations: [],
  });

  const builtOnReceive = buildMobileBootOnReceive();
  upsertMethod(bootCls.virtualMethods, {
    method: {
      cls: 'Lcom/masjid/tv/BootReceiver;',
      name: 'onReceive',
      ret: 'V',
      params: ['Landroid/content/Context;', 'Landroid/content/Intent;'],
    },
    accessFlags: 0x1,
    code: builtOnReceive.code,
    fixups: builtOnReceive.extraRefs,
    annotations: [],
  });

  const builtBootRun = buildMobileBootRun();
  upsertMethod(bootCls.virtualMethods, {
    method: {
      cls: 'Lcom/masjid/tv/BootReceiver;',
      name: 'run',
      ret: 'V',
      params: [],
    },
    accessFlags: 0x1,
    code: builtBootRun.code,
    fixups: builtBootRun.extraRefs,
    annotations: [],
  });

  // 2. Upgrade Mobile MainActivity lifecycle re-arming & native WebView file upload chooser
  const maCls = classes.find((c) => c.cls === 'Lcom/masjid/tv/MainActivity;');
  if (!maCls) throw new Error('MainActivity not found in Mobile classes.dex');
  upsertField(maCls.instanceFields, {
    field: F_MA_FILE_UPLOAD_CALLBACK,
    accessFlags: 0x1, // public
  });
  const builtAttachFc = buildMainActivityAttachFileChooser();
  upsertMethod(maCls.directMethods, {
    method: M_MA_ATTACH_FILE_CHOOSER,
    accessFlags: 0x2, // private
    code: builtAttachFc.code,
    fixups: builtAttachFc.extraRefs,
    annotations: [],
  });

  const onCreateEntry = maCls.virtualMethods.find(
    (m) => m.method.name === 'onCreate' && m.method.params[0] === 'Landroid/os/Bundle;'
  );
  if (onCreateEntry && onCreateEntry.code) {
    const upgraded = upgradeMobileMainActivityOnCreate({ code: onCreateEntry.code, fixups: onCreateEntry.fixups });
    onCreateEntry.code = upgraded.code;
    onCreateEntry.fixups = upgraded.fixups;
  }

  const builtOnActivityResult = buildMainActivityOnActivityResult();
  upsertMethod(maCls.virtualMethods, {
    method: {
      cls: 'Lcom/masjid/tv/MainActivity;',
      name: 'onActivityResult',
      ret: 'V',
      params: ['I', 'I', 'Landroid/content/Intent;'],
    },
    accessFlags: 0x4, // protected
    code: builtOnActivityResult.code,
    fixups: builtOnActivityResult.extraRefs,
    annotations: [],
  });

  const builtOnFocus = buildMobileOnWindowFocusChanged();
  upsertMethod(maCls.virtualMethods, {
    method: { cls: 'Lcom/masjid/tv/MainActivity;', name: 'onWindowFocusChanged', ret: 'V', params: ['Z'] },
    accessFlags: 0x1,
    code: builtOnFocus.code,
    fixups: builtOnFocus.extraRefs,
    annotations: [],
  });

  for (const lifecycle of ['onPause', 'onStop', 'onDestroy'] as const) {
    const builtLc = buildMobileLifecycleReArm(lifecycle);
    upsertMethod(maCls.virtualMethods, {
      method: { cls: 'Lcom/masjid/tv/MainActivity;', name: lifecycle, ret: 'V', params: [] },
      accessFlags: 0x4, // protected
      code: builtLc.code,
      fixups: builtLc.extraRefs,
      annotations: [],
    });
  }

  // 2b. Upsert MainActivity$FileChooserChromeClient (enables PPT/PPTX & Image uploads + hides default WebView video play poster)
  const fcInit = buildFileChooserClientInit();
  const fcShow = buildFileChooserOnShowFileChooser();
  const fcPoster = buildFileChooserGetDefaultVideoPoster();
  const fcClassDef: InternalClassDef = {
    cls: 'Lcom/masjid/tv/MainActivity$FileChooserChromeClient;',
    accessFlags: 0x1,
    superCls: 'Landroid/webkit/WebChromeClient;',
    interfaces: [],
    sourceFile: 'MainActivity.java',
    staticFields: [],
    instanceFields: [{ field: F_FCC_THIS0, accessFlags: 0x10 }],
    directMethods: [
      {
        method: {
          cls: 'Lcom/masjid/tv/MainActivity$FileChooserChromeClient;',
          name: '<init>',
          ret: 'V',
          params: ['Lcom/masjid/tv/MainActivity;'],
        },
        accessFlags: 0x10001,
        code: fcInit.code,
        fixups: fcInit.extraRefs,
        annotations: [],
      },
    ],
    virtualMethods: [
      {
        method: {
          cls: 'Lcom/masjid/tv/MainActivity$FileChooserChromeClient;',
          name: 'getDefaultVideoPoster',
          ret: 'Landroid/graphics/Bitmap;',
          params: [],
        },
        accessFlags: 0x1,
        code: fcPoster.code,
        fixups: fcPoster.extraRefs,
        annotations: [],
      },
      {
        method: {
          cls: 'Lcom/masjid/tv/MainActivity$FileChooserChromeClient;',
          name: 'onShowFileChooser',
          ret: 'Z',
          params: [
            'Landroid/webkit/WebView;',
            'Landroid/webkit/ValueCallback;',
            'Landroid/webkit/WebChromeClient$FileChooserParams;',
          ],
        },
        accessFlags: 0x1,
        code: fcShow.code,
        fixups: fcShow.extraRefs,
        annotations: [],
      },
    ],
  };
  const existingFcIdx = classes.findIndex((c) => c.cls === fcClassDef.cls);
  if (existingFcIdx >= 0) classes[existingFcIdx] = fcClassDef;
  else classes.push(fcClassDef);

  // 3. Upgrade MainActivity$AndroidStorageBridge with OEM Autostart & Battery Exemption methods
  const bridgeCls = classes.find((c) => c.cls === 'Lcom/masjid/tv/MainActivity$AndroidStorageBridge;');
  if (!bridgeCls) throw new Error('AndroidStorageBridge not found in Mobile classes.dex');

  const builtBrand = buildBridgeGetDeviceBrand();
  upsertMethod(bridgeCls.virtualMethods, {
    method: {
      cls: 'Lcom/masjid/tv/MainActivity$AndroidStorageBridge;',
      name: 'getDeviceBrand',
      ret: 'Ljava/lang/String;',
      params: [],
    },
    accessFlags: 0x1,
    code: builtBrand.code,
    fixups: builtBrand.extraRefs,
    annotations: ['Landroid/webkit/JavascriptInterface;'],
  });

  const builtBatCheck = buildBridgeIsBatteryOptimizationIgnored();
  upsertMethod(bridgeCls.virtualMethods, {
    method: {
      cls: 'Lcom/masjid/tv/MainActivity$AndroidStorageBridge;',
      name: 'isBatteryOptimizationIgnored',
      ret: 'Ljava/lang/String;',
      params: [],
    },
    accessFlags: 0x1,
    code: builtBatCheck.code,
    fixups: builtBatCheck.extraRefs,
    annotations: ['Landroid/webkit/JavascriptInterface;'],
  });

  const builtBatReq = buildBridgeRequestIgnoreBatteryOptimizations();
  upsertMethod(bridgeCls.virtualMethods, {
    method: {
      cls: 'Lcom/masjid/tv/MainActivity$AndroidStorageBridge;',
      name: 'requestIgnoreBatteryOptimizations',
      ret: 'V',
      params: [],
    },
    accessFlags: 0x1,
    code: builtBatReq.code,
    fixups: builtBatReq.extraRefs,
    annotations: ['Landroid/webkit/JavascriptInterface;'],
  });

  const builtAutoStart = buildBridgeOpenAutoStartSettings();
  upsertMethod(bridgeCls.virtualMethods, {
    method: {
      cls: 'Lcom/masjid/tv/MainActivity$AndroidStorageBridge;',
      name: 'openAutoStartSettings',
      ret: 'V',
      params: [],
    },
    accessFlags: 0x1,
    code: builtAutoStart.code,
    fixups: builtAutoStart.extraRefs,
    annotations: ['Landroid/webkit/JavascriptInterface;'],
  });

  const builtSchedNow = buildBridgeScheduleAlarmsNow();
  upsertMethod(bridgeCls.virtualMethods, {
    method: {
      cls: 'Lcom/masjid/tv/MainActivity$AndroidStorageBridge;',
      name: 'scheduleAlarmsNow',
      ret: 'V',
      params: [],
    },
    accessFlags: 0x1,
    code: builtSchedNow.code,
    fixups: builtSchedNow.extraRefs,
    annotations: ['Landroid/webkit/JavascriptInterface;'],
  });

  const builtOpenExternalUrl = buildBridgeOpenExternalUrl();
  upsertMethod(bridgeCls.virtualMethods, {
    method: {
      cls: 'Lcom/masjid/tv/MainActivity$AndroidStorageBridge;',
      name: 'openExternalUrl',
      ret: 'V',
      params: ['Ljava/lang/String;'],
    },
    accessFlags: 0x1,
    code: builtOpenExternalUrl.code,
    fixups: builtOpenExternalUrl.extraRefs,
    annotations: ['Landroid/webkit/JavascriptInterface;'],
  });

  const builtSaveTextFile = buildBridgeSaveTextFile();
  upsertMethod(bridgeCls.virtualMethods, {
    method: {
      cls: 'Lcom/masjid/tv/MainActivity$AndroidStorageBridge;',
      name: 'saveTextFile',
      ret: 'Ljava/lang/String;',
      params: ['Ljava/lang/String;', 'Ljava/lang/String;'],
    },
    accessFlags: 0x1,
    code: builtSaveTextFile.code,
    fixups: builtSaveTextFile.extraRefs,
    annotations: ['Landroid/webkit/JavascriptInterface;'],
  });

  // =========================================================================
  // Rebuild canonical DEX 035 binary tables
  // =========================================================================
  const stringSet = new Set<string>(origStrings);
  const typeSet = new Set<string>(origTypes);
  const protoMap = new Map<string, ParsedProtoKey>();
  const fieldMap = new Map<string, ParsedFieldRef>();
  const methodMap = new Map<string, ParsedMethodRef>();

  const protoKey = (ret: string, params: string[]) => `${ret}(${params.join('')})`;
  const fieldKey = (f: ParsedFieldRef) => `${f.cls}->${f.name}:${f.type}`;
  const methodKey = (m: ParsedMethodRef) => `${m.cls}->${m.name}:${m.ret}(${m.params.join('')})`;

  const addType = (t: string) => {
    typeSet.add(t);
    stringSet.add(t);
  };
  const addProto = (ret: string, params: string[]) => {
    addType(ret);
    for (const p of params) addType(p);
    const shorty = [ret, ...params].map((t) => (t.startsWith('L') || t.startsWith('[') ? 'L' : t)).join('');
    stringSet.add(shorty);
    protoMap.set(protoKey(ret, params), { ret, params });
  };
  const addField = (f: ParsedFieldRef) => {
    addType(f.cls);
    addType(f.type);
    stringSet.add(f.name);
    fieldMap.set(fieldKey(f), f);
  };
  const addMethod = (m: ParsedMethodRef) => {
    addType(m.cls);
    stringSet.add(m.name);
    addProto(m.ret, m.params);
    methodMap.set(methodKey(m), m);
  };

  for (const op of origProtos) addProto(op.ret, op.params);
  for (const ofld of origFields) addField(ofld);
  for (const om of origMethods) addMethod(om);

  for (const c of classes) {
    addType(c.cls);
    if (c.superCls) addType(c.superCls);
    if (c.sourceFile) stringSet.add(c.sourceFile);
    for (const iface of c.interfaces) addType(iface);
    for (const f of [...c.staticFields, ...c.instanceFields]) addField(f.field);
    for (const m of [...c.directMethods, ...c.virtualMethods]) {
      addMethod(m.method);
      for (const ann of m.annotations) addType(ann);
      for (const fx of m.fixups) {
        if (fx.type === 'string') stringSet.add(fx.value);
        else if (fx.type === 'type') addType(fx.value);
        else if (fx.type === 'field') addField(fx.value);
        else if (fx.type === 'method') addMethod(fx.value);
      }
      if (m.code) {
        for (const t of m.code.tries) {
          for (const h of t.handler.handlers) addType(h.type);
        }
      }
    }
  }

  const strings = Array.from(stringSet).sort(compareDexStrings);
  const strToIdx = new Map<string, number>();
  strings.forEach((s, i) => strToIdx.set(s, i));

  const types = Array.from(typeSet).sort((a, b) => strToIdx.get(a)! - strToIdx.get(b)!);
  const typeToIdx = new Map<string, number>();
  types.forEach((t, i) => typeToIdx.set(t, i));

  const protos = Array.from(protoMap.values()).sort((a, b) => {
    const rDiff = typeToIdx.get(a.ret)! - typeToIdx.get(b.ret)!;
    if (rDiff !== 0) return rDiff;
    const minLen = Math.min(a.params.length, b.params.length);
    for (let i = 0; i < minLen; i++) {
      const pDiff = typeToIdx.get(a.params[i])! - typeToIdx.get(b.params[i])!;
      if (pDiff !== 0) return pDiff;
    }
    return a.params.length - b.params.length;
  });
  const protoToIdx = new Map<string, number>();
  protos.forEach((p, i) => protoToIdx.set(protoKey(p.ret, p.params), i));

  const fields = Array.from(fieldMap.values()).sort((a, b) => {
    const cDiff = typeToIdx.get(a.cls)! - typeToIdx.get(b.cls)!;
    if (cDiff !== 0) return cDiff;
    const nDiff = strToIdx.get(a.name)! - strToIdx.get(b.name)!;
    if (nDiff !== 0) return nDiff;
    return typeToIdx.get(a.type)! - typeToIdx.get(b.type)!;
  });
  const fieldToIdx = new Map<string, number>();
  fields.forEach((f, i) => fieldToIdx.set(fieldKey(f), i));

  const methods = Array.from(methodMap.values()).sort((a, b) => {
    const cDiff = typeToIdx.get(a.cls)! - typeToIdx.get(b.cls)!;
    if (cDiff !== 0) return cDiff;
    const nDiff = strToIdx.get(a.name)! - strToIdx.get(b.name)!;
    if (nDiff !== 0) return nDiff;
    return protoToIdx.get(protoKey(a.ret, a.params))! - protoToIdx.get(protoKey(b.ret, b.params))!;
  });
  const methodToIdx = new Map<string, number>();
  methods.forEach((m, i) => methodToIdx.set(methodKey(m), i));

  const headerSize = 0x70;
  const stringIdsOff = headerSize;
  const typeIdsOff = stringIdsOff + strings.length * 4;
  const protoIdsOff = typeIdsOff + types.length * 4;
  const fieldIdsOff = protoIdsOff + protos.length * 12;
  const methodIdsOff = fieldIdsOff + fields.length * 8;
  const classDefsOff = methodIdsOff + methods.length * 8;
  const dataOff = (classDefsOff + classes.length * 32 + 3) & ~3;

  const dataChunks: Buffer[] = [];
  let dataCursor = dataOff;
  const alignData = (align: number) => {
    const rem = dataCursor % align;
    if (rem !== 0) {
      const pad = align - rem;
      dataChunks.push(Buffer.alloc(pad));
      dataCursor += pad;
    }
  };
  const appendData = (buf: Buffer): number => {
    const off = dataCursor;
    dataChunks.push(buf);
    dataCursor += buf.length;
    return off;
  };

  const mapItems: { type: number; size: number; off: number }[] = [
    { type: 0x0000, size: 1, off: 0 },
    { type: 0x0001, size: strings.length, off: stringIdsOff },
    { type: 0x0002, size: types.length, off: typeIdsOff },
    { type: 0x0003, size: protos.length, off: protoIdsOff },
    { type: 0x0004, size: fields.length, off: fieldIdsOff },
    { type: 0x0005, size: methods.length, off: methodIdsOff },
    { type: 0x0006, size: classes.length, off: classDefsOff },
  ];

  // A. code_item (0x2001) — emit in canonical method_id order so patching is 100% byte-for-byte idempotent
  let codeItemCount = 0;
  let codeItemStartOff = 0;
  const methodCodeOffs = new Map<InternalMethodDef, number>();
  for (const c of classes) {
    const dmSortedForCode = [...c.directMethods].sort((a, b) => methodToIdx.get(methodKey(a.method))! - methodToIdx.get(methodKey(b.method))!);
    const vmSortedForCode = [...c.virtualMethods].sort((a, b) => methodToIdx.get(methodKey(a.method))! - methodToIdx.get(methodKey(b.method))!);
    for (const m of [...dmSortedForCode, ...vmSortedForCode]) {
      if (!m.code) continue;
      alignData(4);
      if (codeItemCount === 0) codeItemStartOff = dataCursor;
      codeItemCount++;

      const insns = [...m.code.insns];
      for (const fx of m.fixups) {
        if (fx.type === 'string') insns[fx.wordIdx] = strToIdx.get(fx.value)!;
        else if (fx.type === 'type') insns[fx.wordIdx] = typeToIdx.get(fx.value)!;
        else if (fx.type === 'field') insns[fx.wordIdx] = fieldToIdx.get(fieldKey(fx.value))!;
        else if (fx.type === 'method') insns[fx.wordIdx] = methodToIdx.get(methodKey(fx.value))!;
      }

      const codeHdr = Buffer.alloc(16);
      codeHdr.writeUInt16LE(m.code.registersSize, 0);
      codeHdr.writeUInt16LE(m.code.insSize, 2);
      codeHdr.writeUInt16LE(m.code.outsSize, 4);
      codeHdr.writeUInt16LE(m.code.tries.length, 6);
      codeHdr.writeUInt32LE(0, 8);
      codeHdr.writeUInt32LE(insns.length, 12);

      const insnBuf = Buffer.alloc(insns.length * 2);
      for (let i = 0; i < insns.length; i++) insnBuf.writeUInt16LE(insns[i] & 0xffff, i * 2);

      const parts: Buffer[] = [codeHdr, insnBuf];
      if (m.code.tries.length > 0) {
        if (insns.length % 2 === 1) parts.push(Buffer.alloc(2));
        const handlerBytes: number[] = [...writeUleb128(m.code.tries.length)];
        const tryBuf = Buffer.alloc(m.code.tries.length * 8);
        for (let i = 0; i < m.code.tries.length; i++) {
          const t = m.code.tries[i];
          const handlerRelOff = handlerBytes.length;
          const hCount = t.handler.handlers.length;
          const encSize = t.handler.catchAllAddr !== null ? -hCount : hCount;
          handlerBytes.push(...writeSleb128(encSize));
          for (const ch of t.handler.handlers) {
            handlerBytes.push(...writeUleb128(typeToIdx.get(ch.type)!), ...writeUleb128(ch.addr));
          }
          if (t.handler.catchAllAddr !== null) {
            handlerBytes.push(...writeUleb128(t.handler.catchAllAddr));
          }
          tryBuf.writeUInt32LE(t.startAddr, i * 8);
          tryBuf.writeUInt16LE(t.insnCount, i * 8 + 4);
          tryBuf.writeUInt16LE(handlerRelOff, i * 8 + 6);
        }
        parts.push(tryBuf, Buffer.from(handlerBytes));
      }

      methodCodeOffs.set(m, appendData(Buffer.concat(parts)));
    }
  }
  if (codeItemCount > 0) mapItems.push({ type: 0x2001, size: codeItemCount, off: codeItemStartOff });

  // B. type_list (0x1001)
  const typeListCache = new Map<string, number>();
  let typeListCount = 0;
  let typeListStartOff = 0;
  const internTypeList = (list: string[]): number => {
    if (list.length === 0) return 0;
    const key = list.join('|');
    const cached = typeListCache.get(key);
    if (cached !== undefined) return cached;
    alignData(4);
    if (typeListCount === 0) typeListStartOff = dataCursor;
    typeListCount++;
    const buf = Buffer.alloc(4 + list.length * 2);
    buf.writeUInt32LE(list.length, 0);
    for (let i = 0; i < list.length; i++) buf.writeUInt16LE(typeToIdx.get(list[i])!, 4 + i * 2);
    const off = appendData(buf);
    typeListCache.set(key, off);
    return off;
  };
  const protoParamOffs = new Map<string, number>();
  for (const p of protos) protoParamOffs.set(protoKey(p.ret, p.params), internTypeList(p.params));
  const classIfaceOffs = new Map<InternalClassDef, number>();
  for (const c of classes) classIfaceOffs.set(c, internTypeList(c.interfaces));
  if (typeListCount > 0) mapItems.push({ type: 0x1001, size: typeListCount, off: typeListStartOff });

  // C. string_data_item (0x2002)
  const stringDataOffs: number[] = [];
  const stringDataStartOff = dataCursor;
  for (const s of strings) stringDataOffs.push(appendData(encodeMutf8String(s)));
  mapItems.push({ type: 0x2002, size: strings.length, off: stringDataStartOff });

  // D. annotation_item (0x2004)
  const annTypeSet = new Set<string>();
  for (const c of classes) {
    for (const m of [...c.directMethods, ...c.virtualMethods]) {
      for (const ann of m.annotations) annTypeSet.add(ann);
    }
  }
  const annItemOffs = new Map<string, number>();
  if (annTypeSet.size > 0) {
    const startOff = dataCursor;
    const annTypes = Array.from(annTypeSet).sort();
    for (const annType of annTypes) {
      const buf = Buffer.concat([
        Buffer.from([0x01]),
        Buffer.from(writeUleb128(typeToIdx.get(annType)!)),
        Buffer.from(writeUleb128(0)),
      ]);
      annItemOffs.set(annType, appendData(buf));
    }
    mapItems.push({ type: 0x2004, size: annTypes.length, off: startOff });
  }

  // E. class_data_item (0x2000)
  const classDataOffs = new Map<InternalClassDef, number>();
  const classDataStartOff = dataCursor;
  for (const c of classes) {
    const sfSorted = [...c.staticFields].sort((a, b) => fieldToIdx.get(fieldKey(a.field))! - fieldToIdx.get(fieldKey(b.field))!);
    const ifSorted = [...c.instanceFields].sort((a, b) => fieldToIdx.get(fieldKey(a.field))! - fieldToIdx.get(fieldKey(b.field))!);
    const dmSorted = [...c.directMethods].sort((a, b) => methodToIdx.get(methodKey(a.method))! - methodToIdx.get(methodKey(b.method))!);
    const vmSorted = [...c.virtualMethods].sort((a, b) => methodToIdx.get(methodKey(a.method))! - methodToIdx.get(methodKey(b.method))!);

    const bytes: number[] = [
      ...writeUleb128(sfSorted.length),
      ...writeUleb128(ifSorted.length),
      ...writeUleb128(dmSorted.length),
      ...writeUleb128(vmSorted.length),
    ];
    let prev = 0;
    for (const f of sfSorted) {
      const idx = fieldToIdx.get(fieldKey(f.field))!;
      bytes.push(...writeUleb128(idx - prev), ...writeUleb128(f.accessFlags));
      prev = idx;
    }
    prev = 0;
    for (const f of ifSorted) {
      const idx = fieldToIdx.get(fieldKey(f.field))!;
      bytes.push(...writeUleb128(idx - prev), ...writeUleb128(f.accessFlags));
      prev = idx;
    }
    prev = 0;
    for (const m of dmSorted) {
      const idx = methodToIdx.get(methodKey(m.method))!;
      bytes.push(...writeUleb128(idx - prev), ...writeUleb128(m.accessFlags), ...writeUleb128(methodCodeOffs.get(m) ?? 0));
      prev = idx;
    }
    prev = 0;
    for (const m of vmSorted) {
      const idx = methodToIdx.get(methodKey(m.method))!;
      bytes.push(...writeUleb128(idx - prev), ...writeUleb128(m.accessFlags), ...writeUleb128(methodCodeOffs.get(m) ?? 0));
      prev = idx;
    }
    classDataOffs.set(c, appendData(Buffer.from(bytes)));
  }
  mapItems.push({ type: 0x2000, size: classes.length, off: classDataStartOff });

  // F. annotation_set_item (0x1003)
  const annSetCache = new Map<string, number>();
  let annSetCount = 0;
  let annSetStartOff = 0;
  const internAnnSet = (anns: string[]): number => {
    const key = anns.join('|');
    const cached = annSetCache.get(key);
    if (cached !== undefined) return cached;
    alignData(4);
    if (annSetCount === 0) annSetStartOff = dataCursor;
    annSetCount++;
    const sorted = [...anns].sort((a, b) => typeToIdx.get(a)! - typeToIdx.get(b)!);
    const buf = Buffer.alloc(4 + sorted.length * 4);
    buf.writeUInt32LE(sorted.length, 0);
    for (let i = 0; i < sorted.length; i++) buf.writeUInt32LE(annItemOffs.get(sorted[i])!, 4 + i * 4);
    const off = appendData(buf);
    annSetCache.set(key, off);
    return off;
  };
  const pendingAnnDirs: { cls: InternalClassDef; entries: { methodIdx: number; setOff: number }[] }[] = [];
  for (const c of classes) {
    const entries: { methodIdx: number; setOff: number }[] = [];
    for (const m of [...c.directMethods, ...c.virtualMethods]) {
      if (m.annotations.length > 0) {
        entries.push({ methodIdx: methodToIdx.get(methodKey(m.method))!, setOff: internAnnSet(m.annotations) });
      }
    }
    if (entries.length > 0) {
      entries.sort((a, b) => a.methodIdx - b.methodIdx);
      pendingAnnDirs.push({ cls: c, entries });
    }
  }
  if (annSetCount > 0) mapItems.push({ type: 0x1003, size: annSetCount, off: annSetStartOff });

  // G. annotations_directory_item (0x2006)
  const classAnnDirOffs = new Map<InternalClassDef, number>();
  if (pendingAnnDirs.length > 0) {
    alignData(4);
    const startOff = dataCursor;
    for (const dir of pendingAnnDirs) {
      const buf = Buffer.alloc(16 + dir.entries.length * 8);
      buf.writeUInt32LE(dir.entries.length, 8);
      for (let i = 0; i < dir.entries.length; i++) {
        buf.writeUInt32LE(dir.entries[i].methodIdx, 16 + i * 8);
        buf.writeUInt32LE(dir.entries[i].setOff, 16 + i * 8 + 4);
      }
      classAnnDirOffs.set(dir.cls, appendData(buf));
    }
    mapItems.push({ type: 0x2006, size: pendingAnnDirs.length, off: startOff });
  }

  // H. map_list (0x1000)
  alignData(4);
  const mapOff = dataCursor;
  const totalMapCount = mapItems.length + 1;
  const mapBuf = Buffer.alloc(4 + totalMapCount * 12);
  mapBuf.writeUInt32LE(totalMapCount, 0);
  for (let i = 0; i < mapItems.length; i++) {
    mapBuf.writeUInt16LE(mapItems[i].type, 4 + i * 12);
    mapBuf.writeUInt32LE(mapItems[i].size, 4 + i * 12 + 4);
    mapBuf.writeUInt32LE(mapItems[i].off, 4 + i * 12 + 8);
  }
  mapBuf.writeUInt16LE(0x1000, 4 + mapItems.length * 12);
  mapBuf.writeUInt32LE(1, 4 + mapItems.length * 12 + 4);
  mapBuf.writeUInt32LE(mapOff, 4 + mapItems.length * 12 + 8);
  appendData(mapBuf);
  alignData(4);

  const fileSize = dataCursor;
  const out = Buffer.alloc(fileSize);
  Buffer.from('dex\n035\x00', 'ascii').copy(out, 0);
  out.writeUInt32LE(fileSize, 32);
  out.writeUInt32LE(headerSize, 36);
  out.writeUInt32LE(0x12345678, 40);
  out.writeUInt32LE(mapOff, 52);
  out.writeUInt32LE(strings.length, 56);
  out.writeUInt32LE(stringIdsOff, 60);
  out.writeUInt32LE(types.length, 64);
  out.writeUInt32LE(typeIdsOff, 68);
  out.writeUInt32LE(protos.length, 72);
  out.writeUInt32LE(protoIdsOff, 76);
  out.writeUInt32LE(fields.length, 80);
  out.writeUInt32LE(fieldIdsOff, 84);
  out.writeUInt32LE(methods.length, 88);
  out.writeUInt32LE(methodIdsOff, 92);
  out.writeUInt32LE(classes.length, 96);
  out.writeUInt32LE(classDefsOff, 100);
  out.writeUInt32LE(fileSize - dataOff, 104);
  out.writeUInt32LE(dataOff, 108);

  for (let i = 0; i < strings.length; i++) out.writeUInt32LE(stringDataOffs[i], stringIdsOff + i * 4);
  for (let i = 0; i < types.length; i++) out.writeUInt32LE(strToIdx.get(types[i])!, typeIdsOff + i * 4);
  for (let i = 0; i < protos.length; i++) {
    const p = protos[i];
    const shorty = [p.ret, ...p.params].map((t) => (t.startsWith('L') || t.startsWith('[') ? 'L' : t)).join('');
    out.writeUInt32LE(strToIdx.get(shorty)!, protoIdsOff + i * 12);
    out.writeUInt32LE(typeToIdx.get(p.ret)!, protoIdsOff + i * 12 + 4);
    out.writeUInt32LE(protoParamOffs.get(protoKey(p.ret, p.params)) ?? 0, protoIdsOff + i * 12 + 8);
  }
  for (let i = 0; i < fields.length; i++) {
    const f = fields[i];
    out.writeUInt16LE(typeToIdx.get(f.cls)!, fieldIdsOff + i * 8);
    out.writeUInt16LE(typeToIdx.get(f.type)!, fieldIdsOff + i * 8 + 2);
    out.writeUInt32LE(strToIdx.get(f.name)!, fieldIdsOff + i * 8 + 4);
  }
  for (let i = 0; i < methods.length; i++) {
    const m = methods[i];
    out.writeUInt16LE(typeToIdx.get(m.cls)!, methodIdsOff + i * 8);
    out.writeUInt16LE(protoToIdx.get(protoKey(m.ret, m.params))!, methodIdsOff + i * 8 + 2);
    out.writeUInt32LE(strToIdx.get(m.name)!, methodIdsOff + i * 8 + 4);
  }
  for (let i = 0; i < classes.length; i++) {
    const c = classes[i];
    const base = classDefsOff + i * 32;
    out.writeUInt32LE(typeToIdx.get(c.cls)!, base);
    out.writeUInt32LE(c.accessFlags, base + 4);
    out.writeUInt32LE(c.superCls ? typeToIdx.get(c.superCls)! : 0xffffffff, base + 8);
    out.writeUInt32LE(classIfaceOffs.get(c) ?? 0, base + 12);
    out.writeUInt32LE(c.sourceFile ? strToIdx.get(c.sourceFile)! : 0xffffffff, base + 16);
    out.writeUInt32LE(classAnnDirOffs.get(c) ?? 0, base + 20);
    out.writeUInt32LE(classDataOffs.get(c) ?? 0, base + 24);
    out.writeUInt32LE(0, base + 28);
  }

  Buffer.concat(dataChunks).copy(out, dataOff);
  const sha1 = crypto.createHash('sha1').update(out.subarray(32)).digest();
  sha1.copy(out, 12);
  out.writeUInt32LE(adler32(out.subarray(12)), 8);

  parseAndVerifyDex(out);
  return out;
}

// =============================================================================
// Strict Verification for Mobile DEX Alerts (Xiaomi / POCO / Motorola)
// =============================================================================
export function verifyPatchedMobileDexAlerts(dexBuf: Buffer): DecodedDexSummary {
  const summary = parseAndVerifyDex(dexBuf);
  if (!summary.headerChecksumValid || !summary.headerSha1Valid) {
    throw new Error('Mobile DEX failed checksum or SHA-1 verification');
  }

  const calledNames = (m: ParsedEncodedMethod | undefined): Set<string> => {
    const names = new Set<string>();
    if (!m?.code) return names;
    let pc = 0;
    while (pc < m.code.insns.length) {
      const op = m.code.insns[pc] & 0xff;
      const len = getInsnLength(m.code.insns, pc);
      if (op >= 0x6e && op <= 0x72 && pc + 1 < m.code.insns.length) {
        names.add(summary.methods[m.code.insns[pc + 1]].name);
      }
      pc += len;
    }
    return names;
  };

  const bootCls = summary.classes.find((c) => c.cls === 'Lcom/masjid/tv/BootReceiver;');
  if (!bootCls) throw new Error('BootReceiver missing from Mobile DEX');
  for (const fieldName of ['appContext', 'pendingResult', 'bgWakeLock']) {
    if (!bootCls.instanceFields.some((f) => f.field.name === fieldName)) {
      throw new Error(`BootReceiver missing required field: ${fieldName}`);
    }
  }
  const bootMethods = [...bootCls.directMethods, ...bootCls.virtualMethods];
  const findBoot = (name: string) => bootMethods.find((m) => m.method.name === name);

  const schedClock = findBoot('scheduleNextPrayerAlarmClock');
  if (!schedClock) throw new Error('BootReceiver.scheduleNextPrayerAlarmClock missing');
  if (!calledNames(schedClock).has('setAlarmClock')) {
    throw new Error('BootReceiver.scheduleNextPrayerAlarmClock must invoke AlarmManager.setAlarmClock');
  }

  const schedAlarm = findBoot('scheduleAlarm');
  if (!schedAlarm) throw new Error('BootReceiver.scheduleAlarm missing');
  const schedAlarmCalls = calledNames(schedAlarm);
  for (const req of ['setAlarmClock', 'setAndAllowWhileIdle']) {
    if (!schedAlarmCalls.has(req)) {
      throw new Error(`BootReceiver.scheduleAlarm must invoke ${req}`);
    }
  }

  const onReceive = findBoot('onReceive');
  if (!onReceive) throw new Error('BootReceiver.onReceive missing');
  const onReceiveCalls = calledNames(onReceive);
  for (const req of ['newWakeLock', 'acquire', 'scheduleAlarm', 'scheduleNextPrayerAlarmClock', 'goAsync', 'start', 'postNotification']) {
    if (!onReceiveCalls.has(req)) {
      throw new Error(`BootReceiver.onReceive must invoke ${req}`);
    }
  }

  const runMethod = findBoot('run');
  if (!runMethod) throw new Error('BootReceiver.run missing');
  const runCalls = calledNames(runMethod);
  for (const req of ['openConnection', 'postNotification', 'finish', 'release']) {
    if (!runCalls.has(req)) {
      throw new Error(`BootReceiver.run must invoke ${req}`);
    }
  }

  const postNotif = findBoot('postNotification');
  if (!postNotif) throw new Error('BootReceiver.postNotification missing');
  const postCalls = calledNames(postNotif);
  for (const req of ['setLockscreenVisibility', 'enableVibration', 'setBypassDnd', 'setPriority', 'setVisibility', 'setCategory', 'setStyle', 'notify']) {
    if (!postCalls.has(req)) {
      throw new Error(`BootReceiver.postNotification must invoke ${req}`);
    }
  }
  if (postCalls.has('newWakeLock') || postCalls.has('acquire')) {
    throw new Error('BootReceiver.postNotification must NOT acquire deprecated SCREEN_DIM_WAKE_LOCK');
  }

  const maCls = summary.classes.find((c) => c.cls === 'Lcom/masjid/tv/MainActivity;');
  if (!maCls) throw new Error('MainActivity missing from Mobile DEX');
  for (const lc of ['onCreate', 'onWindowFocusChanged', 'onPause', 'onStop', 'onDestroy']) {
    const m = maCls.virtualMethods.find((x) => x.method.name === lc);
    if (!m) throw new Error(`Mobile MainActivity missing ${lc}`);
    if (!calledNames(m).has('scheduleNextPrayerAlarmClock')) {
      throw new Error(`Mobile MainActivity.${lc} must invoke scheduleNextPrayerAlarmClock`);
    }
  }

  const bridgeCls = summary.classes.find((c) => c.cls === 'Lcom/masjid/tv/MainActivity$AndroidStorageBridge;');
  if (!bridgeCls) throw new Error('AndroidStorageBridge missing from Mobile DEX');
  for (const bm of [
    'getItem',
    'setItem',
    'getDeviceBrand',
    'isBatteryOptimizationIgnored',
    'requestIgnoreBatteryOptimizations',
    'openAutoStartSettings',
    'scheduleAlarmsNow',
  ]) {
    const m = bridgeCls.virtualMethods.find((x) => x.method.name === bm);
    if (!m) throw new Error(`AndroidStorageBridge missing ${bm}`);
    if (!m.annotations?.includes('Landroid/webkit/JavascriptInterface;')) {
      throw new Error(`AndroidStorageBridge.${bm} missing @JavascriptInterface annotation`);
    }
  }

  const maOnActivityResult = maCls.virtualMethods.find((x) => x.method.name === 'onActivityResult');
  if (!maOnActivityResult) {
    throw new Error('Mobile MainActivity missing onActivityResult for WebView file uploads');
  }
  const onActCalls = calledNames(maOnActivityResult);
  for (const req of ['getClipData', 'getData', 'onReceiveValue']) {
    if (!onActCalls.has(req)) {
      throw new Error(`Mobile MainActivity.onActivityResult must invoke ${req}`);
    }
  }
  const maOnCreate = maCls.virtualMethods.find((x) => x.method.name === 'onCreate');
  if (!calledNames(maOnCreate).has('attachFileChooserClient')) {
    throw new Error('Mobile MainActivity.onCreate must invoke attachFileChooserClient()');
  }

  const fcCls = summary.classes.find((c) => c.cls === 'Lcom/masjid/tv/MainActivity$FileChooserChromeClient;');
  if (!fcCls) throw new Error('FileChooserChromeClient missing from Mobile DEX');
  const onShowFc = fcCls.virtualMethods.find((x) => x.method.name === 'onShowFileChooser');
  if (!onShowFc) throw new Error('FileChooserChromeClient missing onShowFileChooser');
  const getPoster = fcCls.virtualMethods.find((x) => x.method.name === 'getDefaultVideoPoster');
  if (!getPoster) throw new Error('FileChooserChromeClient missing getDefaultVideoPoster');
  if (!calledNames(getPoster).has('createBitmap')) {
    throw new Error('FileChooserChromeClient.getDefaultVideoPoster must invoke Bitmap.createBitmap');
  }
  const fcCalls = calledNames(onShowFc);
  for (const req of ['addCategory', 'addFlags', 'getAcceptTypes', 'setType', 'putExtra', 'createChooser', 'startActivityForResult']) {
    if (!fcCalls.has(req)) {
      throw new Error(`FileChooserChromeClient.onShowFileChooser must invoke ${req}`);
    }
  }

  const bridgeClsCheck = summary.classes.find(
    (c) => c.cls === 'Lcom/masjid/tv/MainActivity$AndroidStorageBridge;'
  );
  const openExtMethod = bridgeClsCheck?.virtualMethods.find((m) => m.method.name === 'openExternalUrl');
  if (!openExtMethod || !(openExtMethod.annotations || []).includes('Landroid/webkit/JavascriptInterface;')) {
    throw new Error('AndroidStorageBridge must expose @JavascriptInterface openExternalUrl(String)');
  }
  const saveTextMethod = bridgeClsCheck?.virtualMethods.find((m) => m.method.name === 'saveTextFile');
  if (!saveTextMethod || !(saveTextMethod.annotations || []).includes('Landroid/webkit/JavascriptInterface;')) {
    throw new Error('AndroidStorageBridge must expose @JavascriptInterface saveTextFile(String, String)');
  }

  for (const reqStr of [
    MOBILE_ALERT_CHANNEL_ID,
    'MasjidAlerts:BgWake',
    'com.miui.securitycenter',
    'com.miui.permcenter.autostart.AutoStartManagementActivity',
    'com.miui.powerkeeper',
    'android.settings.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS',
    '__PENDING_BODY__',
    'masjid_alerts_enabled',
    '/api/native-alert',
    'android.intent.action.GET_CONTENT',
    'android.intent.extra.ALLOW_MULTIPLE',
    'android.intent.action.VIEW',
    'android.support.customtabs.extra.SESSION',
    'androidx.browser.customtabs.extra.INITIAL_ACTIVITY_HEIGHT_PX',
    'content://media/external/downloads',
    'SAVED_DOWNLOADS',
  ]) {
    if (!summary.strings.some((s) => s.includes(reqStr))) {
      throw new Error(`Mobile DEX missing required string: ${reqStr}`);
    }
  }

  return summary;
}

// =============================================================================
// Mobile AndroidManifest.xml Binary AXML Patcher
// Preserves exact prayer alarm permissions + 6 self-healing BootReceiver actions,
// bumps versionCode to MOBILE_APK_VERSION_CODE (28), and actively strips
// compulsory/unnecessary REQUEST_IGNORE_BATTERY_OPTIMIZATIONS & FOREGROUND_SERVICE.
// =============================================================================
export const MOBILE_REQUIRED_PERMISSIONS = [
  'android.permission.USE_EXACT_ALARM',
  'android.permission.SCHEDULE_EXACT_ALARM',
] as const;

export const MOBILE_FORBIDDEN_PERMISSIONS = [
  'android.permission.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS',
  'android.permission.FOREGROUND_SERVICE',
] as const;

export const MOBILE_REQUIRED_RECEIVER_ACTIONS = [
  'android.intent.action.MY_PACKAGE_REPLACED',
  'android.intent.action.LOCKED_BOOT_COMPLETED',
  'android.intent.action.TIME_SET',
  'android.intent.action.TIMEZONE_CHANGED',
  'android.intent.action.USER_PRESENT',
  'com.htc.intent.action.QUICKBOOT_POWERON',
] as const;

export function patchMobileManifestForBackgroundAlerts(manifestBuf: Buffer): Buffer {
  const man = Buffer.from(manifestBuf);
  const scOff = 8;
  const oldScSize = man.readUInt32LE(scOff + 4);
  const oldStrCount = man.readUInt32LE(scOff + 8);
  const strFlags = man.readUInt32LE(scOff + 16);
  const isUtf8Pool = (strFlags & 0x100) !== 0;
  if (isUtf8Pool) {
    throw new Error('Expected UTF-16LE AXML string pool in Mobile AndroidManifest.xml');
  }
  const stringsStart = man.readUInt32LE(scOff + 20);
  const oldStringsDataStart = scOff + stringsStart;
  const oldStringsDataEnd = scOff + oldScSize;

  const existingStrings: string[] = [];
  for (let i = 0; i < oldStrCount; i++) {
    const relOff = man.readUInt32LE(scOff + 28 + i * 4);
    const absOff = oldStringsDataStart + relOff;
    const charLen = man.readUInt16LE(absOff);
    existingStrings.push(man.subarray(absOff + 2, absOff + 2 + charLen * 2).toString('utf16le'));
  }

  const internString = (val: string): number => {
    const existingIdx = existingStrings.indexOf(val);
    if (existingIdx >= 0) return existingIdx;
    existingStrings.push(val);
    return existingStrings.length - 1;
  };

  // Scan XML tree to find:
  //  - Existing <uses-permission> values & template + insertion offset
  //  - Forbidden <uses-permission> ranges to strip (REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, FOREGROUND_SERVICE)
  //  - Existing BootReceiver <action> values & template + insertion offset
  //  - <manifest> versionCode attribute offset (relative to oldStringsDataEnd)
  const existingPerms = new Set<string>();
  const existingBootActions = new Set<string>();
  const forbiddenPermSet = new Set<string>(MOBILE_FORBIDDEN_PERMISSIONS);
  const stripRanges: Array<{ start: number; end: number }> = [];
  let permTemplate: Buffer | null = null;
  let permInsertOffset = -1;
  let bootActionTemplate: Buffer | null = null;
  let bootActionInsertOffset = -1;
  let insideBootReceiver = false;
  let insideBootIntentFilter = false;

  const xmlBody = Buffer.from(man.subarray(oldStringsDataEnd));
  let walk = 0;
  while (walk + 8 <= xmlBody.length) {
    const cType = xmlBody.readUInt16LE(walk);
    const cSize = xmlBody.readUInt32LE(walk + 4);
    if (cSize < 8) break;

    if (cType === 0x0102) {
      const elemName = existingStrings[xmlBody.readUInt32LE(walk + 20)] || '';
      const attrCount = xmlBody.readUInt16LE(walk + 28);

      if (elemName === 'manifest') {
        for (let a = 0; a < attrCount; a++) {
          const ao = walk + 36 + a * 20;
          const attrName = existingStrings[xmlBody.readUInt32LE(ao + 4)];
          const dt = xmlBody[ao + 15];
          if (attrName === 'versionCode' && dt === 0x10) {
            const curVer = xmlBody.readUInt32LE(ao + 16);
            if (curVer < MOBILE_APK_VERSION_CODE) {
              xmlBody.writeUInt32LE(MOBILE_APK_VERSION_CODE, ao + 16);
            }
          }
        }
      } else if (elemName === 'uses-permission') {
        let permNameVal = '';
        for (let a = 0; a < attrCount; a++) {
          const ao = walk + 36 + a * 20;
          const attrName = existingStrings[xmlBody.readUInt32LE(ao + 4)];
          const dt = xmlBody[ao + 15];
          if (attrName === 'name' && dt === 3) {
            permNameVal = existingStrings[xmlBody.readUInt32LE(ao + 16)] || '';
          }
        }
        // Next chunk should be matching EndElement (0x0103)
        const nextOff = walk + cSize;
        if (nextOff + 8 <= xmlBody.length && xmlBody.readUInt16LE(nextOff) === 0x0103) {
          const endSize = xmlBody.readUInt32LE(nextOff + 4);
          if (forbiddenPermSet.has(permNameVal)) {
            stripRanges.push({ start: walk, end: nextOff + endSize });
          } else {
            if (permNameVal) existingPerms.add(permNameVal);
            if (!permTemplate) permTemplate = Buffer.from(xmlBody.subarray(walk, nextOff + endSize));
            permInsertOffset = nextOff + endSize;
          }
        } else if (permNameVal && !forbiddenPermSet.has(permNameVal)) {
          existingPerms.add(permNameVal);
        }
      } else if (elemName === 'receiver') {
        for (let a = 0; a < attrCount; a++) {
          const ao = walk + 36 + a * 20;
          const attrName = existingStrings[xmlBody.readUInt32LE(ao + 4)];
          const dt = xmlBody[ao + 15];
          if (attrName === 'name' && dt === 3) {
            const val = existingStrings[xmlBody.readUInt32LE(ao + 16)] || '';
            if (val.includes('BootReceiver')) insideBootReceiver = true;
          }
        }
      } else if (elemName === 'intent-filter' && insideBootReceiver) {
        insideBootIntentFilter = true;
      } else if (elemName === 'action' && insideBootIntentFilter) {
        for (let a = 0; a < attrCount; a++) {
          const ao = walk + 36 + a * 20;
          const attrName = existingStrings[xmlBody.readUInt32LE(ao + 4)];
          const dt = xmlBody[ao + 15];
          if (attrName === 'name' && dt === 3) {
            existingBootActions.add(existingStrings[xmlBody.readUInt32LE(ao + 16)]);
          }
        }
        const nextOff = walk + cSize;
        if (nextOff + 8 <= xmlBody.length && xmlBody.readUInt16LE(nextOff) === 0x0103) {
          const endSize = xmlBody.readUInt32LE(nextOff + 4);
          if (!bootActionTemplate) bootActionTemplate = Buffer.from(xmlBody.subarray(walk, nextOff + endSize));
          bootActionInsertOffset = nextOff + endSize;
        }
      }
    } else if (cType === 0x0103) {
      const elemName = existingStrings[xmlBody.readUInt32LE(walk + 20)] || '';
      if (elemName === 'intent-filter' && insideBootIntentFilter) {
        insideBootIntentFilter = false;
      } else if (elemName === 'receiver' && insideBootReceiver) {
        insideBootReceiver = false;
      }
    }
    walk += cSize;
  }

  // Blank forbidden permission strings in-place (preserving all string pool indices)
  for (let i = 0; i < existingStrings.length; i++) {
    if (forbiddenPermSet.has(existingStrings[i])) {
      existingStrings[i] = '';
    }
  }

  const cloneWithStringAttr = (template: Buffer, strIdx: number): Buffer => {
    const cloned = Buffer.from(template);
    cloned.writeUInt32LE(strIdx, 36 + 8); // rawValue
    cloned.writeUInt32LE(strIdx, 36 + 16); // typedData.data
    return cloned;
  };

  const missingPerms = MOBILE_REQUIRED_PERMISSIONS.filter((p) => !existingPerms.has(p));
  const missingActions = MOBILE_REQUIRED_RECEIVER_ACTIONS.filter((act) => !existingBootActions.has(act));

  const permChunks =
    missingPerms.length > 0 && permTemplate && permInsertOffset >= 0
      ? missingPerms.map((p) => cloneWithStringAttr(permTemplate!, internString(p)))
      : [];
  const actionChunks =
    missingActions.length > 0 && bootActionTemplate && bootActionInsertOffset >= 0
      ? missingActions.map((act) => cloneWithStringAttr(bootActionTemplate!, internString(act)))
      : [];

  // Rebuild string pool with any newly interned strings
  const newStrCount = existingStrings.length;
  const newOffsetsBuf = Buffer.alloc(newStrCount * 4);
  const strBuffers: Buffer[] = [];
  let curRelOff = 0;
  for (let i = 0; i < newStrCount; i++) {
    newOffsetsBuf.writeUInt32LE(curRelOff, i * 4);
    const s = existingStrings[i];
    const b = Buffer.alloc(2 + s.length * 2 + 2);
    b.writeUInt16LE(s.length, 0);
    b.write(s, 2, 'utf16le');
    b.writeUInt16LE(0, 2 + s.length * 2);
    strBuffers.push(b);
    curRelOff += b.length;
  }
  while (curRelOff % 4 !== 0) {
    strBuffers.push(Buffer.from([0]));
    curRelOff += 1;
  }
  const newStringsData = Buffer.concat(strBuffers);
  const newStringsStart = 28 + newOffsetsBuf.length;
  const newScSize = newStringsStart + newStringsData.length;
  const newScHeader = Buffer.from(man.subarray(scOff, scOff + 28));
  newScHeader.writeUInt32LE(newScSize, 4);
  newScHeader.writeUInt32LE(newStrCount, 8);
  newScHeader.writeUInt32LE(newStringsStart, 20);

  // Build updated XML body by applying insertions and stripping forbidden <uses-permission> chunks in one sorted pass
  const edits: Array<{ start: number; end: number; insert: Buffer[] }> = [];
  for (const sr of stripRanges) {
    edits.push({ start: sr.start, end: sr.end, insert: [] });
  }
  if (permChunks.length > 0 && permInsertOffset >= 0) {
    edits.push({ start: permInsertOffset, end: permInsertOffset, insert: permChunks });
  }
  if (actionChunks.length > 0 && bootActionInsertOffset >= 0) {
    edits.push({ start: bootActionInsertOffset, end: bootActionInsertOffset, insert: actionChunks });
  }
  edits.sort((a, b) => a.start - b.start || a.end - b.end);

  const bodyParts: Buffer[] = [];
  let cursor = 0;
  for (const ed of edits) {
    if (ed.start > cursor) {
      bodyParts.push(xmlBody.subarray(cursor, ed.start));
    }
    for (const chunk of ed.insert) bodyParts.push(chunk);
    cursor = Math.max(cursor, ed.end);
  }
  if (cursor < xmlBody.length) {
    bodyParts.push(xmlBody.subarray(cursor));
  }
  const updatedBody = Buffer.concat(bodyParts);

  const out = Buffer.concat([man.subarray(0, scOff), newScHeader, newOffsetsBuf, newStringsData, updatedBody]);
  out.writeUInt32LE(out.length, 4);
  return out;
}
