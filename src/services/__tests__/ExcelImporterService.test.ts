import { describe, it, expect } from 'vitest';
import * as XLSX from 'xlsx';
import { ExcelImporterService } from '../ExcelImporterService';

/**
 * Helper: creates a File from an xlsx workbook.
 */
function createExcelFile(data: unknown[][], fileName = 'test.xlsx'): File {
  const ws = XLSX.utils.aoa_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
  const buf = XLSX.write(wb, { type: 'array', bookType: 'xlsx' });
  return new File([buf], fileName, {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}

describe('ExcelImporterService', () => {
  const service = new ExcelImporterService();

  it('imports names from the first column', async () => {
    const file = createExcelFile([['Alice'], ['Bob'], ['Charlie']]);
    const result = await service.importParticipants(file);
    expect(result).toEqual(['Alice', 'Bob', 'Charlie']);
  });

  it('returns empty array for an empty sheet', async () => {
    const file = createExcelFile([]);
    const result = await service.importParticipants(file);
    expect(result).toEqual([]);
  });

  it('filters out empty/undefined values in the first column', async () => {
    const file = createExcelFile([['Alice'], [''], ['Bob'], [undefined], ['Charlie']]);
    const result = await service.importParticipants(file);
    expect(result).toEqual(['Alice', 'Bob', 'Charlie']);
  });

  it('converts numeric values to strings', async () => {
    const file = createExcelFile([[123], [456]]);
    const result = await service.importParticipants(file);
    expect(result).toEqual(['123', '456']);
  });

  it('only reads the first column, ignoring other columns', async () => {
    const file = createExcelFile([
      ['Alice', 'extra1'],
      ['Bob', 'extra2'],
    ]);
    const result = await service.importParticipants(file);
    expect(result).toEqual(['Alice', 'Bob']);
  });

  it('throws descriptive error for invalid/corrupt file', async () => {
    const invalidFile = new File(['not-an-excel-file'], 'bad.xlsx', {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    await expect(service.importParticipants(invalidFile)).rejects.toThrow(
      'El archivo seleccionado no es un archivo Excel válido'
    );
  });

  it('handles names with special characters and accents', async () => {
    const file = createExcelFile([['Álvaro'], ['José María'], ['Cleofás Durán']]);
    const result = await service.importParticipants(file);
    expect(result).toEqual(['Álvaro', 'José María', 'Cleofás Durán']);
  });
});
