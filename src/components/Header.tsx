import React, { useEffect, useRef, useState } from 'react';
import { Bell, BellOff, Bot, Camera, Languages, Mail, MessageCircle, Moon, Settings, Sun } from 'lucide-react';
import { useAppSettings } from '../lib/i18n';
import {
  NotificationPrefs,
  loadNotificationPrefs,
  requestAndEnableNotifications,
  saveNotificationPrefs,
  subscribeToWebPush,
  triggerTestNotification,
  unsubscribeFromWebPush,
} from '../lib/scanStore';

interface HeaderProps {
  activeView: 'workbench' | 'ai';
  onOpenAi: () => void;
  onOpenWorkbench: () => void;
  onOpenScanner: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeView,
  onOpenAi,
  onOpenWorkbench,
  onOpenScanner,
}) => {
  const { theme, setTheme, lang, setLang } = useAppSettings();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [notifPrefs, setNotifPrefs] = useState<NotificationPrefs>(() => loadNotificationPrefs());
  const [notifPermission, setNotifPermission] = useState<NotificationPermission | 'unsupported'>(() =>
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported',
  );
  const [notifBusy, setNotifBusy] = useState(false);
  const [testSent, setTestSent] = useState(false);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!settingsOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        popoverRef.current &&
        !popoverRef.current.contains(target) &&
        buttonRef.current &&
        !buttonRef.current.contains(target)
      ) {
        setSettingsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSettingsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [settingsOpen]);

  useEffect(() => {
    if (settingsOpen && typeof window !== 'undefined' && 'Notification' in window) {
      setNotifPermission(Notification.permission);
      setNotifPrefs(loadNotificationPrefs());
    }
  }, [settingsOpen]);

  const handleToggleNotifications = async () => {
    if (notifBusy) return;
    setNotifBusy(true);
    try {
      if (notifPrefs.enabled && notifPermission === 'granted') {
        const next: NotificationPrefs = { ...notifPrefs, enabled: false };
        setNotifPrefs(next);
        saveNotificationPrefs(next);
        await unsubscribeFromWebPush();
      } else {
        const res = await requestAndEnableNotifications(lang, notifPrefs);
        setNotifPrefs(res.prefs);
        if (typeof window !== 'undefined' && 'Notification' in window) {
          setNotifPermission(Notification.permission);
        }
      }
    } finally {
      setNotifBusy(false);
    }
  };

  const handleToggleDailyReminder = async () => {
    const next: NotificationPrefs = {
      ...notifPrefs,
      dailyReminderEnabled: !notifPrefs.dailyReminderEnabled,
    };
    setNotifPrefs(next);
    saveNotificationPrefs(next);
    if (next.enabled && notifPermission === 'granted') {
      await subscribeToWebPush(lang, next);
    }
  };

  const handleChangeReminderHour = async (hour: number) => {
    const next: NotificationPrefs = { ...notifPrefs, reminderHour: hour };
    setNotifPrefs(next);
    saveNotificationPrefs(next);
    if (next.enabled && notifPermission === 'granted') {
      await subscribeToWebPush(lang, next);
    }
  };

  const handleSendTest = async () => {
    if (notifBusy) return;
    setNotifBusy(true);
    try {
      if (notifPermission !== 'granted') {
        const res = await requestAndEnableNotifications(lang, notifPrefs);
        setNotifPrefs(res.prefs);
        if (typeof window !== 'undefined' && 'Notification' in window) {
          setNotifPermission(Notification.permission);
        }
        if (!res.granted) return;
      }
      const ok = await triggerTestNotification(lang);
      if (ok) {
        setTestSent(true);
        setTimeout(() => setTestSent(false), 2200);
      }
    } finally {
      setNotifBusy(false);
    }
  };

  const isAr = lang === 'ar';

  return (
    <header className="relative md:sticky md:top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm pt-[env(safe-area-inset-top)] transition-colors">
      <div className="relative mx-auto flex max-w-[1200px] items-center justify-between gap-2 sm:gap-8 px-3 py-3 sm:px-6">
        <a
          href="#workbench"
          onClick={() => {
            if (activeView !== 'workbench') {
              onOpenWorkbench();
            }
          }}
          className="inline-flex items-center gap-2 text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0"
        >
          <img
            src="/src/assets/images/ohm_app_icon_1796923924499.jpg"
            alt={isAr ? 'أيقونة تطبيق مقياس أوم' : 'Ohm Meter App Icon'}
            referrerPolicy="no-referrer"
            className="h-8 w-8 rounded-lg object-cover shadow-xs ring-1 ring-slate-200/80 dark:ring-slate-700"
          />
          <span>{isAr ? 'مقياس أوم' : 'Ohm Meter'}</span>
        </a>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
          <a
            href="#workbench"
            onClick={() => onOpenWorkbench()}
            className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            {isAr ? 'حاسبة الألوان' : 'Calculator'}
          </a>
          <a
            href="#presets"
            onClick={() => onOpenWorkbench()}
            className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            {isAr ? 'القيم الشائعة' : 'Presets'}
          </a>
          <a
            href="#color-chart"
            onClick={() => onOpenWorkbench()}
            className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            {isAr ? 'جدول الألوان' : 'Color Chart'}
          </a>
          <a
            href="#history"
            onClick={() => onOpenWorkbench()}
            className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            {isAr ? 'السجل' : 'History'}
          </a>
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => (activeView === 'ai' ? onOpenWorkbench() : onOpenAi())}
            aria-pressed={activeView === 'ai'}
            aria-label={isAr ? 'مساعد الذكاء الاصطناعي AI' : 'AI Assistant'}
            className={`inline-flex min-h-[44px] sm:min-h-0 items-center gap-1.5 rounded-lg border px-2.5 sm:px-3 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeView === 'ai'
                ? 'border-blue-600 bg-blue-600 text-white'
                : 'border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/60'
            }`}
          >
            <Bot className="h-4 w-4" aria-hidden="true" />
            <span dir="ltr">AI</span>
          </button>

          <button
            ref={buttonRef}
            type="button"
            onClick={() => setSettingsOpen((prev) => !prev)}
            aria-expanded={settingsOpen}
            aria-haspopup="true"
            aria-label={isAr ? 'الإعدادات' : 'Settings'}
            className={`inline-flex min-h-[44px] sm:min-h-0 items-center gap-1.5 rounded-lg border px-2.5 sm:px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              settingsOpen
                ? 'border-blue-600 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-950/60 dark:text-blue-300'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'
            }`}
          >
            <Settings className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">
              {isAr ? 'الإعدادات' : 'Settings'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              onOpenWorkbench();
              onOpenScanner();
            }}
            className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-1.5 sm:gap-2 rounded-lg bg-blue-600 px-2.5 sm:px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Camera className="h-4 w-4" aria-hidden="true" />
            <span className="sm:hidden">{isAr ? 'تصوير' : 'Scan'}</span>
            <span className="hidden sm:inline">{isAr ? 'تصوير المقاومة' : 'Scan'}</span>
          </button>
        </div>

        {settingsOpen && (
          <div
            ref={popoverRef}
            role="dialog"
            aria-label={isAr ? 'الإعدادات' : 'Settings'}
            className={`absolute inset-x-4 top-full mt-2 sm:inset-x-auto sm:w-72 max-h-[calc(100dvh-5rem)] overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 shadow-xl z-50 ${
              isAr ? 'sm:left-6' : 'sm:right-6'
            }`}
          >
            <div className="space-y-4">
              <div>
                <span className="mb-2 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {isAr ? 'مظهر الموقع' : 'Theme'}
                </span>
                <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 p-1">
                  <button
                    type="button"
                    onClick={() => setTheme('light')}
                    className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      theme === 'light'
                        ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isAr ? 'فاتح' : 'Light'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTheme('dark')}
                    className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      theme === 'dark'
                        ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isAr ? 'داكن' : 'Dark'}</span>
                  </button>
                </div>
              </div>

              <div className="border-t border-slate-100 dark:border-slate-800 pt-3">
                <span className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  <Languages className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" aria-hidden="true" />
                  <span>{isAr ? 'لغة الموقع' : 'Language'}</span>
                </span>
                <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 p-1">
                  <button
                    type="button"
                    onClick={() => setLang('ar')}
                    className={`min-h-[38px] rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      lang === 'ar'
                        ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    العربية
                  </button>
                  <button
                    type="button"
                    onClick={() => setLang('en')}
                    className={`min-h-[38px] rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      lang === 'en'
                        ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    English
                  </button>
                </div>
              </div>

              <div className="border-t border-slate-100 dark:border-slate-800 pt-3">
                <span className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  <Bell className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" aria-hidden="true" />
                  <span>{isAr ? 'الإشعارات والتذكير اليومي' : 'Alerts & Daily Reminder'}</span>
                </span>

                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => void handleToggleNotifications()}
                    disabled={notifBusy || notifPermission === 'unsupported'}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                      notifPrefs.enabled && notifPermission === 'granted'
                        ? 'border-blue-300 dark:border-blue-700 bg-blue-50 dark:bg-blue-950/50 text-blue-800 dark:text-blue-200'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className="flex items-center gap-1.5 min-w-0">
                      {notifPrefs.enabled && notifPermission === 'granted' ? (
                        <Bell className="h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                      ) : (
                        <BellOff className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                      )}
                      <span className="truncate">
                        {notifPermission === 'denied'
                          ? isAr
                            ? 'الإشعارات محظورة من المتصفح'
                            : 'Blocked in browser'
                          : notifPrefs.enabled && notifPermission === 'granted'
                            ? isAr
                              ? 'إشعارات الخلفية مفعّلة'
                              : 'Background Alerts On'
                            : isAr
                              ? 'تفعيل إشعارات الخلفية'
                              : 'Enable Background Alerts'}
                      </span>
                    </span>
                    <span className="text-[11px] opacity-80 shrink-0">
                      {notifPrefs.enabled && notifPermission === 'granted'
                        ? isAr
                          ? 'مفعّل'
                          : 'ON'
                        : isAr
                          ? 'معطّل'
                          : 'OFF'}
                    </span>
                  </button>

                  {notifPermission !== 'denied' && notifPermission !== 'unsupported' && (
                    <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 p-2.5 space-y-2">
                      <label className="flex items-center justify-between gap-2 text-[11px] text-slate-700 dark:text-slate-200 cursor-pointer">
                        <span>
                          {isAr ? 'رسالة يومية لفحص المقاومة' : 'Daily resistor check prompt'}
                        </span>
                        <input
                          type="checkbox"
                          checked={notifPrefs.dailyReminderEnabled}
                          onChange={() => void handleToggleDailyReminder()}
                          className="h-4 w-4 accent-blue-600 cursor-pointer"
                        />
                      </label>

                      {notifPrefs.dailyReminderEnabled && (
                        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-300">
                          <span>{isAr ? 'موعد التذكير:' : 'Time:'}</span>
                          <select
                            value={notifPrefs.reminderHour}
                            onChange={(e) => void handleChangeReminderHour(Number(e.target.value))}
                            className="rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-2 py-0.5 text-[11px] font-mono text-slate-800 dark:text-slate-100"
                          >
                            {[8, 9, 10, 12, 14, 16, 18, 20, 21].map((h) => (
                              <option key={h} value={h}>
                                {String(h).padStart(2, '0')}:00
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => void handleSendTest()}
                        disabled={notifBusy}
                        className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                      >
                        {testSent
                          ? isAr
                            ? 'تم إرسال الإشعار التجريبي'
                            : 'Test notification sent'
                          : isAr
                            ? 'اختبار الإشعار الآن'
                            : 'Send test alert'}
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="border-t border-slate-100 dark:border-slate-800 pt-3">
                <span className="mb-2 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {isAr ? 'تواصل معنا' : 'Contact Us'}
                </span>
                <div className="space-y-2">
                  <a
                    href="mailto:www.eyadomar553@gmail.com"
                    className="flex items-center gap-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3 py-2 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Mail className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                    <div className="min-w-0 flex-1">
                      <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                        {isAr ? 'عبر البريد الإلكتروني' : 'Via Email'}
                      </span>
                      <span
                        dir="ltr"
                        className="block font-mono text-[11px] font-medium text-slate-800 dark:text-slate-100 truncate"
                      >
                        www.eyadomar553@gmail.com
                      </span>
                    </div>
                  </a>

                  <a
                    href="https://wa.me/201031781648"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3 py-2 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <MessageCircle className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    <div className="min-w-0 flex-1">
                      <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                        {isAr ? 'أو واتساب' : 'Or WhatsApp'}
                      </span>
                      <span
                        dir="ltr"
                        className="block font-mono text-xs font-semibold tabular-nums text-slate-800 dark:text-slate-100"
                      >
                        01031781648
                      </span>
                    </div>
                  </a>
                </div>
              </div>

              <p className="border-t border-slate-100 dark:border-slate-800 pt-2.5 text-center text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                {isAr
                  ? 'هذا البرنامج تحت رقابة وتصنيع المبرمج إياد عمر محمد المصري'
                  : 'This program is supervised and developed by programmer Eyad Omar Mohamed El-Masry'}
              </p>
            </div>
          </div>
        )}
      </div>
    </header>
  );
};
