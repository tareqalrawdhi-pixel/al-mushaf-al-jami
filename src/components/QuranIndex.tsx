import React, { useState } from 'react';
import {
  Search,
  BookOpen,
  Volume2,
  Download,
  Bookmark as BookmarkIcon,
  Trash2,
  FileText,
  Compass,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { SurahMeta, Bookmark } from '../types/quran';
import { SURAHS_METADATA, JUZS_METADATA, RECITERS_LIST } from '../data/quranMetadata';
import { normalizeArabicText, getAudioUrl } from '../services/quranApi';

interface QuranIndexProps {
  onSelectSurah: (surah: SurahMeta) => void;
  onSelectPage: (page: number) => void;
  onPlaySurah: (surah: SurahMeta) => void;
  bookmarks: Bookmark[];
  onRemoveBookmark: (id: string) => void;
}

export const QuranIndex: React.FC<QuranIndexProps> = ({
  onSelectSurah,
  onSelectPage,
  onPlaySurah,
  bookmarks,
  onRemoveBookmark,
}) => {
  const [indexTab, setIndexTab] = useState<'surahs' | 'juzs' | 'pages' | 'bookmarks'>('surahs');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const normalizedQuery = normalizeArabicText(searchQuery);

  // Filter surahs
  const filteredSurahs = SURAHS_METADATA.filter((s) => {
    if (!normalizedQuery) return true;
    const nameNorm = normalizeArabicText(s.name_arabic);
    const simpleNorm = s.name_simple.toLowerCase();
    const idMatch = String(s.id) === searchQuery.trim();
    return nameNorm.includes(normalizedQuery) || simpleNorm.includes(searchQuery.toLowerCase()) || idMatch;
  });

  return (
    <div className="w-full max-w-5xl mx-auto px-4 py-6 space-y-6 text-right pb-28">
      {/* Header & Search */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-stone-900 dark:text-stone-100">
              فهرس القرآن الكريم والبحث السريع
            </h2>
            <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
              استعراض الـ 114 سورة والـ 30 جزءاً، أو القفز المباشر بالصفحة، مع البحث الفوري بدون تشكيل.
            </p>
          </div>
        </div>

        {/* Search Bar */}
        <div className="relative">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث باسم السورة (مثلاً: الكهف، البقرة)، أو برقمها (1-114)..."
            className="w-full pl-10 pr-11 py-3 text-sm rounded-2xl border border-stone-300 dark:border-stone-800 bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 focus:outline-emerald-600 shadow-xs"
          />
          <Search className="w-5 h-5 text-stone-400 absolute right-4 top-3.5" />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute left-4 top-3.5 text-xs text-stone-400 hover:text-stone-600 dark:hover:text-stone-200"
            >
              مسح
            </button>
          )}
        </div>

        {/* Index Category Segmented Tabs */}
        <div className="flex flex-wrap gap-1.5 p-1 bg-stone-200/80 dark:bg-stone-800 rounded-xl">
          <button
            onClick={() => setIndexTab('surahs')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition ${
              indexTab === 'surahs'
                ? 'bg-white dark:bg-stone-900 text-emerald-800 dark:text-emerald-400 shadow-xs'
                : 'text-stone-600 dark:text-stone-400 hover:text-stone-900'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>فهرس السور (114)</span>
          </button>

          <button
            onClick={() => setIndexTab('juzs')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition ${
              indexTab === 'juzs'
                ? 'bg-white dark:bg-stone-900 text-emerald-800 dark:text-emerald-400 shadow-xs'
                : 'text-stone-600 dark:text-stone-400 hover:text-stone-900'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            <span>فهرس الأجزاء (30)</span>
          </button>

          <button
            onClick={() => setIndexTab('pages')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition ${
              indexTab === 'pages'
                ? 'bg-white dark:bg-stone-900 text-emerald-800 dark:text-emerald-400 shadow-xs'
                : 'text-stone-600 dark:text-stone-400 hover:text-stone-900'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>الانتقال برقم الصفحة</span>
          </button>

          <button
            onClick={() => setIndexTab('bookmarks')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition ${
              indexTab === 'bookmarks'
                ? 'bg-white dark:bg-stone-900 text-amber-700 dark:text-amber-400 shadow-xs'
                : 'text-stone-600 dark:text-stone-400 hover:text-stone-900'
            }`}
          >
            <BookmarkIcon className="w-3.5 h-3.5 text-amber-600" />
            <span>العلامات المرجعية ({bookmarks.length})</span>
          </button>
        </div>
      </div>

      {/* 1. Surahs List */}
      {indexTab === 'surahs' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredSurahs.map((surah) => {
            const defaultReciter = RECITERS_LIST[0];
            const audioUrl = getAudioUrl(defaultReciter, surah.id);

            return (
              <div
                key={surah.id}
                className="group p-4 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 hover:border-emerald-600 dark:hover:border-emerald-500 transition shadow-xs flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-stone-100 dark:bg-stone-800 flex items-center justify-center font-mono font-bold text-sm text-stone-700 dark:text-stone-300">
                      {surah.id}
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-stone-900 dark:text-stone-100">
                        سورة {surah.name_arabic}
                      </h3>
                      <p className="text-xs text-stone-500 dark:text-stone-400">
                        {surah.name_simple} · {surah.verses_count} آيات
                      </p>
                    </div>
                  </div>
                  <div className="text-left text-xs text-stone-500">
                    <span className="block font-medium">
                      {surah.revelation_place === 'makkah' ? 'مكية' : 'مدنية'}
                    </span>
                    <span className="text-[11px] font-mono text-stone-400">
                      ص {surah.start_page}
                    </span>
                  </div>
                </div>

                {/* Quick Action Buttons */}
                <div className="flex items-center gap-1.5 pt-2 border-t border-stone-100 dark:border-stone-800/80 text-xs">
                  <button
                    onClick={() => onSelectSurah(surah)}
                    className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 font-medium transition"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>قراءة</span>
                  </button>

                  <button
                    onClick={() => onPlaySurah(surah)}
                    className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 hover:bg-amber-100 font-medium transition"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>استماع</span>
                  </button>

                  <a
                    href={audioUrl}
                    download={`Surah_${surah.id}_${surah.name_simple}.mp3`}
                    target="_blank"
                    rel="noreferrer"
                    className="p-1.5 rounded-lg border border-stone-200 dark:border-stone-800 text-stone-500 hover:text-stone-900 dark:hover:text-stone-200 transition"
                    title="تنزيل السورة كاملة MP3"
                  >
                    <Download className="w-4 h-4" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 2. Ajza' List */}
      {indexTab === 'juzs' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          {JUZS_METADATA.map((juz) => (
            <div
              key={juz.juz_number}
              onClick={() => onSelectPage(juz.start_page)}
              className="p-4 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 hover:border-emerald-600 transition shadow-xs cursor-pointer flex items-center justify-between group"
            >
              <div>
                <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100 group-hover:text-emerald-700 transition">
                  {juz.name}
                </h3>
                <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
                  يبدأ من سورة {juz.start_surah_name} (آية {juz.start_ayah})
                </p>
              </div>
              <div className="text-left shrink-0">
                <span className="font-mono text-xs font-bold text-emerald-800 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-1 rounded-md">
                  ص {juz.start_page}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 3. Direct Page Selector */}
      {indexTab === 'pages' && (
        <div className="p-6 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 space-y-4">
          <h3 className="text-base font-bold text-stone-900 dark:text-stone-100">
            الانتقال المباشر لأي صفحة (من 1 إلى 604)
          </h3>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            انقر على أي صفحة لفتحها مباشرة في وضع القراءة المطابق لمصحف المدينة.
          </p>

          <div className="grid grid-cols-6 sm:grid-cols-10 md:grid-cols-12 gap-1.5 max-h-[450px] overflow-y-auto p-2 border border-stone-100 dark:border-stone-800 rounded-xl">
            {Array.from({ length: 604 }, (_, i) => i + 1).map((pageNum) => (
              <button
                key={pageNum}
                onClick={() => onSelectPage(pageNum)}
                className="py-2 text-xs font-mono font-medium rounded-lg border border-stone-200 dark:border-stone-800 hover:border-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-stone-800 dark:text-stone-200 transition"
              >
                {pageNum}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 4. Bookmarks List */}
      {indexTab === 'bookmarks' && (
        <div className="space-y-3">
          {bookmarks.length === 0 ? (
            <div className="p-12 text-center rounded-2xl border border-dashed border-stone-300 dark:border-stone-800 text-stone-400 space-y-2">
              <BookmarkIcon className="w-8 h-8 mx-auto text-stone-300" />
              <p className="text-sm font-medium">لا توجد علامات مرجعية محفوظة بعد.</p>
              <p className="text-xs">
                أثناء القراءة، اضغط على أي آية واختر "حفظ كعلامة" للرجوع إليها لاحقاً.
              </p>
            </div>
          ) : (
            bookmarks.map((b) => (
              <div
                key={b.id}
                className="p-4 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 flex items-center justify-between gap-4 shadow-xs"
              >
                <div
                  onClick={() => onSelectPage(b.page_number)}
                  className="cursor-pointer flex-1"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-stone-900 dark:text-stone-100">
                      سورة {b.surah_name} · الآية {b.ayah_number}
                    </span>
                    <span className="text-xs font-mono text-emerald-800 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded">
                      صفحة {b.page_number}
                    </span>
                  </div>
                  <p className="font-quran text-sm text-stone-600 dark:text-stone-300 mt-2 line-clamp-1">
                    ﴿ {b.verse_text} ﴾
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onSelectPage(b.page_number)}
                    className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 text-xs font-semibold"
                    title="الذهاب للصفحة"
                  >
                    فتح
                  </button>

                  <button
                    onClick={() => onRemoveBookmark(b.id)}
                    className="p-2 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition"
                    title="حذف العلامة"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
