/**
 * Feature: diplomatic-web-app, Property 4: Carga correcta al cambiar de evento
 *
 * Validates: Requirement 2.4
 *
 * For any set of saved events, each with a distinct participant list,
 * loading an event by name via StorageService.loadEvent() SHALL return
 * a participant list that matches exactly the one saved for that event.
 *
 * Note: Blob images (templateImage, profilePhoto) are set to null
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
 * Generates a list of DiplomaticEvent objects with unique names and distinct participant lists.
 * Each event gets a unique name by appending an index suffix.
 */
const uniqueEventsArb: fc.Arbitrary<DiplomaticEvent[]> = fc
  .array(
    fc.record({
      participants: fc.array(participantArb, { minLength: 0, maxLength: 10 }),
      fontConfig: fontConfigArb,
      createdAt: fc
        .date({ min: new Date('2000-01-01'), max: new Date('2030-12-31'), noInvalidDate: true })
        .map((d) => d.toISOString()),
      updatedAt: fc
        .date({ min: new Date('2000-01-01'), max: new Date('2030-12-31'), noInvalidDate: true })
        .map((d) => d.toISOString()),
    }),
    { minLength: 2, maxLength: 8 },
  )
  .map((partials) =>
    partials.map((p, idx) => ({
      name: `event_${idx}`,
      participants: p.participants,
      templateImage: null,
      fontConfig: p.fontConfig,
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
    })),
  );

describe('StorageService - Property 4: Correct loading when switching events', () => {
  let service: StorageService;

  beforeEach(() => {
    service = new StorageService();
  });

  it('loadEvent returns the correct participant list for each saved event', async () => {
    await fc.assert(
      fc.asyncProperty(uniqueEventsArb, async (events) => {
        // 1. Save all events
        for (const event of events) {
          await service.saveEvent(event);
        }

        // 2. For each event, load it and verify participants match
        for (const originalEvent of events) {
          const loaded = await service.loadEvent(originalEvent.name);

          expect(loaded).not.toBeNull();
          expect(loaded!.name).toBe(originalEvent.name);

          // Participant list length must match
          expect(loaded!.participants.length).toBe(originalEvent.participants.length);

          // Each participant must match by id, name, and profilePhoto
          for (let i = 0; i < originalEvent.participants.length; i++) {
            expect(loaded!.participants[i].id).toBe(originalEvent.participants[i].id);
            expect(loaded!.participants[i].name).toBe(originalEvent.participants[i].name);
            expect(loaded!.participants[i].profilePhoto).toBeNull();
          }
        }

        // 3. Clean up all events
        for (const event of events) {
          await service.deleteEvent(event.name);
        }
      }),
      { numRuns: 100 },
    );
  });
});
