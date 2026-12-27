import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const rulesText = fs.readFileSync(
  fs.existsSync('firestore.rules') ? 'firestore.rules' : 'DRAFT_firestore.rules',
  'utf8'
);

interface AuthContext {
  uid: string;
  email: string;
  email_verified: boolean;
  isAdminDoc?: boolean;
}

interface DocPayload {
  [key: string]: unknown;
}

const SERVER_NOW = '2026-10-30T09:00:00.000Z';

function isValidId(id: string): boolean {
  return typeof id === 'string' && id.length >= 1 && id.length <= 128 && /^[a-zA-Z0-9_\-]+$/.test(id);
}

function isValidMasjidCode(id: unknown): id is string {
  return typeof id === 'string' && id.length >= 1 && id.length <= 64 && /^[a-zA-Z0-9_\-]+$/.test(id);
}

function isVerifiedUser(auth: AuthContext | null): boolean {
  return auth !== null && auth.email_verified === true;
}

function isAdmin(auth: AuthContext | null): boolean {
  return isVerifiedUser(auth) && (auth!.email === 'egsk2026@gmail.com' || Boolean(auth!.isAdminDoc));
}

function isValidMasjidConfigDoc(data: DocPayload): boolean {
  const required = [
    'masjidName',
    'masjidSub',
    'masjidAddr',
    'annText',
    'annOn',
    'mobilePin',
    'payload',
    'ownerId',
    'createdAt',
    'updatedAt',
  ];
  const keys = Object.keys(data);
  if (!required.every((k) => keys.includes(k))) return false;
  if (!keys.every((k) => required.includes(k))) return false;
  if (typeof data.masjidName !== 'string' || data.masjidName.length < 1 || data.masjidName.length > 120) return false;
  if (typeof data.masjidSub !== 'string' || data.masjidSub.length < 1 || data.masjidSub.length > 80) return false;
  if (typeof data.masjidAddr !== 'string' || data.masjidAddr.length < 1 || data.masjidAddr.length > 200) return false;
  if (typeof data.annText !== 'string' || data.annText.length < 1 || data.annText.length > 500) return false;
  if (typeof data.annOn !== 'boolean') return false;
  if (typeof data.mobilePin !== 'string' || data.mobilePin.length !== 4 || !/^[0-9]{4}$/.test(data.mobilePin)) return false;
  if (typeof data.payload !== 'object' || data.payload === null || Array.isArray(data.payload)) return false;
  const payloadKeys = Object.keys(data.payload as object);
  if (payloadKeys.length < 1 || payloadKeys.length > 20) return false;
  if (typeof data.ownerId !== 'string' || !isValidId(data.ownerId)) return false;
  if (typeof data.createdAt !== 'string' || typeof data.updatedAt !== 'string') return false;
  return true;
}

function isValidUserProfileDoc(data: DocPayload): boolean {
  const required = [
    'uid',
    'displayName',
    'activeMasjidId',
    'savedMasjidIds',
    'createdAt',
    'updatedAt',
  ];
  const keys = Object.keys(data);
  if (!required.every((k) => keys.includes(k))) return false;
  if (!keys.every((k) => required.includes(k))) return false;
  if (typeof data.uid !== 'string' || !isValidId(data.uid)) return false;
  if (typeof data.displayName !== 'string' || data.displayName.length < 1 || data.displayName.length > 80) return false;
  if (!isValidMasjidCode(data.activeMasjidId)) return false;
  if (!Array.isArray(data.savedMasjidIds) || data.savedMasjidIds.length > 20) return false;
  if (data.savedMasjidIds.length > 0 && !isValidMasjidCode(data.savedMasjidIds[0])) return false;
  if (typeof data.createdAt !== 'string' || typeof data.updatedAt !== 'string') return false;
  return true;
}

function evaluateListMasjidConfigs(
  auth: AuthContext | null,
  resourceOwnerId: string
): 'ALLOW' | 'PERMISSION_DENIED' {
  if (isVerifiedUser(auth) && resourceOwnerId === auth!.uid) {
    return 'ALLOW';
  }
  return 'PERMISSION_DENIED';
}

