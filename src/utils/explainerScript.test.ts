import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  EXPLAINER_VIDEO_META,
  INITIAL_EXPLAINER_SCENES,
  buildSubtitleCuesForSegment,
  findActiveSceneAtTime,
  formatClockMMSS,
  formatSrtTime,
  formatVttTime,
  generateAssContent,
  generateSrtContent,
  generateVttContent,
  splitHindiCaptionChunks,
} from './explainerScript';

test('explainer script contains all 9 scenes in chronological order spanning 3 to 4 minutes', () => {
  assert.equal(INITIAL_EXPLAINER_SCENES.length, 9);
  for (let i = 0; i < INITIAL_EXPLAINER_SCENES.length; i++) {
    const scene = INITIAL_EXPLAINER_SCENES[i];
    assert.equal(scene.number, String(i + 1).padStart(2, '0'));
    assert.ok(scene.endSec > scene.startSec, `Scene ${scene.id} must have positive duration`);
    if (i > 0) {
      assert.equal(scene.startSec, INITIAL_EXPLAINER_SCENES[i - 1].endSec);
    }
  }
  const totalSec = INITIAL_EXPLAINER_SCENES[INITIAL_EXPLAINER_SCENES.length - 1].endSec;
  assert.ok(totalSec >= 180 && totalSec <= 250, `Expected 3-4 min duration, got ${totalSec}s`);
});

test('required Hindi narration phrases and 100% Free for the Ummah messaging are present', () => {
  const fullText = INITIAL_EXPLAINER_SCENES.map(
    (s) => `${s.displayHeadline} ${s.displaySubline ?? ''} ${s.narrationParts.join(' ')}`
  ).join(' ');

  assert.ok(fullText.includes('MasjidTV – Technology for the Ummah'));
  assert.ok(fullText.includes('100% FREE FOR THE UMMAH'));
  assert.ok(fullText.includes('आज के डिजिटल दौर में हमारी मस्जिदों को भी आधुनिक तकनीक से जोड़ना ज़रूरी है'));
  assert.ok(fullText.includes('रमज़ान के पाक महीने में सहरी और इफ़्तार का समय'));
  assert.ok(fullText.includes('Admin Dashboard की मदद से अधिकृत लोग'));
  assert.ok(fullText.includes('हर मस्जिद तक डिजिटल सुविधा, बिल्कुल मुफ़्त'));
  assert.ok(fullText.includes('आज ही जुड़ें और इस पहल को आगे बढ़ाएं'));
});

test('subtitle formatting and chunking generate valid SRT, VTT, and ASS outputs', () => {
  assert.equal(formatSrtTime(65.432), '00:01:05,432');
  assert.equal(formatVttTime(65.432), '00:01:05.432');
  assert.equal(formatClockMMSS(204.29), '3:24');

  const chunks = splitHindiCaptionChunks(
    'MasjidTV के ज़रिए मस्जिद की टीवी स्क्रीन पर नमाज़ के सभी समय, अगली नमाज़ का काउंटडाउन और ज़रूरी इस्लामिक जानकारियाँ खूबसूरत अंदाज़ में दिखाई देती हैं।',
    62
  );
  assert.ok(chunks.length >= 2);
  chunks.forEach((c) => assert.ok(c.length <= 72));

  const cues = buildSubtitleCuesForSegment('scene-1-intro', chunks.join(' '), 1.5, 11.5, 1);
  assert.equal(cues[0].startSec, 1.5);
  assert.ok(Math.abs(cues[cues.length - 1].endSec - 11.5) < 0.01);

  const srt = generateSrtContent(cues);
  const vtt = generateVttContent(cues);
  const ass = generateAssContent(cues);
  assert.ok(srt.includes('00:00:01,500 -->'));
  assert.ok(vtt.startsWith('WEBVTT'));
  assert.ok(ass.includes('Noto Sans Devanagari'));
});

test('findActiveSceneAtTime resolves boundary timestamps cleanly', () => {
  assert.equal(findActiveSceneAtTime(INITIAL_EXPLAINER_SCENES, 0).id, 'scene-1-intro');
  assert.equal(findActiveSceneAtTime(INITIAL_EXPLAINER_SCENES, 85).id, 'scene-4-ramadan');
  assert.equal(findActiveSceneAtTime(INITIAL_EXPLAINER_SCENES, 185).id, 'scene-8-free-ummah');
  assert.equal(findActiveSceneAtTime(INITIAL_EXPLAINER_SCENES, 999).id, 'scene-9-closing');
});

test('rendered Hindi explainer MP4, SRT, and VTT assets exist and are non-empty', () => {
  const mp4Path = path.resolve('public', EXPLAINER_VIDEO_META.videoUrl.replace(/^\//, ''));
  const srtPath = path.resolve('public', EXPLAINER_VIDEO_META.srtUrl.replace(/^\//, ''));
  const vttPath = path.resolve('public', EXPLAINER_VIDEO_META.vttUrl.replace(/^\//, ''));

  assert.ok(fs.existsSync(mp4Path), 'MP4 video file must exist in public/video');
  assert.ok(fs.statSync(mp4Path).size > 2_000_000, 'Rendered HD MP4 must be > 2 MB');
  assert.ok(fs.existsSync(srtPath), 'SRT subtitle file must exist');
  assert.ok(fs.readFileSync(srtPath, 'utf8').includes('MasjidTV'));
  assert.ok(fs.existsSync(vttPath), 'VTT subtitle file must exist');
  assert.ok(fs.readFileSync(vttPath, 'utf8').startsWith('WEBVTT'));
});
