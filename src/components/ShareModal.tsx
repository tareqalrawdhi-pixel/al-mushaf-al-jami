import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  Share2,
  Copy,
  Check,
  Download,
  MessageCircle,
  Twitter,
  Send,
  Sparkles,
  Image as ImageIcon,
} from 'lucide-react';
import { VerseData, SurahMeta } from '../types/quran';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  ayah: VerseData | null;
  surah: SurahMeta | null;
}

export const ShareModal: React.FC<ShareModalProps> = ({
  isOpen,
  onClose,
  ayah,
  surah,
}) => {
  const [copiedText, setCopiedText] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [cardGenerated, setCardGenerated] = useState(false);
  const [cardImageUrl, setCardImageUrl] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  if (!isOpen || !ayah || !surah) return null;

  const ayahUrl = `${window.location.origin}${window.location.pathname}?page=${ayah.page_number}&surah=${surah.id}&ayah=${ayah.verse_number}`;
  const shareText = `﴿ ${ayah.text_uthmani} ﴾\n[سورة ${surah.name_arabic} — الآية ${ayah.verse_number}]\n\nالمصحف الجامع: ${ayahUrl}`;

  // Generate Image Card using Canvas
  const generateVerseCard = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1080;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background Gradient (Deep Emerald / Night Green)
    const grad = ctx.createLinearGradient(0, 0, 1080, 1080);
    grad.addColorStop(0, '#064e3b');
    grad.addColorStop(0.5, '#042f2e');
    grad.addColorStop(1, '#022c22');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1080, 1080);

    // Ornate Golden Outer & Inner Borders
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 14;
    ctx.strokeRect(48, 48, 984, 984);

    ctx.strokeStyle = '#f5eedc';
    ctx.lineWidth = 2;
    ctx.strokeRect(70, 70, 940, 940);

    // Decorative Islamic Corner Motifs
    ctx.fillStyle = '#d4af37';
    const corners = [
      [70, 70],
      [1010, 70],
      [70, 1010],
      [1010, 1010],
    ];
    corners.forEach(([cx, cy]) => {
      ctx.beginPath();
      ctx.arc(cx, cy, 18, 0, Math.PI * 2);
      ctx.fill();
    });

    // Top Header: Bismillah / Title
    ctx.fillStyle = '#d4af37';
    ctx.font = 'bold 36px "IBM Plex Sans Arabic", serif';
    ctx.textAlign = 'center';
    ctx.fillText('بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ', 540, 160);

    // Surah & Ayah Badge
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 32px "IBM Plex Sans Arabic", serif';
    ctx.fillText(`سُورَةُ ${surah.name_arabic} — الآيَةُ ${ayah.verse_number}`, 540, 230);

    // Divider Line
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(300, 265);
    ctx.lineTo(780, 265);
    ctx.stroke();

    // Ayah Text (Word Wrapping)
    ctx.fillStyle = '#fbf9f5';
    ctx.font = '48px "Amiri", serif';
    ctx.textAlign = 'center';

    const words = `﴿ ${ayah.text_uthmani} ﴾`.split(' ');
    let line = '';
    const lines = [];
    for (let n = 0; n < words.length; n++) {
      const testLine = line + words[n] + ' ';
      const metrics = ctx.measureText(testLine);
      if (metrics.width > 860 && n > 0) {
        lines.push(line);
        line = words[n] + ' ';
      } else {
        line = testLine;
      }
    }
    lines.push(line);

    const startY = 460 - (lines.length * 35);
    lines.forEach((l, idx) => {
      ctx.fillText(l.trim(), 540, startY + idx * 80);
    });

    // Footer Watermark
    ctx.fillStyle = '#d4af37';
    ctx.font = '24px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText('المُصْحَفُ الجَامِع — تلاوة وتدبر', 540, 960);

    const dataUrl = canvas.toDataURL('image/png');
    setCardImageUrl(dataUrl);
    setCardGenerated(true);
  };

  const handleCopyText = () => {
    navigator.clipboard.writeText(shareText);
    setCopiedText(true);
    setTimeout(() => setCopiedText(false), 2000);
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(ayahUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const openWhatsApp = () => {
    const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(shareText)}`;
    window.open(url, '_blank');
  };

  const openTwitter = () => {
    const tweetText = `﴿ ${ayah.text_uthmani} ﴾ [سورة ${surah.name_arabic}: ${ayah.verse_number}]`;
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(tweetText)}&url=${encodeURIComponent(ayahUrl)}`;
    window.open(url, '_blank');
  };

  const openTelegram = () => {
    const url = `https://t.me/share/url?url=${encodeURIComponent(ayahUrl)}&text=${encodeURIComponent(shareText)}`;
    window.open(url, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 sm:p-6 backdrop-blur-xs">
      <div className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-3xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 shadow-2xl overflow-hidden text-right">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950/60">
          <div className="flex items-center gap-2">
            <Share2 className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
            <h3 className="text-base font-bold text-stone-900 dark:text-stone-100">
              مشاركة الآية الكريمة
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-stone-400 hover:text-stone-600 dark:hover:text-stone-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {/* Ayah Preview */}
          <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-900/40 text-center">
            <p className="font-quran text-lg sm:text-xl text-stone-900 dark:text-amber-100 leading-relaxed font-medium">
              ﴿ {ayah.text_uthmani} ﴾
            </p>
            <span className="text-xs text-amber-800 dark:text-amber-400 font-semibold block mt-2">
              سورة {surah.name_arabic} — الآية {ayah.verse_number}
            </span>
          </div>

          {/* Social Share Buttons Grid */}
          <div className="space-y-2">
            <span className="text-xs font-semibold text-stone-500 dark:text-stone-400 block">
              مشاركة سريعة عبر التطبيقات:
            </span>
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={openWhatsApp}
                className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs transition"
              >
                <MessageCircle className="w-4 h-4" />
                <span>واتساب</span>
              </button>

              <button
                onClick={openTelegram}
                className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-semibold shadow-xs transition"
              >
                <Send className="w-4 h-4" />
                <span>تيليجرام</span>
              </button>

              <button
                onClick={openTwitter}
                className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-stone-900 dark:bg-stone-800 hover:bg-black text-white text-xs font-semibold shadow-xs transition"
              >
                <Twitter className="w-4 h-4" />
                <span>منصة X</span>
              </button>
            </div>
          </div>

          {/* Copy Buttons */}
          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-stone-200 dark:border-stone-800">
            <button
              onClick={handleCopyText}
              className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950 text-stone-800 dark:text-stone-200 hover:bg-stone-100 text-xs font-medium transition"
            >
              {copiedText ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              <span>{copiedText ? 'تم نسخ النص!' : 'نسخ نص الآية'}</span>
            </button>

            <button
              onClick={handleCopyLink}
              className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950 text-stone-800 dark:text-stone-200 hover:bg-stone-100 text-xs font-medium transition"
            >
              {copiedLink ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              <span>{copiedLink ? 'تم نسخ الرابط!' : 'نسخ رابط الآية'}</span>
            </button>
          </div>

          {/* Generate Verse Image Card */}
          <div className="pt-2 border-t border-stone-200 dark:border-stone-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-stone-700 dark:text-stone-300">
                بطاقة الآية الفاخرة (تصميم جاهز للنشر):
              </span>
              <button
                onClick={generateVerseCard}
                className="flex items-center gap-1 text-xs text-emerald-700 dark:text-emerald-400 font-semibold hover:underline"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{cardGenerated ? 'إعادة إنشاء البطاقة' : 'إنشاء بطاقة مصورة'}</span>
              </button>
            </div>

            {cardGenerated && cardImageUrl && (
              <div className="space-y-3">
                <img
                  src={cardImageUrl}
                  alt="بطاقة الآية"
                  className="w-full max-h-64 object-contain rounded-2xl border border-amber-300 dark:border-amber-900 shadow-md"
                />
                <a
                  href={cardImageUrl}
                  download={`Ayah_${surah.id}_${ayah.verse_number}.png`}
                  className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-stone-950 text-xs font-bold shadow-xs transition"
                >
                  <Download className="w-4 h-4" />
                  <span>تنزيل بطاقة الصورة عالية الدقة (PNG)</span>
                </a>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950/60 text-center">
          <button
            onClick={onClose}
            className="w-full py-2 rounded-xl text-xs font-semibold text-stone-600 dark:text-stone-400 hover:bg-stone-200/50 dark:hover:bg-stone-800 transition"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
