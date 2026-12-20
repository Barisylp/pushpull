import { useState } from 'react';
import { Check, Copy, Link2, QrCode } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useTranslation } from 'react-i18next';

interface QrPairingCardProps {
  roomCode: string;
  pairingBaseUrl: string;
  isUsingLanOverride: boolean;
}

function formatRoomCode(code: string): string {
  if (code.length === 8) {
    return `${code.slice(0, 4)}-${code.slice(4)}`;
  }
  return code;
}

export function QrPairingCard({
  roomCode,
  pairingBaseUrl,
  isUsingLanOverride,
}: QrPairingCardProps) {
  const { t } = useTranslation();
  const [copiedTarget, setCopiedTarget] = useState<'code' | 'link' | null>(null);

  const inviteUrl = `${pairingBaseUrl}/?room=${encodeURIComponent(roomCode)}`;

  const handleCopy = async (value: string, target: 'code' | 'link') => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedTarget(target);
      window.setTimeout(() => setCopiedTarget(null), 1800);
    } catch {
      // Clipboard API may be unavailable on non-HTTPS origins; ignore gracefully.
    }
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
        <QrCode className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
        <span>{t('room.code')}</span>
      </div>

      <div className="flex flex-col items-center">
        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-inner">
          <QRCodeSVG
            value={inviteUrl}
            size={168}
            level="M"
            bgColor="#ffffff"
            fgColor="#0f172a"
          />
        </div>

        <p className="mt-3 text-center text-xs text-slate-500 dark:text-slate-400">
          {t('room.scanHint')}
        </p>

        <div className="mt-3 font-mono text-xl font-bold tracking-widest text-slate-900 dark:text-white">
          {formatRoomCode(roomCode)}
        </div>

        {isUsingLanOverride && (
          <p className="mt-1.5 text-center text-[11px] text-indigo-600 dark:text-indigo-400">
            {t('room.lanHint', { url: pairingBaseUrl })}
          </p>
        )}

        <div className="mt-4 grid w-full grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => void handleCopy(roomCode, 'code')}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            {copiedTarget === 'code' ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-500" />
                {t('room.copied')}
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                {t('room.copyCode')}
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => void handleCopy(inviteUrl, 'link')}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            {copiedTarget === 'link' ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-500" />
                {t('room.copied')}
              </>
            ) : (
              <>
                <Link2 className="h-3.5 w-3.5" />
                {t('room.copyLink')}
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  );
}
