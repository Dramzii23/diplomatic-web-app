/**
 * Integration tests for DIPLOMATIC Web App service layer.
 *
 * Tests verify that services work together correctly:
 * 1. Persistence integration: StorageService save/load round-trip across instances
 * 2. Excel import integration: SheetJS create → ExcelImporterService parse
 * 3. Event lifecycle: create → save → list → delete → verify empty
 *
 * Validates: Requirements 2.4, 3.2, 7.1, 9.1, 10.1, 13.2
 */
import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach } from 'vitest';
import * as XLSX from 'xlsx';
import { StorageService } from '../services/StorageService';
import { ExcelImporterService } from '../services/ExcelImporterService';
import type { DiplomaticEvent, Participant } from '../models/types';

/**
 * Helper: creates a File from an xlsx workbook with names in the first column.
 */
function createExcelFile(names: string[], fileName = 'participants.xlsx'): File {
  const data = names.map((n) => [n]);
  const ws = XLSX.utils.aoa_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
  const buf = XLSX.write(wb, { type: 'array', bookType: 'xlsx' });
  return new File([buf], fileName, {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}

/**
 * Helper: creates a DiplomaticEvent with the given name and participant names.
 */
function createEvent(name: string, participantNames: string[]): DiplomaticEvent {
  const now = new Date().toISOString();
  const participants: Participant[] = participantNames.map((pName, i) => ({
    id: i + 1,
    name: pName,
    profilePhoto: null,
  }));
  return {
    name,
    participants,
    templateImage: null,
    fontConfig: { size: 60, family: 'Arial' },
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Helper: clears all events from IndexedDB to isolate tests.
 */
async function clearAllEvents(storage: StorageService): Promise<void> {
  const events = await storage.listEvents();
  for (const name of events) {
    await storage.deleteEvent(name);
  }
}

describe('Integration: Persistence round-trip across StorageService instances', () => {
  beforeEach(async () => {
    await clearAllEvents(new StorageService());
  });

  it('saves an event with one instance and loads it with a new instance', async () => {
    const event = createEvent('Conferencia 2024', [
      'Álvaro Velasco',
      'Cleofás Durán',
      'Javier Lorenzo',
    ]);

    // Save with first instance
    const storage1 = new StorageService();
    await storage1.saveEvent(event);

    // Load with a second instance (simulates app reload)
    const storage2 = new StorageService();
    const loaded = await storage2.loadEvent('Conferencia 2024');

    expect(loaded).not.toBeNull();
    expect(loaded!.name).toBe('Conferencia 2024');
    expect(loaded!.participants).toHaveLength(3);
    expect(loaded!.participants[0].name).toBe('Álvaro Velasco');
    expect(loaded!.participants[1].name).toBe('Cleofás Durán');
    expect(loaded!.participants[2].name).toBe('Javier Lorenzo');
    expect(loaded!.fontConfig.size).toBe(60);
    expect(loaded!.fontConfig.family).toBe('Arial');
    expect(loaded!.templateImage).toBeNull();
  });

  it('persists event list across instances', async () => {
    const storage1 = new StorageService();
    await storage1.saveEvent(createEvent('Evento A', ['Alice']));
    await storage1.saveEvent(createEvent('Evento B', ['Bob']));

    const storage2 = new StorageService();
    const eventList = await storage2.listEvents();

    expect(eventList).toContain('Evento A');
    expect(eventList).toContain('Evento B');
    expect(eventList).toHaveLength(2);
  });
});

describe('Integration: Excel import → participant list', () => {
  beforeEach(async () => {
    await clearAllEvents(new StorageService());
  });

  it('creates an Excel file and imports participants via ExcelImporterService', async () => {
    const names = ['Aresio Sanz', 'Heliodoro Cabrera', 'Rubén Montoro'];
    const file = createExcelFile(names);

    const importer = new ExcelImporterService();
    const imported = await importer.importParticipants(file);

    expect(imported).toEqual(names);
  });

  it('handles special characters and accents in Excel round-trip', async () => {
    const names = ['José María', 'Álvaro Velasco Oporto', 'Cleofás Durán'];
    const file = createExcelFile(names);

    const importer = new ExcelImporterService();
    const imported = await importer.importParticipants(file);

    expect(imported).toEqual(names);
  });

  it('imports Excel names and saves them as event participants', async () => {
    // Step 1: Import from Excel
    const names = ['Conrado Parra', 'Jeremías Cano', 'Marciano Velasco'];
    const file = createExcelFile(names);
    const importer = new ExcelImporterService();
    const imported = await importer.importParticipants(file);

    // Step 2: Create event with imported names
    const event = createEvent('Taller Excel', imported);

    // Step 3: Save and reload
    const storage = new StorageService();
    await storage.saveEvent(event);
    const loaded = await storage.loadEvent('Taller Excel');

    expect(loaded).not.toBeNull();
    expect(loaded!.participants.map((p) => p.name)).toEqual(names);
  });
});

describe('Integration: Event lifecycle (create → save → list → delete → verify)', () => {
  beforeEach(async () => {
    await clearAllEvents(new StorageService());
  });

  it('full event lifecycle works correctly', async () => {
    const storage = new StorageService();

    // 1. Create and save events
    await storage.saveEvent(createEvent('Evento 1', ['Alice', 'Bob']));
    await storage.saveEvent(createEvent('Evento 2', ['Charlie']));
    await storage.saveEvent(createEvent('Evento 3', ['Diana', 'Eve', 'Frank']));

    // 2. List events — should have 3
    let events = await storage.listEvents();
    expect(events).toHaveLength(3);
    expect(events).toContain('Evento 1');
    expect(events).toContain('Evento 2');
    expect(events).toContain('Evento 3');

    // 3. Delete one event
    await storage.deleteEvent('Evento 2');
    events = await storage.listEvents();
    expect(events).toHaveLength(2);
    expect(events).not.toContain('Evento 2');

    // 4. Verify remaining events still load correctly
    const evt1 = await storage.loadEvent('Evento 1');
    expect(evt1).not.toBeNull();
    expect(evt1!.participants).toHaveLength(2);

    const evt3 = await storage.loadEvent('Evento 3');
    expect(evt3).not.toBeNull();
    expect(evt3!.participants).toHaveLength(3);

    // 5. Delete all remaining events
    await storage.deleteEvent('Evento 1');
    await storage.deleteEvent('Evento 3');
    events = await storage.listEvents();
    expect(events).toHaveLength(0);

    // 6. Loading deleted event returns null
    const deleted = await storage.loadEvent('Evento 1');
    expect(deleted).toBeNull();
  });

  it('overwriting an event preserves the latest data', async () => {
    const storage = new StorageService();

    // Save initial version
    await storage.saveEvent(createEvent('Mi Evento', ['Alice']));

    // Overwrite with updated version
    const updated = createEvent('Mi Evento', ['Alice', 'Bob', 'Charlie']);
    updated.fontConfig.size = 80;
    await storage.saveEvent(updated);

    // Load and verify latest data
    const loaded = await storage.loadEvent('Mi Evento');
    expect(loaded).not.toBeNull();
    expect(loaded!.participants).toHaveLength(3);
    expect(loaded!.fontConfig.size).toBe(80);

    // List should still have only one event (not duplicated)
    const events = await storage.listEvents();
    expect(events).toHaveLength(1);
  });
});