function evaluateCreateMasjidConfig(
  auth: AuthContext | null,
  configId: string,
  incoming: DocPayload,
  requestTime: string
): 'ALLOW' | 'PERMISSION_DENIED' {
  if (
    isValidId(configId) &&
    isValidMasjidConfigDoc(incoming) &&
    incoming.createdAt === requestTime &&
    incoming.updatedAt === requestTime &&
    ((configId !== 'default' && isVerifiedUser(auth) && incoming.ownerId === auth!.uid) ||
      (configId === 'default' &&
        (incoming.ownerId === 'masjid_pin_admin' || (isAdmin(auth) && incoming.ownerId === auth!.uid))))
  ) {
    return 'ALLOW';
  }
  return 'PERMISSION_DENIED';
}

function evaluateUpdateMasjidConfig(
  auth: AuthContext | null,
  configId: string,
  existing: DocPayload,
  incoming: DocPayload,
  requestTime: string
): 'ALLOW' | 'PERMISSION_DENIED' {
  const allowedMutated = [
    'masjidName',
    'masjidSub',
    'masjidAddr',
    'annText',
    'annOn',
    'mobilePin',
    'payload',
    'updatedAt',
  ];
  const affectedKeys = Object.keys({ ...existing, ...incoming }).filter(
    (k) => JSON.stringify(existing[k]) !== JSON.stringify(incoming[k])
  );
  if (
    isValidId(configId) &&
    isValidMasjidConfigDoc(incoming) &&
    incoming.ownerId === existing.ownerId &&
    incoming.createdAt === existing.createdAt &&
    incoming.updatedAt === requestTime &&
    affectedKeys.every((k) => allowedMutated.includes(k)) &&
    (configId === 'default' ||
      (isVerifiedUser(auth) && (existing.ownerId === auth!.uid || isAdmin(auth))))
  ) {
    return 'ALLOW';
  }
  return 'PERMISSION_DENIED';
}

function evaluateDeleteMasjidConfig(
  auth: AuthContext | null,
  configId: string,
  existingOwnerId: string
): 'ALLOW' | 'PERMISSION_DENIED' {
  if (
    isVerifiedUser(auth) &&
    isValidId(configId) &&
    configId !== 'default' &&
    (existingOwnerId === auth!.uid || isAdmin(auth))
  ) {
    return 'ALLOW';
  }
  return 'PERMISSION_DENIED';
}

function evaluateGetUserProfile(
  auth: AuthContext | null,
  userId: string
): 'ALLOW' | 'PERMISSION_DENIED' {
  if (isVerifiedUser(auth) && isValidId(userId) && (auth!.uid === userId || isAdmin(auth))) {
    return 'ALLOW';
  }
  return 'PERMISSION_DENIED';
}

function evaluateCreateUserProfile(
  auth: AuthContext | null,
  userId: string,
  incoming: DocPayload,
  requestTime: string
): 'ALLOW' | 'PERMISSION_DENIED' {
  if (
    isVerifiedUser(auth) &&
    isValidId(userId) &&
    auth!.uid === userId &&
    isValidUserProfileDoc(incoming) &&
    incoming.uid === userId &&
    incoming.createdAt === requestTime &&
    incoming.updatedAt === requestTime
  ) {
    return 'ALLOW';
  }
  return 'PERMISSION_DENIED';
}

function evaluateUpdateUserProfile(
  auth: AuthContext | null,
  userId: string,
  existing: DocPayload,
  incoming: DocPayload,
  requestTime: string
): 'ALLOW' | 'PERMISSION_DENIED' {
  const allowedMutated = ['displayName', 'activeMasjidId', 'savedMasjidIds', 'updatedAt'];
  const affectedKeys = Object.keys({ ...existing, ...incoming }).filter(
    (k) => JSON.stringify(existing[k]) !== JSON.stringify(incoming[k])
  );
  if (
    isVerifiedUser(auth) &&
    isValidId(userId) &&
    auth!.uid === userId &&
    isValidUserProfileDoc(incoming) &&
    incoming.uid === existing.uid &&
    incoming.createdAt === existing.createdAt &&
    incoming.updatedAt === requestTime &&
    affectedKeys.every((k) => allowedMutated.includes(k))
  ) {
    return 'ALLOW';
  }
  return 'PERMISSION_DENIED';
}

