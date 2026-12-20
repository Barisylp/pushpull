import { ArrowLeftRight, LogOut } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { Theme } from '../../hooks/useTheme';
import { ThemeToggle } from './ThemeToggle';

export type ConnectionStatus = 'connected' | 'connecting' | 'disconnected';

interface HeaderProps {
  theme: Theme;
  onToggleTheme: () => void;
  connectionStatus?: ConnectionStatus;
  roomCode?: string | null;
  onLeaveRoom?: () => void;
}

const STATUS_DOT: Record<ConnectionStatus, string> = {
  connected: 'bg-emerald-500',
  connecting: 'bg-amber-400 animate-pulse',
  disconnected: 'bg-rose-500',
};

export function Header({
  theme,
  onToggleTheme,
  connectionStatus = 'disconnected',
  roomCode,
  onLeaveRoom,
}: HeaderProps) {
  const { t } = useTranslation();

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/80 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-950/80">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm">
            <ArrowLeftRight className="h-4 w-4" />
          </div>
          <span className="text-base font-semibold tracking-tight text-slate-900 dark:text-white">
            {t('app.name')}
          </span>
          {roomCode && (
            <span className="hidden rounded-md bg-indigo-50 px-2 py-0.5 font-mono text-xs font-medium text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 sm:inline-block">
              {roomCode}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <span
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
            aria-live="polite"
          >
            <span
              className={`h-2 w-2 rounded-full ${STATUS_DOT[connectionStatus]}`}
            />
            {t(`connection.${connectionStatus}`)}
          </span>

          {roomCode && onLeaveRoom && (
            <button
              type="button"
              onClick={onLeaveRoom}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t('room.leave')}</span>
            </button>
          )}

          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
        </div>
      </div>
    </header>
  );
}
