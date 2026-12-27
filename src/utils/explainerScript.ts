export interface SubtitleCue {
  index: number;
  startSec: number;
  endSec: number;
  text: string;
  sceneId: string;
}

export interface ExplainerScene {
  id: string;
  number: string;
  titleHindi: string;
  titleEnglish: string;
  displayHeadline: string;
  displaySubline?: string;
  narrationParts: string[];
  highlights: string[];
  /** Actual timed start in the rendered MP4 (seconds). Updated from real TTS timings. */
  startSec: number;
  /** Actual timed end in the rendered MP4 (seconds). Updated from real TTS timings. */
  endSec: number;
}

export const EXPLAINER_VIDEO_META = {
  videoUrl: '',
  srtUrl: '/video/MasjidTV-Hindi-Explainer.srt',
  vttUrl: '/video/MasjidTV-Hindi-Explainer.vtt',
  title: 'MasjidTV — Technology for the Ummah',
  subtitleHindi: 'हर मस्जिद के लिए 100% मुफ़्त डिजिटल प्लेटफॉर्म',
  voiceLabel: 'Indian Male Hindi Voice · Synchronized Hindi Subtitles',
  resolution: '1280 × 720 HD · 30 fps',
  durationSec: 204.29,
} as const;

export const INITIAL_EXPLAINER_SCENES: ExplainerScene[] = [
  {
    id: 'scene-1-intro',
    number: '01',
    titleHindi: 'परिचय — MasjidTV',
    titleEnglish: 'Introduction',
    displayHeadline: 'MasjidTV – Technology for the Ummah',
    displaySubline: 'हर मस्जिद के लिए आधुनिक डिजिटल प्लेटफॉर्म',
    narrationParts: [
      'आज के डिजिटल दौर में हमारी मस्जिदों को भी आधुनिक तकनीक से जोड़ना ज़रूरी है।',
      'इसी सोच के साथ पेश है MasjidTV — एक ऐसा डिजिटल प्लेटफॉर्म, जो हर मस्जिद के लिए बनाया गया है।',
    ],
    highlights: [
      'मस्जिद की टीवी स्क्रीन पर खूबसूरत डिजिटल डिस्प्ले',
      'आधुनिक तकनीक और इस्लामिक पहचान का संगम',
    ],
    startSec: 0,
    endSec: 15.732,
  },
  {
    id: 'scene-2-problem',
    number: '02',
    titleHindi: 'समस्या और समाधान',
    titleEnglish: 'The Problem',
    displayHeadline: 'मैनुअल बोर्ड से डिजिटल सटीकता की ओर',
    displaySubline: 'अज़ान और जमात के समय को अपडेट करने का आसान समाधान',
    narrationParts: [
      'अक्सर मस्जिदों में नमाज़ के समय, अज़ान और जमात के समय को अपडेट करना एक चुनौती होती है।',
      'मौसम बदलने पर बार-बार मैनुअल बोर्ड बदलना और हर नमाज़ी तक सही वक्त पहुँचाना मुश्किल हो जाता है। इसी समस्या का आसान समाधान है MasjidTV।',
    ],
    highlights: [
      'मैनुअल टाइमटेबल बोर्ड बदलने की परेशानी खत्म',
      'हर नमाज़ी को दूर से साफ़ और सटीक समय की जानकारी',
    ],
    startSec: 15.732,
    endSec: 36.759,
  },
  {
    id: 'scene-3-main-tv',
    number: '03',
    titleHindi: 'मुख्य टीवी डिस्प्ले',
    titleEnglish: 'Main TV Display',
    displayHeadline: 'लाइव टीवी डिस्प्ले — हर जानकारी एक नज़र में',
    displaySubline: 'पाँचों वक़्त की नमाज़, काउंटडाउन, एक्टिव नमाज़ और मौसम',
    narrationParts: [
      'MasjidTV के ज़रिए मस्जिद की टीवी स्क्रीन पर नमाज़ के सभी समय, अगली नमाज़ का काउंटडाउन और ज़रूरी इस्लामिक जानकारियाँ खूबसूरत अंदाज़ में दिखाई देती हैं।',
      'इसमें पाँचों वक़्त की नमाज़, अज़ान और जमात का सटीक समय, और अगली नमाज़ का लाइव काउंटडाउन हमेशा साफ़ नज़र आता है। जमात शुरू होते ही एक्टिव नमाज़ डिस्प्ले सफ़ सीधी करने और मोबाइल साइलेंट रखने की याद दिलाता है।',
      'साथ ही खूबसूरत इस्लामिक थीम्स, एम्बिएंट जानकारी कार्ड्स, नमाज़ के समय में बदलाव का नोटिफिकेशन, और लाइव मौसम व विज़ुअल इफेक्ट्स स्क्रीन को और भी उपयोगी बनाते हैं।',
    ],
    highlights: [
      'पाँचों वक़्त की नमाज़ — Athan और Jamaat टाइमिंग',
      'अगली नमाज़ का लाइव काउंटडाउन व एक्टिव नमाज़ स्क्रीन',
      'इस्लामिक थीम्स, एम्बिएंट कार्ड्स व टाइम चेंज नोटिफिकेशन',
      'लाइव मौसम और प्राकृतिक विज़ुअल इफेक्ट्स',
    ],
    startSec: 36.759,
    endSec: 79.105,
  },
  {
    id: 'scene-4-ramadan',
    number: '04',
    titleHindi: 'रमज़ान के खास फीचर्स',
    titleEnglish: 'Ramadan Features',
    displayHeadline: 'रमज़ान-उल-मुबारक स्पेशल डिस्प्ले',
    displaySubline: 'सहरी व इफ़्तार काउंटडाउन, पूरा टाइमटेबल और रमज़ान कैलेंडर',
    narrationParts: [
      'रमज़ान के पाक महीने में सहरी और इफ़्तार का समय, काउंटडाउन और रमज़ान से जुड़ी ज़रूरी जानकारियाँ भी आसानी से देखी जा सकती हैं।',
      'टीवी स्क्रीन पर सहरी समाप्त होने और इफ़्तार का लाइव काउंटडाउन, पूरा सहरी व इफ़्तार टाइमटेबल, रमज़ान कैलेंडर, आज का कौन-सा रोज़ा है और कितने दिन बाक़ी हैं — सब कुछ अपने आप दिखाई देता है।',
    ],
    highlights: [
      'सहरी और इफ़्तार लाइव काउंटडाउन व दुआ स्क्रीन',
      'पूरा 30 दिन का सहरी व इफ़्तार टाइमटेबल और CSV अपलोड',
      'रमज़ान कैलेंडर, आज का रोज़ा और बाक़ी दिन',
    ],
    startSec: 79.105,
    endSec: 106.901,
  },
  {
    id: 'scene-5-mobile',
    number: '05',
    titleHindi: 'मोबाइल एप्लिकेशन',
    titleEnglish: 'Mobile Application',
    displayHeadline: 'MasjidTV मोबाइल ऐप — हर कंट्रोल आपके हाथ में',
    displaySubline: 'Athan, Jamaat और टीवी Settings मोबाइल से तुरंत अपडेट करें',
    narrationParts: [
      'सिर्फ टीवी ही नहीं, बल्कि मोबाइल ऐप के ज़रिए भी मस्जिद की ज़रूरी जानकारियों और उपलब्ध सेटिंग्स को आसानी से मैनेज किया जा सकता है।',
      'मोबाइल ऐप से आप मस्जिद की जानकारी अपडेट कर सकते हैं, नमाज़, Athan और Jamaat के समय बदल सकते हैं, टीवी की उपलब्ध Settings कंट्रोल कर सकते हैं और ज़रूरी एडमिनिस्ट्रेशन फीचर्स का इस्तेमाल कर सकते हैं।',
    ],
    highlights: [
      'मस्जिद की जानकारी और लाइव नमाज़ टाइमिंग मैनेज करें',
      'Athan और Jamaat समय तुरंत अपडेट करें',
      'उपलब्ध TV Settings और एडमिन फीचर्स का आसान एक्सेस',
    ],
    startSec: 106.901,
    endSec: 131.079,
  },
  {
    id: 'scene-6-admin',
    number: '06',
    titleHindi: 'Admin Dashboard',
    titleEnglish: 'Admin Dashboard',
    displayHeadline: 'सुरक्षित और व्यवस्थित Admin Dashboard',
    displaySubline: 'मस्जिद मैनेजमेंट, टाइमटेबल और मल्टी-यूज़र एडमिनिस्ट्रेशन',
    narrationParts: [
      'Admin Dashboard की मदद से अधिकृत लोग मस्जिद की जानकारी और सिस्टम को व्यवस्थित तरीके से मैनेज कर सकते हैं।',
      'सुरक्षित Admin access के साथ मस्जिद मैनेजमेंट, पूरा नमाज़ व रमज़ान टाइमटेबल मैनेजमेंट, मल्टी-यूज़र एडमिनिस्ट्रेशन और सभी ज़रूरी Settings व कंट्रोल्स एक ही जगह आसानी से उपलब्ध हैं।',
    ],
    highlights: [
      'अधिकृत Admin access और मस्जिद मैनेजमेंट',
      'नमाज़ और रमज़ान टाइमटेबल का आसान नियंत्रण',
      'मल्टी-यूज़र एडमिनिस्ट्रेशन और सिस्टम Settings',
    ],
    startSec: 131.079,
    endSec: 153.472,
  },
  {
    id: 'scene-7-presentation',
    number: '07',
    titleHindi: 'Presentation और अन्य फीचर्स',
    titleEnglish: 'Presentation & More',
    displayHeadline: 'Presentation Mode — सूचनाएं और इस्लामिक संदेश',
    displaySubline: 'नमाज़ के समय के साथ कस्टम स्लाइड्स और घोषणाएं दिखाएं',
    narrationParts: [
      'MasjidTV में खास Presentation Mode और कई अन्य उपयोगी फीचर्स भी शामिल हैं।',
      'इसके ज़रिए मस्जिद की टीवी स्क्रीन पर इस्लामिक संदेश, ज़रूरी घोषणाएं, जुम्मा या प्रोग्राम की जानकारी और खूबसूरत प्रेज़ेंटेशन स्लाइड्स आसानी से दिखाई जा सकती हैं — वह भी नमाज़ के समय को साथ दिखाते हुए।',
    ],
    highlights: [
      'कस्टम प्रेज़ेंटेशन स्लाइड्स और इस्लामिक संदेश',
      'मस्जिद की ज़रूरी घोषणाएं व स्क्रॉलिंग नोटिस',
      'प्रेज़ेंटेशन के साथ भी नमाज़ के समय हमेशा स्पष्ट',
    ],
    startSec: 153.472,
    endSec: 175.397,
  },
  {
    id: 'scene-8-free-ummah',
    number: '08',
    titleHindi: '100% Free for the Ummah',
    titleEnglish: '100% Free for the Ummah',
    displayHeadline: '100% FREE FOR THE UMMAH',
    displaySubline: 'हमारा मकसद व्यापार नहीं, तकनीक के ज़रिए मस्जिदों की सेवा है',
    narrationParts: [
      'और सबसे खास बात... MasjidTV का उद्देश्य इसे हर मस्जिद तक पहुँचाना है। इसलिए यह प्लेटफॉर्म उम्मत की सेवा के लिए बिल्कुल मुफ़्त उपलब्ध कराया जा रहा है।',
      'हमारा मकसद कोई व्यापार नहीं, बल्कि तकनीक के ज़रिए मस्जिदों की सेवा करना है।',
    ],
    highlights: [
      '100% FREE FOR THE UMMAH — कोई सब्सक्रिप्शन या शुल्क नहीं',
      'हर छोटी और बड़ी मस्जिद के लिए समान डिजिटल सुविधा',
    ],
    startSec: 175.397,
    endSec: 194.66,
  },
  {
    id: 'scene-9-closing',
    number: '09',
    titleHindi: 'समापन — आइए जुड़ें',
    titleEnglish: 'Closing',
    displayHeadline: 'MasjidTV — Technology for the Ummah.',
    displaySubline: 'हर मस्जिद तक डिजिटल सुविधा, बिल्कुल मुफ़्त। आज ही जुड़ें और इस पहल को आगे बढ़ाएं।',
    narrationParts: [
      'आइए, अपनी मस्जिद को डिजिटल बनाएं।',
      'MasjidTV को अपनाएं और इस नेक पहल को दूसरी मस्जिदों तक भी पहुँचाएं।',
    ],
    highlights: [
      'हर मस्जिद तक डिजिटल सुविधा, बिल्कुल मुफ़्त।',
      'आज ही जुड़ें और इस पहल को आगे बढ़ाएं।',
    ],
    startSec: 194.66,
    endSec: 204.29,
  },
];

