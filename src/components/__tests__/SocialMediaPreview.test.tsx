import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import SocialMediaPreview from '../SocialMediaPreview'

// Mock SocialMediaGeneratorService since Canvas API doesn't work in jsdom
vi.mock('../../services/SocialMediaGeneratorService', () => ({
  SocialMediaGeneratorService: class {
    generateFBStory() {
      return Promise.resolve(document.createElement('canvas'))
    }
    generateFBFeed() {
      return document.createElement('canvas')
    }
  },
}))

// Mock imageUtils to avoid Canvas API issues
vi.mock('../../utils/imageUtils', () => ({
  convertPngToJpg: vi.fn().mockResolvedValue(new Blob(['jpg'], { type: 'image/jpeg' })),
}))

function defaultProps(overrides: Partial<Parameters<typeof SocialMediaPreview>[0]> = {}) {
  return {
    certificateCanvas: null as HTMLCanvasElement | null,
    profilePhoto: null as Blob | null,
    onProfilePhotoUpload: vi.fn(),
    ...overrides,
  }
}

describe('SocialMediaPreview', () => {
  /**
   * Validates: Requirement 11.1
   * Profile photo file input accepts only image extensions (.png,.jpg,.jpeg,.bmp).
   */
  it('profile photo file input has correct accept attribute (.png,.jpg,.jpeg,.bmp)', () => {
    render(<SocialMediaPreview {...defaultProps()} />)

    const fileInput = screen.getByTestId('profile-photo-input') as HTMLInputElement
    expect(fileInput).toBeInTheDocument()
    expect(fileInput.accept).toBe('.png,.jpg,.jpeg,.bmp')
  })

  /**
   * Validates: Requirements 9.1, 10.1
   * Renders labels for FB Story and FB Feed previews.
   */
  it('renders FB Story and FB Feed labels', () => {
    render(<SocialMediaPreview {...defaultProps()} />)

    expect(screen.getByText('FB Story (1080×1920)')).toBeInTheDocument()
    expect(screen.getByText('FB Feed (1200×630)')).toBeInTheDocument()
  })
})
