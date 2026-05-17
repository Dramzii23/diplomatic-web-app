/**
 * Configuración de fuente para el certificado.
 */
export interface FontConfig {
  /** Tamaño de fuente en puntos */
  size: number;
  /** Familia de fuente (default: 'Arial') */
  family: string;
}

/**
 * Participante de un evento diplomático.
 */
export interface Participant {
  /** ID secuencial (1-based) */
  id: number;
  /** Nombre del participante */
  name: string;
  /** Foto de perfil (almacenada como JPG blob) */
  profilePhoto: Blob | null;
}

/**
 * Evento diplomático con participantes, plantilla y configuración.
 */
export interface DiplomaticEvent {
  /** Nombre del evento */
  name: string;
  /** Lista de participantes */
  participants: Participant[];
  /** Imagen de plantilla del certificado */
  templateImage: Blob | null;
  /** Configuración de fuente */
  fontConfig: FontConfig;
  /** ISO 8601 timestamp de creación */
  createdAt: string;
  /** ISO 8601 timestamp de última actualización */
  updatedAt: string;
}

/**
 * Datos de participante serializados para exportación JSON.
 * Las imágenes se representan como strings Base64.
 */
export interface ParticipantExportData {
  id: number;
  name: string;
  /** Base64 de la foto de perfil */
  profilePhoto: string | null;
}

/**
 * Datos de evento serializados para exportación/importación JSON.
 * Las imágenes se representan como strings Base64.
 */
export interface EventExportData {
  /** Versión del formato (1) */
  version: number;
  /** Nombre del evento */
  name: string;
  /** Participantes serializados */
  participants: ParticipantExportData[];
  /** Base64 de la imagen de plantilla */
  templateImage: string | null;
  /** Configuración de fuente */
  fontConfig: FontConfig;
  createdAt: string;
  updatedAt: string;
}