/**
 * Splits a Hindi sentence into clean, mobile-readable subtitle lines
 * (typically 1-2 short chunks) proportional to character weight.
 */
export function splitHindiCaptionChunks(text: string, maxChars = 62): string[] {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  if (clean.length <= maxChars) return [clean];

  const words = clean.split(' ');
  const chunks: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length > maxChars && current) {
      chunks.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

/**
 * Distributes a narration segment's audio window across clean subtitle cues
 * weighted by character count so Hindi subtitles stay tightly synced with speech.
 */
export function buildSubtitleCuesForSegment(
  sceneId: string,
  text: string,
  startSec: number,
  endSec: number,
  startingIndex: number
): SubtitleCue[] {
  const safeStart = Math.max(0, startSec);
  const safeEnd = Math.max(safeStart + 0.5, endSec);
  const chunks = splitHindiCaptionChunks(text, 64);
  if (chunks.length === 0) return [];

  const totalWeight = chunks.reduce((sum, c) => sum + Math.max(6, c.length), 0);
  const totalDur = safeEnd - safeStart;
  const cues: SubtitleCue[] = [];
  let cursor = safeStart;

  chunks.forEach((chunk, i) => {
    const weight = Math.max(6, chunk.length);
    const dur = i === chunks.length - 1 ? safeEnd - cursor : (totalDur * weight) / totalWeight;
    cues.push({
      index: startingIndex + i,
      startSec: Number(cursor.toFixed(3)),
      endSec: Number((cursor + dur).toFixed(3)),
      text: chunk,
      sceneId,
    });
    cursor += dur;
  });

  return cues;
}

export function formatSrtTime(sec: number): string {
  const msTotal = Math.max(0, Math.round(sec * 1000));
  const hours = Math.floor(msTotal / 3_600_000);
  const mins = Math.floor((msTotal % 3_600_000) / 60_000);
  const secs = Math.floor((msTotal % 60_000) / 1000);
  const ms = msTotal % 1000;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
}

export function formatVttTime(sec: number): string {
  return formatSrtTime(sec).replace(',', '.');
}

export function formatAssTime(sec: number): string {
  const csTotal = Math.max(0, Math.round(sec * 100));
  const hours = Math.floor(csTotal / 360_000);
  const mins = Math.floor((csTotal % 360_000) / 6_000);
  const secs = Math.floor((csTotal % 6_000) / 100);
  const cs = csTotal % 100;
  return `${hours}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

export function formatClockMMSS(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

export function generateSrtContent(cues: SubtitleCue[]): string {
  return cues
    .map(
      (cue, idx) =>
        `${idx + 1}\n${formatSrtTime(cue.startSec)} --> ${formatSrtTime(cue.endSec)}\n${cue.text}\n`
    )
    .join('\n');
}

export function generateVttContent(cues: SubtitleCue[]): string {
  const body = cues
    .map(
      (cue) =>
        `${formatVttTime(cue.startSec)} --> ${formatVttTime(cue.endSec)}\n${cue.text}\n`
    )
    .join('\n');
  return `WEBVTT\n\n${body}`;
}

export function generateAssContent(cues: SubtitleCue[]): string {
  const header = `[Script Info]
ScriptType: v4.00+
PlayResX: 1280
PlayResY: 720
ScaledBorderAndShadow: yes
WrapStyle: 2

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: HindiSub,Noto Sans Devanagari,32,&H00FFFFFF,&H0000D4FF,&H0004140E,&HA803120D,-1,0,0,0,100,100,0.4,0,3,12,0,2,72,72,26,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;
  const lines = cues
    .map((cue) => {
      const escaped = cue.text.replace(/\\/g, '\\\\').replace(/\{/g, '(').replace(/\}/g, ')');
      return `Dialogue: 0,${formatAssTime(cue.startSec)},${formatAssTime(cue.endSec)},HindiSub,,0,0,0,,${escaped}`;
    })
    .join('\n');
  return `${header}${lines}\n`;
}

export function findActiveSceneAtTime(scenes: ExplainerScene[], timeSec: number): ExplainerScene {
  if (scenes.length === 0) {
    return INITIAL_EXPLAINER_SCENES[0];
  }
  const found = scenes.find((s) => timeSec >= s.startSec && timeSec < s.endSec);
  if (found) return found;
  if (timeSec >= scenes[scenes.length - 1].endSec) {
    return scenes[scenes.length - 1];
  }
  return scenes[0];
}

export function findActiveCueAtTime(cues: SubtitleCue[], timeSec: number): SubtitleCue | null {
  return cues.find((c) => timeSec >= c.startSec && timeSec <= c.endSec) ?? null;
}
