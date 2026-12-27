# MasjidTV Full-Quality Android TV Animation Standards

All animations across MasjidTV (TCL T6D, TCL T6C, other Android TVs, and Desktop) render at **full original visual quality** while preserving lossless engineering smoothness (zero VSync beat-stutter, zero idle CPU drain, GPU-composited transforms).

## Standard Primitives (Use for Every Future Animation)

1. **`useTvAnimationProfile()`** (`src/hooks/useTvAnimationProfile.ts`):
   - Returns `{ tier, profile, isEcoSmooth, isAndroidTv }`.
   - Keeps **all Android TVs (including TCL T6D & TCL T6C)** on full-quality `tv-standard` (`ecoSmooth: false`, full particle density, full additive `'lighter'` glow, full foreground depth layers, full glassmorphism backdrop blur).
2. **`createTvAnimationLoop(...)`** (`src/utils/tvAnimationEngine.ts`):
   - Always use this for `<canvas>` / `requestAnimationFrame` loops.
   - Automatically applies **VSync-safe frame pacing** (`computeVsyncSafeGateMs`: `26ms` for clean 30fps on 60Hz TVs instead of `32ms`/`33ms` beat-stutter), clamps `dtSec <= 0.06s`, and pauses cleanly on `document.hidden`.
3. **Lossless GPU Efficiency Rules**:
   - Animate SVG hands and moving overlays via GPU-composited CSS `transform: rotate(...)` / `translate3d(...)` and memoize static clock faces (`React.memo`).
   - Prefer crisp dual-stroke & `<radialGradient>` glow halos over slow SVG `<feGaussianBlur>` / `<feDropShadow>` filters and avoid megapixel `blur(72px)` CSS filter layers.
   - Always clean up offscreen sprite canvases (`width = 0; height = 0`) on unmount.
