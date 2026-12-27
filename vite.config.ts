import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { defineConfig } from 'vite';
import {
  syncAndroidStudioSourceZipBuffer,
  upgradeTvDexKeepAwake,
  verifyPatchedTvDexKeepAwake,
} from './src/utils/apkDexPatcher.ts';
import {
  MOBILE_APK_VERSION_CODE,
  patchMobileManifestForBackgroundAlerts,
  upgradeMobileDexAlerts,
  verifyPatchedMobileDexAlerts,
} from './src/utils/mobileApkPatcher.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function adler32(buf: Buffer): number {
  let a = 1;
  let b = 0;
  const MOD = 65521;
  for (let i = 0; i < buf.length; i++) {
    a = (a + buf[i]) % MOD;
    b = (b + a) % MOD;
  }
  return ((b << 16) | a) >>> 0;
}

function lenPrefix(buf: Buffer): Buffer {
  const b = Buffer.alloc(4);
  b.writeUInt32LE(buf.length, 0);
  return Buffer.concat([b, buf]);
}

function copyEssentialPublicAssets() {
  return {
    name: 'copy-essential-public-assets',
    async closeBundle() {
      const distDir = path.resolve(__dirname, 'dist');
      const publicDir = path.resolve(__dirname, 'public');
      if (!fs.existsSync(distDir) || !fs.existsSync(publicDir)) return;

      const assetsSrc = path.join(publicDir, 'assets');
      const assetsDest = path.join(distDir, 'assets');
      const copyDirRecursive = (src: string, dest: string) => {
        fs.mkdirSync(dest, { recursive: true });
        for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
          // Never copy chat-uploaded preview attachments into production dist/ (saves >110MB of build output)
          if (entry.isDirectory() && entry.name === 'aistudio') {
            continue;
          }
          const sPath = path.join(src, entry.name);
          const dPath = path.join(dest, entry.name);
          if (entry.isDirectory()) {
            copyDirRecursive(sPath, dPath);
          } else if (entry.isFile()) {
            fs.copyFileSync(sPath, dPath);
          }
        }
      };
      if (fs.existsSync(assetsSrc)) {
        copyDirRecursive(assetsSrc, assetsDest);
      }

      const fontsSrc = path.join(publicDir, 'fonts');
      const fontsDest = path.join(distDir, 'fonts');
      const assetsFontsDest = path.join(distDir, 'assets', 'fonts');
      if (fs.existsSync(fontsSrc)) {
        fs.mkdirSync(fontsDest, { recursive: true });
        fs.mkdirSync(assetsFontsDest, { recursive: true });
        for (const entry of fs.readdirSync(fontsSrc, { withFileTypes: true })) {
          if (entry.isFile()) {
            fs.copyFileSync(path.join(fontsSrc, entry.name), path.join(fontsDest, entry.name));
            fs.copyFileSync(path.join(fontsSrc, entry.name), path.join(assetsFontsDest, entry.name));
          }
        }
      }

      // Repackage all 4 APKs in public/ with the freshly built dist/ assets so APKs are always in sync
      try {
        const zlib = await import('zlib');
        const crypto = await import('crypto');
        const { execFileSync } = await import('child_process');
        if (!fs.existsSync('/tmp/apk_key.pem') || !fs.existsSync('/tmp/apk_cert.pem') || !fs.existsSync('/tmp/apk_cert.der')) {
          execFileSync('openssl', [
            'req', '-x509', '-newkey', 'rsa:2048',
            '-keyout', '/tmp/apk_key.pem',
            '-out', '/tmp/apk_cert.pem',
            '-days', '10000', '-nodes',
            '-subj', '/CN=MasjidTV/O=JamaMasjidLalpania/C=IN',
          ]);
          execFileSync('openssl', [
            'x509', '-in', '/tmp/apk_cert.pem',
            '-outform', 'DER', '-out', '/tmp/apk_cert.der',
          ]);
        }
        if (fs.existsSync('/tmp/apk_key.pem') && fs.existsSync('/tmp/apk_cert.der') && fs.existsSync('/tmp/apk_cert.pem')) {
          const keyPem = fs.readFileSync('/tmp/apk_key.pem', 'utf8');
          const certDer = fs.readFileSync('/tmp/apk_cert.der');
          const privateKey = crypto.createPrivateKey(keyPem);
          const x509 = new crypto.X509Certificate(certDer);
          const spkiDer = x509.publicKey.export({ type: 'spki', format: 'der' }) as Buffer;

          const rawDistHtml = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
          const distAssetFiles = fs.readdirSync(assetsDest);
          const htmlJsMatch = rawDistHtml.match(/assets\/(index-[^"']+\.js)/);
          const htmlCssMatch = rawDistHtml.match(/assets\/(index-[^"']+\.css)/);
          const jsFile =
            (htmlJsMatch && distAssetFiles.includes(htmlJsMatch[1]) ? htmlJsMatch[1] : undefined) ||
            distAssetFiles.find((f) => f.startsWith('index-') && f.endsWith('.js'));
          const cssFile =
            (htmlCssMatch && distAssetFiles.includes(htmlCssMatch[1]) ? htmlCssMatch[1] : undefined) ||
            distAssetFiles.find((f) => f.startsWith('index-') && f.endsWith('.css'));
          if (jsFile && cssFile) {
            const jsData = fs.readFileSync(path.join(assetsDest, jsFile));
            const cssData = fs.readFileSync(path.join(assetsDest, cssFile));
            const jsCrc = crc32(jsData);
            const cssCrc = crc32(cssData);
            const jsDeflated = zlib.deflateRawSync(jsData, { level: 9 });
            const cssDeflated = zlib.deflateRawSync(cssData, { level: 9 });
            // Verify bundle is 100% valid classic <script defer> syntax for Android file:// WebView (no import.meta or top-level export)
            const vm = await import('vm');
            new vm.Script(jsData.toString('utf8'), { filename: jsFile });
            const mobileSettingsData = fs.readFileSync(path.join(publicDir, 'mobile-settings.html'));
            const swData = fs.readFileSync(path.join(publicDir, 'sw.js'));
            const manifestData = fs.readFileSync(path.join(publicDir, 'manifest.json'));

            const makeApkHtml = (isMobile: boolean): Buffer => {
              const flagScript = isMobile
                ? '<script>window.__MASJID_FORCE_MOBILE__=true;</script>'
                : '<script>window.__MASJID_TV_APK__=true;</script>';
              const cleaned = rawDistHtml
                .replace(/\.\.\/assets\//g, './assets/')
                .replace(/(?<!\.)\/assets\//g, './assets/')
                .replace(/bg-slate-950/g, isMobile ? 'bg-[#FDFBF7]' : 'bg-[#012313]')
                .replace(/<script type="module" crossorigin src="(\.\/assets\/[^"]+)"><\/script>/g, '<script defer src="$1"></script>')
                .replace(/<link rel="stylesheet" crossorigin href="(\.\/assets\/[^"]+)">/g, '<link rel="stylesheet" href="$1">')
                .replace('<head>', () => '<head>\n    ' + flagScript);
              return Buffer.from(cleaned, 'utf8');
            };

            const apkNames = [
              'MasjidMobile-Alerts.apk',
              'MasjidTV-AndroidTV.apk',
              'MasjidDisplay.apk',
              'MasjidTV-Update-com.masjid.tv.apk',
            ];

            for (const apkName of apkNames) {
              const apkPath = path.join(publicDir, apkName);
              if (!fs.existsSync(apkPath)) continue;
              const isMobile = apkName.includes('Mobile');
              const apkBuf = fs.readFileSync(apkPath);
              const eocdOffset = apkBuf.length - 22;
              const cdOffset = apkBuf.readUInt32LE(eocdOffset + 16);
              const centralDir = apkBuf.subarray(cdOffset, eocdOffset);
              let pos = 0;
              const entries: { name: string; method: number; data: Buffer }[] = [];
              while (pos < centralDir.length) {
                const method = centralDir.readUInt16LE(pos + 10);
                const compSize = centralDir.readUInt32LE(pos + 20);
                const nameLen = centralDir.readUInt16LE(pos + 28);
                const cdExtraLen = centralDir.readUInt16LE(pos + 30);
                const commentLen = centralDir.readUInt16LE(pos + 32);
                const lfhOff = centralDir.readUInt32LE(pos + 42);
                const name = centralDir.subarray(pos + 46, pos + 46 + nameLen).toString('utf8');
                const lfhNameLen = apkBuf.readUInt16LE(lfhOff + 26);
                const lfhExtraLen = apkBuf.readUInt16LE(lfhOff + 28);
                const dataOffset = lfhOff + 30 + lfhNameLen + lfhExtraLen;
                const rawComp = apkBuf.subarray(dataOffset, dataOffset + compSize);
                const data = method === 8 ? zlib.inflateRawSync(rawComp) : Buffer.from(rawComp);
                if (
                  !name.startsWith('META-INF/') &&
                  !(name.startsWith('assets/www/assets/index-') && (name.endsWith('.js') || name.endsWith('.css'))) &&
                  !(name.startsWith('assets/public/assets/index-') && (name.endsWith('.js') || name.endsWith('.css'))) &&
                  !name.startsWith('assets/www/assets/aistudio/') &&
                  !name.startsWith('assets/public/assets/aistudio/') &&
                  !(name.startsWith('assets/www/assets/bg-') && name.endsWith('.jpg')) &&
                  !(name.startsWith('assets/public/assets/bg-') && name.endsWith('.jpg')) &&
                  name !== 'assets/www/assets/splash-intro.mp4' &&
                  name !== 'assets/public/assets/splash-intro.mp4' &&
                  name !== 'assets/www/assets/mobile-splash.mp4' &&
                  name !== 'assets/public/assets/mobile-splash.mp4' &&
                  name !== 'assets/www/assets/theme5-botanical-smooth.mp4' &&
                  name !== 'assets/public/assets/theme5-botanical-smooth.mp4' &&
                  name !== 'assets/www/assets/theme5-botanical-countdown.mp4' &&
                  name !== 'assets/public/assets/theme5-botanical-countdown.mp4' &&
                  name !== 'assets/www/assets/theme5-misty-canopy.jpg' &&
                  name !== 'assets/public/assets/theme5-misty-canopy.jpg' &&
                  name !== 'assets/www/assets/logo-hd.png' &&
                  name !== 'assets/public/assets/logo-hd.png' &&
                  name !== 'assets/www/assets/logo.png' &&
                  name !== 'assets/public/assets/logo.png' &&
                  name !== 'assets/www/assets/jama-masjid-app-qr.png' &&
                  name !== 'assets/public/assets/jama-masjid-app-qr.png' &&
                  name !== 'assets/www/assets/mobile-home-preview.png' &&
                  name !== 'assets/public/assets/mobile-home-preview.png'
                ) {
                  entries.push({ name, method, data });
                }
                pos += 46 + nameLen + cdExtraLen + commentLen;
              }

              for (const e of entries) {
                if (e.name === 'classes.dex') {
                  if (!isMobile) {
                    e.data = upgradeTvDexKeepAwake(e.data);
                    verifyPatchedTvDexKeepAwake(e.data);
                  } else {
                    e.data = upgradeMobileDexAlerts(e.data);
                    verifyPatchedMobileDexAlerts(e.data);
                  }
                } else if (
                  e.name === 'resources.arsc' &&
                  isMobile &&
                  e.data.includes(Buffer.from('\x0a\x0aMasjid App\x00', 'utf8'))
                ) {
                  const hdr = Buffer.from(e.data.subarray(0, 12));
                  const poolHdr = Buffer.from(e.data.subarray(12, 60));
                  const str0To3 = e.data.subarray(60, 60 + 147);
                  const nextLabel = 'Jama Masjid App';
                  const newStr4 = Buffer.concat([
                    Buffer.from([nextLabel.length, nextLabel.length]),
                    Buffer.from(nextLabel, 'utf8'),
                    Buffer.from([0]),
                  ]);
                  const unpaddedLen = str0To3.length + newStr4.length;
                  const padLen = (4 - (unpaddedLen % 4)) % 4;
                  const newPoolSize = 48 + unpaddedLen + padLen;
                  poolHdr.writeUInt32LE(newPoolSize, 4);
                  const restPkg = e.data.subarray(220);
                  const nextArsc = Buffer.concat([
                    hdr,
                    poolHdr,
                    str0To3,
                    newStr4,
                    Buffer.alloc(padLen),
                    restPkg,
                  ]);
                  nextArsc.writeUInt32LE(nextArsc.length, 4);
                  e.data = nextArsc;
                } else if (e.name === 'AndroidManifest.xml') {
                  const man = e.data;
                  const utf16 = man.toString('utf16le');
                  if (
                    !utf16.includes('android.permission.USE_EXACT_ALARM') ||
                    !utf16.includes('android.permission.SCHEDULE_EXACT_ALARM')
                  ) {
                    const scOff = 8;
                    const oldScSize = man.readUInt32LE(scOff + 4);
                    const oldStrCount = man.readUInt32LE(scOff + 8);
                    const stringsStart = man.readUInt32LE(scOff + 20);
                    const oldStringsDataStart = scOff + stringsStart;
                    const oldStringsDataEnd = scOff + oldScSize;
                    const existingStrings: string[] = [];
                    for (let i = 0; i < oldStrCount; i++) {
                      const relOff = man.readUInt32LE(scOff + 28 + i * 4);
                      const absOff = oldStringsDataStart + relOff;
                      const charLen = man.readUInt16LE(absOff);
                      existingStrings.push(
                        man.subarray(absOff + 2, absOff + 2 + charLen * 2).toString('utf16le')
                      );
                    }
                    const idxUseExact = existingStrings.length;
                    existingStrings.push('android.permission.USE_EXACT_ALARM');
                    const idxSchedExact = existingStrings.length;
                    existingStrings.push('android.permission.SCHEDULE_EXACT_ALARM');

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

                    const makePermChunk = (strIdx: number): Buffer => {
                      const startEl = Buffer.from(
                        '02011000380000000c000000ffffffffffffffff210000001400140001000000000000001600000007000000380000000800000338000000',
                        'hex'
                      );
                      startEl.writeUInt32LE(strIdx, 36 + 8);
                      startEl.writeUInt32LE(strIdx, 36 + 16);
                      const endEl = Buffer.from(
                        '03011000180000000c000000ffffffffffffffff21000000',
                        'hex'
                      );
                      return Buffer.concat([startEl, endEl]);
                    };

                    let walk = oldStringsDataEnd;
                    let insertAfter = walk;
                    while (walk < man.length) {
                      const cType = man.readUInt16LE(walk);
                      const cSize = man.readUInt32LE(walk + 4);
                      if (cType === 0x0103 && man.readUInt32LE(walk + 20) === 33) {
                        insertAfter = walk + cSize;
                      }
                      walk += cSize;
                    }

                    const patchedMan = Buffer.concat([
                      man.subarray(0, scOff),
                      newScHeader,
                      newOffsetsBuf,
                      newStringsData,
                      man.subarray(oldStringsDataEnd, insertAfter),
                      makePermChunk(idxUseExact),
                      makePermChunk(idxSchedExact),
                      man.subarray(insertAfter),
                    ]);
                    patchedMan.writeUInt32LE(patchedMan.length, 4);
                    e.data = patchedMan;
                  }
                  if (isMobile) {
                    e.data = patchMobileManifestForBackgroundAlerts(e.data);
                  } else {
                    const axml = Buffer.from(e.data);
                    const scOff = 8;
                    const scSize = axml.readUInt32LE(scOff + 4);
                    const strCount = axml.readUInt32LE(scOff + 8);
                    const strFlags = axml.readUInt32LE(scOff + 16);
                    const isUtf8Pool = (strFlags & 0x100) !== 0;
                    const strDataStart = scOff + axml.readUInt32LE(scOff + 20);
                    const poolStrings: string[] = [];
                    for (let i = 0; i < strCount; i++) {
                      const relOff = axml.readUInt32LE(scOff + 28 + i * 4);
                      const absOff = strDataStart + relOff;
                      if (isUtf8Pool) {
                        let p = absOff;
                        if (axml[p] & 0x80) p += 2; else p += 1;
                        let byteLen = axml[p++];
                        if (byteLen & 0x80) byteLen = ((byteLen & 0x7f) << 8) | axml[p++];
                        poolStrings.push(axml.subarray(p, p + byteLen).toString('utf8'));
                      } else {
                        const charLen = axml.readUInt16LE(absOff);
                        poolStrings.push(axml.subarray(absOff + 2, absOff + 2 + charLen * 2).toString('utf16le'));
                      }
                    }
                    let walk = scOff + scSize;
                    while (walk + 8 <= axml.length) {
                      const cType = axml.readUInt16LE(walk);
                      const cSize = axml.readUInt32LE(walk + 4);
                      if (cSize < 8) break;
                      if (cType === 0x0102) {
                        const elemNameIdx = axml.readUInt32LE(walk + 20);
                        if (poolStrings[elemNameIdx] === 'manifest') {
                          const attrCount = axml.readUInt16LE(walk + 28);
                          for (let a = 0; a < attrCount; a++) {
                            const attrOff = walk + 36 + a * 20;
                            const attrNameIdx = axml.readUInt32LE(attrOff + 4);
                            const attrDataType = axml[attrOff + 15];
                            if (poolStrings[attrNameIdx] === 'versionCode' && attrDataType === 0x10) {
                              const curVer = axml.readUInt32LE(attrOff + 16);
                              if (curVer < 37) {
                                axml.writeUInt32LE(37, attrOff + 16);
                              }
                            }
                          }
                          break;
                        }
                      }
                      walk += cSize;
                    }
                    e.data = axml;
                  }
                } else if (e.name === 'assets/www/index.html' || e.name === 'assets/public/index.html') {
                  e.data = makeApkHtml(isMobile);
                } else if (e.name === 'assets/www/mobile-settings.html' || e.name === 'assets/public/mobile-settings.html') {
                  e.data = mobileSettingsData;
                } else if (e.name === 'assets/www/sw.js' || e.name === 'assets/public/sw.js') {
                  e.data = swData;
                } else if (e.name === 'assets/www/manifest.json' || e.name === 'assets/public/manifest.json') {
                  e.data = manifestData;
                }
              }

              entries.push({ name: `assets/www/assets/${jsFile}`, method: 8, data: jsData });
              entries.push({ name: `assets/www/assets/${cssFile}`, method: 8, data: cssData });
              entries.push({ name: `assets/public/assets/${jsFile}`, method: 8, data: jsData });
              entries.push({ name: `assets/public/assets/${cssFile}`, method: 8, data: cssData });

              // Bundle brand logo and default slide promo images into BOTH Mobile & TV APKs (both www/ and public/) so file:///android_asset/www/assets/* always renders offline
              for (const brandFileName of [
                'logo.png',
                'logo-hd.png',
                'jama-masjid-app-qr.png',
                'mobile-home-preview.png',
              ]) {
                const brandFilePath = path.join(assetsSrc, brandFileName);
                if (fs.existsSync(brandFilePath)) {
                  const brandBuf = fs.readFileSync(brandFilePath);
                  entries.push({ name: `assets/www/assets/${brandFileName}`, method: 0, data: brandBuf });
                  entries.push({ name: `assets/public/assets/${brandFileName}`, method: 0, data: brandBuf });
                }
              }

              if (!isMobile) {
                const tvBgAssets = [
                  'bg-countdown.jpg',
                  'bg-namaz.jpg',
                  'bg-sehri.jpg',
                  'bg-iftar.jpg',
                  'splash-intro.mp4',
                  'theme5-botanical-smooth.mp4',
                  'theme5-botanical-countdown.mp4',
                  'theme5-misty-canopy.jpg',
                ];
                for (const bgFileName of tvBgAssets) {
                  const bgFilePath = path.join(assetsSrc, bgFileName);
                  if (fs.existsSync(bgFilePath)) {
                    const bgBuf = fs.readFileSync(bgFilePath);
                    entries.push({ name: `assets/www/assets/${bgFileName}`, method: 0, data: bgBuf });
                  }
                }
              }

              const mfLines = ['Manifest-Version: 1.0', 'Created-By: 1.0 (Android)', ''];
              for (const e of entries) {
                const sha = crypto.createHash('sha256').update(e.data).digest('base64');
                mfLines.push(`Name: ${e.name}`, `SHA-256-Digest: ${sha}`, '');
              }
              const mfBuf = Buffer.from(mfLines.join('\r\n'), 'utf8');
              const mfSha = crypto.createHash('sha256').update(mfBuf).digest('base64');
              const sfLines = ['Signature-Version: 1.0', 'Created-By: 1.0 (Android)', `SHA-256-Digest-Manifest: ${mfSha}`, ''];
              for (const e of entries) {
                const section = `Name: ${e.name}\r\nSHA-256-Digest: ${crypto.createHash('sha256').update(e.data).digest('base64')}\r\n\r\n`;
                const secSha = crypto.createHash('sha256').update(Buffer.from(section, 'utf8')).digest('base64');
                sfLines.push(`Name: ${e.name}`, `SHA-256-Digest: ${secSha}`, '');
              }
              const sfBuf = Buffer.from(sfLines.join('\r\n'), 'utf8');
              fs.writeFileSync('/tmp/CERT.SF', sfBuf);
              execFileSync('openssl', [
                'cms', '-sign', '-binary', '-noattr', '-in', '/tmp/CERT.SF',
                '-signer', '/tmp/apk_cert.pem', '-inkey', '/tmp/apk_key.pem',
                '-outform', 'DER', '-out', '/tmp/CERT.RSA', '-md', 'sha256',
              ]);
              const rsaBuf = fs.readFileSync('/tmp/CERT.RSA');
              const allEntries = [
                ...entries,
                { name: 'META-INF/MANIFEST.MF', method: 8, data: mfBuf },
                { name: 'META-INF/CERT.SF', method: 8, data: sfBuf },
                { name: 'META-INF/CERT.RSA', method: 8, data: rsaBuf },
              ];

              const lfhParts: Buffer[] = [];
              const cdParts: Buffer[] = [];
              let offset = 0;
              for (const e of allEntries) {
                const nameBuf = Buffer.from(e.name, 'utf8');
                const uncompSize = e.data.length;
                const isPreDeflatedJs = e.method === 8 && e.data === jsData;
                const isPreDeflatedCss = e.method === 8 && e.data === cssData;
                const crc = isPreDeflatedJs ? jsCrc : isPreDeflatedCss ? cssCrc : crc32(e.data);
                const compData = isPreDeflatedJs
                  ? jsDeflated
                  : isPreDeflatedCss
                  ? cssDeflated
                  : e.method === 8
                  ? zlib.deflateRawSync(e.data, { level: 1 })
                  : e.data;
                const compSize = compData.length;
                let extraLen = 0;
                if (e.method === 0) {
                  const rem = (offset + 30 + nameBuf.length) % 4;
                  if (rem !== 0) extraLen = 4 - rem;
                }
                const extraBuf = Buffer.alloc(extraLen);
                const lfh = Buffer.alloc(30);
                lfh.writeUInt32LE(0x04034b50, 0);
                lfh.writeUInt16LE(20, 4);
                lfh.writeUInt16LE(0, 6);
                lfh.writeUInt16LE(e.method, 8);
                lfh.writeUInt16LE(0, 10);
                lfh.writeUInt16LE(0x5421, 12);
                lfh.writeUInt32LE(crc, 14);
                lfh.writeUInt32LE(compSize, 18);
                lfh.writeUInt32LE(uncompSize, 22);
                lfh.writeUInt16LE(nameBuf.length, 26);
                lfh.writeUInt16LE(extraLen, 28);
                const lfhOff = offset;
                const record = Buffer.concat([lfh, nameBuf, extraBuf, compData]);
                lfhParts.push(record);
                offset += record.length;

                const cd = Buffer.alloc(46);
                cd.writeUInt32LE(0x02014b50, 0);
                cd.writeUInt16LE(20, 4);
                cd.writeUInt16LE(20, 6);
                cd.writeUInt16LE(0, 8);
                cd.writeUInt16LE(e.method, 10);
                cd.writeUInt16LE(0, 12);
                cd.writeUInt16LE(0x5421, 14);
                cd.writeUInt32LE(crc, 16);
                cd.writeUInt32LE(compSize, 20);
                cd.writeUInt32LE(uncompSize, 24);
                cd.writeUInt16LE(nameBuf.length, 28);
                cd.writeUInt32LE(lfhOff, 42);
                cdParts.push(Buffer.concat([cd, nameBuf]));
              }

              const beforeBlock = Buffer.concat(lfhParts);
              const centralDirOut = Buffer.concat(cdParts);
              const eocdForHash = Buffer.alloc(22);
              eocdForHash.writeUInt32LE(0x06054b50, 0);
              eocdForHash.writeUInt16LE(allEntries.length, 8);
              eocdForHash.writeUInt16LE(allEntries.length, 10);
              eocdForHash.writeUInt32LE(centralDirOut.length, 12);
              eocdForHash.writeUInt32LE(beforeBlock.length, 16);

              const chunkHashes: Buffer[] = [];
              for (const sec of [beforeBlock, centralDirOut, eocdForHash]) {
                for (let i = 0; i < sec.length; i += 1048576) {
                  const chunk = sec.subarray(i, Math.min(i + 1048576, sec.length));
                  const h = Buffer.alloc(5);
                  h[0] = 0xa5;
                  h.writeUInt32LE(chunk.length, 1);
                  chunkHashes.push(crypto.createHash('sha256').update(h).update(chunk).digest());
                }
              }
              const topH = Buffer.alloc(5);
              topH[0] = 0x5a;
              topH.writeUInt32LE(chunkHashes.length, 1);
              const merkleDigest = crypto.createHash('sha256').update(topH).update(Buffer.concat(chunkHashes)).digest();

              const algoBuf = Buffer.alloc(4);
              algoBuf.writeUInt32LE(0x0103, 0);
              const digestRecord = lenPrefix(Buffer.concat([algoBuf, lenPrefix(merkleDigest)]));
              const digests = lenPrefix(digestRecord);
              const certs = lenPrefix(lenPrefix(certDer));
              const signedData = Buffer.concat([digests, certs, Buffer.alloc(4)]);
              const sigBytes = crypto.sign('sha256', signedData, privateKey);
              const sigRecord = lenPrefix(Buffer.concat([algoBuf, lenPrefix(sigBytes)]));
              const signer = lenPrefix(Buffer.concat([lenPrefix(signedData), lenPrefix(sigRecord), lenPrefix(spkiDer)]));
              const v2Payload = lenPrefix(signer);

              const pairHeader = Buffer.alloc(12);
              pairHeader.writeBigUInt64LE(BigInt(4 + v2Payload.length), 0);
              pairHeader.writeUInt32LE(0x7109871a, 8);
              let pairs = Buffer.concat([pairHeader, v2Payload]);
              const rem = (beforeBlock.length + 8 + pairs.length + 24) % 4096;
              if (rem !== 0) {
                let padNeeded = 4096 - rem;
                if (padNeeded < 12) padNeeded += 4096;
                const padValLen = padNeeded - 12;
                const padHeader = Buffer.alloc(12);
                padHeader.writeBigUInt64LE(BigInt(4 + padValLen), 0);
                padHeader.writeUInt32LE(0x42726577, 8);
                pairs = Buffer.concat([pairs, padHeader, Buffer.alloc(padValLen)]);
              }

              const sizeInBytes = BigInt(pairs.length + 24);
              const topSize = Buffer.alloc(8);
              topSize.writeBigUInt64LE(sizeInBytes, 0);
              const bottomSize = Buffer.alloc(8);
              bottomSize.writeBigUInt64LE(sizeInBytes, 0);
              const sigBlock = Buffer.concat([topSize, pairs, bottomSize, Buffer.from('APK Sig Block 42', 'ascii')]);
              const finalEocd = Buffer.from(eocdForHash);
              finalEocd.writeUInt32LE(beforeBlock.length + sigBlock.length, 16);

              const signedApkBuf = Buffer.concat([beforeBlock, sigBlock, centralDirOut, finalEocd]);
              fs.writeFileSync(apkPath, signedApkBuf);

              // Post-write verification for both TV and Mobile APKs so broken/unpatched APKs can never be emitted
              {
                const writtenApk = fs.readFileSync(apkPath);
                const wEocd = writtenApk.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
                const wTotal = writtenApk.readUInt16LE(wEocd + 10);
                let wPos = writtenApk.readUInt32LE(wEocd + 16);
                let verifiedDex = false;
                let verifiedManifest = false;
                let verifiedBundleJs = false;
                let verifiedIndexHtml = false;
                let verifiedMistyBg = isMobile;
                let verifiedLogo = false;
                let verifiedSlideQr = false;
                let verifiedSlidePhone = false;
                const expectedJsEntry = `assets/www/assets/${jsFile}`;
                for (let i = 0; i < wTotal; i++) {
                  const m = writtenApk.readUInt16LE(wPos + 10);
                  const cs = writtenApk.readUInt32LE(wPos + 20);
                  const nl = writtenApk.readUInt16LE(wPos + 28);
                  const el = writtenApk.readUInt16LE(wPos + 30);
                  const cl = writtenApk.readUInt16LE(wPos + 32);
                  const lfh = writtenApk.readUInt32LE(wPos + 42);
                  const nm = writtenApk.subarray(wPos + 46, wPos + 46 + nl).toString('utf8');
                  wPos += 46 + nl + el + cl;
                  if (nm === expectedJsEntry) {
                    verifiedBundleJs = true;
                  } else if (nm === 'assets/www/assets/logo.png') {
                    verifiedLogo = cs > 10_000;
                  } else if (nm === 'assets/www/assets/jama-masjid-app-qr.png') {
                    verifiedSlideQr = cs > 10_000;
                  } else if (nm === 'assets/www/assets/mobile-home-preview.png') {
                    verifiedSlidePhone = cs > 50_000;
                  } else if (nm === 'assets/www/assets/theme5-misty-canopy.jpg') {
                    verifiedMistyBg = true;
                  } else if (
                    nm === 'classes.dex' ||
                    nm === 'AndroidManifest.xml' ||
                    nm === 'assets/www/index.html'
                  ) {
                    const ln = writtenApk.readUInt16LE(lfh + 26);
                    const le = writtenApk.readUInt16LE(lfh + 28);
                    const raw = writtenApk.subarray(lfh + 30 + ln + le, lfh + 30 + ln + le + cs);
                    const unpacked = m === 8 ? zlib.inflateRawSync(raw) : raw;
                    if (nm === 'classes.dex') {
                      if (isMobile) {
                        verifyPatchedMobileDexAlerts(unpacked);
                      } else {
                        verifyPatchedTvDexKeepAwake(unpacked);
                      }
                      verifiedDex = true;
                    } else if (nm === 'assets/www/index.html') {
                      const htmlTxt = unpacked.toString('utf8');
                      const expectedFlag = isMobile
                        ? 'window.__MASJID_FORCE_MOBILE__=true;'
                        : 'window.__MASJID_TV_APK__=true;';
                      verifiedIndexHtml =
                        htmlTxt.includes(`./assets/${jsFile}`) && htmlTxt.includes(expectedFlag);
                    } else {
                      const manUtf16 = unpacked.toString('utf16le');
                      if (isMobile) {
                        const verBuf = Buffer.alloc(4);
                        verBuf.writeUInt32LE(MOBILE_APK_VERSION_CODE, 0);
                        verifiedManifest =
                          !manUtf16.includes('android.permission.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS') &&
                          !manUtf16.includes('android.permission.FOREGROUND_SERVICE') &&
                          manUtf16.includes('android.permission.USE_EXACT_ALARM') &&
                          manUtf16.includes('android.intent.action.MY_PACKAGE_REPLACED') &&
                          manUtf16.includes('android.intent.action.USER_PRESENT') &&
                          unpacked.includes(verBuf);
                      } else {
                        verifiedManifest = manUtf16.includes('android.permission.WAKE_LOCK');
                      }
                    }
                  }
                }
                if (!verifiedDex || !verifiedManifest || !verifiedBundleJs || !verifiedIndexHtml || !verifiedMistyBg || !verifiedLogo || !verifiedSlideQr || !verifiedSlidePhone) {
                  throw new Error(
                    `${apkName} post-write verification failed (dex=${verifiedDex}, manifest=${verifiedManifest}, js=${verifiedBundleJs}, html=${verifiedIndexHtml}, mistyBg=${verifiedMistyBg}, logo=${verifiedLogo}, slideQr=${verifiedSlideQr}, slidePhone=${verifiedSlidePhone})`
                  );
                }
              }

              // Mirror verified APK into dist/ so production express.static(dist) never serves a stale copy from before closeBundle
              fs.writeFileSync(path.join(distDir, apkName), signedApkBuf);
            }

            // Keep MasjidTV-AndroidStudio-Source.zip 100% synchronized with current Java keep-awake & dist bundle
            const sourceZipPath = path.join(publicDir, 'MasjidTV-AndroidStudio-Source.zip');
            if (fs.existsSync(sourceZipPath)) {
              const tvBgNames = [
                'bg-countdown.jpg',
                'bg-namaz.jpg',
                'bg-sehri.jpg',
                'bg-iftar.jpg',
                'splash-intro.mp4',
                'theme5-botanical-smooth.mp4',
                'theme5-botanical-countdown.mp4',
                'theme5-misty-canopy.jpg',
                'logo.png',
                'logo-hd.png',
                'jama-masjid-app-qr.png',
                'mobile-home-preview.png',
              ];
              const tvBgBuffers: { name: string; data: Buffer }[] = [];
              for (const bgName of tvBgNames) {
                const p = path.join(assetsSrc, bgName);
                if (fs.existsSync(p)) {
                  tvBgBuffers.push({ name: bgName, data: fs.readFileSync(p) });
                }
              }
              const updatedZip = syncAndroidStudioSourceZipBuffer(fs.readFileSync(sourceZipPath), {
                htmlData: makeApkHtml(false),
                mobileSettingsData,
                swData,
                manifestData,
                jsFile,
                jsData,
                cssFile,
                cssData,
                tvBgAssets: tvBgBuffers,
              });
              fs.writeFileSync(sourceZipPath, updatedZip);
              fs.writeFileSync(path.join(distDir, 'MasjidTV-AndroidStudio-Source.zip'), updatedZip);
            }
          }
        }
      } catch (err) {
        console.error('APK repackage error:', err);
        throw err;
      }

      const rootFiles = [
        'mobile-settings.html',
        'sw.js',
        'manifest.json',
        'firebase-messaging-sw.js',
      ];
      for (const fileName of rootFiles) {
        const srcFile = path.join(publicDir, fileName);
        if (fs.existsSync(srcFile)) {
          fs.copyFileSync(srcFile, path.join(distDir, fileName));
        }
      }

      // Copy web-only explainer video & subtitle files into dist/video (never bundled into Android APKs)
      const videoSrc = path.join(publicDir, 'video');
      const videoDest = path.join(distDir, 'video');
      if (fs.existsSync(videoSrc)) {
        fs.mkdirSync(videoDest, { recursive: true });
        for (const entry of fs.readdirSync(videoSrc, { withFileTypes: true })) {
          if (entry.isFile()) {
            fs.copyFileSync(path.join(videoSrc, entry.name), path.join(videoDest, entry.name));
          }
        }
      }

      // Copy web-only Instagram Post Kit graphics & ZIP into dist/instagram (never bundled into Android APKs)
      const igSrc = path.join(publicDir, 'instagram');
      const igDest = path.join(distDir, 'instagram');
      if (fs.existsSync(igSrc)) {
        fs.mkdirSync(igDest, { recursive: true });
        for (const entry of fs.readdirSync(igSrc, { withFileTypes: true })) {
          if (entry.isFile()) {
            fs.copyFileSync(path.join(igSrc, entry.name), path.join(igDest, entry.name));
          }
        }
      }
    },
  };
}

export default defineConfig({
  base: './',
  cacheDir: path.join(os.tmpdir(), 'masjid-vite-cache'),
  plugins: [react(), tailwindcss(), copyEssentialPublicAssets()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
  server: {
    port: 3000,
    host: '0.0.0.0',
    allowedHosts: true,
    // HMR is disabled in AI Studio via DISABLE_HMR env var.
    // Do not modify—file watching is disabled to prevent flickering during agent edits.
    hmr: process.env.DISABLE_HMR !== 'true',
    // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
    watch: process.env.DISABLE_HMR === 'true' ? null : {},
  },
  preview: {
    port: Number(process.env.PORT) || 3000,
    host: '0.0.0.0',
    allowedHosts: true,
  },
  build: {
    copyPublicDir: false,
  },
});

