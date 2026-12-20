import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import '../src/i18n';
import { DeviceList } from '../src/components/room/DeviceList';
import { QrPairingCard } from '../src/components/room/QrPairingCard';
import { RoomLobby } from '../src/components/room/RoomLobby';

describe('Room pairing components', () => {
  it('allows creating and joining a room from RoomLobby', () => {
    const onCreate = vi.fn();
    const onJoin = vi.fn();

    render(
      <RoomLobby
        initialNickname="My PC"
        busy={false}
        connected={true}
        error={null}
        onCreateRoom={onCreate}
        onJoinRoom={onJoin}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /create a room/i }));
    expect(onCreate).toHaveBeenCalledWith('My PC');

    const codeInput = screen.getByPlaceholderText(/enter 8-character room code/i);
    fireEvent.change(codeInput, { target: { value: 'abcd2345' } });
    fireEvent.click(screen.getByRole('button', { name: /join room/i }));
    expect(onJoin).toHaveBeenCalledWith('ABCD2345', 'My PC');
  });

  it('renders formatted room code and LAN hint in QrPairingCard', () => {
    render(
      <QrPairingCard
        roomCode="ABCD2345"
        pairingBaseUrl="http://192.168.1.105:5173"
        isUsingLanOverride={true}
      />,
    );

    expect(screen.getByText('ABCD-2345')).toBeInTheDocument();
    expect(
      screen.getByText(/http:\/\/192\.168\.1\.105:5173/i),
    ).toBeInTheDocument();
  });

  it('lists devices and allows renaming the current device', () => {
    const onRename = vi.fn();
    render(
      <DeviceList
        currentDeviceId="dev-1"
        onRename={onRename}
        devices={[
          { id: 'dev-1', nickname: 'Laptop', deviceType: 'desktop', joinedAt: 1 },
          { id: 'dev-2', nickname: 'iPhone', deviceType: 'mobile', joinedAt: 2 },
        ]}
      />,
    );

    expect(screen.getByText('Connected devices (2)')).toBeInTheDocument();
    expect(screen.getByText('iPhone')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /edit nickname/i }));
    const input = screen.getByRole('textbox', { name: /edit nickname/i });
    fireEvent.change(input, { target: { value: 'Workstation' } });
    fireEvent.click(screen.getByRole('button', { name: /save/i }));

    expect(onRename).toHaveBeenCalledWith('Workstation');
  });
});
