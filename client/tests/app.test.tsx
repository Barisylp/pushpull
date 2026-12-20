import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import '../src/i18n';
import App from '../src/App';
import { formatBytes } from '../src/utils/format';
import { isSafeHttpUrl } from '../src/utils/url';

describe('App shell & utilities', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.classList.remove('dark');
  });

  it('renders PushPull header and toggles dark/light theme', () => {
    render(<App />);
    expect(screen.getByText('PushPull')).toBeInTheDocument();
    expect(screen.getByText('Pair your devices in seconds')).toBeInTheDocument();

    const toggle = screen.getByRole('button', { name: /switch to dark mode/i });
    fireEvent.click(toggle);

    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(window.localStorage.getItem('pushpull:theme')).toBe('dark');
  });

  it('formats byte sizes cleanly', () => {
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(1536)).toBe('1.50 KB');
    expect(formatBytes(10 * 1024 * 1024)).toBe('10.0 MB');
  });

  it('allows only http/https URLs', () => {
    expect(isSafeHttpUrl('https://github.com/pushpull')).toBe(true);
    expect(isSafeHttpUrl('http://192.168.1.10:5173')).toBe(true);
    expect(isSafeHttpUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeHttpUrl('data:text/html,hi')).toBe(false);
  });
});
