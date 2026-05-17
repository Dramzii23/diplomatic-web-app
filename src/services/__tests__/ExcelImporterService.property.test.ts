/**
 * Feature: diplomatic-web-app, Property 6: Ida y vuelta de importación Excel
 *
 * Validates: Requirement 3.2
 *
 * For any array of participant names (non-empty strings), creating an .xlsx file
 * with those names in the first column using SheetJS and then parsing that file
 * with ExcelImporterService.importParticipants() SHALL produce an array equivalent
 * to the original.
 */
import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import * as XLSX from 'xlsx';
import { ExcelImporterService } from '../ExcelImporterService';

/**
 * Helper: creates a File from an array of names using SheetJS.
 */
function createExcelFileFromNames(names: string[]): File {
  const data = names.map((name) => [name]);
  const ws = XLSX.utils.aoa_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
  const buf = XLSX.write(wb, { type: 'array', bookType: 'xlsx' });
  return new File([buf], 'participants.xlsx', {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}

/**
 * Arbitrary generator for non-empty alphanumeric participant names.
 * Uses printable ASCII letters, digits and spaces to avoid encoding edge cases.
 */
const participantNameArb = fc
  .stringMatching(/^[a-zA-Z0-9][a-zA-Z0-9 ]{0,49}$/)
  .filter((s) => s.trim().length > 0);

describe('ExcelImporterService - Property 6: Excel import round-trip', () => {
  const service = new ExcelImporterService();

  it('creating an xlsx from names and importing it produces the original array', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(participantNameArb, { minLength: 1, maxLength: 30 }),
        async (originalNames) => {
          // 1. Create .xlsx file in memory with the names
          const file = createExcelFileFromNames(originalNames);

          // 2. Parse with importParticipants
          const importedNames = await service.importParticipants(file);

          // 3. Verify equivalence
          expect(importedNames).toEqual(originalNames);
        }
      ),
      { numRuns: 100 }
    );
  });
});
