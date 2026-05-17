import * as XLSX from 'xlsx';
import type { IExcelImporterService } from './interfaces';

/**
 * Servicio de importación de participantes desde archivos Excel usando SheetJS.
 */
export class ExcelImporterService implements IExcelImporterService {
  async importParticipants(file: File): Promise<string[]> {
    const buffer = await file.arrayBuffer();

    // Validate file signature: .xlsx files are ZIP archives (magic bytes PK\x03\x04)
    const header = new Uint8Array(buffer, 0, 4);
    if (header[0] !== 0x50 || header[1] !== 0x4b || header[2] !== 0x03 || header[3] !== 0x04) {
      throw new Error(
        'El archivo seleccionado no es un archivo Excel válido'
      );
    }

    let workbook: XLSX.WorkBook;
    try {
      workbook = XLSX.read(buffer, { type: 'array' });
    } catch {
      throw new Error(
        'El archivo seleccionado no es un archivo Excel válido'
      );
    }

    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) {
      return [];
    }

    const sheet = workbook.Sheets[firstSheetName];
    if (!sheet) {
      return [];
    }

    // Read all rows as arrays (header: 1 returns array of arrays)
    const rows: unknown[][] = XLSX.utils.sheet_to_json(sheet, {
      header: 1,
      defval: '',
    });

    if (rows.length === 0) {
      return [];
    }

    // Extract first column values, filter empty, convert to string
    return rows
      .map((row) => row[0])
      .filter(
        (value) => value !== undefined && value !== null && value !== ''
      )
      .map((value) => String(value));
  }
}
