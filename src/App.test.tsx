import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, act } from '@testing-library/react'
import App from './App'

// Mock StorageService
vi.mock('./services/StorageService', () => ({
  StorageService: class {
    isAvailable() { return true; }
    listEvents() { return Promise.resolve(['Evento 1', 'Evento 2']); }
  },
}));

describe('App', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows SplashScreen initially', () => {
    render(<App />);
    expect(screen.getByText('DIPLOMATIC')).toBeInTheDocument();
    // The splash screen shows the DIPLOMATIC title
  });

  it('shows main layout after splash finishes', async () => {
    render(<App />);

    // Advance past the 3-second splash timeout
    await act(async () => {
      vi.advanceTimersByTime(3000);
    });

    expect(screen.getByTestId('main-layout')).toBeInTheDocument();
    // Default tab "Certificados" should be active
    expect(screen.getByRole('tab', { name: 'Certificados' })).toHaveAttribute('aria-selected', 'true');
  });
});
