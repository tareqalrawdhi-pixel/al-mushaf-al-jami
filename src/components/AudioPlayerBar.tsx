import React, { useState, useRef, useEffect } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Repeat,
  Volume2,
  VolumeX,
  Download,
  User,
  Sliders,
  ChevronDown,
  X,
} from 'lucide-react';
import { Reciter, VerseData, SurahMeta } from '../types/quran';
import { RECITERS_LIST, SURAHS_METADATA } from '../data/quranMetadata';
import { getAudioUrl } from '../services/quranApi';

interface AudioPlayerBarProps {
  currentSurah: SurahMeta;
  currentAyah: VerseData | null;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onNextAyah: () => void;
  onPrevAyah: () => void;
  selectedReciter: Reciter;
  onSelectReciter: (reciter: Reciter) => void;
  onAyahEnded: () => void;
  onTimeUpdate?: (currentTime: number, duration: number) => void;
}

export const AudioPlayerBar: React.FC<AudioPlayerBarProps> = ({
  currentSurah,
  currentAyah,
  isPlaying,
  onTogglePlay,
  onNextAyah,
  onPrevAyah,
  selectedReciter,
  onSelectReciter,
  onAyahEnded,
}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [duration, setDuration] = useState<number>(0);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [repeatMode, setRepeatMode] = useState<'none' | 'ayah' | 'range'>('none');
  const [repeatCount, setRepeatCount] = useState<number>(3);
  const [currentRepeatIteration, setCurrentRepeatIteration] = useState<number>(1);
  const [showRecitersModal, setShowRecitersModal] = useState<boolean>(false);
  const [reciterSearch, setReciterSearch] = useState<string>('');
  const [riwayaFilter, setRiwayaFilter] = useState<string>('all');
  const [isExpanded, setIsExpanded] = useState<boolean>(false);

  // Audio source resolution
  const audioUrl = getAudioUrl(
    selectedReciter,
    currentSurah.id,
    currentAyah?.verse_number || 1
  );

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackSpeed;
    }
  }, [playbackSpeed]);

  useEffect(() => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.play().catch(() => {
        // Autoplay may be blocked by user agent
      });
    } else {
      audioRef.current.pause();
    }
  }, [isPlaying, audioUrl]);

  const handleEnded = () => {
    if (repeatMode === 'ayah') {
      if (currentRepeatIteration < repeatCount) {
        setCurrentRepeatIteration((prev) => prev + 1);
        if (audioRef.current) {
          audioRef.current.currentTime = 0;
          audioRef.current.play();
        }
        return;
      } else {
        setCurrentRepeatIteration(1);
      }
    }
    onAyahEnded();
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    setCurrentTime(val);
    if (audioRef.current) {
      audioRef.current.currentTime = val;
    }
  };

  const formatTime = (secs: number) => {
    if (isNaN(secs)) return '00:00';
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const filteredReciters = RECITERS_LIST.filter((r) => {
    const matchesSearch = r.name.toLowerCase().includes(reciterSearch.toLowerCase()) || r.riwaya.includes(reciterSearch);
    if (riwayaFilter === 'all') return matchesSearch;
    return matchesSearch && r.riwaya.includes(riwayaFilter);
  });

  return (
    <>
      <audio
        ref={audioRef}
        src={audioUrl}
        onTimeUpdate={() => {
          if (audioRef.current) {
            setCurrentTime(audioRef.current.currentTime);
          }
        }}
        onLoadedMetadata={() => {
          if (audioRef.current) {
            setDuration(audioRef.current.duration);
          }
        }}
        onEnded={handleEnded}
      />

      {/* Sticky Bottom Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-30 border-t border-stone-200 dark:border-stone-800 bg-white/95 dark:bg-stone-900/95 backdrop-blur-md shadow-lg transition-colors">
        <div className="max-w-7xl mx-auto px-4 py-2 sm:py-2.5">
          {/* Main Controls Row */}
          <div className="flex items-center justify-between gap-3 sm:gap-6">
            {/* Left Zone: Surah & Ayah & Reciter Info */}
            <div className="flex items-center gap-3 min-w-0">
              <button
                onClick={() => setShowRecitersModal(true)}
                className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 flex items-center justify-center text-emerald-800 dark:text-emerald-300 hover:scale-105 transition shrink-0"
                title="تغيير القارئ أو الرواية"
              >
                <User className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 truncate">
                  <span className="text-sm font-bold text-stone-900 dark:text-stone-100 truncate">
                    سورة {currentSurah.name_arabic}
                  </span>
                  {currentAyah && (
                    <span className="text-xs text-emerald-700 dark:text-emerald-400 font-mono shrink-0">
                      (الآية {currentAyah.verse_number})
                    </span>
                  )}
                </div>
                <button
                  onClick={() => setShowRecitersModal(true)}
                  className="flex items-center gap-1 text-xs text-stone-500 dark:text-stone-400 hover:text-emerald-700 dark:hover:text-emerald-300 truncate transition"
                >
                  <span className="truncate">{selectedReciter.name}</span>
                  <span className="text-stone-400 dark:text-stone-600">·</span>
                  <span className="text-[11px] text-amber-700 dark:text-amber-400 shrink-0 font-medium">
                    {selectedReciter.riwaya}
                  </span>
                  <ChevronDown className="w-3 h-3 shrink-0" />
                </button>
              </div>
            </div>

            {/* Middle Zone: Playback Buttons & Progress */}
            <div className="flex flex-col items-center gap-1 flex-1 max-w-md">
              <div className="flex items-center gap-2 sm:gap-4">
                <button
                  onClick={onPrevAyah}
                  className="p-1.5 rounded-lg text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800 transition"
                  title="الآية السابقة"
                >
                  <SkipForward className="w-4 h-4" />
                </button>

                <button
                  onClick={onTogglePlay}
                  className="w-10 h-10 rounded-full bg-emerald-800 dark:bg-emerald-700 hover:bg-emerald-900 dark:hover:bg-emerald-600 text-white flex items-center justify-center shadow-md hover:scale-105 transition"
                  title={isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}
                >
                  {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current mr-0.5" />}
                </button>

                <button
                  onClick={onNextAyah}
                  className="p-1.5 rounded-lg text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800 transition"
                  title="الآية التالية"
                >
                  <SkipBack className="w-4 h-4" />
                </button>

                {/* Repeat / Memorization Button */}
                <button
                  onClick={() => {
                    if (repeatMode === 'none') setRepeatMode('ayah');
                    else setRepeatMode('none');
                  }}
                  className={`p-1.5 rounded-lg text-xs flex items-center gap-1 transition ${
                    repeatMode === 'ayah'
                      ? 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300 font-semibold'
                      : 'text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800'
                  }`}
                  title="تكرار الآية للحفظ"
                >
                  <Repeat className="w-4 h-4" />
                  {repeatMode === 'ayah' && (
                    <span className="font-mono text-[10px]">
                      {currentRepeatIteration}/{repeatCount}
                    </span>
                  )}
                </button>
              </div>

              {/* Progress Slider on desktop / tablet */}
              <div className="hidden sm:flex items-center gap-2 w-full text-[11px] font-mono text-stone-400">
                <span>{formatTime(currentTime)}</span>
                <input
                  type="range"
                  min="0"
                  max={duration || 1}
                  value={currentTime}
                  onChange={handleSeek}
                  className="flex-1 h-1 bg-stone-200 dark:bg-stone-700 rounded-lg appearance-none cursor-pointer accent-emerald-700"
                />
                <span>{formatTime(duration)}</span>
              </div>
            </div>

            {/* Right Zone: Secondary Options (Speed, Download, Volume) */}
            <div className="flex items-center gap-1 sm:gap-2 shrink-0">
              {/* Playback speed toggle */}
              <button
                onClick={() => {
                  const speeds = [0.75, 1, 1.25, 1.5];
                  const nextIdx = (speeds.indexOf(playbackSpeed) + 1) % speeds.length;
                  setPlaybackSpeed(speeds[nextIdx]);
                }}
                className="px-2 py-1 rounded-md text-xs font-mono font-medium text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 transition"
                title="سرعة التلاوة"
              >
                {playbackSpeed}x
              </button>

              {/* Mute toggle */}
              <button
                onClick={() => {
                  if (audioRef.current) {
                    audioRef.current.muted = !isMuted;
                    setIsMuted(!isMuted);
                  }
                }}
                className="p-1.5 rounded-lg text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800 transition"
              >
                {isMuted ? <VolumeX className="w-4 h-4 text-red-500" /> : <Volume2 className="w-4 h-4" />}
              </button>

              {/* Direct Download of Current Ayah / Surah Audio */}
              <a
                href={audioUrl}
                download={`surah_${currentSurah.id}_ayah_${currentAyah?.verse_number || 1}.mp3`}
                target="_blank"
                rel="noreferrer"
                className="p-1.5 rounded-lg text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800 transition"
                title="تنزيل الملف الصوتي MP3"
              >
                <Download className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Reciter & Riwayat Selection Modal */}
      {showRecitersModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 sm:p-6 backdrop-blur-xs">
          <div className="w-full max-w-xl max-h-[85vh] flex flex-col rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 shadow-2xl overflow-hidden text-right">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950/60">
              <div className="flex items-center gap-2">
                <User className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
                <h3 className="text-base font-bold text-stone-900 dark:text-stone-100">
                  اختر القارئ والرواية
                </h3>
              </div>
              <button
                onClick={() => setShowRecitersModal(false)}
                className="p-1.5 rounded-lg text-stone-400 hover:text-stone-600 dark:hover:text-stone-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Filter Tabs & Search */}
            <div className="p-4 border-b border-stone-200 dark:border-stone-800 space-y-3">
              <input
                type="text"
                placeholder="ابحث عن اسم القارئ أو الرواية..."
                value={reciterSearch}
                onChange={(e) => setReciterSearch(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950 text-stone-900 dark:text-stone-100 focus:outline-emerald-600"
              />

              {/* Riwayat Filter Pills */}
              <div className="flex flex-wrap gap-1.5 text-xs">
                {[
                  { id: 'all', label: 'جميع الروايات' },
                  { id: 'حفص', label: 'حفص عن عاصم' },
                  { id: 'ورش', label: 'ورش عن نافع' },
                  { id: 'قالون', label: 'قالون عن نافع' },
                  { id: 'الدوري', label: 'الدوري عن أبي عمرو' },
                  { id: 'السوسي', label: 'السوسي' },
                  { id: 'شعبة', label: 'شعبة عن عاصم' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setRiwayaFilter(tab.id)}
                    className={`px-3 py-1.5 rounded-lg transition whitespace-nowrap shrink-0 ${
                      riwayaFilter === tab.id
                        ? 'bg-emerald-800 text-white font-medium'
                        : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300 hover:bg-stone-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Reciters List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {filteredReciters.map((reciter) => {
                const isSelected = selectedReciter.id === reciter.id;
                return (
                  <button
                    key={reciter.id}
                    onClick={() => {
                      onSelectReciter(reciter);
                      setShowRecitersModal(false);
                    }}
                    className={`w-full flex items-center justify-between p-3.5 rounded-xl border transition text-right ${
                      isSelected
                        ? 'border-emerald-600 bg-emerald-50/70 dark:bg-emerald-950/30'
                        : 'border-stone-200 dark:border-stone-800 hover:border-stone-300 dark:hover:border-stone-700 bg-stone-50/50 dark:bg-stone-950/30'
                    }`}
                  >
                    <div>
                      <h4 className="text-sm font-bold text-stone-900 dark:text-stone-100">
                        {reciter.name}
                      </h4>
                      <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                        {reciter.description}
                      </p>
                    </div>
                    <div className="text-left shrink-0 mr-3">
                      <span className="text-xs font-medium text-emerald-800 dark:text-emerald-400 block">
                        {reciter.riwaya}
                      </span>
                      <span className="text-[11px] text-stone-400 font-mono">
                        {reciter.type === 'ayah' ? 'آية بآية' : 'سورة كاملة'} · {reciter.quality}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Modal Footer */}
            <div className="p-3 border-t border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950/60 text-center">
              <span className="text-xs text-stone-500">
                المصادر الصوتية الرسمية: مجمع الملك فهد، MP3Quran.net، ومشروع EveryAyah المفتوح
              </span>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
