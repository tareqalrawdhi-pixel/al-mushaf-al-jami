import React, { useState, useEffect, useRef } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Bookmark as BookmarkIcon,
  BookOpen,
  Volume2,
  Copy,
  Check,
  ZoomIn,
  ZoomOut,
  Eye,
  Columns2,
  FileText,
  Palette,
  Image as ImageIcon,
  Compass,
  Share2,
  Info,
} from 'lucide-react';
import { VerseData, PageData, SurahMeta, ReadingMode, ReaderTheme, Bookmark } from '../types/quran';
import { SURAHS_METADATA } from '../data/quranMetadata';
import { fetchPageVerses, getMushafPageImageUrl } from '../services/quranApi';

interface MushafReaderProps {
  currentPage: number;
  onPageChange: (page: number) => void;
  readingMode: ReadingMode;
  setReadingMode: (mode: ReadingMode) => void;
  theme: ReaderTheme;
  playingAyahKey: string | null;
  onPlayAyah: (surah: SurahMeta, ayah: VerseData) => void;
  onOpenTafsir: (surah: SurahMeta, ayah: VerseData) => void;
  onOpenShare: (surah: SurahMeta, ayah: VerseData) => void;
  bookmarks: Bookmark[];
  onToggleBookmark: (surah: SurahMeta, ayah: VerseData) => void;
}