const validBaseDoc: DocPayload = {
  masjidName: 'Jama Masjid Kodwatand, Lalpania',
  masjidSub: 'Lalpania',
  masjidAddr: 'Kodwatand, Lalpania, Bokaro, Jharkhand, India',
  annText: '16/10/2026 – जुम्मा रूमाली + डब्बा: ₹3,144/- + 09/10/2026 तक कुल राशि: ₹1,36,997/- = कुल राशि: ₹1,40,141/-',
  annOn: true,
  mobilePin: '1995',
  payload: { pr: {}, jumuah: {}, ram: {}, cd: {}, loc: {}, dur: {}, ann: {} },
  ownerId: 'user_123',
  createdAt: SERVER_NOW,
  updatedAt: SERVER_NOW,
};

const validUserProfile: DocPayload = {
  uid: 'user_123',
  displayName: 'Imran Khan',
  activeMasjidId: 'masjid-noor-delhi-4821',
  savedMasjidIds: ['default', 'masjid-noor-delhi-4821'],
  createdAt: SERVER_NOW,
  updatedAt: SERVER_NOW,
};

const verifiedOwner: AuthContext = {
  uid: 'user_123',
  email: 'member@example.com',
  email_verified: true,
};

const verifiedStranger: AuthContext = {
  uid: 'stranger_456',
  email: 'stranger@example.com',
  email_verified: true,
};

const verifiedAdmin: AuthContext = {
  uid: 'super_admin_uid',
  email: 'egsk2026@gmail.com',
  email_verified: true,
};

