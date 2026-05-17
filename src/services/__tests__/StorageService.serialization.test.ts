/**
 * Feature: diplomatic-web-app, Property 1: Ida y vuelta de serialización de eventos
 *
 * Validates: Requirements 15.1, 15.2, 15.3
 *
 * For any valid DiplomaticEvent object (with name, participants with names, fontConfig),
 * serializing the event to JSON and then deserializing it SHALL produce an event
 * equivalent to the original.
 *
 * Note: Blob images (templateImage, profilePhoto) are set to null here since
 * blob round-trip through Base64 is tested separately.
 */
import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach } from 'vitest';
import fc from 'fast-check';
import { StorageService } from '../StorageService';
import type { DiplomaticEvent, Participant, FontConfig } from '../../models/types';

/**
 * Arbitrary generator for FontConfig.
 */
const fontConfigArb: fc.Arbitrary<FontConfig> = fc.record({
  size: fc.integer({ min: 8, max: 200 }),
  family: fc.stringMatching(/^[a-zA-Z]{1,30}$/),
});

/**
 * Arbitrary generator for Participant (without blob images).
 */
const participantArb: fc.Arbitrary<Participant> = fc.record({
  id: fc.integer({ min: 1, max: 10000 }),
  name: fc.string({ minLength: 1, maxLength: 100 }),
  profilePhoto: fc.constant(null),
});

/**
 * Arbitrary generator for DiplomaticEvent (without blob images).
 * Event names must be non-empty since they serve as IndexedDB keys.
 */
const diplomaticEventArb: fc.Arbitrary<DiplomaticEvent> = fc.record({
  name: fc.string({ minLength: 1, maxLength: 80 }).filter((s) => s.trim().length > 0),
  participants: fc.array(participantArb, { minLength: 0, maxLength: 20 }),
  templateImage: fc.constant(null),
  fontConfig: fontConfigArb,
  createdAt: fc.date({ min: new Date('2000-01-01'), max: new Date('2030-12-31') }).filter((d) => !isNaN(d.getTime())).map((d) => d.toISOString()),
  updatedAt: fc.date({ min: new Date('2000-01-01'), max: new Date('2030-12-31') }).filter((d) => !isNaN(d.getTime())).map((d) => d.toISOString()),
});

describe('StorageService - Property 1: Event serialization round-trip', () => {
  let service: StorageService;

  beforeEach(() => {
    service = new StorageService();
  });

  it('exportEventJSON → importEventJSON produces an equivalent event (round-trip)', async () => {
    await fc.assert(
      fc.asyncProperty(diplomaticEventArb, async (originalEvent) => {
        // 1. Save the event to IndexedDB
        await service.saveEvent(originalEvent);

        // 2. Export the event to JSON
        const json = await service.exportEventJSON(originalEvent.name);

        // 3. Import the event from JSON
        const importedEvent = await service.importEventJSON(json);

        // 4. Compare: the imported event should be equivalent to the original
        expect(importedEvent.name).toBe(originalEvent.name);
        expect(importedEvent.createdAt).toBe(originalEvent.createdAt);
        expect(importedEvent.updatedAt).toBe(originalEvent.updatedAt);
        expect(importedEvent.templateImage).toBeNull();

        // FontConfig comparison
        expect(importedEvent.fontConfig.size).toBe(originalEvent.fontConfig.size);
        expect(importedEvent.fontConfig.family).toBe(originalEvent.fontConfig.family);

        // Participants comparison
        expect(importedEvent.participants.length).toBe(originalEvent.participants.length);
        for (let i = 0; i < originalEvent.participants.length; i++) {
          expect(importedEvent.participants[i].id).toBe(originalEvent.participants[i].id);
          expect(importedEvent.participants[i].name).toBe(originalEvent.participants[i].name);
          expect(importedEvent.participants[i].profilePhoto).toBeNull();
        }

        // Clean up: delete the event to avoid key collisions across iterations
        await service.deleteEvent(originalEvent.name);
      }),
      { numRuns: 100 }
    );
  });
});
