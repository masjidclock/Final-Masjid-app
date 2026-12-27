import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_APP_PROMO_SLIDE_COUNT,
  getEffectivePresentationSlideCount,
  getNextPresentationSlideIndex,
  loadDefaultAppSlideTheme,
  resolvePresentationSlideSlot,
  sanitizePresentationMeta,
} from './presentation';

test('default animated 5-slide Jama Masjid App deck plays without uploading anything and turns off cleanly', () => {
  assert.equal(DEFAULT_APP_PROMO_SLIDE_COUNT, 5);
  assert.equal(loadDefaultAppSlideTheme(), 'cream');

  // Zero uploaded slides + default ON (no upload needed) -> 5 default slides
  assert.equal(getEffectivePresentationSlideCount(0, true), 5);
  assert.deepEqual(resolvePresentationSlideSlot(0, 0, true), {
    kind: 'default',
    defaultIndex: 0,
    totalSlides: 5,
    safeIndex: 0,
  });

  // Explicitly turned OFF with zero uploaded slides -> genuinely 0 (empty/off state)
  assert.equal(getEffectivePresentationSlideCount(0, false), 0);
  assert.deepEqual(resolvePresentationSlideSlot(0, 0, false), {
    kind: 'empty',
    totalSlides: 0,
    safeIndex: 0,
  });

  // 1 uploaded slide + default enabled -> 6 total: 0..4 default, 5 uploaded
  assert.equal(getEffectivePresentationSlideCount(1, true), 6);
  const slot0 = resolvePresentationSlideSlot(0, 1, true);
  assert.deepEqual(slot0, { kind: 'default', defaultIndex: 0, totalSlides: 6, safeIndex: 0 });
  const slot4 = resolvePresentationSlideSlot(4, 1, true);
  assert.deepEqual(slot4, { kind: 'default', defaultIndex: 4, totalSlides: 6, safeIndex: 4 });
  const slot5 = resolvePresentationSlideSlot(5, 1, true);
  assert.deepEqual(slot5, { kind: 'uploaded', uploadedIndex: 0, totalSlides: 6, safeIndex: 5 });

  // Wrapping across all 6 slides works cleanly
  assert.equal(getNextPresentationSlideIndex(5, 6, 1, true), 0);
  assert.equal(getNextPresentationSlideIndex(0, 6, -1, true), 5);

  // Default disabled with uploaded slides -> only uploaded slides
  assert.equal(getEffectivePresentationSlideCount(2, false), 2);
  assert.deepEqual(resolvePresentationSlideSlot(1, 2, false), {
    kind: 'uploaded',
    uploadedIndex: 1,
    totalSlides: 2,
    safeIndex: 1,
  });

  // sanitizePresentationMeta defaults to ON + Classic Cream and preserves OFF + Royal Emerald
  const metaDefault = sanitizePresentationMeta({});
  assert.equal(metaDefault.defaultSlideEnabled, true);
  assert.equal(metaDefault.defaultSlideTheme, 'cream');

  const metaOff = sanitizePresentationMeta({
    defaultSlideEnabled: false,
    defaultSlideTheme: 'emerald',
  });
  assert.equal(metaOff.defaultSlideEnabled, false);
  assert.equal(metaOff.defaultSlideTheme, 'emerald');
});

test('Default animated Jama Masjid App slide is wired into PresentationView, PresentationStudio, MobilePresentationPanel, TvSimulator, and App.tsx', () => {
  const presView = fs.readFileSync(path.resolve(process.cwd(), 'src/components/PresentationView.tsx'), 'utf8');
  const studio = fs.readFileSync(path.resolve(process.cwd(), 'src/components/PresentationStudio.tsx'), 'utf8');
  const mobile = fs.readFileSync(path.resolve(process.cwd(), 'src/components/MobilePresentationPanel.tsx'), 'utf8');
  const tv = fs.readFileSync(path.resolve(process.cwd(), 'src/components/TvSimulator.tsx'), 'utf8');
  const app = fs.readFileSync(path.resolve(process.cwd(), 'src/App.tsx'), 'utf8');
  const stage = fs.readFileSync(path.resolve(process.cwd(), 'src/components/AppPromoSlideStage.tsx'), 'utf8');
  const deck = fs.readFileSync(path.resolve(process.cwd(), 'src/components/MobileAppSlideDeck.tsx'), 'utf8');

  assert.ok(presView.includes('AppPromoSlideStage'), 'PresentationView must render AppPromoSlideStage as default slide');
  assert.ok(presView.includes('presentation-default-slides-off'), 'PresentationView must handle explicitly disabled empty state');
  assert.ok(presView.includes("defaultAppSlideTheme = 'cream'"), 'PresentationView must default slide background to Classic Cream');
  assert.ok(stage.includes("theme = 'cream'"), 'AppPromoSlideStage must default slide background to Classic Cream');
  assert.ok(deck.includes("initialTheme = 'cream'"), 'MobileAppSlideDeck must default slide background to Classic Cream');
  assert.ok(app.includes("slideHandoff.theme ?? 'cream'"), 'App.tsx must default Slides tab to Classic Cream');
  assert.ok(studio.includes('studio-default-slide-card'), 'PresentationStudio must always display the default animated slide card');
  assert.ok(studio.includes('studio-toggle-default-slide-btn'), 'PresentationStudio must allow toggling the default slide');
  assert.ok(studio.includes('studio-default-theme-cream-btn'), 'PresentationStudio must expose Classic Cream theme button');
  assert.ok(mobile.includes('mobile-toggle-default-slides-btn'), 'MobilePresentationPanel must allow turning default slides ON/OFF');
  assert.ok(mobile.includes('mobile-default-theme-cream-btn'), 'MobilePresentationPanel must expose Classic Cream theme button');
  assert.ok(tv.includes('getEffectivePresentationSlideCount'), 'TvSimulator must advance across the default 5 slides + uploaded slides');
  assert.ok(tv.includes('onToggleDefaultSlides'), 'TvSimulator must let users turn default slides back on from empty TV view');
  assert.ok(app.includes('nav-slides-tab'), 'App header must include a visible Slides navigation tab');

  const poster = fs.readFileSync(path.resolve(process.cwd(), 'src/components/MobileAppPosterA4.tsx'), 'utf8');
  assert.ok(poster.includes("POSTER_QR_IMAGE_SRC = './assets/jama-masjid-app-qr.png'"), 'QR code must use relative ./assets/ path outside aistudio/');
  assert.ok(poster.includes("POSTER_LOGO_IMAGE_SRC = './assets/logo-hd.png'"), 'Logo must use relative ./assets/ path');
  assert.ok(poster.includes("POSTER_PHONE_PREVIEW_SRC = './assets/mobile-home-preview.png'"), 'Phone preview must use relative ./assets/ path');
  assert.ok(fs.existsSync(path.resolve(process.cwd(), 'public/assets/jama-masjid-app-qr.png')), 'public/assets/jama-masjid-app-qr.png must exist');
  assert.ok(fs.existsSync(path.resolve(process.cwd(), 'public/assets/mobile-home-preview.png')), 'public/assets/mobile-home-preview.png must exist');
});
