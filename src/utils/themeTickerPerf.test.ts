import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { toOpaqueTickerBg } from './marqueeScrollLogic';
import { BOTANICAL_VELVET_PALETTE } from './theme5BotanicalTheme';
import { APPLE_MISTY_TOKENS, M3_MISTY_TOKENS, MISTY_CANOPY_PALETTE } from './theme5MistyCanopy';

const root = process.cwd();
const read = (rel: string) => fs.readFileSync(path.join(root, rel), 'utf8');

test('toOpaqueTickerBg flattens translucent rgba ticker fills to opaque rgb', () => {
  assert.equal(toOpaqueTickerBg('rgba(6, 11, 8, 0.80)'), 'rgb(6, 11, 8)');
  assert.equal(toOpaqueTickerBg('rgba(4,15,12,0.82)'), 'rgb(4, 15, 12)');
  assert.equal(toOpaqueTickerBg('rgb(10, 20, 30)'), 'rgb(10, 20, 30)');
  assert.equal(toOpaqueTickerBg('#051612'), '#051612');
  assert.equal(toOpaqueTickerBg(''), '');
  assert.equal(toOpaqueTickerBg(BOTANICAL_VELVET_PALETTE.tickerBg), 'rgb(6, 11, 8)');
  assert.equal(toOpaqueTickerBg(MISTY_CANOPY_PALETTE.tickerBg), 'rgb(4, 15, 12)');
});

test('CSS disables backdrop-filter globally inside Android TV WebView and promotes marquee viewport', () => {
  const css = read('src/index.css');
  assert.ok(css.includes('[data-tv-webview="true"] [style*="backdrop-filter"]'));
  assert.ok(css.includes('[data-tv-webview="true"] .apple-liquid-glass-dock'));
  assert.ok(css.includes('[data-tv-webview="true"] .apple-liquid-glass-modal'));
  assert.ok(css.includes('backdrop-filter: none !important;'));
  assert.ok(!css.includes('[data-tv-perf-tier="tv-eco-smooth"]'));
  const vpMatch = css.match(/\.tv-marquee-viewport\s*\{[\s\S]*?\}/);
  assert.ok(vpMatch, '.tv-marquee-viewport rule must exist');
  assert.ok(vpMatch[0].includes('isolation: isolate'));
  assert.ok(!vpMatch[0].includes('transform:'));
});

test('Botanical Velvet & Misty Canopy backgrounds avoid box-shadow motes, mix-blend-mode, and img filter passes', () => {
  const botanicalBg = read('src/components/Theme5BotanicalVideoBackground.tsx');
  assert.ok(!botanicalBg.includes('boxShadow:'));
  assert.ok(botanicalBg.includes("transform: 'translateZ(0)'"));
  assert.ok(botanicalBg.includes('radial-gradient(circle,'));

  const mistyBg = read('src/components/Theme5MistyCanopyBackground.tsx');
  assert.ok(!mistyBg.includes("mixBlendMode: 'screen'"));
  assert.ok(!mistyBg.includes('boxShadow:'));
  assert.ok(!mistyBg.includes('brightness('));
  assert.ok(mistyBg.includes('radial-gradient(circle,'));
  assert.ok(mistyBg.includes("transform: 'translateZ(0)'"));
});

test('Theme-5 blur tokens stay within lightweight GPU fill-rate bounds', () => {
  const parseBlurPx = (val: string) => {
    const m = val.match(/blur\((\d+(?:\.\d+)?)px\)/i);
    return m ? Number(m[1]) : 0;
  };
  assert.ok(parseBlurPx(BOTANICAL_VELVET_PALETTE.backdropFilter) <= 12);
  assert.ok(parseBlurPx(BOTANICAL_VELVET_PALETTE.backdropFilterWing) <= 12);
  assert.ok(parseBlurPx(MISTY_CANOPY_PALETTE.backdropFilter) <= 12);
  assert.ok(parseBlurPx(MISTY_CANOPY_PALETTE.dockBackdropFilter) <= 12);
  assert.ok(parseBlurPx(M3_MISTY_TOKENS.scrimBlur) <= 12);
  assert.ok(parseBlurPx(APPLE_MISTY_TOKENS.blur) <= 12);
  assert.ok(parseBlurPx(APPLE_MISTY_TOKENS.blurLight) <= 12);
});

test('TvSimulator wires data-tv-webview, opaque TV ticker background, and GPU layer promotion', () => {
  const tvSrc = read('src/components/TvSimulator.tsx');
  assert.ok(tvSrc.includes("data-tv-webview={isAndroidTvWebView ? 'true' : undefined}"));
  assert.ok(tvSrc.includes('const effectiveBgColor = isTvWebView ? toOpaqueTickerBg(bgColor) : bgColor;'));
  assert.ok(tvSrc.includes("transform: 'translate3d(0, 0, 0)'"));
  assert.ok(tvSrc.includes("willChange: 'transform'"));
});
