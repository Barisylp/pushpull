import { useState, type FormEvent, type KeyboardEvent } from 'react';
import { Send } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { MAX_TEXT_LENGTH } from '@pushpull/shared';

interface TextComposerProps {
  disabled?: boolean;
  onSend: (content: string) => Promise<boolean>;
}

export function TextComposer({ disabled = false, onSend }: TextComposerProps) {
  const { t } = useTranslation();
  const [content, setContent] = useState('');
  const [sending, setSending] = useState(false);

  const submit = async () => {
    const trimmed = content.trim();
    if (!trimmed || sending || disabled) return;

    setSending(true);
    const ok = await onSend(trimmed);
    setSending(false);
    if (ok) {
      setContent('');
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    void submit();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      void submit();
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
      <textarea
        rows={3}
        value={content}
        maxLength={MAX_TEXT_LENGTH}
        disabled={disabled || sending}
        onChange={(e) => setContent(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={t('transfer.textPlaceholder')}
        className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500"
      />

      <div className="mt-3 flex items-center justify-between gap-2">
        <span className="hidden text-xs text-slate-400 sm:inline">
          {t('transfer.pasteHint')}
        </span>
        <button
          type="submit"
          disabled={disabled || sending || !content.trim()}
          className="ml-auto inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Send className="h-4 w-4" />
          {t('transfer.send')}
        </button>
      </div>
    </form>
  );
}
