import { useState, type FormEvent } from 'react';
import { ArrowRight, Plus, Wifi } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { MAX_NICKNAME_LENGTH } from '@pushpull/shared';

interface RoomLobbyProps {
  initialNickname: string;
  busy: boolean;
  connected: boolean;
  error: string | null;
  onCreateRoom: (nickname: string) => void;
  onJoinRoom: (code: string, nickname: string) => void;
}

export function RoomLobby({
  initialNickname,
  busy,
  connected,
  error,
  onCreateRoom,
  onJoinRoom,
}: RoomLobbyProps) {
  const { t } = useTranslation();
  const [nickname, setNickname] = useState(initialNickname);
  const [code, setCode] = useState('');

  const handleJoinSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!code.trim() || busy || !connected) return;
    onJoinRoom(code, nickname);
  };

  return (
    <section className="mx-auto w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8">
      <div className="mb-6 text-center">
        <div className="mx-auto mb-3 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
          <Wifi className="h-6 w-6" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {t('lobby.title')}
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          {t('lobby.subtitle')}
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
        >
          {error}
        </div>
      )}

      <div className="mb-5">
        <label
          htmlFor="device-nickname"
          className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
        >
          {t('lobby.nicknameLabel')}
        </label>
        <input
          id="device-nickname"
          type="text"
          maxLength={MAX_NICKNAME_LENGTH}
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
          placeholder={t('lobby.nicknamePlaceholder')}
          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500 dark:focus:border-indigo-400"
        />
      </div>

      <button
        type="button"
        disabled={busy || !connected}
        onClick={() => onCreateRoom(nickname)}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:focus:ring-offset-slate-900"
      >
        <Plus className="h-4 w-4" />
        {t('lobby.createRoom')}
      </button>

      <div className="my-5 flex items-center gap-3">
        <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
        <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
          {t('lobby.orJoin')}
        </span>
        <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
      </div>

      <form onSubmit={handleJoinSubmit} className="flex flex-col gap-2.5 sm:flex-row">
        <input
          type="text"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder={t('lobby.codePlaceholder')}
          aria-label={t('lobby.codePlaceholder')}
          autoComplete="off"
          spellCheck={false}
          className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-sm uppercase tracking-wider text-slate-900 placeholder:font-sans placeholder:normal-case placeholder:tracking-normal placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500"
        />
        <button
          type="submit"
          disabled={busy || !connected || !code.trim()}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100 px-4 py-2.5 text-sm font-semibold text-slate-900 transition hover:bg-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700"
        >
          {t('lobby.joinRoom')}
          <ArrowRight className="h-4 w-4" />
        </button>
      </form>
    </section>
  );
}