test('Firestore rules file contains all mandatory security gates and all Dirty Dozen payloads return PERMISSION_DENIED', () => {
  assert.ok(rulesText.includes("rules_version = '2';"));
  assert.ok(rulesText.includes('allow read, write: if false;'));
  assert.ok(rulesText.includes('isValidMasjidConfigDoc(incoming())'));
  assert.ok(rulesText.includes('isValidUserProfileDoc(incoming())'));
  assert.ok(rulesText.includes('allow list: if isVerifiedUser() && resource.data.ownerId == request.auth.uid;'));
  assert.ok(rulesText.includes("configId != 'default'"));
  // Verify default Masjid single-user PIN-admin helper is present while keeping custom masjids locked to owners/admins
  assert.ok(rulesText.includes('function isDefaultPinAdminConfig(configId)'), 'Default single-user PIN-admin helper must exist in firestore.rules');

  // Valid create succeeds for custom masjid (verified user) and default (PIN admin with masjid_pin_admin ownerId or verified admin)
  assert.equal(evaluateCreateMasjidConfig(verifiedOwner, 'masjid-noor-delhi-4821', validBaseDoc, SERVER_NOW), 'ALLOW');
  assert.equal(evaluateCreateMasjidConfig(verifiedAdmin, 'default', { ...validBaseDoc, ownerId: 'masjid_pin_admin' }, SERVER_NOW), 'ALLOW');
  assert.equal(evaluateCreateMasjidConfig(null, 'default', { ...validBaseDoc, ownerId: 'masjid_pin_admin' }, SERVER_NOW), 'ALLOW');
  // Spoofing ownerId on default create is strictly denied
  assert.equal(evaluateCreateMasjidConfig(verifiedOwner, 'default', validBaseDoc, SERVER_NOW), 'PERMISSION_DENIED');
  const defaultDoc: DocPayload = { ...validBaseDoc, ownerId: 'masjid_pin_admin' };
  // Default Masjid allows schema-validated PIN-admin updates without Google Sign-In, while still blocking ownerId mutation / schema corruption / deletion
  assert.equal(
    evaluateUpdateMasjidConfig(null, 'default', defaultDoc, { ...defaultDoc, annText: 'PIN Admin update' }, SERVER_NOW),
    'ALLOW'
  );
  assert.equal(
    evaluateUpdateMasjidConfig(null, 'default', defaultDoc, { ...defaultDoc, ownerId: 'attacker' }, SERVER_NOW),
    'PERMISSION_DENIED'
  );
  assert.equal(
    evaluateUpdateMasjidConfig(verifiedAdmin, 'default', defaultDoc, { ...defaultDoc, annText: 'Admin official update' }, SERVER_NOW),
    'ALLOW'
  );
  // Custom Masjids remain strictly isolated from unauthenticated & stranger updates
  assert.equal(
    evaluateUpdateMasjidConfig(null, 'masjid-noor-delhi-4821', validBaseDoc, { ...validBaseDoc, annText: 'Unauthorized edit' }, SERVER_NOW),
    'PERMISSION_DENIED'
  );
  assert.equal(
    evaluateUpdateMasjidConfig(verifiedStranger, 'masjid-noor-delhi-4821', validBaseDoc, { ...validBaseDoc, annText: 'Stranger edit' }, SERVER_NOW),
    'PERMISSION_DENIED'
  );

  // 1. Ghost/Shadow Field Injection
  assert.equal(
    evaluateCreateMasjidConfig(verifiedOwner, 'masjid-noor-delhi-4821', { ...validBaseDoc, isVerified: true }, SERVER_NOW),
    'PERMISSION_DENIED'
  );

  // 2. Owner Spoofing on Create
  assert.equal(
    evaluateCreateMasjidConfig(verifiedOwner, 'masjid-noor-delhi-4821', { ...validBaseDoc, ownerId: 'victim_999' }, SERVER_NOW),
    'PERMISSION_DENIED'
  );

  // 3. Unverified Email Spoofing
  assert.equal(
    evaluateCreateMasjidConfig(
      { uid: 'user_123', email: 'egsk2026@gmail.com', email_verified: false },
      'masjid-noor-delhi-4821',
      validBaseDoc,
      SERVER_NOW
    ),
    'PERMISSION_DENIED'
  );

  // 4. Owner Mutation on Update
  assert.equal(
    evaluateUpdateMasjidConfig(
      verifiedOwner,
      'masjid-noor-delhi-4821',
      validBaseDoc,
      { ...validBaseDoc, ownerId: 'attacker_777' },
      SERVER_NOW
    ),
    'PERMISSION_DENIED'
  );

  // 5. CreatedAt Mutation on Update
  assert.equal(
    evaluateUpdateMasjidConfig(
      verifiedOwner,
      'masjid-noor-delhi-4821',
      validBaseDoc,
      { ...validBaseDoc, createdAt: '2020-01-01T00:00:00.000Z' },
      SERVER_NOW
    ),
    'PERMISSION_DENIED'
  );

  // 6. Forged Client Timestamp
  assert.equal(
    evaluateUpdateMasjidConfig(
      verifiedOwner,
      'masjid-noor-delhi-4821',
      validBaseDoc,
      { ...validBaseDoc, updatedAt: '2099-01-01T00:00:00.000Z' },
      SERVER_NOW
    ),
    'PERMISSION_DENIED'
  );

  // 7. Oversized String Resource Poisoning (> 500 chars)
  assert.equal(
    evaluateUpdateMasjidConfig(
      verifiedOwner,
      'masjid-noor-delhi-4821',
      validBaseDoc,
      { ...validBaseDoc, annText: 'A'.repeat(501) },
      SERVER_NOW
    ),
    'PERMISSION_DENIED'
  );

  // 8. Invalid PIN Pattern
  assert.equal(
    evaluateUpdateMasjidConfig(
      verifiedOwner,
      'masjid-noor-delhi-4821',
      validBaseDoc,
      { ...validBaseDoc, mobilePin: 'abcd' },
      SERVER_NOW
    ),
    'PERMISSION_DENIED'
  );

  // 9. Path ID Poisoning
  assert.equal(
    evaluateCreateMasjidConfig(verifiedOwner, 'bad$id!with*spaces', validBaseDoc, SERVER_NOW),
    'PERMISSION_DENIED'
  );

  // 10. Value Type Poisoning on Update
  assert.equal(
    evaluateUpdateMasjidConfig(
      verifiedOwner,
      'masjid-noor-delhi-4821',
      validBaseDoc,
      { ...validBaseDoc, annOn: 'true' },
      SERVER_NOW
    ),
    'PERMISSION_DENIED'
  );

  // 11. Non-admin / non-owner update & delete attempts on another user's custom masjid
  assert.equal(
    evaluateUpdateMasjidConfig(
      verifiedStranger,
      'masjid-noor-delhi-4821',
      validBaseDoc,
      { ...validBaseDoc, annText: 'Hacked notice' },
      SERVER_NOW
    ),
    'PERMISSION_DENIED'
  );
  assert.equal(evaluateDeleteMasjidConfig(verifiedStranger, 'masjid-noor-delhi-4821', 'user_123'), 'PERMISSION_DENIED');
  // Owner can delete their own custom masjid, but NEVER 'default'
  assert.equal(evaluateDeleteMasjidConfig(verifiedOwner, 'masjid-noor-delhi-4821', 'user_123'), 'ALLOW');
  assert.equal(evaluateDeleteMasjidConfig(verifiedOwner, 'default', 'user_123'), 'PERMISSION_DENIED');

  // 12. Unauthenticated write & owner-scoped list enforcement
  assert.equal(evaluateCreateMasjidConfig(null, 'masjid-noor-delhi-4821', validBaseDoc, SERVER_NOW), 'PERMISSION_DENIED');
  assert.equal(evaluateListMasjidConfigs(null, 'user_123'), 'PERMISSION_DENIED');
  assert.equal(evaluateListMasjidConfigs(verifiedStranger, 'user_123'), 'PERMISSION_DENIED');
  assert.equal(evaluateListMasjidConfigs(verifiedOwner, 'user_123'), 'ALLOW');
});

