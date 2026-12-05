export type ReadingMode = 'madani_page' | 'tajweed' | 'flexible' | 'scanned_mushaf';

export type ReaderTheme = 'light' | 'sepia' | 'dark';

export interface SurahMeta {
  id: number;
  name_arabic: string;
  name_simple: string;
  name_english: string;
  revelation_place: 'makkah' | 'madinah';
  revelation_order: number;
  verses_count: number;
  start_page: number;
  end_page: number;
  bismillah_pre: boolean;
  estimated_size_mb?: number;
}

export interface WordData {
  id: number;
  position: number;
  char_type_name: 'word' | 'end';
  text_uthmani: string;
  line_number: number;
  page_number: number;
  code_v1?: string;
  translation?: {
    text: string;
    language_name: string;
  };
  transliteration?: {
    text: string;
    language_name: string;
  };
}

export interface VerseData {
  id: number;
  verse_number: number;
  verse_key: string; // e.g. "1:1"
  surah_number: number;
  page_number: number;
  juz_number: number;
  hizb_number: number;
  rub_el_hizb_number?: number;
  text_uthmani: string;
  text_uthmani_tajweed?: string;
  text_imlaei?: string;
  words?: WordData[];
}

export interface PageData {
  page_number: number;
  verses: VerseData[];
  juz_number: number;
  surahs_on_page: SurahMeta[];
}

export interface Reciter {
  id: string;
  name: string;
  riwaya: string;
  riwaya_id?: number;
  type: 'ayah' | 'surah';
  folderName?: string; // For everyayah.com
  server?: string; // For mp3quran.net
  quality: string;
  description?: string;
}

export interface TafsirSource {
  id: string;
  name: string;
  author: string;
  description: string;
  apiId?: number | string;
}

export interface Bookmark {
  id: string;
  surah_number: number;
  ayah_number: number;
  page_number: number;
  verse_key: string;
  surah_name: string;
  verse_text: string;
  createdAt: number;
  note?: string;
}

export interface OfficialPdfEdition {
  id: string;
  title: string;
  riwaya: string;
  publisher: string;
  year: string;
  downloadUrl: string;
  pagesCount: number;
  fileSize: string;
  description: string;
  directPdfUrl: string;
}

export interface SearchResult {
  surah: SurahMeta;
  verse_number: number;
  verse_key: string;
  text_uthmani: string;
  text_imlaei: string;
  page_number: number;
  highlightedText?: string;
}
