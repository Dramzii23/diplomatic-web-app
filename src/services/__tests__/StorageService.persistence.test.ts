/**
 * Feature: diplomatic-web-app, Property 2: Ida y vuelta de persistencia de eventos
 *
 * Validates: Requirements 2.5, 11.2, 13.2, 13.3
 *
 * For any valid DiplomaticEvent object (with name, participants with names,
 * fontConfig, and timestamps), saving the event to IndexedDB via
 * StorageService.saveEvent() and then loading it with StorageService.loadEvent()
 * SHALL produce an event equivalent to the original.
 *
 * Note: Blob images (templateImage, profilePhoto) are set to null for simplicity
 * since IndexedDB blob round-trip is environment-dependent in fake-indexeddb.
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
  createdAt: fc.date({ min: new Date('2000-01-01'), max: new Date('2030-12-31'), noInvalidDate: true }).map((d) => d.toISOString()),
  updatedAt: fc.date({ min: new Date('2000-01-01'), max: new Date('2030-12-31'), noInvalidDate: true }).map((d) => d.toISOString()),
});

describe('StorageService - Property 2: Event persistence round-trip', () => {
  let service: StorageService;

  beforeEach(() => {
    service = new StorageService();
  });

  it('saveEvent → loadEvent produces an equivalent event (round-trip)', async () => {
    await fc.assert(
      fc.asyncProperty(diplomaticEventArb, async (originalEvent) => {
        // 1. Save the event to IndexedDB
        await service.saveEvent(originalEvent);

        // 2. Load the event back from IndexedDB
        const loadedEvent = await service.loadEvent(originalEvent.name);

        // 3. The loaded event must not be null
        expect(loadedEvent).not.toBeNull();

        // 4. Compare: the loaded event should be equivalent to the original
        expect(loadedEvent!.name).toBe(originalEvent.name);
        expect(loadedEvent!.createdAt).toBe(originalEvent.createdAt);
        expect(loadedEvent!.updatedAt).toBe(originalEvent.updatedAt);
        expect(loadedEvent!.templateImage).toBeNull();

        // FontConfig comparison
        expect(loadedEvent!.fontConfig.size).toBe(originalEvent.fontConfig.size);
        expect(loadedEvent!.fontConfig.family).toBe(originalEvent.fontConfig.family);

        // Participants comparison
        expect(loadedEvent!.participants.length).toBe(originalEvent.participants.length);
        for (let i = 0; i < originalEvent.participants.length; i++) {
          expect(loadedEvent!.participants[i].id).toBe(originalEvent.participants[i].id);
          expect(loadedEvent!.participants[i].name).toBe(originalEvent.participants[i].name);
          expect(loadedEvent!.participants[i].profilePhoto).toBeNull();
        }

        // Clean up: delete the event to avoid key collisions across iterations
        await service.deleteEvent(originalEvent.name);
      }),
      { numRuns: 100 },
    );
  });
});
