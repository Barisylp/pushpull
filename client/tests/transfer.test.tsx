import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { FileTransferItem, TextTransferItem } from '@pushpull/shared';
import '../src/i18n';
import { FeedItem } from '../src/components/transfer/FeedItem';
import { FileDropzone } from '../src/components/transfer/FileDropzone';
import { TextComposer } from '../src/components/transfer/TextComposer';
import { copyToClipboard } from '../src/utils/clipboard';

describe('Transfer UI components', () => {
  it('submits text from TextComposer and clears the input on success', async () => {
    const onSend = vi.fn().mockResolvedValue(true);
    render(<TextComposer onSend={onSend} />);

    const textarea = screen.getByPlaceholderText(/paste a link or type a message/i);
    fireEvent.change(textarea, { target: { value: 'https://pushpull.dev' } });
    fireEvent.click(screen.getByRole('button', { name: /send/i }));

    await waitFor(() => {
      expect(onSend).toHaveBeenCalledWith('https://pushpull.dev');
      expect((textarea as HTMLTextAreaElement).value).toBe('');
    });
  });

  it('renders Copy and safe Open link buttons while filtering unsafe URLs', () => {
    const item: TextTransferItem = {
      id: 'txt-1',
      kind: 'text',
      roomCode: 'ABCD2345',
      senderId: 'dev-2',
      senderNickname: 'Phone',
      content: 'Visit https://example.com',
      detectedUrls: ['https://example.com/', 'javascript:alert(1)'],
      createdAt: Date.now(),
    };

    render(
      <FeedItem
        item={item}
        currentDeviceId="dev-1"
        sessionToken="secret-token"
      />,
    );

    expect(screen.getByRole('button', { name: /copy/i })).toBeInTheDocument();
    const openLink = screen.getByRole('link', { name: /open/i });
    expect(openLink).toHaveAttribute('href', 'https://example.com/');
    expect(openLink).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('renders file items with size and authorized download URL', () => {
    const item: FileTransferItem = {
      id: 'file-1',
      kind: 'file',
      roomCode: 'ABCD2345',
      senderId: 'dev-2',
      senderNickname: 'Phone',
      fileName: 'photo.jpg',
      fileSize: 2048,
      mimeType: 'image/jpeg',
      downloadUrl: '/api/rooms/ABCD2345/files/file-1',
      expiresAt: Date.now() + 60_000,
      createdAt: Date.now(),
    };

    render(
      <FeedItem
        item={item}
        currentDeviceId="dev-1"
        sessionToken="tok123"
      />,
    );

    expect(screen.getByText('photo.jpg')).toBeInTheDocument();
    expect(screen.getByText('2.00 KB')).toBeInTheDocument();
    const downloadLink = screen.getByRole('link', { name: /download/i });
    expect(downloadLink).toHaveAttribute(
      'href',
      '/api/rooms/ABCD2345/files/file-1?token=tok123',
    );
  });

  it('shows active upload progress and errors in FileDropzone', () => {
    render(
      <FileDropzone
        uploads={[
          {
            id: 'u-1',
            fileName: 'video.mp4',
            fileSize: 5 * 1024 * 1024,
            progress: 64,
            error: null,
          },
          {
            id: 'u-2',
            fileName: 'huge.iso',
            fileSize: 120 * 1024 * 1024,
            progress: 0,
            error: 'File exceeds the 100 MB limit.',
          },
        ]}
        onFilesSelected={vi.fn()}
        onDismissUpload={vi.fn()}
      />,
    );

    expect(screen.getByText('64%')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(
      'File exceeds the 100 MB limit.',
    );
  });

  it('falls back to document.execCommand when Clipboard API is unavailable on HTTP LAN', async () => {
    const originalExecCommand = document.execCommand;
    document.execCommand = vi.fn().mockReturnValue(true);

    try {
      const ok = await copyToClipboard('hello from phone');
      expect(ok).toBe(true);
      expect(document.execCommand).toHaveBeenCalledWith('copy');
    } finally {
      document.execCommand = originalExecCommand;
    }
  });
});
