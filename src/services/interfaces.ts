import type { DiplomaticEvent } from '../models/types';

/**
 * Servicio de generación de certificados usando Canvas API.
 */
export interface ICertificateGeneratorService {
  renderCertificate(
    templateImage: Blob,
    participantName: string,
    fontSize: number
  ): Promise<HTMLCanvasElement>;
}

/**
 * Servicio de exportación de PDFs usando pdf-lib.
 */
export interface IPDFExporterService {
  generatePDF(certificateCanvas: HTMLCanvasElement): Promise<Uint8Array>;
  generateBatchPDFs(
    certificates: Array<{ name: string; canvas: HTMLCanvasElement }>,
    onProgress?: (current: number, total: number) => void
  ): Promise<Uint8Array>;
}

/**
 * Servicio de generación de imágenes para redes sociales.
 */
export interface ISocialMediaGeneratorService {
  generateFBStory(
    certificateCanvas: HTMLCanvasElement,
    profilePhoto: Blob | null,
    backgroundImage: HTMLImageElement
  ): Promise<HTMLCanvasElement>;

  generateFBFeed(
    certificateCanvas: HTMLCanvasElement,
    backgroundImage: HTMLImageElement
  ): HTMLCanvasElement;
}

/**
 * Servicio de importación de participantes desde archivos Excel.
 */
export interface IExcelImporterService {
  importParticipants(file: File): Promise<string[]>;
}

/**
 * Servicio de persistencia usando IndexedDB.
 */
export interface IStorageService {
  saveEvent(event: DiplomaticEvent): Promise<void>;
  loadEvent(eventName: string): Promise<DiplomaticEvent | null>;
  listEvents(): Promise<string[]>;
  deleteEvent(eventName: string): Promise<void>;
  exportEventJSON(eventName: string): Promise<string>;
  importEventJSON(json: string): Promise<DiplomaticEvent>;
  isAvailable(): boolean;
}

/**
 * Servicio de empaquetado ZIP usando JSZip.
 */
export interface IZipPackagerService {
  createZip(
    files: Array<{ name: string; data: Uint8Array }>,
    onProgress?: (current: number, total: number) => void
  ): Promise<Blob>;
}
