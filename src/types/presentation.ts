export type DynamicBgMode = 'auto' | 'presentation';

export type PresentationSlideSourceType = 'image' | 'pptx' | 'ppt' | 'template';
export type PresentationTransition = 'fade' | 'slide' | 'zoom';
export type PresentationFitMode = 'contain' | 'cover';

export interface PresentationSlide {
  id: string;
  deckId: string;
  deckName: string;
  title: string;
  subtitle?: string;
  sourceType: PresentationSlideSourceType;
  slideIndex: number;
  imageDataUrl: string;
  extractedText?: string;
  enabled: boolean;
  createdAt: number;
}

export interface PresentationDeckSummary {
  id: string;
  name: string;
  sourceType: PresentationSlideSourceType;
  slideCount: number;
  uploadedAt: number;
  fileSizeBytes?: number;
}

export interface PresentationConfig {
  intervalSeconds: number;
  transition: PresentationTransition;
  fitMode: PresentationFitMode;
  paused: boolean;
  loop: boolean;
  activeDeckId: string | null;
  slides: PresentationSlide[];
  decks: PresentationDeckSummary[];
  updatedAt: number;
}

export interface PresentationSyncMeta {
  intervalSeconds: number;
  transition: PresentationTransition;
  fitMode: PresentationFitMode;
  paused: boolean;
  loop: boolean;
  activeDeckId: string | null;
  currentSlideIndex: number;
  updatedAt: number;
  defaultSlideEnabled?: boolean;
  defaultSlideTheme?: 'cream' | 'emerald';
}

export interface PresentationCardPalette {
  accentColor: string;
  borderColor: string;
  nextBorderColor: string;
  currentBorderColor: string;
  badgeBg: string;
}
