import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Header } from './components/layout/Header';
import { DeviceList } from './components/room/DeviceList';
import { QrPairingCard } from './components/room/QrPairingCard';
import { RoomLobby } from './components/room/RoomLobby';
import { FeedItem } from './components/transfer/FeedItem';
import { FileDropzone } from './components/transfer/FileDropzone';
import { TextComposer } from './components/transfer/TextComposer';
import { useFileTransfer } from './hooks/useFileTransfer';
import { useNetworkInfo } from './hooks/useNetworkInfo';
import { useRoom } from './hooks/useRoom';
import { useTheme } from './hooks/useTheme';

function consumeWebShareTarget(): string | null {
  const url = new URL(window.location.href);
  if (url.searchParams.get('share') !== '1') {
    return null;
  }

  const parts = [
    url.searchParams.get('title'),
    url.searchParams.get('text'),
    url.searchParams.get('url'),
  ]
    .map((part) => part?.trim())
    .filter((part): part is string => Boolean(part));

  url.searchParams.delete('share');
  url.searchParams.delete('title');
  url.searchParams.delete('text');
  url.searchParams.delete('url');
  window.history.replaceState({}, '', url.toString());

  if (parts.length === 0) return null;
  // Avoid duplicating URL if Android includes it in both text and url fields.
  const uniqueParts = Array.from(new Set(parts));
  return uniqueParts.join('\n');
}

export function App() {
  const { t } = useTranslation();
  const { theme, toggleTheme } = useTheme();
  const { pairingBaseUrl, isUsingLanOverride } = useNetworkInfo();
  const {
    connectionStatus,
    room,
    error,
    busy,
    savedNickname,
    createRoom,
    joinRoom,
    leaveRoom,
    renameDevice,
    sendText,
  } = useRoom();

  const { uploads, uploadFiles, dismissUpload } = useFileTransfer(
    room?.code ?? null,
    room?.sessionToken ?? null,
  );

  const [pendingShareText, setPendingShareText] = useState<string | null>(() =>
    consumeWebShareTarget(),
  );

  // Flush any text/link received via the PWA Web Share Target once in a room.
  useEffect(() => {
    if (!room || !pendingShareText) return;
    const textToSend = pendingShareText;
    setPendingShareText(null);
    void sendText(textToSend);
  }, [room, pendingShareText, sendText]);

  // Global Ctrl+V support: paste screenshots anywhere, or paste text when outside inputs.
  useEffect(() => {
    if (!room) return;

    const handlePaste = (event: ClipboardEvent) => {
      const clipboard = event.clipboardData;
      if (!clipboard) return;

      const pastedFiles: File[] = [];
      for (const item of Array.from(clipboard.items)) {
        if (item.kind === 'file') {
          const file = item.getAsFile();
          if (file) {
            const namedFile =
              file.name && file.name !== 'image.png'
                ? file
                : new File(
                    [file],
                    `clipboard-${new Date().toISOString().replace(/[:.]/g, '-')}.png`,
                    { type: file.type || 'image/png' },
                  );
            pastedFiles.push(namedFile);
          }
        }
      }

      if (pastedFiles.length > 0) {
        event.preventDefault();
        void uploadFiles(pastedFiles);
        return;
      }

      const activeTag = document.activeElement?.tagName;
      const isEditingInput =
        activeTag === 'INPUT' ||
        activeTag === 'TEXTAREA' ||
        (document.activeElement as HTMLElement | null)?.isContentEditable;

      if (!isEditingInput) {
        const text = clipboard.getData('text/plain')?.trim();
        if (text) {
          event.preventDefault();
          void sendText(text);
        }
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [room, sendText, uploadFiles]);

  const orderedItems = room ? [...room.items].reverse() : [];

  return (
    <div className="flex min-h-screen flex-col">
      <Header
        theme={theme}
        onToggleTheme={toggleTheme}
        connectionStatus={connectionStatus}
        roomCode={room?.code}
        onLeaveRoom={leaveRoom}
      />

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-6 sm:py-8">
        {!room ? (
          <div className="flex flex-1 items-center justify-center">
            <RoomLobby
              initialNickname={savedNickname}
              busy={busy}
              connected={connectionStatus === 'connected'}
              error={error}
              onCreateRoom={createRoom}
              onJoinRoom={joinRoom}
            />
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
            <aside className="space-y-4">
              <QrPairingCard
                roomCode={room.code}
                pairingBaseUrl={pairingBaseUrl}
                isUsingLanOverride={isUsingLanOverride}
              />
              <DeviceList
                devices={room.devices}
                currentDeviceId={room.deviceId}
                onRename={renameDevice}
              />
            </aside>

            <div className="space-y-4">
              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
                >
                  {error}
                </div>
              )}

              <TextComposer
                disabled={connectionStatus !== 'connected'}
                onSend={sendText}
              />

              <FileDropzone
                disabled={connectionStatus !== 'connected'}
                uploads={uploads}
                onFilesSelected={(files) => void uploadFiles(files)}
                onDismissUpload={dismissUpload}
              />

              <section className="space-y-3">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  {t('transfer.feedTitle')}
                </h2>

                {orderedItems.length === 0 ? (
                  <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                    {t('transfer.emptyFeed')}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {orderedItems.map((item) => (
                      <FeedItem
                        key={item.id}
                        item={item}
                        currentDeviceId={room.deviceId}
                        sessionToken={room.sessionToken}
                      />
                    ))}
                  </div>
                )}
              </section>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
