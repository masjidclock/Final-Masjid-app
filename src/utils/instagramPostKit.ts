export type InstagramCaptionLanguage = 'hindi' | 'hinglish' | 'english';

export interface InstagramAsset {
  id: string;
  slideNumber: number;
  format: 'carousel' | 'story';
  filename: string;
  width: number;
  height: number;
  aspectLabel: string;
  titleHindi: string;
  titleEnglish: string;
  summaryHindi: string;
  altText: string;
}

export interface InstagramCaptionPreset {
  id: InstagramCaptionLanguage;
  label: string;
  badge: string;
  headline: string;
  body: string;
  hashtags: string[];
}

export const INSTAGRAM_KIT_ZIP_FILENAME = 'MasjidTV-Instagram-Kit.zip';
export const INSTAGRAM_CAPTIONS_FILENAME = 'MasjidTV-Instagram-Captions.txt';

export function getInstagramAssetUrl(filename: string): string {
  const safeName = filename.trim().replace(/^\/+/, '');
  return `/api/instagram-kit/${encodeURIComponent(safeName)}`;
}

export function getInstagramAssetDownloadUrl(filename: string): string {
  return `${getInstagramAssetUrl(filename)}?download=1`;
}

export const INSTAGRAM_CAROUSEL_SLIDES: readonly InstagramAsset[] = [
  {
    id: 'slide-1',
    slideNumber: 1,
    format: 'carousel',
    filename: 'slide-1-cover.png',
    width: 1080,
    height: 1350,
    aspectLabel: '4:5 Portrait (1080×1350)',
    titleHindi: 'अपनी मस्जिद को बनाएं डिजिटल',
    titleEnglish: 'Cover · Digital Masjid Hero',
    summaryHindi: 'मस्जिद इंटीरियर, असली MasjidTV लाइव स्क्रीन और "100% FREE FOR THE UMMAH" मुख्य संदेश।',
    altText: 'MasjidTV cover slide introducing the free digital prayer display platform for every masjid',
  },
  {
    id: 'slide-2',
    slideNumber: 2,
    format: 'carousel',
    filename: 'slide-2-tv-display.png',
    width: 1080,
    height: 1350,
    aspectLabel: '4:5 Portrait (1080×1350)',
    titleHindi: 'मुख्य टीवी डिस्प्ले — पाँचों नमाज़ें',
    titleEnglish: 'Main TV Display',
    summaryHindi: 'पाँचों वक़्त की नमाज़, Athan, Jamaat, लाइव काउंटडाउन, इस्लामिक थीम्स और मौसम जानकारी।',
    altText: 'Real uncropped MasjidTV main display showing five daily prayers, Athan, Jamaat, clock, and countdown',
  },
  {
    id: 'slide-3',
    slideNumber: 3,
    format: 'carousel',
    filename: 'slide-3-ramadan.png',
    width: 1080,
    height: 1350,
    aspectLabel: '4:5 Portrait (1080×1350)',
    titleHindi: 'रमज़ान स्पेशल — सहरी व इफ़्तार',
    titleEnglish: 'Ramadan Special Mode',
    summaryHindi: 'असली Sehri Countdown और Iftar & Maghrib लाइव काउंटडाउन स्क्रीन, 30-दिन रमज़ान कैलेंडर के साथ।',
    altText: 'MasjidTV Ramadan special screens showing live Sehri countdown and Iftar countdown',
  },
  {
    id: 'slide-4',
    slideNumber: 4,
    format: 'carousel',
    filename: 'slide-4-mobile-app.png',
    width: 1080,
    height: 1350,
    aspectLabel: '4:5 Portrait (1080×1350)',
    titleHindi: 'मोबाइल ऐप — तुरंत अपडेट और अलर्ट',
    titleEnglish: 'Mobile Application',
    summaryHindi: 'नमाज़ी लाइव होम स्क्रीन और आसान मोबाइल Admin कंट्रोल — सेव करते ही टीवी स्क्रीन तुरंत अपडेट।',
    altText: 'MasjidTV mobile app home screen and admin prayer timing controls shown side by side',
  },
  {
    id: 'slide-5',
    slideNumber: 5,
    format: 'carousel',
    filename: 'slide-5-admin-presentation.png',
    width: 1080,
    height: 1350,
    aspectLabel: '4:5 Portrait (1080×1350)',
    titleHindi: 'Admin Dashboard व Presentation Mode',
    titleEnglish: 'Admin & Presentation Mode',
    summaryHindi: 'अधिकृत लोगों के लिए व्यवस्थित Admin प्रबंधन और जुमा व इस्लामिक घोषणाओं के लिए Presentation Mode।',
    altText: 'MasjidTV Admin Dashboard and Presentation Mode showing mosque timetable settings and Islamic slides',
  },
  {
    id: 'slide-6',
    slideNumber: 6,
    format: 'carousel',
    filename: 'slide-6-free-cta.png',
    width: 1080,
    height: 1350,
    aspectLabel: '4:5 Portrait (1080×1350)',
    titleHindi: '100% Free for the Ummah',
    titleEnglish: 'Closing CTA · Free Forever',
    summaryHindi: 'हमारा मकसद कोई व्यापार नहीं — हर मस्जिद तक डिजिटल सुविधा, बिल्कुल मुफ़्त। सेव और शेयर करें।',
    altText: 'Closing slide highlighting MasjidTV is 100% free for the Ummah with a call to share with local masjids',
  },
] as const;

