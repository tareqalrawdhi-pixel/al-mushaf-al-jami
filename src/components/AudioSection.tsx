import React, { useState } from 'react';
import {
  Headphones,
  Play,
  Pause,
  Download,
  Search,
  Filter,
  User,
  CheckCircle,
  Volume2,
} from 'lucide-react';
import { Reciter, SurahMeta } from '../types/quran';
import { RECITERS_LIST, SURAHS_METADATA } from '../data/quranMetadata';
import { getAudioUrl } from '../services/quranApi';

interface AudioSectionProps {
  currentSurah: SurahMeta;
  selectedReciter: Reciter;
  onSelectReciter: (reciter: Reciter) => void;
  isPlaying: boolean;
  onPlaySurah: (surah: SurahMeta, reciter?: Reciter) => void;
  onTogglePlay: () => void;
}

export const AudioSection: React.FC<AudioSectionProps> = ({
  currentSurah,
  selectedReciter,
  onSelectReciter,
  isPlaying,
  onPlaySurah,
  onTogglePlay,
}) => {
  const [searchReciter, setSearchReciter] = useState<string>('');
  const [selectedRiwaya, setSelectedRiwaya] = useState<string>('all');
  const [surahFilter, setSurahFilter] = useState<string>('');
  const [recitersLimit, setRecitersLimit] = useState<number>(24);

  const filteredReciters = RECITERS_LIST.filter((r) => {
    const matchesSearch =
      r.name.toLowerCase().includes(searchReciter.toLowerCase()) ||
      r.riwaya.includes(searchReciter);
    const matchesRiwaya = selectedRiwaya === 'all' || r.riwaya.includes(selectedRiwaya);
    return matchesSearch && matchesRiwaya;
  });

  const displayedReciters = searchReciter ? filteredReciters : filteredReciters.slice(0, recitersLimit);

  const filteredSurahs = SURAHS_METADATA.filter((s) => {
    return (
      s.name_arabic.includes(surahFilter) ||
      s.name_simple.toLowerCase().includes(surahFilter.toLowerCase()) ||
      String(s.id) === surahFilter.trim()
    );
  });

  return (
    <div className="w-full max-w-5xl mx-auto px-4 py-6 space-y-8 text-right pb-28">
      {/* Hero / Header */}
      <div className="p-6 rounded-3xl border border-stone-200 dark:border-stone-800 bg-gradient-to-br from-emerald-900 to-emerald-950 text-white shadow-xl flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-2 text-center md:text-right">
          <span className="text-xs font-semibold text-emerald-300 bg-emerald-800/60 px-3 py-1 rounded-full inline-block">
            منصة الاستماع والتلاوة العالمية
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
            استمع لكبار القراء بمختلف الروايات والقراءات العشر
          </h2>
          <p className="text-xs sm:text-sm text-emerald-100/80 max-w-xl leading-relaxed">
            بث مباشر فوري وسريع من خوادم مجمع الملك فهد و EveryAyah و MP3Quran بأعلى نقاء صوتي، مع دعم التحميل والاستماع أوفلاين.
          </p>
        </div>

        {/* Current Playing Card */}
        <div className="w-full md:w-auto p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/10 shrink-0 text-center md:text-right">
          <span className="text-[11px] text-emerald-300 block font-mono">القارئ الحالي:</span>
          <h4 className="text-base font-bold text-white mt-0.5">{selectedReciter.name}</h4>
          <p className="text-xs text-amber-300 font-medium">{selectedReciter.riwaya}</p>
          <div className="mt-3 flex items-center justify-center md:justify-start gap-2">
            <button
              onClick={onTogglePlay}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-900 text-xs font-bold transition shadow-sm"
            >
              {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
              <span>{isPlaying ? 'إيقاف' : `تشغيل سورة ${currentSurah.name_arabic}`}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Reciters Selection & Riwayah Filters */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-stone-200 dark:border-stone-800 pb-3">
          <div className="flex items-center gap-2">
            <User className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
            <h3 className="text-lg font-bold text-stone-900 dark:text-stone-100">
              اختر القارئ والرواية
            </h3>
          </div>

          {/* Search reciter */}
          <div className="w-full sm:w-64 relative">
            <input
              type="text"
              placeholder="ابحث باسم الشيخ أو الرواية..."
              value={searchReciter}
              onChange={(e) => setSearchReciter(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 focus:outline-emerald-600"
            />
            <Search className="w-4 h-4 text-stone-400 absolute left-2.5 top-2" />
          </div>
        </div>

        {/* Riwayah Segmented Tabs */}
        <div className="flex flex-wrap gap-1.5 text-xs">
          {[
            { id: 'all', label: 'جميع الروايات والقراءات' },
            { id: 'حفص', label: 'حفص عن عاصم' },
            { id: 'ورش', label: 'ورش عن نافع' },
            { id: 'قالون', label: 'قالون عن نافع' },
            { id: 'الدوري', label: 'الدوري عن أبي عمرو' },
            { id: 'السوسي', label: 'السوسي' },
            { id: 'شعبة', label: 'شعبة عن عاصم' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setSelectedRiwaya(tab.id)}
              className={`px-3 py-1.5 rounded-lg transition whitespace-nowrap shrink-0 ${
                selectedRiwaya === tab.id
                  ? 'bg-emerald-800 text-white font-medium shadow-xs'
                  : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-400 hover:bg-stone-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Reciters Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          {displayedReciters.map((reciter) => {
            const isSelected = selectedReciter.id === reciter.id;
            return (
              <div
                key={reciter.id}
                onClick={() => onSelectReciter(reciter)}
                className={`p-4 rounded-2xl border transition cursor-pointer flex flex-col justify-between gap-3 ${
                  isSelected
                    ? 'border-emerald-600 bg-emerald-50/60 dark:bg-emerald-950/30 shadow-xs'
                    : 'border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 hover:border-stone-300'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between">
                    <h4 className="text-base font-bold text-stone-900 dark:text-stone-100">
                      {reciter.name}
                    </h4>
                    {isSelected && <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />}
                  </div>
                  <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-400 block mt-1">
                    رواية: {reciter.riwaya}
                  </span>
                  <p className="text-xs text-stone-500 dark:text-stone-400 mt-1 leading-relaxed">
                    {reciter.description}
                  </p>
                </div>

                <div className="flex items-center justify-between text-[11px] text-stone-400 pt-2 border-t border-stone-100 dark:border-stone-800 font-mono">
                  <span>{reciter.type === 'ayah' ? 'تلاوة آية بآية' : 'تلاوة سور كاملة'}</span>
                  <span>{reciter.quality}</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Show More Reciters Button */}
        {!searchReciter && recitersLimit < filteredReciters.length && (
          <div className="text-center pt-2">
            <button
              onClick={() => setRecitersLimit((prev) => prev + 48)}
              className="px-5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-200 hover:bg-stone-50 text-xs font-semibold shadow-xs transition"
            >
              عرض المزيد من القراء ({filteredReciters.length - recitersLimit} قارئ إضافي)...
            </button>
          </div>
        )}
      </div>

      {/* Surahs Playlist Grid for Selected Reciter */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-stone-200 dark:border-stone-800 pb-3">
          <div className="flex items-center gap-2">
            <Volume2 className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
            <h3 className="text-lg font-bold text-stone-900 dark:text-stone-100">
              قائمة السور — بصوت {selectedReciter.name}
            </h3>
          </div>

          <div className="w-full sm:w-56 relative">
            <input
              type="text"
              placeholder="تصفية السور..."
              value={surahFilter}
              onChange={(e) => setSurahFilter(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 focus:outline-emerald-600"
            />
            <Search className="w-4 h-4 text-stone-400 absolute left-2.5 top-2" />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5">
          {filteredSurahs.map((surah) => {
            const isPlayingThis = isPlaying && currentSurah.id === surah.id;
            const audioUrl = getAudioUrl(selectedReciter, surah.id);

            return (
              <div
                key={surah.id}
                className={`flex items-center justify-between p-3 rounded-xl border transition ${
                  isPlayingThis
                    ? 'border-emerald-600 bg-emerald-50/70 dark:bg-emerald-950/40'
                    : 'border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 hover:border-stone-300'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-6 font-mono text-xs text-stone-400 text-left">
                    {surah.id}
                  </span>
                  <div className="truncate">
                    <h5 className="text-sm font-bold text-stone-900 dark:text-stone-100 truncate">
                      سورة {surah.name_arabic}
                    </h5>
                    <span className="text-[11px] text-stone-400 block font-mono">
                      {surah.verses_count} آية
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => onPlaySurah(surah, selectedReciter)}
                    className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 transition"
                    title={isPlayingThis ? 'إيقاف' : 'تشغيل'}
                  >
                    {isPlayingThis ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
                  </button>

                  <a
                    href={audioUrl}
                    download={`Surah_${surah.id}_${selectedReciter.id}.mp3`}
                    target="_blank"
                    rel="noreferrer"
                    className="p-2 rounded-lg text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 transition"
                    title="تنزيل MP3"
                  >
                    <Download className="w-4 h-4" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
