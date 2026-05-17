/**
 * Feature: diplomatic-web-app, Property 9: Dimensiones de imágenes para redes sociales
 *
 * Validates: Requirements 9.1, 10.1
 *
 * For any valid certificate canvas and optional profile photo,
 * SocialMediaGeneratorService.generateFBStory() SHALL produce a canvas of exactly 1080×1920 px,
 * and SocialMediaGeneratorService.generateFBFeed() SHALL produce a canvas of exactly 1200×630 px.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import fc from 'fast-check';
import { SocialMediaGeneratorService } from '../SocialMediaGeneratorService';

describe('SocialMediaGeneratorService - Property 9: Dimensiones de imágenes para redes sociales', () => {
  let mockCtx: Record<string, unknown>;
  let originalCreateElement: typeof document.createElement;

  beforeEach(() => {
    mockCtx = {
      _font: '',
      get font() {
        return this._font as string;
      },
      set font(value: string) {
        this._font = value;
      },
      fillStyle: '',
      textAlign: '',
      textBaseline: '',
      shadowColor: '',
      shadowBlur: 0,
      shadowOffsetX: 0,
      shadowOffsetY: 0,
      drawImage: vi.fn(),
      fillText: vi.fn(),
      save: vi.fn(),
      restore: vi.fn(),
      translate: vi.fn(),
      rotate: vi.fn(),
    };

    originalCreateElement = document.createElement.bind(document);
    vi.spyOn(document, 'createElement').mockImplementation((tagName: string, options?: ElementCreationOptions) => {
      if (tagName === 'canvas') {
        const fakeCanvas = originalCreateElement('canvas', options);
        vi.spyOn(fakeCanvas, 'getContext').mockReturnValue(mockCtx as unknown as CanvasRenderingContext2D);
        return fakeCanvas;
      }
      return originalCreateElement(tagName, options);
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  /**
   * Creates a mock certificate canvas with arbitrary dimensions.
   */
  function createMockCertificateCanvas(width: number, height: number): HTMLCanvasElement {
    const canvas = originalCreateElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }

  /**
   * Creates a mock HTMLImageElement to use as background.
   */
  function createMockBackgroundImage(): HTMLImageElement {
    return originalCreateElement('img') as HTMLImageElement;
  }

  it('generateFBStory should produce a canvas of 1080×1920 px for any certificate', async () => {
    const service = new SocialMediaGeneratorService();
    const backgroundImage = createMockBackgroundImage();

    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 1, max: 5000 }),
        fc.integer({ min: 1, max: 5000 }),
        async (certWidth, certHeight) => {
          const certCanvas = createMockCertificateCanvas(certWidth, certHeight);

          const result = await service.generateFBStory(certCanvas, null, backgroundImage);

          expect(result.width).toBe(1080);
          expect(result.height).toBe(1920);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('generateFBFeed should produce a canvas of 1200×630 px for any certificate', () => {
    const service = new SocialMediaGeneratorService();
    const backgroundImage = createMockBackgroundImage();

    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 5000 }),
        fc.integer({ min: 1, max: 5000 }),
        (certWidth, certHeight) => {
          const certCanvas = createMockCertificateCanvas(certWidth, certHeight);

          const result = service.generateFBFeed(certCanvas, backgroundImage);

          expect(result.width).toBe(1200);
          expect(result.height).toBe(630);
        }
      ),
      { numRuns: 100 }
    );
  });
});
