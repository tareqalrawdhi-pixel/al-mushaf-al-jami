import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { MushafReader } from './components/MushafReader';
import { QuranIndex } from './components/QuranIndex';
import { AudioSection } from './components/AudioSection';
import { DownloadCenter } from './components/DownloadCenter';
import { AudioPlayerBar } from './components/AudioPlayerBar';
import { TafsirModal } from './components/TafsirModal';
import { ShareModal } from './components/ShareModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import {
  ReadingMode,
  ReaderTheme,
  SurahMeta,
  VerseData,
  Reciter,
  Bookmark,
} from './types/quran';
import { SURAHS_METADATA, RECITERS_LIST } from './data/quranMetadata';
import { fetchPageVerses, fetchSurahVerses } from './services/quranApi';

export default function App() {
  // Navigation & Page State
  const [activeTab, setActiveTab] = useState<'reader' | 'index' | 'audio' | 'download'>('reader');

  const [currentPage, setCurrentPage] = useState<number>(() => {
    const saved = localStorage.getItem('quran_last_read_page');
    return saved ? Math.max(1, Math.min(Number(saved), 604)) : 1;
  });

  const [readingMode, setReadingMode] = useState<ReadingMode>(() => {
    const saved = localStorage.getItem('quran_reading_mode') as ReadingMode;
    return saved || 'madani_page';
  });

  const [theme, setTheme] = useState<ReaderTheme>(() => {
    const saved = localStorage.getItem('quran_theme') as ReaderTheme;
    return saved || 'light';
  });

  // Audio Playback State
  const [currentSurah, setCurrentSurah] = useState<SurahMeta>(SURAHS_METADATA[0]);
  const [currentAyah, setCurrentAyah] = useState<VerseData | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [selectedReciter, setSelectedReciter] = useState<Reciter>(() => {
    const savedId = localStorage.getItem('quran_reciter_id');
    const found = RECITERS_LIST.find((r) => r.id === savedId);
    return found || RECITERS_LIST[0];
  });

  // Bookmarks State
  const [bookmarks, setBookmarks] = useState<Bookmark[]>(() => {
    try {
      const saved = localStorage.getItem('quran_bookmarks');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Tafsir Modal State
  const [tafsirModalOpen, setTafsirModalOpen] = useState<boolean>(false);
  const [tafsirAyah, setTafsirAyah] = useState<VerseData | null>(null);
  const [tafsirSurah, setTafsirSurah] = useState<SurahMeta | null>(null);

  // Share Modal State
  const [shareModalOpen, setShareModalOpen] = useState<boolean>(false);
  const [shareAyah, setShareAyah] = useState<VerseData | null>(null);
  const [shareSurah, setShareSurah] = useState<SurahMeta | null>(null);

  // Sync theme with document element
  useEffect(() => {
    localStorage.setItem('quran_theme', theme);
    const root = document.documentElement;

    if (theme === 'dark') {
      root.classList.add('dark');
      root.style.backgroundColor = '#0c0a09';
    } else if (theme === 'sepia') {
      root.classList.remove('dark');
      root.style.backgroundColor = '#F5EEDC';
    } else {
      root.classList.remove('dark');
      root.style.backgroundColor = '#FBF9F5';
    }
  }, [theme]);

  // Sync reading mode & last read page
  useEffect(() => {
    localStorage.setItem('quran_reading_mode', readingMode);
  }, [readingMode]);

  useEffect(() => {
    localStorage.setItem('quran_last_read_page', String(currentPage));
  }, [currentPage]);

  // Sync reciter
  useEffect(() => {
    localStorage.setItem('quran_reciter_id', selectedReciter.id);
  }, [selectedReciter]);

  // Sync bookmarks
  useEffect(() => {
    localStorage.setItem('quran_bookmarks', JSON.stringify(bookmarks));
  }, [bookmarks]);

  // Handle Ayah Selection for Audio Playback
  const handlePlayAyah = (surah: SurahMeta, ayah: VerseData) => {
    setCurrentSurah(surah);
    setCurrentAyah(ayah);
    setIsPlaying(true);
  };

  // Handle Surah Selection for Audio Playback
  const handlePlaySurah = async (surah: SurahMeta, reciter?: Reciter) => {
    if (reciter) setSelectedReciter(reciter);
    setCurrentSurah(surah);

    try {
      const verses = await fetchSurahVerses(surah.id);
      if (verses && verses.length > 0) {
        setCurrentAyah(verses[0]);
        setCurrentPage(verses[0].page_number);
      }
    } catch {
      setCurrentAyah({
        id: surah.id * 1000 + 1,
        verse_number: 1,
        verse_key: `${surah.id}:1`,
        surah_number: surah.id,
        page_number: surah.start_page,
        juz_number: 1,
        hizb_number: 1,
        text_uthmani: '',
      });
      setCurrentPage(surah.start_page);
    }

    setIsPlaying(true);
  };

  // Next Ayah
  const handleNextAyah = async () => {
    if (!currentAyah) return;

    // Next Ayah in current Surah
    if (currentAyah.verse_number < currentSurah.verses_count) {
      const nextAyahNum = currentAyah.verse_number + 1;
      const nextKey = `${currentSurah.id}:${nextAyahNum}`;

      try {
        const pageData = await fetchPageVerses(currentPage);
        const matchOnPage = pageData.verses.find((v) => v.verse_key === nextKey);

        if (matchOnPage) {
          setCurrentAyah(matchOnPage);
        } else {
          // Check next page
          if (currentPage < 604) {
            const nextPData = await fetchPageVerses(currentPage + 1);
            const matchNext = nextPData.verses.find((v) => v.verse_key === nextKey);
            if (matchNext) {
              setCurrentPage(currentPage + 1);
              setCurrentAyah(matchNext);
              return;
            }
          }
          // Fallback
          setCurrentAyah({
            ...currentAyah,
            verse_number: nextAyahNum,
            verse_key: nextKey,
          });
        }
      } catch {
        setCurrentAyah({
          ...currentAyah,
          verse_number: nextAyahNum,
          verse_key: nextKey,
        });
      }
    } else {
      // Advance to next Surah
      if (currentSurah.id < 114) {
        const nextSurah = SURAHS_METADATA.find((s) => s.id === currentSurah.id + 1);
        if (nextSurah) {
          handlePlaySurah(nextSurah);
        }
      } else {
        setIsPlaying(false);
      }
    }
  };

  // Previous Ayah
  const handlePrevAyah = async () => {
    if (!currentAyah) return;
    if (currentAyah.verse_number > 1) {
      const prevAyahNum = currentAyah.verse_number - 1;
      const prevKey = `${currentSurah.id}:${prevAyahNum}`;

      try {
        const pageData = await fetchPageVerses(currentPage);
        const match = pageData.verses.find((v) => v.verse_key === prevKey);
        if (match) {
          setCurrentAyah(match);
        } else {
          if (currentPage > 1) {
            const prevPData = await fetchPageVerses(currentPage - 1);
            const matchPrev = prevPData.verses.find((v) => v.verse_key === prevKey);
            if (matchPrev) {
              setCurrentPage(currentPage - 1);
              setCurrentAyah(matchPrev);
              return;
            }
          }
          setCurrentAyah({
            ...currentAyah,
            verse_number: prevAyahNum,
            verse_key: prevKey,
          });
        }
      } catch {
        setCurrentAyah({
          ...currentAyah,
          verse_number: prevAyahNum,
          verse_key: prevKey,
        });
      }
    }
  };

  // Toggle Bookmark
  const handleToggleBookmark = (surah: SurahMeta, ayah: VerseData) => {
    const existingIndex = bookmarks.findIndex((b) => b.verse_key === ayah.verse_key);
    if (existingIndex >= 0) {
      setBookmarks((prev) => prev.filter((b) => b.verse_key !== ayah.verse_key));
    } else {
      const newBm: Bookmark = {
        id: `${ayah.verse_key}_${Date.now()}`,
        surah_number: surah.id,
        ayah_number: ayah.verse_number,
        page_number: ayah.page_number,
        verse_key: ayah.verse_key,
        surah_name: surah.name_arabic,
        verse_text: ayah.text_uthmani,
        createdAt: Date.now(),
      };
      setBookmarks((prev) => [newBm, ...prev]);
    }
  };

  // Open Tafsir
  const handleOpenTafsir = (surah: SurahMeta, ayah: VerseData) => {
    setTafsirSurah(surah);
    setTafsirAyah(ayah);
    setTafsirModalOpen(true);
  };

  // Open Share
  const handleOpenShare = (surah: SurahMeta, ayah: VerseData) => {
    setShareSurah(surah);
    setShareAyah(ayah);
    setShareModalOpen(true);
  };

  return (
    <div
      className={`min-h-screen flex flex-col transition-colors selection:bg-emerald-200 selection:text-emerald-950 ${
        theme === 'light'
          ? 'bg-[#FBF9F5] text-stone-900'
          : theme === 'sepia'
          ? 'bg-[#F5EEDC] text-stone-900'
          : 'bg-[#0c0a09] text-stone-100'
      }`}
    >
      {/* Top Navbar */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        theme={theme}
        setTheme={setTheme}
        bookmarksCount={bookmarks.length}
        onOpenBookmarks={() => setActiveTab('index')}
        lastReadPage={currentPage}
        onJumpToPage={(p) => {
          setCurrentPage(p);
          setActiveTab('reader');
        }}
      />

      {/* Main Views Container */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-2 sm:px-4 pt-4 sm:pt-6">
        {activeTab === 'reader' && (
          <MushafReader
            currentPage={currentPage}
            onPageChange={setCurrentPage}
            readingMode={readingMode}
            setReadingMode={setReadingMode}
            theme={theme}
            playingAyahKey={isPlaying && currentAyah ? currentAyah.verse_key : null}
            onPlayAyah={handlePlayAyah}
            onOpenTafsir={handleOpenTafsir}
            onOpenShare={handleOpenShare}
            bookmarks={bookmarks}
            onToggleBookmark={handleToggleBookmark}
          />
        )}

        {activeTab === 'index' && (
          <QuranIndex
            onSelectSurah={(surah) => {
              setCurrentPage(surah.start_page);
              setActiveTab('reader');
            }}
            onSelectPage={(page) => {
              setCurrentPage(page);
              setActiveTab('reader');
            }}
            onPlaySurah={(surah) => {
              handlePlaySurah(surah);
              setActiveTab('reader');
            }}
            bookmarks={bookmarks}
            onRemoveBookmark={(id) => {
              setBookmarks((prev) => prev.filter((b) => b.id !== id));
            }}
          />
        )}

        {activeTab === 'audio' && (
          <AudioSection
            currentSurah={currentSurah}
            selectedReciter={selectedReciter}
            onSelectReciter={setSelectedReciter}
            isPlaying={isPlaying}
            onPlaySurah={(surah, reciter) => {
              handlePlaySurah(surah, reciter);
            }}
            onTogglePlay={() => setIsPlaying(!isPlaying)}
          />
        )}

        {activeTab === 'download' && <DownloadCenter />}
      </main>

      {/* Tafsir & Word Meanings Modal */}
      <TafsirModal
        isOpen={tafsirModalOpen}
        onClose={() => setTafsirModalOpen(false)}
        ayah={tafsirAyah}
        surah={tafsirSurah}
        onPlayFromAyah={(ayah) => {
          if (tafsirSurah) {
            handlePlayAyah(tafsirSurah, ayah);
          }
        }}
      />

      {/* Share Modal */}
      <ShareModal
        isOpen={shareModalOpen}
        onClose={() => setShareModalOpen(false)}
        ayah={shareAyah}
        surah={shareSurah}
      />

      {/* Sticky Bottom Audio Player */}
      <AudioPlayerBar
        currentSurah={currentSurah}
        currentAyah={currentAyah}
        isPlaying={isPlaying}
        onTogglePlay={() => setIsPlaying(!isPlaying)}
        onNextAyah={handleNextAyah}
        onPrevAyah={handlePrevAyah}
        selectedReciter={selectedReciter}
        onSelectReciter={setSelectedReciter}
        onAyahEnded={handleNextAyah}
      />

      {/* Offline Status Badge */}
      <OfflineIndicator />
    </div>
  );
}
