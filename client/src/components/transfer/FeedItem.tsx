import { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
  MessageSquare,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { TransferItem } from '@pushpull/shared';
import { buildAuthorizedDownloadUrl } from '../../services/fileApi';
import { formatBytes, formatTime } from '../../utils/format';
import { isSafeHttpUrl } from '../../utils/url';

interface FeedItemProps {
  item: TransferItem;
  currentDeviceId: string;
  sessionToken: string;
}

export function FeedItem({
  item,
  currentDeviceId,
  sessionToken,
}: FeedItemProps) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const isMe = item.senderId === currentDeviceId;

  const handleCopyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore if clipboard API is restricted.
    }
  };

  if (item.kind === 'file') {
    const downloadHref = buildAuthorizedDownloadUrl(
      item.downloadUrl,
      sessionToken,
    );

    return (
      <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
              <FileText className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  {item.senderNickname}
                </span>
                {isMe && (
                  <span className="rounded-full bg-indigo-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                    {t('room.you')}
                  </span>
                )}
                <span>·</span>
                <time>{formatTime(item.createdAt)}</time>
              </div>
              <p className="mt-1 break-all text-sm font-semibold text-slate-900 dark:text-white">
                {item.fileName}
              </p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {formatBytes(item.fileSize)}
              </p>
            </div>
          </div>

          <a
            href={downloadHref}
            download={item.fileName}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <Download className="h-3.5 w-3.5" />
            {t('transfer.download')}
          </a>
        </div>
      </article>
    );
  }

  const safeUrls = item.detectedUrls.filter(isSafeHttpUrl);

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
        <MessageSquare className="h-3.5 w-3.5 text-indigo-500" />
        <span className="font-medium text-slate-700 dark:text-slate-300">
          {item.senderNickname}
        </span>
        {isMe && (
          <span className="rounded-full bg-indigo-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
            {t('room.you')}
          </span>
        )}
        <span>·</span>
        <time>{formatTime(item.createdAt)}</time>
      </div>

      <p className="mt-2 whitespace-pre-wrap break-words text-sm text-slate-900 dark:text-slate-100">
        {item.content}
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => void handleCopyText(item.content)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-500" />
              {t('transfer.copied')}
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              {t('transfer.copy')}
            </>
          )}
        </button>

        {safeUrls.map((url) => (
          <a
            key={url}
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex max-w-full items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-900/60 dark:bg-indigo-950/50 dark:text-indigo-300 dark:hover:bg-indigo-950"
          >
            <ExternalLink className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">
              {safeUrls.length === 1 ? t('transfer.open') : url}
            </span>
          </a>
        ))}
      </div>
    </article>
  );
}
