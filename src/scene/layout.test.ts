import { describe, expect, it } from 'vitest';
import { MEMBER_SEEDS } from '../domain/members';
import { CEO_SEAT, DECK, LAYOUT, MEETING_SLOTS } from './layout';

describe('layout', () => {
  it('has a desk and a meeting slot for every member', () => {
    expect(Object.keys(LAYOUT).sort()).toEqual([...MEMBER_SEEDS.map((member) => member.id)].sort());
    for (const member of MEMBER_SEEDS) {
      expect(MEETING_SLOTS[member.id]).toBeTruthy();
      expect(LAYOUT[member.id]?.desk.y).toBe(member.floor === 2 ? DECK.topY : 0);
    }
    expect(CEO_SEAT.y).toBe(DECK.topY);
  });
});
