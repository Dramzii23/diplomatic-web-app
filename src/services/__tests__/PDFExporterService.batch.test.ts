/**
 * Feature: diplomatic-web-app, Property 8: Completitud de exportación por lotes
 *
 * Validates: Requirements 8.1, 8.2
 *
 * For any non-empty list of participants, the batch export SHALL produce a ZIP
 * file containing exactly one PDF per participant, where each PDF is named
 * with the corresponding participant name (e.g., "Name.pdf").
 */
import { describe, it, expect, beforeAll } from 'vitest';
import fc from 'fast-check';
import JSZip from 'jszip';
import { PDFExporterService } from '../PDFExporterService';

/**
 * Minimal valid 1x1 transparent PNG as base64.
 * Required because jsdom's canvas.toDataURL returns 'data:,' which
 * cannot be embedded by pdf-lib's embedPng.
 */
const VALID_PNG_BASE64 =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAC0lEQVQI12NgAAIABQAB' +
  'Nl7BcQAAAABJRU5ErkJggg==';

/**
 * Creates a mock canvas whose toDataURL returns a valid PNG data URL.
 */
function createMockCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 3300;
  canvas.height = 2550;
  // Override toDataURL to return a valid PNG in jsdom
  canvas.toDataURL = () => VALID_PNG_BASE64;
  return canvas;
}

/**
 * Arbitrary generator for participant names: non-empty alphanumeric strings
 * with spaces, trimmed, to avoid filesystem-unfriendly characters.
 */
const participantNameArb = fc
  .stringMatching(/^[a-zA-Z][a-zA-Z0-9 ]{0,29}$/)
  .filter((s) => s.trim().length > 0)
  .map((s) => s.trim());

describe('PDFExporterService - Property 8: Batch export completeness', () => {
  let service: PDFExporterService;

  beforeAll(() => {
    service = new PDFExporterService();
  });

  it('ZIP contains exactly one PDF per participant, named correctly', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(participantNameArb, { minLength: 1, maxLength: 10 }),
        async (names) => {
          // Use unique names to avoid duplicate-key ambiguity in ZIP
          const uniqueNames = [...new Set(names)];
          if (uniqueNames.length === 0) return;

          // Build certificates array with mock canvases
          const certificates = uniqueNames.map((name) => ({
            name,
            canvas: createMockCanvas(),
          }));

          // Generate batch PDFs (returns ZIP as Uint8Array)
          const zipBytes = await service.generateBatchPDFs(certificates);

          // Read the ZIP and extract file names
          const zip = await JSZip.loadAsync(zipBytes);
          const fileNames = Object.keys(zip.files);

          // Exactly one PDF per unique participant
          expect(fileNames.length).toBe(uniqueNames.length);

          // Each participant has a correctly named PDF
          for (const name of uniqueNames) {
            const expectedFileName = `${name}.pdf`;
            expect(fileNames).toContain(expectedFileName);
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});
