import { useState, type FormEvent } from 'react';
import {
  Check,
  Laptop,
  Monitor,
  Pencil,
  Smartphone,
  Tablet,
  Users,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  MAX_NICKNAME_LENGTH,
  type Device,
  type DeviceType,
} from '@pushpull/shared';

interface DeviceListProps {
  devices: Device[];
  currentDeviceId: string;
  onRename: (nickname: string) => void;
}

function DeviceIcon({ type }: { type: DeviceType }) {
  switch (type) {
    case 'mobile':
      return <Smartphone className="h-4 w-4" />;
    case 'tablet':
      return <Tablet className="h-4 w-4" />;
    case 'desktop':
      return <Monitor className="h-4 w-4" />;
    default:
      return <Laptop className="h-4 w-4" />;
  }
}

export function DeviceList({
  devices,
  currentDeviceId,
  onRename,
}: DeviceListProps) {
  const { t } = useTranslation();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');

  const startEditing = (currentNickname: string) => {
    setDraft(currentNickname);
    setEditing(true);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = draft.trim();
    if (trimmed) {
      onRename(trimmed);
    }
    setEditing(false);
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
        <Users className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
        <span>{t('room.devicesTitle', { count: devices.length })}</span>
      </div>

      <ul className="space-y-2">
        {devices.map((device) => {
          const isMe = device.id === currentDeviceId;

          return (
            <li
              key={device.id}
              className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-950/60"
            >
              <div className="flex min-w-0 flex-1 items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-slate-600 shadow-sm dark:bg-slate-900 dark:text-slate-300">
                  <DeviceIcon type={device.deviceType} />
                </span>

                {isMe && editing ? (
                  <form
                    onSubmit={handleSubmit}
                    className="flex min-w-0 flex-1 items-center gap-1.5"
                  >
                    <input
                      type="text"
                      value={draft}
                      maxLength={MAX_NICKNAME_LENGTH}
                      onChange={(e) => setDraft(e.target.value)}
                      aria-label={t('room.editNickname')}
                      autoFocus
                      className="min-w-0 flex-1 rounded-lg border border-indigo-400 bg-white px-2 py-1 text-xs text-slate-900 focus:outline-none dark:bg-slate-900 dark:text-white"
                    />
                    <button
                      type="submit"
                      aria-label={t('room.save')}
                      className="rounded-md bg-indigo-600 p-1 text-white hover:bg-indigo-500"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label={t('room.cancel')}
                      onClick={() => setEditing(false)}
                      className="rounded-md bg-slate-200 p-1 text-slate-700 hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-300"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </form>
                ) : (
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="truncate text-sm font-medium text-slate-800 dark:text-slate-100">
                      {device.nickname}
                    </span>
                    {isMe && (
                      <span className="shrink-0 rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                        {t('room.you')}
                      </span>
                    )}
                  </div>
                )}
              </div>

              {isMe && !editing && (
                <button
                  type="button"
                  onClick={() => startEditing(device.nickname)}
                  aria-label={t('room.editNickname')}
                  title={t('room.editNickname')}
                  className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