export const MushafReader: React.FC<MushafReaderProps> = ({
  currentPage,
  onPageChange,
  readingMode,
  setReadingMode,
  theme,
  playingAyahKey,
  onPlayAyah,
  onOpenTafsir,
  onOpenShare,
  bookmarks,
  onToggleBookmark,
}) => {
  const [pageData, setPageData] = useState<PageData | null>(null);
  const [secondPageData, setSecondPageData] = useState<PageData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [fontSize, setFontSize] = useState<number>(23);
  const [twoPagesView, setTwoPagesView] = useState<boolean>(false);
  const [selectedAyah, setSelectedAyah] = useState<VerseData | null>(null);
  const [copiedAyahKey, setCopiedAyahKey] = useState<string | null>(null);
  const [wakeLockActive, setWakeLockActive] = useState<boolean>(false);
  const [showTajweedLegend, setShowTajweedLegend] = useState<boolean>(true);
  const wakeLockRef = useRef<any>(null);

  // Load current page
  useEffect(() => {
    let active = true;
    setLoading(true);

    const load = async () => {
      try {
        const data = await fetchPageVerses(currentPage);
        if (active) setPageData(data);

        // If two-page view is on desktop and page < 604
        if (twoPagesView && currentPage < 604) {
          const second = await fetchPageVerses(currentPage + 1);
          if (active) setSecondPageData(second);
        } else {
          if (active) setSecondPageData(null);
        }
      } catch {
        // Handled in service
      } finally {
        if (active) setLoading(false);
      }
    };

    load();

    return () => {
      active = false;
    };
  }, [currentPage, twoPagesView]);

  // Screen Wake Lock API
  useEffect(() => {
    const requestWakeLock = async () => {
      if ('wakeLock' in navigator && wakeLockActive) {
        try {
          wakeLockRef.current = await (navigator as any).wakeLock.request('screen');
        } catch {
          setWakeLockActive(false);
        }
      } else if (wakeLockRef.current) {
        wakeLockRef.current.release().catch(() => {});
        wakeLockRef.current = null;
      }
    };

    requestWakeLock();

    return () => {
      if (wakeLockRef.current) {
        wakeLockRef.current.release().catch(() => {});
      }
    };
  }, [wakeLockActive]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowLeft') {
        if (currentPage < 604) onPageChange(currentPage + (twoPagesView ? 2 : 1));
      } else if (e.key === 'ArrowRight') {
        if (currentPage > 1) onPageChange(currentPage - (twoPagesView ? 2 : 1));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentPage, twoPagesView, onPageChange]);

  const handleCopyAyah = (verse: VerseData, surah: SurahMeta) => {
    const text = `﴿ ${verse.text_uthmani} ﴾ [سورة ${surah.name_arabic}: ${verse.verse_number}]`;
    navigator.clipboard.writeText(text);
    setCopiedAyahKey(verse.verse_key);
    setTimeout(() => setCopiedAyahKey(null), 2000);
  };

  const currentSurah = pageData?.surahs_on_page[0] || SURAHS_METADATA[0];

  const isBookmarked = (verseKey: string) => {
    return bookmarks.some((b) => b.verse_key === verseKey);
  };

  // Render a Single Mushaf Page with Authentic Ornate Golden Frame
  const renderFramedMushafPage = (data: PageData, pageNum: number) => {
    const pageSurah = data.surahs_on_page[0] || currentSurah;

    // Group verses by Surah to render Surah Headers & Bismillah correctly
    const versesBySurah: { surah: SurahMeta; verses: VerseData[] }[] = [];
    data.verses.forEach((v) => {
      const sMeta = SURAHS_METADATA.find((s) => s.id === v.surah_number);
      if (!sMeta) return;
      let group = versesBySurah.find((g) => g.surah.id === sMeta.id);
      if (!group) {
        group = { surah: sMeta, verses: [] };
        versesBySurah.push(group);
      }
      group.verses.push(v);
    });

    return (
      <div className="flex-1 flex flex-col p-2 sm:p-4">
        {/* Authentic Golden & Emerald Outer Border */}
        <div className="relative rounded-2xl border-4 border-[#B48825] dark:border-[#8E6D24] p-2.5 sm:p-3.5 shadow-md bg-inherit flex flex-col justify-between flex-1 min-h-[580px]">
          {/* Inner Thin Border Line */}
          <div className="border border-[#D4AF37]/70 dark:border-[#B48825]/50 rounded-xl p-3 sm:p-5 flex flex-col justify-between flex-1">
            {/* Top Header of Page inside Frame */}
            <div className="flex items-center justify-between pb-2.5 border-b border-[#D4AF37]/40 dark:border-[#D4AF37]/20 text-xs font-semibold text-stone-700 dark:text-stone-300 select-none">
              <span className="font-quran text-sm text-[#855B0A] dark:text-[#E6C66D]">
                سُورَةُ {pageSurah.name_arabic}
              </span>
              <span className="font-quran text-xs text-stone-500 dark:text-stone-400">
                الجُزْءُ {data.juz_number}
              </span>
            </div>

            {/* Main Content Area */}
            <div className="flex-1 py-4 flex flex-col justify-center">
              {readingMode === 'scanned_mushaf' ? (
                <div className="flex justify-center items-center">
                  <img
                    src={getMushafPageImageUrl(pageNum)}
                    alt={`صفحة المصحف ${pageNum}`}
                    className="max-h-[75vh] w-auto rounded-lg object-contain"
                    loading="lazy"
                  />
                </div>
              ) : (
                <div className="space-y-4">
                  {versesBySurah.map(({ surah, verses }) => {
                    const isFirstVerseInSurah = verses[0]?.verse_number === 1;

                    return (
                      <div key={surah.id} className="space-y-3">
                        {/* Surah Header Ornamental Banner if Surah begins on this page */}
                        {isFirstVerseInSurah && (
                          <div className="relative text-center my-4 py-2 px-4 rounded-xl border border-[#D4AF37] dark:border-[#967420] bg-gradient-to-r from-[#FBF2D5] via-[#E8F5E9] to-[#FBF2D5] dark:from-stone-900 dark:via-emerald-950/40 dark:to-stone-900 shadow-xs">
                            <div className="flex items-center justify-between text-[11px] text-amber-900 dark:text-amber-300 font-medium">
                              <span>{surah.revelation_place === 'makkah' ? 'مَكِّيَّة' : 'مَدَنِيَّة'}</span>
                              <h3 className="text-lg sm:text-xl font-bold font-quran text-stone-900 dark:text-stone-100">
                                سُورَةُ {surah.name_arabic}
                              </h3>
                              <span>{surah.verses_count} آيات</span>
                            </div>
                          </div>
                        )}

                        {/* Bismillah Banner (Every surah except At-Tawbah 9 and Surah 1 verse 1) */}
                        {isFirstVerseInSurah && surah.id !== 9 && surah.id !== 1 && (
                          <div className="text-center py-1">
                            <span className="font-quran text-base sm:text-lg text-stone-800 dark:text-stone-200 font-medium">
                              بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ
                            </span>
                          </div>
                        )}

                        {/* Verses Flow with 15-line styling */}
                        <div
                          className={`text-justify leading-loose font-quran select-text ${
                            readingMode === 'tajweed' ? 'tajweed-text' : ''
                          }`}
                          style={{ fontSize: `${fontSize}px` }}
                        >
                          {verses.map((verse) => {
                            const isPlaying = playingAyahKey === verse.verse_key;
                            const isSelected = selectedAyah?.verse_key === verse.verse_key;

                            return (
                              <span
                                key={verse.verse_key}
                                onClick={() => setSelectedAyah(isSelected ? null : verse)}
                                className={`inline transition-colors rounded-md px-1 py-0.5 cursor-pointer ${
                                  isPlaying
                                    ? 'bg-amber-200 dark:bg-amber-900/60 text-emerald-950 dark:text-amber-100 shadow-xs ring-1 ring-amber-400'
                                    : isSelected
                                    ? 'bg-emerald-100/80 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200 ring-1 ring-emerald-400'
                                    : 'hover:bg-amber-50 dark:hover:bg-stone-800/60'
                                }`}
                              >
                                {readingMode === 'tajweed' && verse.text_uthmani_tajweed ? (
                                  <span
                                    dangerouslySetInnerHTML={{
                                      __html: verse.text_uthmani_tajweed,
                                    }}
                                  />
                                ) : (
                                  <span>{verse.text_uthmani}</span>
                                )}
                                <span className="inline-block mx-1.5 text-[#B48825] dark:text-[#E6C66D] font-mono text-xs sm:text-sm align-middle select-none">
                                  ﴿{verse.verse_number}﴾
                                </span>
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Bottom Footer inside Frame — Individual Page Number */}
            <div className="pt-2 border-t border-[#D4AF37]/40 dark:border-[#D4AF37]/20 text-center select-none">
              <span className="font-mono font-bold text-xs sm:text-sm text-stone-800 dark:text-stone-200 tabular-nums">
                — {pageNum} —
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="w-full flex flex-col items-center pb-24">
      {/* Top Utility Ribbon */}
      <div className="w-full max-w-5xl px-4 py-2 flex flex-wrap items-center justify-between gap-3 text-xs border-b border-stone-200 dark:border-stone-800 bg-stone-100/60 dark:bg-stone-900/60 rounded-b-xl mb-4">
        {/* Left: Juz, Surah, Page Quick Info */}
        <div className="flex items-center gap-2 text-stone-600 dark:text-stone-300">
          <Compass className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
          <span className="font-semibold text-stone-800 dark:text-stone-100">
            سورة {currentSurah.name_arabic}
          </span>
          <span>·</span>
          <span>الجزء {pageData?.juz_number || 1}</span>
          <span>·</span>
          <span>صفحة {currentPage}</span>
        </div>

        {/* Center: Mode Selectors */}
        <div className="flex items-center gap-1 p-0.5 bg-stone-200/80 dark:bg-stone-800 rounded-lg">
          <button
            onClick={() => setReadingMode('madani_page')}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-md transition ${
              readingMode === 'madani_page'
                ? 'bg-white dark:bg-stone-900 text-emerald-800 dark:text-emerald-400 font-bold shadow-xs'
                : 'text-stone-600 dark:text-stone-400'
            }`}
            title="مصحف المدينة المنورة (المطابق لصفحات المصحف الورقي)"
          >
            <FileText className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">مصحف المدينة</span>
          </button>

          <button
            onClick={() => setReadingMode('tajweed')}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-md transition ${
              readingMode === 'tajweed'
                ? 'bg-white dark:bg-stone-900 text-emerald-800 dark:text-emerald-400 font-bold shadow-xs'
                : 'text-stone-600 dark:text-stone-400'
            }`}
            title="مصحف التجويد الملون مع دليل الأحكام"
          >
            <Palette className="w-3.5 h-3.5 text-amber-600" />
            <span className="hidden sm:inline">التجويد الملون</span>
          </button>

          <button
            onClick={() => setReadingMode('flexible')}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-md transition ${
              readingMode === 'flexible'
                ? 'bg-white dark:bg-stone-900 text-emerald-800 dark:text-emerald-400 font-bold shadow-xs'
                : 'text-stone-600 dark:text-stone-400'
            }`}
            title="القراءة المرنة القابلة لتكبير الخط"
          >
            <Eye className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">قراءة مرنة</span>
          </button>

          <button
            onClick={() => setReadingMode('scanned_mushaf')}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-md transition ${
              readingMode === 'scanned_mushaf'
                ? 'bg-white dark:bg-stone-900 text-emerald-800 dark:text-emerald-400 font-bold shadow-xs'
                : 'text-stone-600 dark:text-stone-400'
            }`}
            title="المصحف المصوّر عالي الدقة"
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">المصحف المصور</span>
          </button>
        </div>

        {/* Right: Two-page view, Font Size & Wake Lock */}
        <div className="flex items-center gap-2">
          {/* Two Pages View Toggle (Desktop only) */}
          <button
            onClick={() => setTwoPagesView(!twoPagesView)}
            className={`hidden lg:flex items-center gap-1 p-1.5 rounded-lg border transition ${
              twoPagesView
                ? 'border-emerald-600 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 font-semibold'
                : 'border-stone-300 dark:border-stone-700 text-stone-500'
            }`}
            title="عرض صفحتين متقابلتين كالمصحف الحقيقي"
          >
            <Columns2 className="w-3.5 h-3.5" />
            <span className="text-[11px]">صفحتان</span>
          </button>

          {/* Font Resizing */}
          {readingMode !== 'scanned_mushaf' && (
            <div className="flex items-center gap-1 border border-stone-200 dark:border-stone-700 rounded-lg p-0.5 bg-white dark:bg-stone-900">
              <button
                onClick={() => setFontSize((prev) => Math.min(prev + 2, 38))}
                className="p-1 hover:text-emerald-700 dark:hover:text-emerald-400"
                title="تكبير الخط"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setFontSize((prev) => Math.max(prev - 2, 17))}
                className="p-1 hover:text-emerald-700 dark:hover:text-emerald-400"
                title="تصغير الخط"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Wake Lock Screen Awake Toggle */}
          <button
            onClick={() => setWakeLockActive(!wakeLockActive)}
            className={`p-1.5 rounded-lg text-xs flex items-center gap-1 border transition ${
              wakeLockActive
                ? 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800'
                : 'border-stone-200 dark:border-stone-800 text-stone-500'
            }`}
            title="إبقاء الشاشة مضاءة أثناء التلاوة والقراءة"
          >
            <span>{wakeLockActive ? 'يقظة' : 'قفل'}</span>
          </button>
        </div>
      </div>

      {/* Floating Selected Ayah Action Bar */}
      {selectedAyah && (
        <div className="w-full max-w-4xl px-4 my-2 sticky top-18 z-20">
          <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-2xl bg-emerald-900 text-white shadow-xl border border-emerald-700/60">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-sm">
                الآية {selectedAyah.verse_number} (سورة {SURAHS_METADATA.find((s) => s.id === selectedAyah.surah_number)?.name_arabic})
              </span>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <button
                onClick={() => {
                  const s = SURAHS_METADATA.find((s) => s.id === selectedAyah.surah_number) || currentSurah;
                  onPlayAyah(s, selectedAyah);
                }}
                className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-xs font-semibold transition"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>تشغيل الآية</span>
              </button>

              <button
                onClick={() => {
                  const s = SURAHS_METADATA.find((s) => s.id === selectedAyah.surah_number) || currentSurah;
                  onOpenTafsir(s, selectedAyah);
                }}
                className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold transition"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>التفسير والمعاني</span>
              </button>

              <button
                onClick={() => {
                  const s = SURAHS_METADATA.find((s) => s.id === selectedAyah.surah_number) || currentSurah;
                  onOpenShare(s, selectedAyah);
                }}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-sky-700 hover:bg-sky-600 text-white text-xs font-semibold transition"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>مشاركة</span>
              </button>

              <button
                onClick={() => {
                  const s = SURAHS_METADATA.find((s) => s.id === selectedAyah.surah_number) || currentSurah;
                  onToggleBookmark(s, selectedAyah);
                }}
                className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold transition ${
                  isBookmarked(selectedAyah.verse_key)
                    ? 'bg-amber-400 text-stone-900 font-bold'
                    : 'bg-emerald-800 hover:bg-emerald-700'
                }`}
              >
                <BookmarkIcon className="w-3.5 h-3.5" />
                <span>{isBookmarked(selectedAyah.verse_key) ? 'محفوظة' : 'حفظ كعلامة'}</span>
              </button>

              <button
                onClick={() => {
                  const s = SURAHS_METADATA.find((s) => s.id === selectedAyah.surah_number) || currentSurah;
                  handleCopyAyah(selectedAyah, s);
                }}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-800 hover:bg-emerald-700 text-xs transition"
              >
                {copiedAyahKey === selectedAyah.verse_key ? (
                  <Check className="w-3.5 h-3.5 text-amber-300" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedAyahKey === selectedAyah.verse_key ? 'تم النسخ' : 'نسخ'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Layout Container with Optional Tajweed Side Legend */}
      <div className="w-full max-w-6xl px-2 sm:px-4 flex flex-col lg:flex-row items-start gap-4 justify-center">
        {/* Main Mushaf Frame */}
        <div
          className={`flex-1 w-full rounded-3xl transition-colors overflow-hidden ${
            theme === 'light'
              ? 'bg-[#FBF9F5] text-stone-900'
              : theme === 'sepia'
              ? 'bg-[#F5EEDC] text-stone-900'
              : 'bg-[#121820] text-stone-100'
          }`}
        >
          {loading ? (
            <div className="flex flex-col items-center justify-center min-h-[500px] gap-3 text-stone-500">
              <div className="w-8 h-8 border-3 border-emerald-700 border-t-transparent rounded-full animate-spin" />
              <p className="text-sm">جارٍ تحميل صفحة المصحف الشريف...</p>
            </div>
          ) : twoPagesView && secondPageData ? (
            /* Two Pages Spread (Right: Page, Left: Page + 1) with individual page numbers */
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-2 sm:p-4">
              {pageData && renderFramedMushafPage(pageData, currentPage)}
              {renderFramedMushafPage(secondPageData, currentPage + 1)}
            </div>
          ) : (
            /* Single Framed Page View */
            pageData && renderFramedMushafPage(pageData, currentPage)
          )}
        </div>

        {/* Tajweed Color Guide Legend (Sidebar on large screens / panel in Tajweed mode) */}
        {readingMode === 'tajweed' && (
          <div className="w-full lg:w-64 p-4 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white/95 dark:bg-stone-900/95 shadow-md space-y-3 shrink-0">
            <div className="flex items-center justify-between pb-2 border-b border-stone-200 dark:border-stone-800">
              <div className="flex items-center gap-1.5 text-xs font-bold text-stone-900 dark:text-stone-100">
                <Palette className="w-4 h-4 text-amber-600" />
                <span>دليل أحكام التجويد</span>
              </div>
              <button
                onClick={() => setShowTajweedLegend(!showTajweedLegend)}
                className="text-[11px] text-stone-400 hover:text-stone-600"
              >
                {showTajweedLegend ? 'إخفاء' : 'إظهار'}
              </button>
            </div>

            {showTajweedLegend && (
              <div className="space-y-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="w-3.5 h-3.5 rounded-full bg-red-600 shrink-0" />
                  <span className="font-semibold text-stone-800 dark:text-stone-200">المد اللازم</span>
                  <span className="text-[11px] text-stone-400 font-mono">(6 حركات)</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-3.5 h-3.5 rounded-full bg-orange-600 shrink-0" />
                  <span className="font-semibold text-stone-800 dark:text-stone-200">المد الواجب / الجائز</span>
                  <span className="text-[11px] text-stone-400 font-mono">(4-5 حركات)</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-3.5 h-3.5 rounded-full bg-amber-500 shrink-0" />
                  <span className="font-semibold text-stone-800 dark:text-stone-200">المد الطبيعي</span>
                  <span className="text-[11px] text-stone-400 font-mono">(حركتان)</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-3.5 h-3.5 rounded-full bg-green-600 shrink-0" />
                  <span className="font-semibold text-stone-800 dark:text-stone-200">الغنة والإخفاء</span>
                  <span className="text-[11px] text-stone-400 font-mono">(حركتان)</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-3.5 h-3.5 rounded-full bg-sky-500 shrink-0" />
                  <span className="font-semibold text-stone-800 dark:text-stone-200">القلقلة</span>
                  <span className="text-[11px] text-stone-400">(قطب جد)</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-3.5 h-3.5 rounded-full bg-blue-600 shrink-0" />
                  <span className="font-semibold text-stone-800 dark:text-stone-200">الإقلاب</span>
                  <span className="text-[11px] text-stone-400">(قلب ن ميماً)</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-3.5 h-3.5 rounded-full bg-slate-400 shrink-0" />
                  <span className="font-semibold text-stone-800 dark:text-stone-200">ما لا يلفظ</span>
                  <span className="text-[11px] text-stone-400">(همزة وصل/لام شمسية)</span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Page Navigation Controls */}
      <div className="w-full max-w-xl px-4 mt-6 flex items-center justify-between gap-4">
        {/* Next Page Button (in RTL: Left arrow = next) */}
        <button
          onClick={() => onPageChange(Math.min(currentPage + (twoPagesView ? 2 : 1), 604))}
          disabled={currentPage >= 604}
          className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 text-stone-800 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 transition disabled:opacity-40 text-xs font-semibold shadow-xs"
        >
          <ChevronRight className="w-4 h-4" />
          <span>الصفحة التالية</span>
        </button>

        {/* Page Direct Slider / Input */}
        <div className="flex items-center gap-2 text-xs">
          <span>ص</span>
          <input
            type="number"
            min="1"
            max="604"
            value={currentPage}
            onChange={(e) => {
              const val = Number(e.target.value);
              if (val >= 1 && val <= 604) onPageChange(val);
            }}
            className="w-14 px-2 py-1 text-center font-mono font-bold rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100"
          />
          <span className="text-stone-400">من 604</span>
        </div>

        {/* Previous Page Button (in RTL: Right arrow = previous) */}
        <button
          onClick={() => onPageChange(Math.max(currentPage - (twoPagesView ? 2 : 1), 1))}
          disabled={currentPage <= 1}
          className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 text-stone-800 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 transition disabled:opacity-40 text-xs font-semibold shadow-xs"
        >
          <span>الصفحة السابقة</span>
          <ChevronLeft className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
