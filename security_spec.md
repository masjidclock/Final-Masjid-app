# Firestore Security Specification (`security_spec.md`)

## 1. Data Invariants
1. **Default-Deny Catch-All**: All paths not explicitly matched (`/databases/{database}/documents/{document=**}`) deny all `read` and `write` operations (`allow read, write: if false;`).
2. **Path Variable Hardening**: Every single-document operation (`get`, `create`, `update`, `delete`) validates its document ID (`configId`, `userId`, `adminId`) using `isValidId(id)` (`id is string && id.size() >= 1 && id.size() <= 128 && id.matches('^[a-zA-Z0-9_\\-]+$')`).
3. **Strict Schema & Key Validation (`isValidMasjidConfigDoc`)**:
   - Required & Allowed keys: `['masjidName', 'masjidSub', 'masjidAddr', 'annText', 'annOn', 'mobilePin', 'payload', 'ownerId', 'createdAt', 'updatedAt']`.
   - `masjidName`: string, 1..120 chars.
   - `masjidSub`: string, 1..80 chars.
   - `masjidAddr`: string, 1..200 chars.
   - `annText`: string, 1..500 chars.
   - `annOn`: bool.
   - `mobilePin`: string, exact length 4, matches `^[0-9]{4}$`.
   - `payload`: map with bounded keys (`size() >= 1 && size() <= 20`).
   - `ownerId`: string matching `^[a-zA-Z0-9_\\-]+$`, length 1..128.
4. **Private User Profile Schema & PII Isolation (`isValidUserProfileDoc` on `/users/{userId}`)**:
   - Required & Allowed keys: `['uid', 'displayName', 'activeMasjidId', 'savedMasjidIds', 'createdAt', 'updatedAt']`.
   - `uid`: string matching `^[a-zA-Z0-9_\\-]+$`, length 1..128, immutable, MUST equal `userId` and `request.auth.uid`.
   - `displayName`: string, 1..80 chars.
   - `activeMasjidId`: string matching `^[a-zA-Z0-9_\\-]+$`, length 1..64.
   - `savedMasjidIds`: list, bounded `size() <= 20`, with first-element type/length check when non-empty.
   - `createdAt`, `updatedAt`: server timestamps (`== request.time` on create; `createdAt` immutable and `updatedAt == request.time` on update).
   - Strictly readable/writable ONLY by `request.auth.uid == userId || isAdmin()`. `allow list: if false;` prevents user enumeration.
5. **Identity & Verified Email Enforcement**:
   - Multi-user workspace creation, update, and deletion require `isSignedIn() && request.auth.token.email_verified == true`.
   - On `create`, `incoming().ownerId == request.auth.uid` and `incoming().createdAt == request.time && incoming().updatedAt == request.time`.
   - On `update`, `incoming().ownerId == existing().ownerId`, `incoming().createdAt == existing().createdAt`, `incoming().updatedAt == request.time`, and only allowed action keys may change.
    - On `/masjid_configs/{configId}`, `allow get: if isValidId(configId);` allows TV displays and worshippers to fetch a Masjid by its exact Masjid Code; `allow list: if isVerifiedUser() && resource.data.ownerId == request.auth.uid;` restricts collection listing strictly to documents owned by the signed-in verified user.
6. **Presentation Mode Deck & Slide Sync (`/masjid_presentations/{configId}` & `/masjid_presentations/{configId}/slides/{slideId}`)**:
   - `allow get: if isValidId(configId)` (and `isValidId(slideId)` for slides) allows Masjid TV displays to load their configured slides directly by exact Masjid Code + ordered `slideIds`.
   - `allow list: if false;` on BOTH `masjid_presentations` and `slides` prevents scraping or unbounded queries.
   - Strict `isValidPresentationDoc` and `isValidPresentationSlideDoc` enforce `hasAll` + `hasOnly`, bounded lists (`decks.size() <= 20`, `slideIds.size() <= 25`), bounded strings (including `imageDataUrl.size() <= 320000` with `^data:image/(jpeg|jpg|png|webp|gif);base64,` prefix to block inline SVG XSS), immutable `masjidId`/`ownerId`/`createdAt`, and `updatedAt == request.time`.
   - Master Gate: For any custom Masjid (`configId != 'default'`), writes require `isVerifiedUser()` AND parent `/masjid_configs/$(configId)` existing with `ownerId == request.auth.uid || isAdmin()`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Ghost/Shadow Field Injection**: Adding `isAdmin: true` to `/masjid_configs/{id}`, `/users/{uid}`, or `/masjid_presentations/{id}` -> `PERMISSION_DENIED`.