export const INSTAGRAM_STORY_ASSET: InstagramAsset = {
  id: 'story-1',
  slideNumber: 1,
  format: 'story',
  filename: 'story-masjidtv-free.png',
  width: 1080,
  height: 1920,
  aspectLabel: '9:16 Vertical Story (1080×1920)',
  titleHindi: 'Instagram Story / Reel Cover',
  titleEnglish: '9:16 Vertical Story Graphic',
  summaryHindi: 'Instagram Story और WhatsApp Status के लिए सेफ़-ज़ोन मार्जिन के साथ तैयार वर्टिकल पोस्टर।',
  altText: 'Vertical Instagram Story poster introducing MasjidTV with real TV screen preview and 100% Free for the Ummah banner',
};

export const INSTAGRAM_CAPTION_PRESETS: readonly InstagramCaptionPreset[] = [
  {
    id: 'hindi',
    label: 'हिंदी (Hindi)',
    badge: 'Recommended',
    headline: 'अपनी मस्जिद को बनाएं डिजिटल — बिल्कुल मुफ़्त! 🕌✨',
    body: `अपनी मस्जिद को बनाएं डिजिटल — बिल्कुल मुफ़्त! 🕌✨

आज के डिजिटल दौर में हमारी मस्जिदों को भी आधुनिक और सरल तकनीक से जोड़ना ज़रूरी है।
इसी सोच के साथ पेश है MasjidTV — एक ऐसा डिजिटल प्लेटफॉर्म जो हर मस्जिद की सेवा के लिए बनाया गया है।

इस पोस्ट में देखें MasjidTV की मुख्य सुविधाएँ (स्वाइप करें ➡️):
• पाँचों वक़्त की नमाज़, Athan और Jamaat का लाइव TV डिस्प्ले
• अगली नमाज़ का काउंटडाउन, इस्लामिक थीम्स और मौसम जानकारी
• रमज़ान स्पेशल: सहरी और इफ़्तार काउंटडाउन व 30-दिन टाइमटेबल
• मोबाइल ऐप से कहीं से भी नमाज़ का समय और TV सेटिंग्स अपडेट करें
• Admin Dashboard और Presentation Mode (जुमा व इस्लामिक घोषणाओं के लिए)

💛 सबसे खास बात: MasjidTV उम्मत की ख़िदमत के लिए 100% FREE है — कोई सब्सक्रिप्शन नहीं, कोई विज्ञापन नहीं।

इस पोस्ट को सेव करें और अपनी मस्जिद की कमेटी व दूसरी मस्जिदों के साथ ज़रूर शेयर करें।`,
    hashtags: [
      '#MasjidTV',
      '#DigitalMasjid',
      '#Masjid',
      '#NamazTimings',
      '#Athan',
      '#Jamaat',
      '#IslamicTech',
      '#Ramadan',
      '#Sehri',
      '#Iftar',
      '#Ummah',
      '#FreeForTheUmmah',
      '#IndianMuslims',
      '#MasjidDisplay',
      '#SadaqahJariyah',
    ],
  },
  {
    id: 'hinglish',
    label: 'Hinglish',
    badge: 'High Reach',
    headline: 'Apni Masjid ko banayein Digital — 100% FREE for the Ummah! 🕌✨',
    body: `Apni Masjid ko banayein Digital — 100% FREE for the Ummah! 🕌✨

Ab masjid ke timetable board ko baar-baar haath se badalne ki zaroorat nahi. MasjidTV ke saath paayein ek modern, khoobsurat aur aasaan Digital Masjid Display system:

Swipe karke dekhein ➡️
1️⃣ Paanchon waqt ki Namaz, Athan & Jamaat Live TV Display
2️⃣ Next Prayer Countdown, Islamic Themes & Live Weather
3️⃣ Ramadan Special: Sehri & Iftar Countdown + Timetable
4️⃣ Mobile App se Athan, Jamaat aur TV Settings turant update karein
5️⃣ Admin Dashboard aur Presentation Mode (Masjid announcements & slides)

💛 Koi business nahi, koi fees nahi — MasjidTV har Masjid ke liye 100% FREE hai.

Apni masjid committee aur doston ke saath zaroor share karein!`,
    hashtags: [
      '#MasjidTV',
      '#DigitalMasjid',
      '#MasjidDisplay',
      '#PrayerTimes',
      '#Athan',
      '#Jamaat',
      '#RamadanIndia',
      '#IslamicApp',
      '#Ummah',
      '#FreeForTheUmmah',
      '#MasjidManagement',
      '#SadaqahJariyah',
    ],
  },
  {
    id: 'english',
    label: 'English',
    badge: 'Global',
    headline: 'Bring Modern Digital Prayer Displays to Your Masjid — 100% FREE for the Ummah. 🕌✨',
    body: `Bring Modern Digital Prayer Displays to Your Masjid — 100% FREE for the Ummah. 🕌✨

Introducing MasjidTV — a dedicated digital platform built to serve every masjid with clarity, beauty, and ease:

Swipe through the features ➡️
• Real-time TV Display for all 5 daily prayers (Athan & Jamaat)
• Live next-prayer countdown, Islamic themes, weather & time-change alerts
• Ramadan Mode with Sehri & Iftar countdowns and daily schedule
• Mobile App to update prayer timings and TV settings effortlessly
• Admin Dashboard & Presentation Mode for announcements and Islamic slides

💛 Built purely for the service of the Ummah — 100% Free, with no fees or subscriptions.

Save this post and share it with your local masjid committee today.`,
    hashtags: [
      '#MasjidTV',
      '#TechnologyForTheUmmah',
      '#DigitalMasjid',
      '#PrayerTimes',
      '#MasjidDisplay',
      '#IslamicTech',
      '#Ramadan',
      '#Athan',
      '#Jamaat',
      '#Ummah',
      '#FreeForTheUmmah',
      '#SadaqahJariyah',
    ],
  },
] as const;

