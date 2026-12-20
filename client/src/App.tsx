import { useTranslation } from 'react-i18next';
import { Header } from './components/layout/Header';
import { DeviceList } from './components/room/DeviceList';
import { QrPairingCard } from './components/room/QrPairingCard';
import { RoomLobby } from './components/room/RoomLobby';
import { useNetworkInfo } from './hooks/useNetworkInfo';
import { useRoom } from './hooks/useRoom';
import { useTheme } from './hooks/useTheme';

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
  } = useRoom();

  return (
    <div className="flex min-h-screen flex-col">
      <Header
        theme={theme}
        onToggleTheme={toggleTheme}
        connectionStatus={connectionStatus}
        roomCode={room?.code}
        onLeaveRoom={leaveRoom}
      />

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-6 sm:py-10">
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

            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                {t('transfer.feedTitle')}
              </h2>
              <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                {t('transfer.emptyFeed')}
              </p>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