2. **Owner Spoofing on Create**: Creating `/masjid_configs/{id}` or `/masjid_presentations/{id}` with `ownerId: "victim-uid"` when `request.auth.uid == "attacker-uid"` -> `PERMISSION_DENIED`.
3. **Unverified Email Spoofing**: Writing with `email: "egsk2026@gmail.com"` and `email_verified: false` -> `PERMISSION_DENIED`.
4. **Owner Mutation on Update**: Updating `ownerId` on an existing `/masjid_configs/{id}` or `/masjid_presentations/{id}` or `uid` on `/users/{uid}` -> `PERMISSION_DENIED`.
5. **CreatedAt Mutation on Update**: Changing `createdAt` during an update -> `PERMISSION_DENIED`.
6. **Forged Client Timestamp**: Supplying a past/future `updatedAt` timestamp instead of `request.time` -> `PERMISSION_DENIED`.
7. **Oversized String / Array Resource Poisoning**: Sending a 5,000-character `annText` (> 500 maxLength), > 20 `savedMasjidIds`, > 25 `slideIds`, or > 320,000-character `imageDataUrl` -> `PERMISSION_DENIED`.
8. **Invalid PIN or XSS Slide Image Pattern**: Setting `mobilePin: "abcd"` or `imageDataUrl: "data:image/svg+xml;base64,..."` -> `PERMISSION_DENIED`.
9. **Path ID Poisoning**: Creating `/masjid_configs/invalid$id!with*spaces`, `/users/bad$uid`, or `/masjid_presentations/default/slides/bad$slide` -> `PERMISSION_DENIED`.
10. **Value Type Poisoning on Update**: Updating `annOn` with `"true"`, `savedMasjidIds` with `[12345]`, or `intervalSeconds` with `999` -> `PERMISSION_DENIED`.
11. **Cross-User PII & Workspace Hijacking**: User B reading/writing `/users/{userA}` or updating/deleting User A's `/masjid_configs/{userAMasjid}` or `/masjid_presentations/{userAMasjid}` -> `PERMISSION_DENIED`.
12. **Unauthorized Collection Listing**: Unauthenticated `list` on `/masjid_configs`, listing another user's `/masjid_configs`, or ANY `list` on `/users`, `/admins`, `/masjid_presentations`, or `/masjid_presentations/{id}/slides` -> `PERMISSION_DENIED`.
13. **Delegated Co-Admin & Access Key Hardening (`/masjid_configs/{configId}/co_admins/{emailKey}` & `/masjid_configs/{configId}/access_keys/{keyHash}`)**:
    - Only the verified Masjid Owner or Super Admin (`isMasjidOwnerOrAdmin(configId)`) may create or revoke Co-Admin emails or Access Keys; Co-Admins CANNOT delete the Masjid or escalate/manage other admins.
    - Co-Admin email PII is strictly isolated: `get` allowed ONLY for Owner/Admin or the exact verified user matching `emailToKey(request.auth.token.email) == emailKey`; `list` restricted strictly to `resource.data.ownerId == request.auth.uid || request.auth.token.email == 'egsk2026@gmail.com'` with zero `get()`/`exists()` inside `list`.
    - Access Keys store ONLY their irreversible 64-char SHA-256 hex digest (`keyHash`), never the plaintext secret key; `list` is strictly Owner/Super-Admin only.

