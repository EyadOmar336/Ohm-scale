import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { useAppSettings } from '../lib/i18n';

export const OfflineBanner: React.FC = () => {
  const isOnline = useOnlineStatus();
  const { lang } = useAppSettings();

  if (isOnline) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="border-b border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/60 px-4 py-2 text-amber-900 dark:text-amber-200"
    >
      <div className="mx-auto flex max-w-[1200px] items-center gap-2 text-xs font-medium">
        <WifiOff className="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" aria-hidden="true" />
        <span>
          {lang === 'ar'
            ? 'أنت في وضع عدم الاتصال بالإنترنت — حاسبات الألوان وSMD والمقاومات الزخرفية تعمل بالكامل، بينما يتطلب التصوير بالذكاء الاصطناعي اتصالاً بالشبكة.'
            : 'You are offline — Color, SMD, and Fusible calculators work fully offline, while AI photo scanning requires an internet connection.'}
        </span>
      </div>
    </div>
  );
};
