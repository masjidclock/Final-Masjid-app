import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  detectPresentationFileKind,
  importPresentationFiles,
} from './pptxParser';
import {
  shouldAdoptRemoteServerPresentation,
} from './presentationStorage';
import type { PresentationConfig } from '../types/presentation';

function makeConfig(
  updatedAt: number,
  slides: Array<{ id: string; imageDataUrl: string }>
): PresentationConfig {
  return {
    intervalSeconds: 10,
    transition: 'fade',
    fitMode: 'contain',
    paused: false,
    loop: true,
    activeDeckId: null,
    updatedAt,
    decks: slides.length
      ? [
          {
            id: 'deck-1',
            name: 'Deck 1',
            sourceType: 'image',
            slideCount: slides.length,
            uploadedAt: updatedAt,
          },
        ]
      : [],
    slides: slides.map((s, idx) => ({
      id: s.id,
      deckId: 'deck-1',
      deckName: 'Deck 1',
      title: `Slide ${idx + 1}`,
      sourceType: 'image',
      slideIndex: idx,
      imageDataUrl: s.imageDataUrl,
      enabled: true,
      createdAt: updatedAt,
    })),
  };
}

test('detectPresentationFileKind identifies PDF files by extension, MIME, and %PDF magic bytes', async () => {
  const pdfByExt = new File([new Uint8Array([0x00, 0x01, 0x02, 0x03])], 'announcement.pdf', {
    type: '',
  });
  assert.equal(await detectPresentationFileKind(pdfByExt), 'pdf');

  const pdfByMagic = new File(
    [new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37])],
    'document',
    { type: 'application/octet-stream' }
  );
  assert.equal(await detectPresentationFileKind(pdfByMagic), 'pdf');
});

test('importPresentationFiles reports clear actionable errors for PDF and 0-byte cloud files instead of failing silently', async () => {
  const emptyFile = new File([], 'drive-placeholder.jpg', { type: 'image/jpeg' });
  const emptyRes = await importPresentationFiles([emptyFile]);
  assert.equal(emptyRes.slides.length, 0);
  assert.equal(emptyRes.errors.length, 1);
  assert.match(emptyRes.errors[0], /empty \(0 bytes\)/i);

  const pdfFile = new File([new TextEncoder().encode('%PDF-1.7 test')], 'ramadan-notice.pdf', {
    type: 'application/pdf',
  });
  const pdfRes = await importPresentationFiles([pdfFile]);
  assert.equal(pdfRes.slides.length, 0);
  assert.equal(pdfRes.errors.length, 1);
  assert.match(pdfRes.errors[0], /PDF files cannot be imported directly/i);
});

test('shouldAdoptRemoteServerPresentation preserves Firestore inline data URLs against ephemeral /api/presentations/assets downgrades', () => {
  const fsInline = makeConfig(10000, [
    { id: 's1', imageDataUrl: 'data:image/webp;base64,UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAfQ//73v/+BiOh/AAA=' },
  ]);
  const serverAssetSameTime = makeConfig(10500, [
    { id: 's1', imageDataUrl: '/api/presentations/assets/s1_10500.webp' },
  ]);
  assert.equal(
    shouldAdoptRemoteServerPresentation(fsInline, serverAssetSameTime, true),
    false,
    'Must not downgrade Firestore inline data URLs to ephemeral /api/presentations/assets paths'
  );

  const emptyLocal = makeConfig(0, []);
  assert.equal(
    shouldAdoptRemoteServerPresentation(emptyLocal, serverAssetSameTime, false),
    true,
    'Should adopt server slides when local/Firestore has 0 slides'
  );

  const muchNewerServer = makeConfig(20000, [
    { id: 's1', imageDataUrl: '/api/presentations/assets/s1_20000.webp' },
    { id: 's2', imageDataUrl: '/api/presentations/assets/s2_20000.webp' },
  ]);
  assert.equal(
    shouldAdoptRemoteServerPresentation(fsInline, muchNewerServer, true),
    true,
    'Should adopt clearly newer server deck with additional slides'
  );
});

test('Upload UI and Firestore presentation persistence hardening invariants hold across Studio, Mobile, CSV, and Firebase', () => {
  const firebaseSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/firebase.ts'), 'utf8');
  assert.ok(
    firebaseSrc.includes("normId === DEFAULT_MASJID_ID ? 'masjid_pin_admin'"),
    'savePresentationToFirestore must stamp masjid_pin_admin on default workspace so signed-in users never hit PERMISSION_DENIED'
  );

  const storageSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/utils/presentationStorage.ts'),
    'utf8'
  );
  assert.ok(
    storageSrc.includes('hydratePresentationSlidesForSync'),
    'presentationStorage must hydrate /api/presentations/assets URLs back into inline data URLs before Firestore sync'
  );
  assert.ok(
    storageSrc.includes('inFlightSavesByMasjid'),
    'presentationStorage must guard in-flight uploads against stale Firestore snapshot overwrites'
  );

  const studioSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/PresentationStudio.tsx'),
    'utf8'
  );
  assert.ok(
    studioSrc.includes('className="sr-only"'),
    'PresentationStudio file inputs must use sr-only (not display:none) for reliable cross-browser/WebView triggering'
  );
  assert.ok(
    studioSrc.includes('htmlFor="studio-presentation-file-input"'),
    'PresentationStudio upload button must use native label htmlFor trigger'
  );
  assert.ok(
    studioSrc.includes('Failed to upload selected file(s).'),
    'PresentationStudio handleFilesSelected must catch and surface upload errors instead of swallowing them'
  );

  const mobileSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/MobilePresentationPanel.tsx'),
    'utf8'
  );
  assert.ok(
    mobileSrc.includes('htmlFor="mobile-presentation-ppt-input"') &&
      mobileSrc.includes('htmlFor="mobile-presentation-gallery-input"'),
    'MobilePresentationPanel upload controls must use native label htmlFor triggers'
  );
  assert.equal(
    mobileSrc.includes('className="hidden"'),
    false,
    'MobilePresentationPanel must not hide file inputs with display:none'
  );

  const csvSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/RamadanCsvImportSection.tsx'),
    'utf8'
  );
  assert.ok(
    csvSrc.includes('htmlFor="ramadan-csv-upload-input"') && csvSrc.includes('className="sr-only"'),
    'RamadanCsvImportSection must use native label + sr-only file input'
  );
});
