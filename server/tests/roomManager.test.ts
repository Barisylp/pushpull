import { describe, expect, it, vi } from 'vitest';
import { RoomManager } from '../src/services/roomManager.js';

describe('RoomManager', () => {
  it('creates a room, lets another device join, and cleans up when empty', () => {
    const manager = new RoomManager();
    const onEmpty = vi.fn();
    manager.onRoomEmpty(onEmpty);

    const created = manager.createRoom('socket-1', {
      nickname: 'Laptop',
      deviceType: 'desktop',
    });

    expect(created.devices).toHaveLength(1);
    expect(created.devices[0].nickname).toBe('Laptop');
    expect(created.sessionToken.length).toBeGreaterThan(16);

    const joined = manager.joinRoom('socket-2', created.code, {
      nickname: 'Phone',
      deviceType: 'mobile',
    });

    expect(joined.ok).toBe(true);
    if (joined.ok) {
      expect(joined.devices).toHaveLength(2);
      expect(manager.verifySession(created.code, joined.snapshot.sessionToken)?.id).toBe(
        'socket-2',
      );
    }

    expect(manager.verifySession(created.code, 'invalid-token')).toBeNull();

    const firstLeave = manager.leaveRoom('socket-1');
    expect(firstLeave?.roomEmptied).toBe(false);
    expect(onEmpty).not.toHaveBeenCalled();

    const secondLeave = manager.leaveRoom('socket-2');
    expect(secondLeave?.roomEmptied).toBe(true);
    expect(onEmpty).toHaveBeenCalledWith(created.code);
    expect(manager.getRoomCount()).toBe(0);
  });

  it('renames a device and records text items with detected URLs', () => {
    const manager = new RoomManager();
    const created = manager.createRoom('socket-1', { nickname: 'Old Name' });

    const renamed = manager.renameDevice('socket-1', 'New Name');
    expect(renamed?.device.nickname).toBe('New Name');

    const added = manager.addTextItem(
      'socket-1',
      'Open https://github.com/pushpull please',
    );
    expect(added?.item.senderNickname).toBe('New Name');
    expect(added?.item.detectedUrls).toEqual(['https://github.com/pushpull']);

    const joined = manager.joinRoom('socket-2', created.code);
    expect(joined.ok).toBe(true);
    if (joined.ok) {
      expect(joined.snapshot.items).toHaveLength(1);
    }
  });
});