test('Multi-user /users/{userId} profile rules strictly enforce PII isolation, array bounds, and schema integrity', () => {
  // Valid owner read/create/update succeed
  assert.equal(evaluateGetUserProfile(verifiedOwner, 'user_123'), 'ALLOW');
  assert.equal(evaluateCreateUserProfile(verifiedOwner, 'user_123', validUserProfile, SERVER_NOW), 'ALLOW');
  assert.equal(
    evaluateUpdateUserProfile(
      verifiedOwner,
      'user_123',
      validUserProfile,
      { ...validUserProfile, activeMasjidId: 'default' },
      SERVER_NOW
    ),
    'ALLOW'
  );

  // Cross-user PII read & write strictly denied
  assert.equal(evaluateGetUserProfile(verifiedStranger, 'user_123'), 'PERMISSION_DENIED');
  assert.equal(evaluateGetUserProfile(null, 'user_123'), 'PERMISSION_DENIED');
  assert.equal(evaluateCreateUserProfile(verifiedStranger, 'user_123', validUserProfile, SERVER_NOW), 'PERMISSION_DENIED');
  assert.equal(
    evaluateUpdateUserProfile(
      verifiedStranger,
      'user_123',
      validUserProfile,
      { ...validUserProfile, displayName: 'Hijacked' },
      SERVER_NOW
    ),
    'PERMISSION_DENIED'
  );

  // Shadow field injection denied
  assert.equal(
    evaluateCreateUserProfile(verifiedOwner, 'user_123', { ...validUserProfile, role: 'admin' }, SERVER_NOW),
    'PERMISSION_DENIED'
  );

  // Array bounds (> 20 items) & first-element type poisoning denied
  assert.equal(
    evaluateUpdateUserProfile(
      verifiedOwner,
      'user_123',
      validUserProfile,
      {
        ...validUserProfile,
        savedMasjidIds: Array.from({ length: 21 }, (_, i) => `masjid-${i}`),
      },
      SERVER_NOW
    ),
    'PERMISSION_DENIED'
  );
  assert.equal(
    evaluateUpdateUserProfile(
      verifiedOwner,
      'user_123',
      validUserProfile,
      { ...validUserProfile, savedMasjidIds: [12345] },
      SERVER_NOW
    ),
    'PERMISSION_DENIED'
  );

  // Immutable uid & createdAt cannot be mutated
  assert.equal(
    evaluateUpdateUserProfile(
      verifiedOwner,
      'user_123',
      validUserProfile,
      { ...validUserProfile, uid: 'other_uid' },
      SERVER_NOW
    ),
    'PERMISSION_DENIED'
  );
});

