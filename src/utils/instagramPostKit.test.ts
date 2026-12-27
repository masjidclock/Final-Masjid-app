import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  INSTAGRAM_CAROUSEL_SLIDES,
  INSTAGRAM_STORY_ASSET,
  INSTAGRAM_CAPTION_PRESETS,
  INSTAGRAM_KIT_ZIP_FILENAME,
  INSTAGRAM_CAPTIONS_FILENAME,
  INSTAGRAM_REEL_VIDEO_META,
  INSTAGRAM_REEL_CHAPTERS,
  findActiveReelChapter,
  buildFullInstagramCaption,
  getInstagramAssetUrl,
  getInstagramAssetDownloadUrl,
} from './instagramPostKit.ts';

const PUBLIC_IG_DIR = path.resolve(process.cwd(), 'public', 'instagram');
const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function readPngDimensions(filePath: string): { width: number; height: number } {
  const buf = fs.readFileSync(filePath);
  assert.ok(buf.length > 24, `PNG ${filePath} is unexpectedly small`);
  assert.ok(buf.subarray(0, 8).equals(PNG_MAGIC), `PNG ${filePath} has invalid magic signature`);
  const ihdrType = buf.subarray(12, 16).toString('ascii');
  assert.equal(ihdrType, 'IHDR', `PNG ${filePath} missing IHDR chunk`);
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

test('Instagram Carousel has exactly 6 ordered 1080x1350 PNG slides on disk', () => {
  assert.equal(INSTAGRAM_CAROUSEL_SLIDES.length, 6);
  INSTAGRAM_CAROUSEL_SLIDES.forEach((slide, idx) => {
    assert.equal(slide.slideNumber, idx + 1);
    assert.equal(slide.width, 1080);
    assert.equal(slide.height, 1350);
    const fullPath = path.join(PUBLIC_IG_DIR, slide.filename);
    assert.ok(fs.existsSync(fullPath), `Missing carousel slide PNG: ${slide.filename}`);
    const dims = readPngDimensions(fullPath);
    assert.equal(dims.width, 1080, `${slide.filename} width must be 1080`);
    assert.equal(dims.height, 1350, `${slide.filename} height must be 1350`);
  });
});

test('Instagram Story asset is a valid 1080x1920 vertical PNG on disk', () => {
  const fullPath = path.join(PUBLIC_IG_DIR, INSTAGRAM_STORY_ASSET.filename);
  assert.ok(fs.existsSync(fullPath), `Missing story PNG: ${INSTAGRAM_STORY_ASSET.filename}`);
  const dims = readPngDimensions(fullPath);
  assert.equal(dims.width, 1080);
  assert.equal(dims.height, 1920);
});

test('Instagram 9:16 Hindi Reel Explainer MP4 and synchronized SRT/VTT subtitles exist and are valid', () => {
  const mp4Path = path.join(PUBLIC_IG_DIR, INSTAGRAM_REEL_VIDEO_META.filename);
  assert.ok(fs.existsSync(mp4Path), 'Missing MasjidTV-Instagram-Reel.mp4');
  const mp4Buf = fs.readFileSync(mp4Path);
  assert.ok(mp4Buf.length > 2_000_000, 'Reel MP4 should be a complete encoded HD video');
  assert.equal(mp4Buf.subarray(4, 8).toString('ascii'), 'ftyp', 'Reel MP4 must have valid ISO BMFF ftyp box');

  const srtPath = path.join(PUBLIC_IG_DIR, INSTAGRAM_REEL_VIDEO_META.srtFilename);
  const vttPath = path.join(PUBLIC_IG_DIR, INSTAGRAM_REEL_VIDEO_META.vttFilename);
  assert.ok(fs.existsSync(srtPath), 'Missing MasjidTV-Instagram-Reel.srt');
  assert.ok(fs.existsSync(vttPath), 'Missing MasjidTV-Instagram-Reel.vtt');
  const srt = fs.readFileSync(srtPath, 'utf8');
  const vtt = fs.readFileSync(vttPath, 'utf8');
  assert.ok(srt.includes('MasjidTV'), 'Reel SRT must contain MasjidTV narration');
  assert.ok(vtt.startsWith('WEBVTT'), 'Reel VTT must start with WEBVTT header');

  assert.equal(INSTAGRAM_REEL_CHAPTERS.length, 7);
  assert.equal(findActiveReelChapter(INSTAGRAM_REEL_CHAPTERS, 0).number, 1);
  assert.equal(findActiveReelChapter(INSTAGRAM_REEL_CHAPTERS, 28).number, 3);
  assert.equal(findActiveReelChapter(INSTAGRAM_REEL_CHAPTERS, 70).number, 7);
});

test('All-in-one ZIP kit and UTF-8 Captions text file exist and are valid', () => {
  const zipPath = path.join(PUBLIC_IG_DIR, INSTAGRAM_KIT_ZIP_FILENAME);
  assert.ok(fs.existsSync(zipPath), 'Missing MasjidTV-Instagram-Kit.zip');
  const zipBuf = fs.readFileSync(zipPath);
  assert.ok(zipBuf.length > 500_000, 'ZIP archive should include all rendered slides');
  assert.equal(zipBuf.readUInt32LE(0), 0x04034b50, 'ZIP must start with PK local file header');

  const captionsPath = path.join(PUBLIC_IG_DIR, INSTAGRAM_CAPTIONS_FILENAME);
  assert.ok(fs.existsSync(captionsPath), 'Missing MasjidTV-Instagram-Captions.txt');
  const txt = fs.readFileSync(captionsPath, 'utf8');
  assert.ok(txt.includes('MasjidTV'));
  assert.ok(txt.includes('100% FREE'));
});

test('Instagram caption presets cover Hindi, Hinglish, and English with core MasjidTV message', () => {
  assert.equal(INSTAGRAM_CAPTION_PRESETS.length, 3);
  const ids = INSTAGRAM_CAPTION_PRESETS.map((p) => p.id);
  assert.deepEqual(ids, ['hindi', 'hinglish', 'english']);

  for (const preset of INSTAGRAM_CAPTION_PRESETS) {
    const full = buildFullInstagramCaption(preset);
    assert.ok(full.includes('MasjidTV'), `${preset.id} caption must mention MasjidTV`);
    assert.ok(/100%\s*FREE/i.test(full), `${preset.id} caption must highlight 100% FREE`);
    assert.ok(full.includes('#MasjidTV'), `${preset.id} caption must include #MasjidTV hashtag`);
  }
});

test('Instagram asset URL helpers return clean encoded API routes', () => {
  assert.equal(getInstagramAssetUrl('slide-1-cover.png'), '/api/instagram-kit/slide-1-cover.png');
  assert.equal(
    getInstagramAssetDownloadUrl('MasjidTV-Instagram-Kit.zip'),
    '/api/instagram-kit/MasjidTV-Instagram-Kit.zip?download=1'
  );
  assert.equal(
    getInstagramAssetDownloadUrl(INSTAGRAM_REEL_VIDEO_META.filename),
    '/api/instagram-kit/MasjidTV-Instagram-Reel.mp4?download=1'
  );
});
