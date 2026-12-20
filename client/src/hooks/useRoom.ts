import { useCallback, useEffect, useRef, useState } from 'react';
import type { RoomSnapshot, TransferItem } from '@pushpull/shared';
import type { ConnectionStatus } from '../components/layout/Header';
import { createAppSocket, type AppSocket } from '../services/socket';
import { detectDeviceType } from '../utils/url';

const NICKNAME_STORAGE_KEY = 'pushpull:nickname';

function readRoomCodeFromUrl(): string | null {
  const params = new URLSearchParams(window.location.search);
  const code = params.get('room');
  return code && code.trim().length > 0 ? code.trim() : null;
}

function updateUrlRoomCode(code: string | null): void {
  const url = new URL(window.location.href);
  if (code) {
    url.searchParams.set('room', code);
  } else {
    url.searchParams.delete('room');
  }
  window.history.replaceState({}, '', url.toString());
}

export function useRoom() {
  const socketRef = useRef<AppSocket | null>(null);
  const [connectionStatus, setConnectionStatus] =
    useState<ConnectionStatus>('connecting');
  const [room, setRoom] = useState<RoomSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [savedNickname, setSavedNickname] = useState<string>(
    () => window.localStorage.getItem(NICKNAME_STORAGE_KEY) ?? '',
  );

  const persistNickname = useCallback((nickname?: string) => {
    const trimmed = nickname?.trim() ?? '';
    setSavedNickname(trimmed);
    if (trimmed) {
      window.localStorage.setItem(NICKNAME_STORAGE_KEY, trimmed);
    } else {
      window.localStorage.removeItem(NICKNAME_STORAGE_KEY);
    }
  }, []);

  const joinRoom = useCallback(
    (code: string, nickname?: string) => {
      const socket = socketRef.current;
      if (!socket) return;

      const trimmedCode = code.trim();
      if (!trimmedCode) return;

      setBusy(true);
      setError(null);
      const effectiveNickname = (nickname ?? savedNickname).trim() || undefined;
      if (nickname !== undefined) {
        persistNickname(nickname);
      }

      socket.emit(
        'room:join',
        {
          code: trimmedCode,
          nickname: effectiveNickname,
          deviceType: detectDeviceType(),
        },
        (res) => {
          setBusy(false);
          if (!res.ok) {
            setError(res.error);
            updateUrlRoomCode(null);
            return;
          }
          setRoom(res.data);
          updateUrlRoomCode(res.data.code);
        },
      );
    },
    [persistNickname, savedNickname],
  );

  const createRoom = useCallback(
    (nickname?: string) => {
      const socket = socketRef.current;
      if (!socket) return;

      setBusy(true);
      setError(null);
      const effectiveNickname = (nickname ?? savedNickname).trim() || undefined;
      if (nickname !== undefined) {
        persistNickname(nickname);
      }

      socket.emit(
        'room:create',
        {
          nickname: effectiveNickname,
          deviceType: detectDeviceType(),
        },
        (res) => {
          setBusy(false);
          if (!res.ok) {
            setError(res.error);
            return;
          }
          setRoom(res.data);
          updateUrlRoomCode(res.data.code);
        },
      );
    },
    [persistNickname, savedNickname],
  );

  const leaveRoom = useCallback(() => {
    socketRef.current?.emit('room:leave');
    setRoom(null);
    setError(null);
    updateUrlRoomCode(null);
  }, []);

  const renameDevice = useCallback(
    (nickname: string) => {
      const socket = socketRef.current;
      if (!socket) return;

      const trimmed = nickname.trim();
      if (!trimmed) return;

      socket.emit('device:rename', { nickname: trimmed }, (res) => {
        if (!res.ok) {
          setError(res.error);
          return;
        }
        persistNickname(res.data.device.nickname);
      });
    },
    [persistNickname],
  );

  const sendText = useCallback(
    (content: string): Promise<boolean> => {
      return new Promise((resolve) => {
        const socket = socketRef.current;
        if (!socket || !content.trim()) {
          resolve(false);
          return;
        }

        socket.emit('transfer:text', { content }, (res) => {
          if (!res.ok) {
            setError(res.error);
            resolve(false);
            return;
          }
          resolve(true);
        });
      });
    },
    [],
  );

  useEffect(() => {
    const socket = createAppSocket();
    socketRef.current = socket;

    const handleConnect = () => {
      setConnectionStatus('connected');
      const initialCode = readRoomCodeFromUrl();
      if (initialCode) {
        const storedNick = window.localStorage.getItem(NICKNAME_STORAGE_KEY) ?? '';
        socket.emit(
          'room:join',
          {
            code: initialCode,
            nickname: storedNick || undefined,
            deviceType: detectDeviceType(),
          },
          (res) => {
            if (res.ok) {
              setRoom(res.data);
              updateUrlRoomCode(res.data.code);
            } else {
              setError(res.error);
              updateUrlRoomCode(null);
            }
          },
        );
      }
    };

    const handleDisconnect = () => {
      setConnectionStatus('disconnected');
    };

    const handleReconnectAttempt = () => {
      setConnectionStatus('connecting');
    };

    const handleDevices = ({ devices }: { devices: RoomSnapshot['devices'] }) => {
      setRoom((prev) => (prev ? { ...prev, devices } : prev));
    };

    const handleItem = ({ item }: { item: TransferItem }) => {
      setRoom((prev) => {
        if (!prev) return prev;
        if (prev.items.some((existing) => existing.id === item.id)) {
          return prev;
        }
        return { ...prev, items: [...prev.items, item] };
      });
    };

    const handleExpired = ({ itemId }: { itemId: string }) => {
      setRoom((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          items: prev.items.filter((item) => item.id !== itemId),
        };
      });
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.io.on('reconnect_attempt', handleReconnectAttempt);
    socket.on('room:devices', handleDevices);
    socket.on('transfer:item', handleItem);
    socket.on('transfer:expired', handleExpired);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.io.off('reconnect_attempt', handleReconnectAttempt);
      socket.off('room:devices', handleDevices);
      socket.off('transfer:item', handleItem);
      socket.off('transfer:expired', handleExpired);
      socket.disconnect();
      socketRef.current = null;
    };
  }, []);

  return {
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
    clearError: () => setError(null),
  };
}
