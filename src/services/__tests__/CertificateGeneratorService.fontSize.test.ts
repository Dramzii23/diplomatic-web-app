/**
 * Feature: diplomatic-web-app, Property 11: Aplicación de tamaño de fuente
 *
 * Validates: Requirements 6.2
 *
 * For any valid font size within the allowed range, when rendering a certificate
 * with CertificateGeneratorService.renderCertificate(), the font size used in the
 * canvas context SHALL correspond to the specified size.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import fc from 'fast-check';
import { CertificateGeneratorService } from '../CertificateGeneratorService';

describe('CertificateGeneratorService - Property 11: Font size application', () => {
  let fontSetValues: string[];
  let mockCtx: Record<string, unknown>;
  let originalCreateElement: typeof document.createElement;
  let originalCreateObjectURL: typeof URL.createObjectURL;
  let originalRevokeObjectURL: typeof URL.revokeObjectURL;
  let originalImage: typeof Image;

  beforeEach(() => {
    fontSetValues = [];

    // Create a mock 2d context that tracks font assignments
    mockCtx = {
      _font: '',
      get font() {
        return this._font as string;
      },
      set font(value: string) {
        this._font = value;
        fontSetValues.push(value);
      },
      fillStyle: '',
      textAlign: '',
      textBaseline: '',
      drawImage: vi.fn(),
      fillText: vi.fn(),
    };

    // Mock document.createElement to return a canvas with our spy-able context
    originalCreateElement = document.createElement.bind(document);
    vi.spyOn(document, 'createElement').mockImplementation((tagName: string, options?: ElementCreationOptions) => {
      if (tagName === 'canvas') {
        const fakeCanvas = originalCreateElement('canvas', options);
        vi.spyOn(fakeCanvas, 'getContext').mockReturnValue(mockCtx as unknown as CanvasRenderingContext2D);
        return fakeCanvas;
      }
      return originalCreateElement(tagName, options);
    });

    // Mock URL.createObjectURL / revokeObjectURL
    originalCreateObjectURL = URL.createObjectURL;
    originalRevokeObjectURL = URL.revokeObjectURL;
    originalImage = globalThis.Image;
    URL.createObjectURL = vi.fn().mockReturnValue('blob:mock-url');
    URL.revokeObjectURL = vi.fn();

    // Mock Image so that loading always succeeds immediately
    // Must use a function (not arrow) so it can be called with `new`
    globalThis.Image = function (this: HTMLImageElement) {
      const img = originalCreateElement('img') as HTMLImageElement;
      const originalSrcDescriptor = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
      Object.defineProperty(img, 'src', {
        set(value: string) {
          if (originalSrcDescriptor?.set) {
            originalSrcDescriptor.set.call(this, value);
          }
          Promise.resolve().then(() => {
            if (this.onload) (this.onload as EventListener)(new Event('load'));
          });
        },
        get() {
          return originalSrcDescriptor?.get?.call(this) ?? '';
        },
      });
      return img;
    } as unknown as typeof Image;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    URL.createObjectURL = originalCreateObjectURL;
    URL.revokeObjectURL = originalRevokeObjectURL;
    globalThis.Image = originalImage;
  });

  it('should apply the specified font size to the canvas context for any valid size', async () => {
    const service = new CertificateGeneratorService();
    // Small 1x1 pixel fake template blob
    const fakeTemplate = new Blob(['fake-image-data'], { type: 'image/png' });

    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 8, max: 200 }),
        async (fontSize) => {
          fontSetValues = [];

          await service.renderCertificate(fakeTemplate, 'Test Name', fontSize);

          // The font property should have been set with the specified font size
          const expectedFontFragment = `${fontSize}px`;
          const fontWasApplied = fontSetValues.some((f) => f.includes(expectedFontFragment));
          expect(fontWasApplied).toBe(true);
        }
      ),
      { numRuns: 100 }
    );
  });
});