export function buildFullInstagramCaption(preset: InstagramCaptionPreset): string {
  const tags = preset.hashtags.join(' ').trim();
  return `${preset.body.trim()}\n\n${tags}`;
}

export interface InstagramReelChapter {
  number: number;
  id: string;
  titleHindi: string;
  titleEnglish: string;
  startSec: number;
  endSec: number;
}

export const INSTAGRAM_REEL_VIDEO_META = {
  filename: 'MasjidTV-Instagram-Reel.mp4',
  srtFilename: 'MasjidTV-Instagram-Reel.srt',
  vttFilename: 'MasjidTV-Instagram-Reel.vtt',
  posterFilename: 'story-masjidtv-free.png',
  width: 720,
  height: 1280,
  fps: 30,
  durationSec: 73.86,
  aspectLabel: '9:16 Vertical Reel HD (720×1280 · 30 fps)',
  titleHindi: 'MasjidTV — Instagram Reel हिंदी एक्सप्लेनर वीडियो',
  titleEnglish: '9:16 Vertical Hindi Reel Explainer',
} as const;

export const INSTAGRAM_REEL_CHAPTERS: readonly InstagramReelChapter[] = [
  {
    number: 1,
    id: 'reel-intro',
    titleHindi: 'परिचय — अपनी मस्जिद को बनाएं डिजिटल',
    titleEnglish: 'Hook & Introduction',
    startSec: 0,
    endSec: 13.3,
  },
  {
    number: 2,
    id: 'reel-tv',
    titleHindi: 'मुख्य टीवी डिस्प्ले — पाँचों नमाज़ें',
    titleEnglish: 'Main TV Display',
    startSec: 13.16,
    endSec: 24.91,
  },
  {
    number: 3,
    id: 'reel-ramadan',
    titleHindi: 'रमज़ान स्पेशल — सहरी व इफ़्तार',
    titleEnglish: 'Ramadan Special Mode',
    startSec: 24.77,
    endSec: 36.37,
  },
  {
    number: 4,
    id: 'reel-mobile',
    titleHindi: 'मोबाइल ऐप कंट्रोल और लाइव सिंक',
    titleEnglish: 'Mobile App Control',
    startSec: 36.23,
    endSec: 45.53,
  },
  {
    number: 5,
    id: 'reel-admin',
    titleHindi: 'Admin Dashboard व Presentation Mode',
    titleEnglish: 'Admin & Presentation Mode',
    startSec: 45.39,
    endSec: 53.39,
  },
  {
    number: 6,
    id: 'reel-free',
    titleHindi: '100% Free for the Ummah',
    titleEnglish: '100% Free Mission',
    startSec: 53.25,
    endSec: 64.6,
  },
  {
    number: 7,
    id: 'reel-closing',
    titleHindi: 'आज ही जुड़ें और शेयर करें',
    titleEnglish: 'Closing Call to Action',
    startSec: 64.46,
    endSec: 73.86,
  },
] as const;

export function findActiveReelChapter(
  chapters: readonly InstagramReelChapter[],
  timeSec: number
): InstagramReelChapter {
  const safeTime = Number.isFinite(timeSec) && timeSec >= 0 ? timeSec : 0;
  for (let i = chapters.length - 1; i >= 0; i--) {
    if (safeTime >= chapters[i].startSec) {
      return chapters[i];
    }
  }
  return chapters[0];
}