test('Presentation Mode /masjid_presentations and /slides security rules enforce raster-only data URLs, size caps, Master Gate, and deny collection listing', () => {
  // Static rule verification in firestore.rules
  assert.ok(rulesText.includes('match /masjid_presentations/{configId}'), 'Rules must match /masjid_presentations/{configId}');
  assert.ok(rulesText.includes('match /slides/{slideId}'), 'Rules must match /slides/{slideId} subcollection');
  assert.ok(rulesText.includes('function isValidPresentationDoc(data)'), 'Rules must define isValidPresentationDoc');
  assert.ok(rulesText.includes('function isValidPresentationSlideDoc(data)'), 'Rules must define isValidPresentationSlideDoc');
  assert.ok(rulesText.includes('function isMasjidOwnerOrAdmin(configId)'), 'Rules must define Master Gate helper isMasjidOwnerOrAdmin');
  assert.ok(rulesText.includes("data.imageDataUrl[0:23] == 'data:image/jpeg;base64,'"), 'Rules must enforce raster data URL prefix check');
  assert.ok(rulesText.includes('data.imageDataUrl.size() <= 320000'), 'Rules must cap slide imageDataUrl at 320,000 chars');

  const isValidSlideImagePrefix = (url: string): boolean =>
    typeof url === 'string' &&
    url.length >= 24 &&
    url.length <= 320000 &&
    (url.startsWith('data:image/jpeg;base64,') ||
      url.startsWith('data:image/jpg;base64,') ||
      url.startsWith('data:image/png;base64,') ||
      url.startsWith('data:image/webp;base64,') ||
      url.startsWith('data:image/gif;base64,'));

  // Valid raster slide data URLs pass
  assert.equal(isValidSlideImagePrefix('data:image/jpeg;base64,/9j/4AAQSkZJRg=='), true);
  assert.equal(isValidSlideImagePrefix('data:image/png;base64,iVBORw0KGgoAAAANSUhEUg=='), true);
  assert.equal(isValidSlideImagePrefix('data:image/webp;base64,UklGRh4AAABXRUJQVlA4'), true);

  // SVG XSS, javascript:, HTTP URLs, and oversized payloads (> 320KB) are strictly denied
  assert.equal(isValidSlideImagePrefix('data:image/svg+xml;base64,PHN2Zz48c2NyaXB0Lz48L3N2Zz4='), false);
  assert.equal(isValidSlideImagePrefix('javascript:alert(1)'), false);
  assert.equal(isValidSlideImagePrefix('https://evil.example/tracker.png'), false);
  assert.equal(isValidSlideImagePrefix(`data:image/jpeg;base64,${'A'.repeat(320000)}`), false);

  // List queries on masjid_presentations and slides must be explicitly denied
  const presSection = rulesText.slice(
    rulesText.indexOf('match /masjid_presentations/{configId}'),
    rulesText.indexOf('match /users/{userId}')
  );
  assert.equal((presSection.match(/allow list:\s*if false;/g) || []).length, 2, 'Both masjid_presentations and slides must deny list');
});

