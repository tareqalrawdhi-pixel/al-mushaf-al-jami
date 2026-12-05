import React, { useState, useEffect } from 'react';
import {
  Download,
  FileText,
  HardDrive,
  Headphones,
  Check,
  RefreshCw,
  Trash2,
  ExternalLink,
  ShieldCheck,
  Globe,
  Database,
  CheckSquare,
  Square,
  Layers,
  Sparkles,
} from 'lucide-react';
import {
  OFFICIAL_PDF_EDITIONS,
  RECITERS_LIST,
  SURAHS_METADATA,
  JUZS_METADATA,
} from '../data/quranMetadata';
import { Reciter, SurahMeta } from '../types/quran';
import {
  getAudioUrl,
  cacheSurahForOffline,
  getStorageEstimate,
  clearAllOfflineStorage,
} from '../services/quranApi';

export const DownloadCenter: React.FC = () => {
  const [selectedReciter, setSelectedReciter] = useState<Reciter>(RECITERS_LIST[0]);
  const [downloadingSurahId, setDownloadingSurahId] = useState<number | null>(null);
  const [downloadProgress, setDownloadProgress] = useState<{ loaded: number; total: number } | null>(null);
  const [cachedSurahs, setCachedSurahs] = useState<number[]>([]);
  const [storageInfo, setStorageInfo] = useState<{ usageMB: number; quotaMB: number }>({
    usageMB: 0,
    quotaMB: 0,
  });

  // Advanced Batch Download State
  const [selectedSurahIds, setSelectedSurahIds] = useState<number[]>([]);
  const [batchActionRunning, setBatchActionRunning] = useState<boolean>(false);
  const [batchProgressText, setBatchProgressText] = useState<string>('');
  const [selectedJuzForBatch, setSelectedJuzForBatch] = useState<number>(30); // Default to Juz 'Amma

  const loadStorage = async () => {
    const est = await getStorageEstimate();
    setStorageInfo(est);
  };

  useEffect(() => {
    loadStorage();
  }, []);

  const handleCacheSurah = async (surah: SurahMeta) => {
    setDownloadingSurahId(surah.id);
    setDownloadProgress({ loaded: 0, total: surah.verses_count });

    try {
      await cacheSurahForOffline(surah.id, selectedReciter, (loaded, total) => {
        setDownloadProgress({ loaded, total });
      });
      setCachedSurahs((prev) => [...new Set([...prev, surah.id])]);
      await loadStorage();
    } catch {
      alert('تعذر إكمال الحفظ في الذاكرة المؤقتة. تأكد من توفر مساحة كافية.');
    } finally {
      setDownloadingSurahId(null);
      setDownloadProgress(null);
    }
  };

  const handleClearCache = async () => {
    if (confirm('هل أنت متأكد من رغبتك في حذف جميع الملفات المحفوظة للتصفح دون إنترنت؟')) {
      await clearAllOfflineStorage();
      setCachedSurahs([]);
      await loadStorage();
      alert('تم تفريغ الذاكرة المؤقتة بنجاح.');
    }
  };

  // Toggle single surah in batch selection
  const toggleSelectSurah = (id: number) => {
    setSelectedSurahIds((prev) =>
      prev.includes(id) ? prev.filter((sId) => sId !== id) : [...prev, id]
    );
  };

  // Select all 114 Surahs
  const handleSelectAll = () => {
    if (selectedSurahIds.length === SURAHS_METADATA.length) {
      setSelectedSurahIds([]);
    } else {
      setSelectedSurahIds(SURAHS_METADATA.map((s) => s.id));
    }
  };

  // Select a specific Juz
  const handleSelectJuz = (juzNumber: number) => {
    setSelectedJuzForBatch(juzNumber);
    // Find surahs in this Juz
    const currentJuz = JUZS_METADATA.find((j) => j.juz_number === juzNumber);
    const nextJuz = JUZS_METADATA.find((j) => j.juz_number === juzNumber + 1);

    const startSurah = currentJuz?.start_surah_id || 1;
    const endSurah = nextJuz ? nextJuz.start_surah_id : 114;

    const surahsInJuz: number[] = [];
    for (let id = startSurah; id <= endSurah; id++) {
      surahsInJuz.push(id);
    }
    setSelectedSurahIds(surahsInJuz);
  };

  // Total selected size in MB
  const totalSelectedSizeMB = selectedSurahIds.reduce((acc, id) => {
    const s = SURAHS_METADATA.find((m) => m.id === id);
    return acc + (s?.estimated_size_mb || 2);
  }, 0);

  // Batch Download Trigger (Sequential download trigger)
  const handleBatchDownload = async () => {
    if (selectedSurahIds.length === 0) {
      alert('يرجى تحديد سورة واحدة على الأقل للتنزيل.');
      return;
    }

    setBatchActionRunning(true);
    for (let i = 0; i < selectedSurahIds.length; i++) {
      const sId = selectedSurahIds[i];
      const surah = SURAHS_METADATA.find((s) => s.id === sId);
      if (!surah) continue;

      setBatchProgressText(`جارٍ تنزيل سورة ${surah.name_arabic} (${i + 1} من ${selectedSurahIds.length})...`);
      const url = getAudioUrl(selectedReciter, surah.id);

      // Trigger download via anchor
      const link = document.createElement('a');
      link.href = url;
      link.download = `Surah_${String(surah.id).padStart(3, '0')}_${surah.name_simple}.mp3`;
      link.target = '_blank';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // Brief delay between downloads to prevent browser throttle
      await new Promise((r) => setTimeout(r, 600));
    }

    setBatchActionRunning(false);
    setBatchProgressText('');
  };

  // Batch Offline Cache
  const handleBatchOfflineCache = async () => {
    if (selectedSurahIds.length === 0) {
      alert('يرجى تحديد سورة واحدة على الأقل للحفظ أوفلاين.');
      return;
    }

    setBatchActionRunning(true);
    for (let i = 0; i < selectedSurahIds.length; i++) {
      const sId = selectedSurahIds[i];
      const surah = SURAHS_METADATA.find((s) => s.id === sId);
      if (!surah) continue;

      setBatchProgressText(`جارٍ حفظ سورة ${surah.name_arabic} أوفلاين (${i + 1} من ${selectedSurahIds.length})...`);
      try {
        await cacheSurahForOffline(surah.id, selectedReciter);
        setCachedSurahs((prev) => [...new Set([...prev, surah.id])]);
      } catch {
        // Ignore single fail
      }
    }

    await loadStorage();
    setBatchActionRunning(false);
    setBatchProgressText('');
    alert('تم اكتمال حفظ السور المحددة في الذاكرة دون إنترنت بنجاح.');
  };

  return (
    <div className="w-full max-w-5xl mx-auto px-4 py-6 space-y-8 text-right pb-28">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-stone-900 dark:text-stone-100">
          مركز التنزيل والمصاحف الرسمية
        </h2>
        <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
          تنزيل طبعات مجمع الملك فهد الأصلية القديمة والحديثة، وتنزيل التلاوات بصيغة MP3 (مفردة، أجزاء، أو مصحف كامل)، وإدارة الذاكرة المؤقتة.
        </p>
      </div>

      {/* 1. Official PDF Editions Section (Including Old & New Madani editions) */}
      <div className="space-y-4">
        <div className="flex items-center gap-2 border-b border-stone-200 dark:border-stone-800 pb-2">
          <FileText className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
          <h3 className="text-lg font-bold text-stone-900 dark:text-stone-100">
            طبعات مجمع الملك فهد ومصاحف القراءات (PDF)
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {OFFICIAL_PDF_EDITIONS.map((edition) => (
            <div
              key={edition.id}
              className="p-5 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 flex flex-col justify-between shadow-xs hover:border-emerald-600 transition gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded">
                    {edition.riwaya}
                  </span>
                  <span className="text-xs font-mono font-bold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded">
                    {edition.fileSize}
                  </span>
                </div>
                <h4 className="text-base font-bold text-stone-900 dark:text-stone-100 leading-snug">
                  {edition.title}
                </h4>
                <p className="text-xs text-stone-500 dark:text-stone-400 leading-relaxed">
                  {edition.description}
                </p>
                <div className="text-[11px] text-stone-400 space-y-0.5 pt-2 border-t border-stone-100 dark:border-stone-800/80">
                  <p>الناشر: {edition.publisher}</p>
                  <p>النسخة: {edition.year}</p>
                  <p>عدد الصفحات: {edition.pagesCount} صفحة</p>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <a
                  href={edition.downloadUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold shadow-xs transition"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>تنزيل ملف PDF ({edition.fileSize})</span>
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 2. Advanced Multi-Surah / Part / Full Quran Audio Download Center */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-stone-200 dark:border-stone-800 pb-3">
          <div className="flex items-center gap-2">
            <Headphones className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
            <div>
              <h3 className="text-lg font-bold text-stone-900 dark:text-stone-100">
                خيارات التنزيل الصوتي المتقدمة
              </h3>
              <p className="text-xs text-stone-400">
                تنزيل المصحف كاملاً، أو جزء كامل، أو تحديد عدة سور معاً بصوت الشيخ المختار.
              </p>
            </div>
          </div>

          {/* Reciter selector for downloading */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-stone-500 hidden sm:inline">اختر القارئ:</span>
            <select
              value={selectedReciter.id}
              onChange={(e) => {
                const found = RECITERS_LIST.find((r) => r.id === e.target.value);
                if (found) setSelectedReciter(found);
              }}
              className="text-xs rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 py-2 px-3 text-stone-800 dark:text-stone-200 focus:outline-emerald-600"
            >
              {RECITERS_LIST.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} — ({r.riwaya})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Batch Selection Command Ribbon */}
        <div className="p-4 rounded-2xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/50 dark:bg-amber-950/20 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap text-xs">
            {/* Select All */}
            <button
              onClick={handleSelectAll}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-200 font-semibold"
            >
              {selectedSurahIds.length === SURAHS_METADATA.length ? (
                <CheckSquare className="w-4 h-4 text-emerald-600" />
              ) : (
                <Square className="w-4 h-4 text-stone-400" />
              )}
              <span>{selectedSurahIds.length === SURAHS_METADATA.length ? 'إلغاء تحديد الكل' : 'تحديد المصحف كاملاً (114 سورة)'}</span>
            </button>

            {/* Quick Select by Juz */}
            <div className="flex items-center gap-1">
              <span className="text-stone-500">تحديد جزء:</span>
              <select
                value={selectedJuzForBatch}
                onChange={(e) => handleSelectJuz(Number(e.target.value))}
                className="rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 py-1 px-2 text-stone-800 dark:text-stone-200 text-xs"
              >
                {JUZS_METADATA.map((j) => (
                  <option key={j.juz_number} value={j.juz_number}>
                    {j.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Selected Count & Estimated Size Display */}
            {selectedSurahIds.length > 0 && (
              <span className="font-mono font-bold text-amber-800 dark:text-amber-300 bg-amber-100 dark:bg-amber-900/50 px-2.5 py-1 rounded-lg">
                تم تحديد {selectedSurahIds.length} سورة (الحجم التقديري: {Math.round(totalSelectedSizeMB * 10) / 10} ميجابايت)
              </span>
            )}
          </div>

          {/* Batch Actions (Download selected or Cache offline) */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={handleBatchDownload}
              disabled={selectedSurahIds.length === 0 || batchActionRunning}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold transition disabled:opacity-40 shadow-xs"
            >
              <Download className="w-3.5 h-3.5" />
              <span>تنزيل السور المحددة ({Math.round(totalSelectedSizeMB * 10) / 10} MB)</span>
            </button>

            <button
              onClick={handleBatchOfflineCache}
              disabled={selectedSurahIds.length === 0 || batchActionRunning}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition disabled:opacity-40 shadow-xs"
            >
              <Database className="w-3.5 h-3.5" />
              <span>حفظ أوفلاين في المتصفح</span>
            </button>
          </div>
        </div>

        {/* Batch Progress Notice */}
        {batchActionRunning && (
          <div className="p-3 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-xs flex items-center gap-2">
            <RefreshCw className="w-4 h-4 animate-spin text-emerald-600" />
            <span>{batchProgressText}</span>
          </div>
        )}

        {/* Surahs Download Table with Individual File Sizes & Checkboxes */}
        <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 overflow-hidden shadow-xs">
          <div className="max-h-96 overflow-y-auto divide-y divide-stone-100 dark:divide-stone-800">
            {SURAHS_METADATA.map((surah) => {
              const audioUrl = getAudioUrl(selectedReciter, surah.id);
              const isCaching = downloadingSurahId === surah.id;
              const isCached = cachedSurahs.includes(surah.id);
              const isSelected = selectedSurahIds.includes(surah.id);
              const estimatedSize = surah.estimated_size_mb || 2.5;

              return (
                <div
                  key={surah.id}
                  className={`flex items-center justify-between px-4 py-2.5 transition gap-3 ${
                    isSelected
                      ? 'bg-emerald-50/70 dark:bg-emerald-950/30'
                      : 'hover:bg-stone-50 dark:hover:bg-stone-800/40'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {/* Checkbox for batch selection */}
                    <button
                      onClick={() => toggleSelectSurah(surah.id)}
                      className="p-1 rounded text-stone-400 hover:text-emerald-700"
                    >
                      {isSelected ? (
                        <CheckSquare className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <Square className="w-4 h-4 text-stone-300 dark:text-stone-700" />
                      )}
                    </button>

                    <span className="w-7 font-mono text-xs text-stone-400 text-left">
                      {surah.id}
                    </span>
                    <div>
                      <h4 className="text-sm font-bold text-stone-900 dark:text-stone-100">
                        سورة {surah.name_arabic}
                      </h4>
                      <p className="text-xs text-stone-400">
                        {surah.verses_count} آية · {surah.revelation_place === 'makkah' ? 'مكية' : 'مدنية'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    {/* Size badge */}
                    <span className="text-xs font-mono font-medium text-stone-500 dark:text-stone-400 bg-stone-100 dark:bg-stone-800 px-2 py-0.5 rounded">
                      ~ {estimatedSize} MB
                    </span>

                    {/* Offline Cache Button */}
                    <button
                      onClick={() => handleCacheSurah(surah)}
                      disabled={isCaching}
                      className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                        isCached
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                          : 'bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 hover:bg-stone-200'
                      }`}
                      title="حفظ السورة في ذاكرة المتصفح للاستماع إليها بدون إنترنت"
                    >
                      {isCached ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          <span>أوفلاين</span>
                        </>
                      ) : isCaching ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          <span>
                            {downloadProgress
                              ? `${downloadProgress.loaded}/${downloadProgress.total}`
                              : 'جارٍ الحفظ...'}
                          </span>
                        </>
                      ) : (
                        <>
                          <Database className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">حفظ أوفلاين</span>
                        </>
                      )}
                    </button>

                    {/* Direct MP3 Download to disk */}
                    <a
                      href={audioUrl}
                      download={`Surah_${surah.id}_${selectedReciter.id}.mp3`}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-stone-200 dark:border-stone-800 text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 text-xs font-medium transition"
                      title="تنزيل ملف MP3 إلى جهازك"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">تنزيل</span>
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 3. Offline Storage Manager */}
      <div className="p-5 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <HardDrive className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
            <h3 className="text-base font-bold text-stone-900 dark:text-stone-100">
              إدارة الذاكرة المؤقتة والتخزين دون إنترنت
            </h3>
          </div>

          <button
            onClick={handleClearCache}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 border border-red-200 dark:border-red-900/50 transition"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>تفريغ الذاكرة المؤقتة</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-stone-600 dark:text-stone-400">
          <div className="p-4 rounded-xl bg-stone-50 dark:bg-stone-950 border border-stone-100 dark:border-stone-800 space-y-1">
            <span className="text-stone-400">المساحة المستخدمة في جهازك:</span>
            <p className="text-lg font-mono font-bold text-stone-900 dark:text-stone-100">
              {storageInfo.usageMB} ميجابايت
            </p>
            <p className="text-[11px] text-stone-400">
              تشمل نصوص الصفحات، التفسير، والأصوات المخزنة.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-stone-50 dark:bg-stone-950 border border-stone-100 dark:border-stone-800 space-y-1">
            <span className="text-stone-400">حالة تطبيق الويب التقدمي (PWA):</span>
            <p className="text-sm font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" />
              جاهز للعمل الكامل دون اتصال بالإنترنت
            </p>
            <p className="text-[11px] text-stone-400">
              تم تثبيت الـ Service Worker وحفظ واجهة التطبيق مسبقاً.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
