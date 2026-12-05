import React from 'react';
import { BookOpen, Search, Headphones, Download, Moon, Sun, Bookmark as BookmarkIcon, Menu, X } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';
import { ReaderTheme } from '../types/quran';

interface NavbarProps {
  activeTab: 'reader' | 'index' | 'audio' | 'download';
  setActiveTab: (tab: 'reader' | 'index' | 'audio' | 'download') => void;
  theme: ReaderTheme;
  setTheme: (theme: ReaderTheme) => void;
  bookmarksCount: number;
  onOpenBookmarks: () => void;
  lastReadPage: number;
  onJumpToPage: (page: number) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  theme,
  setTheme,
  bookmarksCount,
  onOpenBookmarks,
  lastReadPage,
  onJumpToPage,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  const toggleTheme = () => {
    if (theme === 'light') setTheme('sepia');
    else if (theme === 'sepia') setTheme('dark');
    else setTheme('light');
  };

  const navLinks = [
    { id: 'reader', label: 'المصحف الشريف', icon: BookOpen },
    { id: 'index', label: 'الفهرس والبحث', icon: Search },
    { id: 'audio', label: 'الاستماع والتلاوة', icon: Headphones },
    { id: 'download', label: 'مركز التنزيل والمصاحف', icon: Download },
  ] as const;

  return (
    <header className="sticky top-0 z-40 w-full border-b border-stone-200/80 dark:border-stone-800 bg-stone-50/90 dark:bg-stone-950/90 backdrop-blur-md transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 md:gap-8">
        {/* Zone 1: Brand Wordmark */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={() => setActiveTab('reader')}
            className="flex items-center gap-2.5 text-right group"
          >
            <img
              src="./assets/aistudio/Quran_Icon_373f023a.jpg"
              alt="المصحف الجامع"
              className="w-10 h-10 rounded-xl object-cover shadow-sm ring-1 ring-amber-400/40"
            />
            <div className="flex flex-col">
              <span className="text-lg font-bold tracking-tight text-stone-900 dark:text-stone-100 whitespace-nowrap">
                المُصْحَفُ الجَامِع
              </span>
            </div>
          </button>
        </div>

        {/* Zone 2: Navigation Links */}
        <nav className="hidden lg:flex items-center gap-1 xl:gap-2">
          {navLinks.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-emerald-900/10 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300 font-semibold'
                    : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200 hover:bg-stone-200/50 dark:hover:bg-stone-800/50'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Actions (Theme, Bookmarks, Resume, PWA Install) */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Quick Resume Button */}
          {lastReadPage > 1 && (
            <button
              onClick={() => {
                onJumpToPage(lastReadPage);
                setActiveTab('reader');
              }}
              className="hidden sm:flex items-center gap-1 text-xs text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 px-2.5 py-1.5 rounded-lg border border-stone-200 dark:border-stone-800 bg-white/50 dark:bg-stone-900/50 whitespace-nowrap shrink-0 transition"
              title="متابعة القراءة من آخر صفحة وصلتها"
            >
              <span>تابع: ص {lastReadPage}</span>
            </button>
          )}

          {/* Bookmarks Counter Button */}
          <button
            onClick={onOpenBookmarks}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-stone-600 dark:text-stone-300 hover:bg-stone-200/50 dark:hover:bg-stone-800/50 text-xs font-medium transition shrink-0"
            title="العلامات المرجعية المحفوظة"
          >
            <BookmarkIcon className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <span className="tabular-nums font-mono">{bookmarksCount}</span>
          </button>

          {/* Theme Switcher */}
          <button
            onClick={toggleTheme}
            className="p-2 rounded-lg text-stone-600 dark:text-stone-300 hover:bg-stone-200/50 dark:hover:bg-stone-800/50 transition shrink-0"
            title={
              theme === 'light'
                ? 'الوضع الحالي: ناصع (انقر للورق الدافئ)'
                : theme === 'sepia'
                ? 'الوضع الحالي: ورق دافئ (انقر للداكن)'
                : 'الوضع الحالي: داكن (انقر للناصع)'
            }
          >
            {theme === 'light' ? (
              <Sun className="w-4 h-4 text-amber-500" />
            ) : theme === 'sepia' ? (
              <span className="text-xs font-bold text-amber-800 dark:text-amber-300">ورق</span>
            ) : (
              <Moon className="w-4 h-4 text-blue-400" />
            )}
          </button>

          {/* PWA Install Button */}
          <PWAInstallButton />

          {/* Mobile Menu Toggle Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 rounded-lg text-stone-600 dark:text-stone-300 hover:bg-stone-200/50 dark:hover:bg-stone-800/50 shrink-0"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950 px-4 py-3 space-y-1">
          {navLinks.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition text-right ${
                  isActive
                    ? 'bg-emerald-900/10 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300 font-semibold'
                    : 'text-stone-700 dark:text-stone-300 hover:bg-stone-200/50 dark:hover:bg-stone-800/50'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </header>
  );
};
