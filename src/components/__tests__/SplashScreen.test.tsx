import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import SplashScreen from '../SplashScreen'

describe('SplashScreen', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('renders the DIPLOMATIC title', () => {
    const onFinish = vi.fn()
    render(<SplashScreen onFinish={onFinish} />)
    expect(screen.getByText('DIPLOMATIC')).toBeInTheDocument()
  })

  it('calls onFinish after 3 seconds', () => {
    const onFinish = vi.fn()
    render(<SplashScreen onFinish={onFinish} />)

    vi.advanceTimersByTime(3000)

    expect(onFinish).toHaveBeenCalledTimes(1)
  })

  it('does NOT call onFinish before 3 seconds', () => {
    const onFinish = vi.fn()
    render(<SplashScreen onFinish={onFinish} />)

    vi.advanceTimersByTime(2999)

    expect(onFinish).not.toHaveBeenCalled()
  })
})
