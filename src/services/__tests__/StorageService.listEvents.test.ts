/**
 * Feature: diplomatic-web-app, Property 3: Invariante de gestión de lista de eventos
 *
 * Validates: Requirements 2.3, 2.6
 *
 * For any sequence of create and delete operations with unique event names,
 * the event list returned by StorageService.listEvents() SHALL contain exactly
 * the names of events that were created and not deleted.
 */
import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach } from 'vitest';
import fc from 'fast-check';
import { StorageService } from '../StorageService';
import type { DiplomaticEvent } from '../../models/types';

/**
 * Helper: creates a minimal DiplomaticEvent from a name.
 */
function makeEvent(name: string): DiplomaticEvent {
  return {
    name,
    participants: [],
    templateImage: null,
    fontConfig: { size: 48, family: 'Arial' },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

describe('StorageService - Property 3: Event list management invariant', () => {
  let service: StorageService;

  beforeEach(() => {
    service = new StorageService();
  });

  it('listEvents returns exactly the events that were created and not deleted', async () => {
    await fc.assert(
      fc.asyncProperty(
        // Generate a set of unique event names (at least 1)
        fc
          .uniqueArray(
            fc.string({ minLength: 1, maxLength: 40 }).filter((s) => s.trim().length > 0),
            { minLength: 1, maxLength: 15 },
          )
          .chain((allNames) =>
            // Generate a subset of those names to delete
            fc.subarray(allNames, { minLength: 0 }).map((toDelete) => ({
              allNames,
              toDelete: new Set(toDelete),
            })),
          ),
        async ({ allNames, toDelete }) => {
          // 1. Save all events
          for (const name of allNames) {
            await service.saveEvent(makeEvent(name));
          }

          // 2. Delete the subset
          for (const name of toDelete) {
            await service.deleteEvent(name);
          }

          // 3. List events
          const listed = await service.listEvents();

          // 4. Expected: names that were created but not deleted
          const expected = allNames.filter((n) => !toDelete.has(n));

          // 5. Verify: listed should contain exactly the expected names (order-independent)
          expect(listed.sort()).toEqual(expected.sort());

          // Clean up for next iteration
          for (const name of listed) {
            await service.deleteEvent(name);
          }
        },
      ),
      { numRuns: 100 },
    );
  });
});