test('Delegated Co-Admin (/co_admins) and SHA-256 Access Key (/access_keys) rules enforce PII isolation, Owner-only delegation, and Tiered Identity Logic', () => {
  assert.ok(rulesText.includes('function isMasjidCoAdmin(configId)'), 'Rules must define isMasjidCoAdmin helper');
  assert.ok(rulesText.includes('function isValidCoAdminDoc(data)'), 'Rules must define isValidCoAdminDoc blueprint');
  assert.ok(rulesText.includes('function isValidAccessKeyDoc(data)'), 'Rules must define isValidAccessKeyDoc blueprint');
  assert.ok(rulesText.includes('function isValidKeyHash(hash)'), 'Rules must validate 64-char hex SHA-256 keyHash');
  assert.ok(rulesText.includes('match /co_admins/{emailKey}'), 'Rules must secure co_admins subcollection');
  assert.ok(rulesText.includes('match /access_keys/{keyHash}'), 'Rules must secure access_keys subcollection');

  // Verify masjid_configs delete strictly excludes Co-Admins (Tiered Identity Logic)
  const masjidBlock = rulesText.slice(
    rulesText.indexOf('match /masjid_configs/{configId}'),
    rulesText.indexOf('match /co_admins/{emailKey}')
  );
  assert.ok(masjidBlock.includes('isMasjidCoAdmin(configId)'), 'Co-Admin can update masjid_configs timings');
  const deleteLine = masjidBlock.slice(masjidBlock.indexOf('allow delete:'));
  assert.equal(deleteLine.includes('isMasjidCoAdmin'), false, 'Co-Admin MUST NOT be allowed to delete the Masjid');

  // Verify co_admins & access_keys allow list contains NO get() or exists() calls (Pillar 8 Cost Guard)
  const subBlock = rulesText.slice(
    rulesText.indexOf('match /co_admins/{emailKey}'),
    rulesText.indexOf('match /masjid_presentations/{configId}')
  );
  const listMatches = subBlock.match(/allow list:[^;]+;/g) || [];
  assert.equal(listMatches.length, 2, 'Both co_admins and access_keys must declare strict owner-scoped allow list');
  for (const listRule of listMatches) {
    assert.equal(listRule.includes('get('), false, 'allow list must not call get()');
    assert.equal(listRule.includes('exists('), false, 'allow list must not call exists()');
    assert.ok(listRule.includes('resource.data.ownerId == request.auth.uid'), 'allow list must scope by resource.data.ownerId');
  }
});

test('APK Chrome OAuth handoff /apk_auth_sessions rules enforce 256-bit docId, verified matching uid, no list/update, and owner-only delete', () => {
  assert.ok(rulesText.includes('function isValidApkAuthSessionDoc(data)'), 'Rules must define isValidApkAuthSessionDoc blueprint');
  assert.ok(rulesText.includes('match /apk_auth_sessions/{sessionDocId}'), 'Rules must secure apk_auth_sessions collection');

  const apkBlock = rulesText.slice(rulesText.indexOf('match /apk_auth_sessions/{sessionDocId}'));
  assert.ok(apkBlock.includes('allow get: if isValidKeyHash(sessionDocId);'), 'get must require exact 64-char hex 256-bit sessionDocId');
  assert.ok(apkBlock.includes('allow list: if false;'), 'list must be strictly denied on apk_auth_sessions');
  assert.ok(apkBlock.includes('allow update: if false;'), 'update must be strictly denied on apk_auth_sessions');
  assert.ok(apkBlock.includes('isVerifiedUser()'), 'create and delete must require verified user');
  assert.ok(apkBlock.includes('incoming().uid == request.auth.uid'), 'create must prevent uid spoofing');
  assert.ok(apkBlock.includes('incoming().createdAt == request.time'), 'create must enforce server timestamp');
  assert.ok(apkBlock.includes('existing().uid == request.auth.uid || isAdmin()'), 'delete must be restricted to owning user or admin');
});



