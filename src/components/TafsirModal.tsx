import React, { useState, useEffect } from 'react';
import { X, Copy, Check, Play, BookOpen, Layers } from 'lucide-react';
import { VerseData, SurahMeta } from '../types/quran';
import { TAFSIR_SOURCES } from '../data/quranMetadata';
import { fetchAyahTafsir } from '../services/quranApi';

interface TafsirModalProps {
  isOpen: boolean;
  onClose: () => void;
  ayah: VerseData | null;
  surah: SurahMeta | null;
  onPlayFromAyah?: (ayah: VerseData) => void;
}

export const TafsirModal: React.FC<TafsirModalProps> = ({
  isOpen,
  onClose,
  ayah,
  surah,
  onPlayFromAyah,
}) => {
  const [selectedTafsirId, setSelectedTafsirId] = useState<string>('muyassar');
  const [tafsirText, setTafsirText] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);

  useEffect(() => {
    if (!isOpen || !ayah || !surah) return;

    let isMounted = true;
    setLoading(true);

    fetchAyahTafsir(surah.id, ayah.verse_number, selectedTafsirId)
      .then((res) => {
        if (isMounted) {
          setTafsirText(res.text);
          setLoading(false);
        }
      })
      .catch(() => {
        if (isMounted) {
          setTafsirText('تعذر جلب التفسير حالياً. يرجى التحقق من الاتصال بالإنترنت.');
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen, ayah, surah, selectedTafsirId]);

  if (!isOpen || !ayah || !surah) return null;

  const handleCopy = () => {
    const fullText = `﴿ ${ayah.text_uthmani} ﴾ [سورة ${surah.name_arabic}: ${ayah.verse_number}]\n\n${tafsirText}`;
    navigator.clipboard.writeText(fullText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 sm:p-6 backdrop-blur-xs">
      <div className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 shadow-2xl overflow-hidden text-right">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950/60">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
            <div>
              <h3 className="text-base font-bold text-stone-900 dark:text-stone-100">
                التفسير ومعاني الكلمات
              </h3>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                سورة {surah.name_arabic} · الآية {ayah.verse_number} · صفحة {ayah.page_number}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 hover:bg-stone-200/50 dark:hover:bg-stone-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {/* Ayah Text Card */}
          <div className="p-4 sm:p-5 rounded-xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/70 dark:border-amber-900/40 text-center">
            <p className="font-quran text-xl sm:text-2xl leading-loose text-stone-900 dark:text-amber-100/90 font-medium select-text">
              ﴿ {ayah.text_uthmani} ﴾
            </p>
          </div>

          {/* Tafsir Source Selector Tabs */}
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-medium text-stone-500 dark:text-stone-400 mb-2">
              <Layers className="w-3.5 h-3.5" />
              <span>اختر التفسير أو المعجم:</span>
            </div>
            <div className="flex flex-wrap gap-1.5 p-1 bg-stone-100 dark:bg-stone-800/80 rounded-xl">
              {TAFSIR_SOURCES.map((source) => {
                const isSelected = selectedTafsirId === source.id;
                return (
                  <button
                    key={source.id}
                    onClick={() => setSelectedTafsirId(source.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition whitespace-nowrap shrink-0 ${
                      isSelected
                        ? 'bg-white dark:bg-stone-900 text-emerald-800 dark:text-emerald-400 shadow-xs font-semibold'
                        : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
                    }`}
                  >
                    {source.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tafsir Text Body */}
          <div className="min-h-[160px] p-4 sm:p-5 rounded-xl bg-stone-50 dark:bg-stone-950/40 border border-stone-200/80 dark:border-stone-800/80">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-10 text-stone-400 gap-2">
                <div className="w-6 h-6 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
                <span className="text-xs">جارٍ جلب التفسير...</span>
              </div>
            ) : (
              <div className="text-stone-800 dark:text-stone-200 text-sm sm:text-base leading-relaxed whitespace-pre-line select-text">
                {tafsirText}
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between px-5 py-3 border-t border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950/60">
          <div className="flex items-center gap-2">
            <button
              onClick={handleCopy}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-200 dark:border-stone-800 text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 text-xs font-medium transition"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'تم النسخ!' : 'نسخ الآية مع التفسير'}</span>
            </button>

            {onPlayFromAyah && (
              <button
                onClick={() => {
                  onPlayFromAyah(ayah);
                  onClose();
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium transition shadow-xs"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>تشغيل التلاوة</span>
              </button>
            )}
          </div>

          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg text-xs font-medium text-stone-600 dark:text-stone-400 hover:bg-stone-200/50 dark:hover:bg-stone-800 transition"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
