import JSZip from 'jszip';
import type { IZipPackagerService } from './interfaces';

/**
 * Servicio de empaquetado ZIP usando JSZip.
 */
export class ZipPackagerService implements IZipPackagerService {
  async createZip(
    files: Array<{ name: string; data: Uint8Array }>,
    onProgress?: (current: number, total: number) => void
  ): Promise<Blob> {
    const zip = new JSZip();
    const total = files.length;

    for (let i = 0; i < total; i++) {
      const file = files[i];
      zip.file(file.name, file.data);
      onProgress?.(i + 1, total);
    }

    return zip.generateAsync({ type: 'blob' });
  }
}
