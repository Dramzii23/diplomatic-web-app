import { PDFDocument } from 'pdf-lib';
import type { IPDFExporterService } from './interfaces';
import { ZipPackagerService } from './ZipPackagerService';

/** Page size: 11×8.5 inches in points (1 inch = 72 points), landscape */
const PAGE_WIDTH = 792;
const PAGE_HEIGHT = 612;

/**
 * Converts an HTMLCanvasElement to PNG bytes (Uint8Array).
 */
function canvasToPngBytes(canvas: HTMLCanvasElement): Uint8Array {
  const dataUrl = canvas.toDataURL('image/png');
  const base64 = dataUrl.split(',')[1];
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

/**
 * Servicio de exportación de PDFs usando pdf-lib.
 */
export class PDFExporterService implements IPDFExporterService {
  private zipPackager: ZipPackagerService;

  constructor(zipPackager?: ZipPackagerService) {
    this.zipPackager = zipPackager ?? new ZipPackagerService();
  }

  async generatePDF(certificateCanvas: HTMLCanvasElement): Promise<Uint8Array> {
    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);

    const pngBytes = canvasToPngBytes(certificateCanvas);
    const pngImage = await pdfDoc.embedPng(pngBytes);

    page.drawImage(pngImage, {
      x: 0,
      y: 0,
      width: PAGE_WIDTH,
      height: PAGE_HEIGHT,
    });

    return pdfDoc.save();
  }

  async generateBatchPDFs(
    certificates: Array<{ name: string; canvas: HTMLCanvasElement }>,
    onProgress?: (current: number, total: number) => void
  ): Promise<Uint8Array> {
    const total = certificates.length;
    const pdfFiles: Array<{ name: string; data: Uint8Array }> = [];

    for (let i = 0; i < total; i++) {
      const cert = certificates[i];
      const pdfBytes = await this.generatePDF(cert.canvas);
      pdfFiles.push({ name: `${cert.name}.pdf`, data: pdfBytes });
      onProgress?.(i + 1, total);
    }

    const zipBlob = await this.zipPackager.createZip(pdfFiles);
    const arrayBuffer = await zipBlob.arrayBuffer();
    return new Uint8Array(arrayBuffer);
  }
}
