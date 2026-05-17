import { openDB, type IDBPDatabase, type DBSchema } from 'idb';
import type { DiplomaticEvent, EventExportData, ParticipantExportData } from '../models/types';
import type { IStorageService } from './interfaces';

const DB_NAME = 'diplomatic-web-app';
const DB_VERSION = 1;
const STORE_NAME = 'events';

interface DiplomaticDB extends DBSchema {
  events: {
    key: string;
    value: DiplomaticEvent;
  };
}

/**
 * Convierte un Blob a string Base64.
 */
async function blobToBase64(blob: Blob): Promise<string> {
  const buffer = await blob.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

/**
 * Convierte un string Base64 a Blob.
 */
function base64ToBlob(base64: string, type = 'application/octet-stream'): Blob {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type });
}

/**
 * Obtiene (o abre) la conexión a IndexedDB.
 */
function getDB(): Promise<IDBPDatabase<DiplomaticDB>> {
  return openDB<DiplomaticDB>(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'name' });
      }
    },
  });
}

export class StorageService implements IStorageService {
  /**
   * Detecta si IndexedDB está disponible en el navegador.
   */
  isAvailable(): boolean {
    try {
      return typeof indexedDB !== 'undefined' && indexedDB !== null;
    } catch {
      return false;
    }
  }

  /**
   * Guarda un evento en IndexedDB. Si ya existe uno con el mismo nombre, lo sobrescribe.
   */
  async saveEvent(event: DiplomaticEvent): Promise<void> {
    const db = await getDB();
    await db.put(STORE_NAME, event);
  }

  /**
   * Carga un evento por nombre. Retorna null si no existe.
   */
  async loadEvent(eventName: string): Promise<DiplomaticEvent | null> {
    const db = await getDB();
    const event = await db.get(STORE_NAME, eventName);
    return event ?? null;
  }

  /**
   * Retorna la lista de nombres de todos los eventos almacenados.
   */
  async listEvents(): Promise<string[]> {
    const db = await getDB();
    return db.getAllKeys(STORE_NAME);
  }

  /**
   * Elimina un evento por nombre.
   */
  async deleteEvent(eventName: string): Promise<void> {
    const db = await getDB();
    await db.delete(STORE_NAME, eventName);
  }

  /**
   * Exporta un evento a JSON con imágenes codificadas en Base64.
   */
  async exportEventJSON(eventName: string): Promise<string> {
    const db = await getDB();
    const event = await db.get(STORE_NAME, eventName);
    if (!event) {
      throw new Error(`Evento "${eventName}" no encontrado.`);
    }

    const participants: ParticipantExportData[] = await Promise.all(
      event.participants.map(async (p) => ({
        id: p.id,
        name: p.name,
        profilePhoto: p.profilePhoto ? await blobToBase64(p.profilePhoto) : null,
      }))
    );

    const exportData: EventExportData = {
      version: 1,
      name: event.name,
      participants,
      templateImage: event.templateImage ? await blobToBase64(event.templateImage) : null,
      fontConfig: { ...event.fontConfig },
      createdAt: event.createdAt,
      updatedAt: event.updatedAt,
    };

    return JSON.stringify(exportData);
  }

  /**
   * Importa un evento desde JSON, convirtiendo Base64 de vuelta a Blobs.
   */
  async importEventJSON(json: string): Promise<DiplomaticEvent> {
    let data: EventExportData;
    try {
      data = JSON.parse(json);
    } catch {
      throw new Error('El JSON proporcionado no es válido.');
    }

    if (!data.version || data.version !== 1) {
      throw new Error(`Versión de formato incompatible: ${data.version}. Se esperaba versión 1.`);
    }

    if (!data.name || typeof data.name !== 'string') {
      throw new Error('El JSON no contiene un nombre de evento válido.');
    }

    const participants = (data.participants ?? []).map((p) => ({
      id: p.id,
      name: p.name,
      profilePhoto: p.profilePhoto ? base64ToBlob(p.profilePhoto, 'image/jpeg') : null,
    }));

    const event: DiplomaticEvent = {
      name: data.name,
      participants,
      templateImage: data.templateImage ? base64ToBlob(data.templateImage, 'image/png') : null,
      fontConfig: data.fontConfig ?? { size: 48, family: 'Arial' },
      createdAt: data.createdAt ?? new Date().toISOString(),
      updatedAt: data.updatedAt ?? new Date().toISOString(),
    };

    return event;
  }
}
