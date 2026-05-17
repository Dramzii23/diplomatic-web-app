// Feature: diplomatic-web-app, Property 5: Mutaciones de lista de participantes
// **Validates: Requirements 4.3, 4.5**

import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import type { Participant } from '../../models/types';

/**
 * Edit a participant's name at the given index, returning a new list.
 */
function editParticipant(
  list: Participant[],
  index: number,
  newName: string
): Participant[] {
  return list.map((p, i) =>
    i === index ? { ...p, name: newName } : p
  );
}

/**
 * Delete a participant at the given index, returning a new list.
 */
function deleteParticipant(
  list: Participant[],
  index: number
): Participant[] {
  return [...list.slice(0, index), ...list.slice(index + 1)];
}

/** Arbitrary for a non-empty list of participants with a valid index into it. */
const participantListWithIndex = fc
  .array(fc.string({ minLength: 1 }), { minLength: 1, maxLength: 50 })
  .chain((names) => {
    const participants: Participant[] = names.map((name, i) => ({
      id: i + 1,
      name,
      profilePhoto: null,
    }));
    return fc.tuple(
      fc.constant(participants),
      fc.integer({ min: 0, max: participants.length - 1 })
    );
  });

describe('Property 5: Participant list mutations', () => {
  it('editing changes only the name at the given index', () => {
    fc.assert(
      fc.property(
        participantListWithIndex,
        fc.string({ minLength: 1 }),
        ([list, index], newName) => {
          const result = editParticipant(list, index, newName);

          // Same length
          expect(result).toHaveLength(list.length);

          // The edited index has the new name
          expect(result[index].name).toBe(newName);

          // All other participants are unchanged
          for (let i = 0; i < list.length; i++) {
            if (i !== index) {
              expect(result[i]).toEqual(list[i]);
            }
          }

          // The id and profilePhoto at the edited index are preserved
          expect(result[index].id).toBe(list[index].id);
          expect(result[index].profilePhoto).toBe(list[index].profilePhoto);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('deleting reduces the length by one and removes the participant at the given index', () => {
    fc.assert(
      fc.property(participantListWithIndex, ([list, index]) => {
        const result = deleteParticipant(list, index);

        // Length decreases by 1
        expect(result).toHaveLength(list.length - 1);

        // The removed participant is no longer present at that position
        const expected = [...list.slice(0, index), ...list.slice(index + 1)];
        expect(result).toEqual(expected);
      }),
      { numRuns: 100 }
    );
  });
});
