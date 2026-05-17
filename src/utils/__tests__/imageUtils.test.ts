/**
 * Feature: diplomatic-web-app, Property 10: Conversión de PNG a JPG
 *
 * Validates: Requirements 11.3
 *
 * For any valid PNG image provided as a blob, the conversion process SHALL produce
 * a blob in JPEG format that, when decoded, represents an image with the same
 * dimensions as the original PNG image.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import fc from 'fast-check';
import { convertPngToJpg } from '../imageUtils';

describe('imageUtils - Property 10: Conversión de PNG a JPG', () => {
  let originalCreateElement: typeof document.createElement;
  let capturedCanvasWidth: number;
  let capturedCanvasHeight: number;

  beforeEach(() => {
    capturedCanvasWidth = 0;
    capturedCanvasHeight = 0;

    originalCreateElement = document.createElement.bind(document);

    // Mock URL.createObjectURL and revokeObjectURL
    vi.stubGlobal('URL', {
      ...globalThis.URL,
      createObjectURL: vi.fn(() => 'blob:mock-url'),
      revokeObjectURL: vi.fn(),
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  /**
   * Sets up mocks for Image constructor, canvas, and toBlob so that
   * convertPngToJpg can run in jsdom.
   */
  function setupMocks(width: number, height: number) {
    // Mock Image constructor to simulate loading with specific dimensions
    const MockImage = class extends EventTarget {
      naturalWidth = 0;
      naturalHeight = 0;
      src = '';
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;

      constructor() {
        super();
        // Simulate async image load
        setTimeout(() => {
          this.naturalWidth = width;
          this.naturalHeight = height;
          if (this.onload) this.onload();
        }, 0);
      }
    };
    vi.stubGlobal('Image', MockImage);

    // Mock document.createElement to intercept canvas creation
    const mockCtx = {
      fillStyle: '',
      fillRect: vi.fn(),
      drawImage: vi.fn(),
    };

    vi.spyOn(document, 'createElement').mockImplementation((tagName: string, options?: ElementCreationOptions) => {
      if (tagName === 'canvas') {
        const fakeCanvas = originalCreateElement('canvas', options);

        // Track width/height assignments
        let _width = 0;
        let _height = 0;
        Object.defineProperty(fakeCanvas, 'width', {
          get: () => _width,
          set: (v: number) => {
            _width = v;
            capturedCanvasWidth = v;
          },
        });
        Object.defineProperty(fakeCanvas, 'height', {
          get: () => _height,
          set: (v: number) => {
            _height = v;
            capturedCanvasHeight = v;
          },
        });

        vi.spyOn(fakeCanvas, 'getContext').mockReturnValue(mockCtx as unknown as CanvasRenderingContext2D);

        // Mock toBlob to return a JPEG blob
        vi.spyOn(fakeCanvas, 'toBlob').mockImplementation((callback: BlobCallback, type?: string) => {
          const jpegBlob = new Blob(['fake-jpeg-data'], { type: type || 'image/jpeg' });
          callback(jpegBlob);
        });

        return fakeCanvas;
      }
      return originalCreateElement(tagName, options);
    });
  }

  it('should convert a PNG blob to a JPEG blob with matching canvas dimensions', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 1, max: 4000 }),
        fc.integer({ min: 1, max: 4000 }),
        async (width, height) => {
          // Reset captured dimensions
          capturedCanvasWidth = 0;
          capturedCanvasHeight = 0;

          // Setup mocks for this iteration
          vi.restoreAllMocks();
          vi.stubGlobal('URL', {
            ...globalThis.URL,
            createObjectURL: vi.fn(() => 'blob:mock-url'),
            revokeObjectURL: vi.fn(),
          });
          setupMocks(width, height);

          // Create a fake PNG blob
          const pngBlob = new Blob(['fake-png-data'], { type: 'image/png' });

          // Call the conversion function
          const result = await convertPngToJpg(pngBlob);

          // Verify the result blob is JPEG
          expect(result.type).toBe('image/jpeg');

          // Verify the canvas was created with the correct dimensions
          // (matching the image's natural dimensions)
          expect(capturedCanvasWidth).toBe(width);
          expect(capturedCanvasHeight).toBe(height);
        }
      ),
      { numRuns: 100 }
    );
  });
});
