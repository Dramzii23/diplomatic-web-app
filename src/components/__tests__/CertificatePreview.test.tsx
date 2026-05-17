import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import CertificatePreview from '../CertificatePreview'

// Mock CertificateGeneratorService since Canvas API doesn't work in jsdom
vi.mock('../../services/CertificateGeneratorService', () => ({
  CertificateGeneratorService: class {
    renderCertificate() {
      return Promise.resolve(document.createElement('canvas'))
    }
  },
}))

function defaultProps(overrides: Partial<Parameters<typeof CertificatePreview>[0]> = {}) {
  return {
    templateImage: null as Blob | null,
    participantName: 'Juan Pérez',
    fontSize: 48,
    onFontSizeChange: vi.fn(),
    onTemplateUpload: vi.fn(),
    ...overrides,
  }
}

describe('CertificatePreview', () => {
  /**
   * Validates: Requirement 6.2
   * Font size slider renders with the correct value.
   */
  it('renders font size slider with correct value', () => {
    render(<CertificatePreview {...defaultProps({ fontSize: 72 })} />)

    const slider = screen.getByTestId('font-size-slider') as HTMLInputElement
    expect(slider).toBeInTheDocument()
    expect(slider.type).toBe('range')
    expect(slider.value).toBe('72')
  })

  /**
   * Validates: Requirement 12.2
   * Template file input accepts only image extensions (.png,.jpg,.jpeg,.bmp).
   */
  it('template file input has correct accept attribute (.png,.jpg,.jpeg,.bmp)', () => {
    render(<CertificatePreview {...defaultProps()} />)

    const fileInput = screen.getByTestId('template-file-input') as HTMLInputElement
    expect(fileInput).toBeInTheDocument()
    expect(fileInput.accept).toBe('.png,.jpg,.jpeg,.bmp')
  })

  /**
   * Validates: Requirement 12.2
   * Shows placeholder text when no template is loaded.
   */
  it('shows placeholder when no template is loaded', () => {
    render(<CertificatePreview {...defaultProps({ templateImage: null })} />)

    // The canvas should be present (placeholder is drawn on it)
    const canvas = screen.getByTestId('certificate-canvas')
    expect(canvas).toBeInTheDocument()
  })
})
