import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/usePWAInstall';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-20 left-4 z-40 flex items-center gap-2 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xl animate-fade-in border border-amber-500">
      <WifiOff className="w-4 h-4" />
      <span>وضع عدم الاتصال — يتم استخدام البيانات المحفوظة محلياً بسرعة فائقة</span>
    </div>
  );
};
