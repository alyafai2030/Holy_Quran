export type ThemeId =
  | 'parchment'
  | 'soft-green'
  | 'emerald'
  | 'soft-blue'
  | 'deep-blue'
  | 'midnight'
  | 'daylight';

export type SpreadMode = 1 | 2;

export type ScrollSpeed = number; // 1 (slowest) to 10 (fastest)

export type MushafMode = 'classic' | 'tajweed';

export type NumeralStyle = 'arabic' | 'english';

export type FrameStyle = 'none' | 'classic' | 'ornate';

export type FrameColorId =
  | 'gold'
  | 'emerald'
  | 'blue'
  | 'bronze'
  | 'crimson'
  | 'teal'
  | 'silver';

export interface SurahSummary {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  numberOfAyahs: number;
  revelationType: 'Meccan' | 'Medinan' | string;
  startPage: number;
}

export interface AyahItem {
  number: number;
  numberInSurah: number;
  text: string;
  tajweedText?: string;
  tafsir: string;
  audio: string;
  audioFallback?: string;
  juz: number;
  page: number;
  hizbQuarter: number;
  sajda: boolean;
  surah: {
    number: number;
    name: string;
    englishName: string;
    englishNameTranslation: string;
    numberOfAyahs: number;
    revelationType: string;
  };
}

export interface MushafPageData {
  page: number;
  reciter: string;
  tafsirEdition: string;
  ayahs: AyahItem[];
}

export interface StoppingPoint {
  surahNumber: number;
  surahName: string;
  ayahNumberInSurah: number;
  globalAyahNumber: number;
  page: number;
  versePreview: string;
  updatedAt: number;
}

export interface BookmarkItem extends StoppingPoint {
  id: string;
  label?: string;
}

export interface SearchMatch {
  number: number;
  numberInSurah: number;
  text: string;
  page: number;
  juz: number;
  surah: {
    number: number;
    name: string;
    englishName: string;
    numberOfAyahs: number;
    revelationType: string;
  };
  reason?: string;
}

export interface VoiceIntentResult {
  action: string;
  surahNumber?: number;
  ayahNumber?: number;
  pageNumber?: number;
  theme?: ThemeId;
  spread?: SpreadMode;
  reciterId?: string;
  searchQuery?: string;
  spokenFeedback: string;
}
