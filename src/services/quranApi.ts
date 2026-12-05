import { PageData, VerseData, Reciter } from '../types/quran';
import { SURAHS_METADATA } from '../data/quranMetadata';

// In-memory memory cache
const pageCache = new Map<number, PageData>();
const surahCache = new Map<number, VerseData[]>();
const tafsirCache = new Map<string, string>();

// IndexedDB database name
const DB_NAME = 'quran_reader_db_v1';
const STORE_PAGES = 'pages_store';
const STORE_TAFSIR = 'tafsir_store';

function openDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !window.indexedDB) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = (e) => {
        const db = (e.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains(STORE_PAGES)) {
          db.createObjectStore(STORE_PAGES, { keyPath: 'page_number' });
        }
        if (!db.objectStoreNames.contains(STORE_TAFSIR)) {
          db.createObjectStore(STORE_TAFSIR, { keyPath: 'key' });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function getFromIndexedDb<T>(storeName: string, key: IDBValidKey): Promise<T | null> {
  const db = await openDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function saveToIndexedDb(storeName: string, value: any): Promise<void> {
  const db = await openDb();
  if (!db) return;
  try {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    store.put(value);
  } catch {
    // Ignore storage quota errors silently
  }
}

/**
 * Remove Arabic diacritics and normalize letters for robust search
 */
export function normalizeArabicText(text: string): string {
  if (!text) return '';
  return text
    // Remove diacritics (tashkeel & Quranic symbols)
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    // Normalize Alefs
    .replace(/[إأآٱ]/g, 'ا')
    // Normalize Yaa
    .replace(/[ىيئ]/g, 'ي')
    // Normalize Taa Marbuta
    .replace(/[ة]/g, 'ه')
    // Normalize Waw with Hamza
    .replace(/[ؤ]/g, 'و')
    // Remove tatweel / kashida
    .replace(/\u0640/g, '')
    // Normalize extra whitespace
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/**
 * Fetch Verses for a specific Mushaf Page (1-604)
 */
export async function fetchPageVerses(pageNumber: number): Promise<PageData> {
  if (pageNumber < 1) pageNumber = 1;
  if (pageNumber > 604) pageNumber = 604;

  // 1. Check in-memory cache
  if (pageCache.has(pageNumber)) {
    return pageCache.get(pageNumber)!;
  }

  // 2. Check IndexedDB offline cache
  const cachedDb = await getFromIndexedDb<PageData>(STORE_PAGES, pageNumber);
  if (cachedDb && cachedDb.verses && cachedDb.verses.length > 0) {
    pageCache.set(pageNumber, cachedDb);
    return cachedDb;
  }

  // 3. Fetch from Quran.com API v4 with high detail
  try {
    const url = `https://api.quran.com/api/v4/verses/by_page/${pageNumber}?words=true&word_fields=code_v1,line_number,text_uthmani&fields=text_uthmani,text_uthmani_tajweed,text_imlaei&per_page=50`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    const data = await res.json();

    const verses: VerseData[] = (data.verses || []).map((v: any) => {
      const [sNum, aNum] = (v.verse_key || '1:1').split(':').map(Number);
      return {
        id: v.id,
        verse_number: aNum,
        verse_key: v.verse_key,
        surah_number: sNum,
        page_number: v.page_number || pageNumber,
        juz_number: v.juz_number || 1,
        hizb_number: v.hizb_number || 1,
        rub_el_hizb_number: v.rub_el_hizb_number,
        text_uthmani: v.text_uthmani || '',
        text_uthmani_tajweed: v.text_uthmani_tajweed || v.text_uthmani || '',
        text_imlaei: v.text_imlaei || v.text_uthmani || '',
        words: (v.words || []).map((w: any) => ({
          id: w.id,
          position: w.position,
          char_type_name: w.char_type_name,
          text_uthmani: w.text_uthmani || w.text || '',
          line_number: w.line_number,
          page_number: w.page_number || pageNumber,
          code_v1: w.code_v1,
          translation: w.translation,
          transliteration: w.transliteration,
        })),
      };
    });

    const surahIds = Array.from(new Set(verses.map((v) => v.surah_number)));
    const surahsOnPage = surahIds
      .map((id) => SURAHS_METADATA.find((s) => s.id === id)!)
      .filter(Boolean);

    const pageData: PageData = {
      page_number: pageNumber,
      verses,
      juz_number: verses[0]?.juz_number || 1,
      surahs_on_page: surahsOnPage,
    };

    // Save to caches
    pageCache.set(pageNumber, pageData);
    saveToIndexedDb(STORE_PAGES, pageData);

    return pageData;
  } catch (err) {
    // 4. Fallback to AlQuran Cloud API if Quran.com is unavailable
    try {
      const fallbackUrl = `https://api.alquran.cloud/v1/page/${pageNumber}/quran-uthmani`;
      const fallbackRes = await fetch(fallbackUrl);
      if (fallbackRes.ok) {
        const fallbackJson = await fallbackRes.json();
        const ayahs = fallbackJson.data?.ayahs || [];
        const verses: VerseData[] = ayahs.map((a: any) => ({
          id: a.number,
          verse_number: a.numberInSurah,
          verse_key: `${a.surah.number}:${a.numberInSurah}`,
          surah_number: a.surah.number,
          page_number: pageNumber,
          juz_number: a.juz,
          hizb_number: a.hizbQuarter ? Math.ceil(a.hizbQuarter / 4) : 1,
          text_uthmani: a.text,
          text_uthmani_tajweed: a.text,
          text_imlaei: a.text,
        }));

        const surahIds = Array.from(new Set(verses.map((v) => v.surah_number)));
        const surahsOnPage = surahIds
          .map((id) => SURAHS_METADATA.find((s) => s.id === id)!)
          .filter(Boolean);

        const pageData: PageData = {
          page_number: pageNumber,
          verses,
          juz_number: verses[0]?.juz_number || 1,
          surahs_on_page: surahsOnPage,
        };

        pageCache.set(pageNumber, pageData);
        saveToIndexedDb(STORE_PAGES, pageData);
        return pageData;
      }
    } catch {
      // Fallback failed too
    }

    throw new Error(`تعذر تحميل الصفحة ${pageNumber}. تأكد من الاتصال بالإنترنت للمرة الأولى.`);
  }
}

/**
 * Fetch Verses for a full Surah (1-114) for continuous/flexible reading
 */
export async function fetchSurahVerses(surahNumber: number): Promise<VerseData[]> {
  if (surahCache.has(surahNumber)) {
    return surahCache.get(surahNumber)!;
  }

  const meta = SURAHS_METADATA.find((s) => s.id === surahNumber);
  if (!meta) throw new Error('رقم السورة غير صالح');

  try {
    const url = `https://api.quran.com/api/v4/verses/by_chapter/${surahNumber}?words=true&fields=text_uthmani,text_uthmani_tajweed,text_imlaei&per_page=300`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    const data = await res.json();

    const verses: VerseData[] = (data.verses || []).map((v: any) => {
      const [, aNum] = (v.verse_key || `${surahNumber}:1`).split(':').map(Number);
      return {
        id: v.id,
        verse_number: aNum,
        verse_key: v.verse_key,
        surah_number: surahNumber,
        page_number: v.page_number,
        juz_number: v.juz_number,
        hizb_number: v.hizb_number,
        rub_el_hizb_number: v.rub_el_hizb_number,
        text_uthmani: v.text_uthmani || '',
        text_uthmani_tajweed: v.text_uthmani_tajweed || v.text_uthmani || '',
        text_imlaei: v.text_imlaei || v.text_uthmani || '',
        words: (v.words || []).map((w: any) => ({
          id: w.id,
          position: w.position,
          char_type_name: w.char_type_name,
          text_uthmani: w.text_uthmani || w.text || '',
          line_number: w.line_number,
          page_number: w.page_number,
          code_v1: w.code_v1,
          translation: w.translation,
          transliteration: w.transliteration,
        })),
      };
    });

    surahCache.set(surahNumber, verses);
    return verses;
  } catch (err) {
    // Fallback: fetch pages spanning this surah
    const allVerses: VerseData[] = [];
    for (let p = meta.start_page; p <= meta.end_page; p++) {
      const pData = await fetchPageVerses(p);
      const matched = pData.verses.filter((v) => v.surah_number === surahNumber);
      allVerses.push(...matched);
    }
    surahCache.set(surahNumber, allVerses);
    return allVerses;
  }
}

/**
 * Fetch Tafsir or Word Meanings for a specific Ayah
 */
export async function fetchAyahTafsir(
  surahNumber: number,
  ayahNumber: number,
  tafsirId: string
): Promise<{ text: string; title: string }> {
  const cacheKey = `${tafsirId}_${surahNumber}_${ayahNumber}`;
  if (tafsirCache.has(cacheKey)) {
    return { text: tafsirCache.get(cacheKey)!, title: tafsirId };
  }

  // Check indexedDB
  const cachedDb = await getFromIndexedDb<{ key: string; text: string }>(STORE_TAFSIR, cacheKey);
  if (cachedDb?.text) {
    tafsirCache.set(cacheKey, cachedDb.text);
    return { text: cachedDb.text, title: tafsirId };
  }

  try {
    // Special handling for Word Meanings / Siraj Vocabulary
    if (tafsirId === 'words_siraj') {
      const url = `https://cdn.jsdelivr.net/gh/fawazahmed0/quran-api@1/editions/ara-sirajtafseer/${surahNumber}.min.json`;
      const res = await fetch(url);
      if (res.ok) {
        const json = await res.json();
        const verseItem = (json.chapter || []).find((item: any) => item.verse === ayahNumber);
        if (verseItem?.text) {
          // Extract vocabulary annotations in parentheses: e.g. "ذَٰلِكَ ٱلۡكِتَٰبُ (لِّلْمُتَّقِينَ: مَنْ جَعَلُوا ...)"
          const raw = verseItem.text;
          const match = raw.match(/\(([^)]+)\)/g);
          let extracted = '';
          if (match && match.length > 0) {
            extracted = match.map((m: string) => m.replace(/[()]/g, '')).join('\n\n• ');
            extracted = `• ${extracted}`;
          } else {
            extracted = raw;
          }
          tafsirCache.set(cacheKey, extracted);
          saveToIndexedDb(STORE_TAFSIR, { key: cacheKey, text: extracted });
          return { text: extracted, title: 'معاني الكلمات وغريب القرآن' };
        }
      }
    }

    // Quran.com API v4 Tafsir ID mapping
    let apiId = 16; // Default to Al-Muyassar
    if (tafsirId === 'saadi') apiId = 91;
    if (tafsirId === 'ibnkathir') apiId = 14;

    const verseKey = `${surahNumber}:${ayahNumber}`;
    const url = `https://api.quran.com/api/v4/tafsirs/${apiId}/by_ayah/${verseKey}`;
    const res = await fetch(url);

    if (res.ok) {
      const data = await res.json();
      const rawText = data.tafsir?.text || '';
      // Strip HTML tags for clean typography
      const clean = rawText
        .replace(/<[^>]*>/g, '')
        .replace(/&nbsp;/g, ' ')
        .replace(/&quot;/g, '"')
        .replace(/&amp;/g, '&')
        .trim();

      tafsirCache.set(cacheKey, clean);
      saveToIndexedDb(STORE_TAFSIR, { key: cacheKey, text: clean });
      return { text: clean, title: data.tafsir?.resource_name || tafsirId };
    }

    // Fallback: AlQuran Cloud Tafsir Jalalayn / Muyassar
    const fallbackUrl = `https://api.alquran.cloud/v1/ayah/${verseKey}/${tafsirId === 'jalalayn' ? 'ar.jalalayn' : 'ar.muyassar'}`;
    const fRes = await fetch(fallbackUrl);
    if (fRes.ok) {
      const fData = await fRes.json();
      const clean = (fData.data?.text || '').trim();
      tafsirCache.set(cacheKey, clean);
      saveToIndexedDb(STORE_TAFSIR, { key: cacheKey, text: clean });
      return { text: clean, title: fData.data?.edition?.name || 'التفسير' };
    }

    return { text: 'لم يتوفر نص التفسير حالياً دون اتصال بالإنترنت.', title: 'تنبيه' };
  } catch {
    return { text: 'تعذر جلب التفسير. يرجى التحقق من الاتصال بالإنترنت.', title: 'تنبيه' };
  }
}

/**
 * Returns the direct audio URL for a reciter
 */
export function getAudioUrl(reciter: Reciter, surah: number, ayah?: number): string {
  const sStr = String(surah).padStart(3, '0');

  // Verse-by-verse EveryAyah format
  if (reciter.type === 'ayah' && reciter.folderName) {
    const aStr = String(ayah || 1).padStart(3, '0');
    return `https://everyayah.com/data/${reciter.folderName}/${sStr}${aStr}.mp3`;
  }

  // Full Surah MP3 format (MP3Quran.net CDN)
  if (reciter.server) {
    return `${reciter.server}${sStr}.mp3`;
  }

  // Fallback to EveryAyah Alafasy
  const aStr = String(ayah || 1).padStart(3, '0');
  return `https://everyayah.com/data/Alafasy_128kbps/${sStr}${aStr}.mp3`;
}

/**
 * Returns physical high-resolution page image URL (Madani 604 pages)
 */
export function getMushafPageImageUrl(pageNumber: number): string {
  const pStr = String(pageNumber).padStart(3, '0');
  return `https://files.quran.app/hafs/madani/width_1024/page${pStr}.png`;
}

/**
 * Save Surah audio files into Cache Storage for offline playback
 */
export async function cacheSurahForOffline(
  surahNumber: number,
  reciter: Reciter,
  onProgress?: (loaded: number, total: number) => void
): Promise<void> {
  if (typeof window === 'undefined' || !('caches' in window)) {
    throw new Error('المتصفح لا يدعم التخزين المؤقت دون اتصال.');
  }

  const cache = await window.caches.open('quran-audio-cache');
  const surahMeta = SURAHS_METADATA.find((s) => s.id === surahNumber);
  if (!surahMeta) return;

  if (reciter.type === 'surah' && reciter.server) {
    const url = getAudioUrl(reciter, surahNumber);
    const res = await fetch(url);
    if (res.ok) {
      await cache.put(url, res);
      if (onProgress) onProgress(1, 1);
    }
  } else {
    // Verse by verse
    const total = surahMeta.verses_count;
    for (let a = 1; a <= total; a++) {
      const url = getAudioUrl(reciter, surahNumber, a);
      try {
        const res = await fetch(url);
        if (res.ok) {
          await cache.put(url, res);
        }
      } catch {
        // Continue with other verses
      }
      if (onProgress) onProgress(a, total);
    }
  }
}

/**
 * Estimate storage space currently occupied by the application
 */
export async function getStorageEstimate(): Promise<{ usageMB: number; quotaMB: number }> {
  if (typeof navigator !== 'undefined' && navigator.storage && navigator.storage.estimate) {
    try {
      const est = await navigator.storage.estimate();
      const usageMB = Math.round(((est.usage || 0) / (1024 * 1024)) * 10) / 10;
      const quotaMB = Math.round(((est.quota || 0) / (1024 * 1024)) * 10) / 10;
      return { usageMB, quotaMB };
    } catch {
      return { usageMB: 0, quotaMB: 0 };
    }
  }
  return { usageMB: 0, quotaMB: 0 };
}

/**
 * Clear offline storage (IndexedDB + Cache Storage)
 */
export async function clearAllOfflineStorage(): Promise<void> {
  pageCache.clear();
  surahCache.clear();
  tafsirCache.clear();

  if (typeof window !== 'undefined' && 'caches' in window) {
    const keys = await window.caches.keys();
    for (const key of keys) {
      if (key.includes('quran')) {
        await window.caches.delete(key);
      }
    }
  }

  if (typeof window !== 'undefined' && window.indexedDB) {
    window.indexedDB.deleteDatabase(DB_NAME);
  }
}
