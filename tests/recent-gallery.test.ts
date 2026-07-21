import { describe, expect, it } from 'vitest';

import { shuffleAssignments } from '../src/lib/recent-gallery';

describe('shuffleAssignments', () => {
  it('shuffles a copy without dropping or duplicating entries', () => {
    const source = ['a', 'b', 'c', 'd'];
    const values = [0, 0.5, 0];
    const shuffled = shuffleAssignments(source, () => values.shift() ?? 0);

    expect(shuffled).not.toEqual(source);
    expect(shuffled.toSorted()).toEqual(source);
    expect(source).toEqual(['a', 'b', 'c', 'd']);
  });

  it('returns an independent array for empty and single-item inputs', () => {
    const empty: string[] = [];
    const single = ['only'];

    expect(shuffleAssignments(empty)).not.toBe(empty);
    expect(shuffleAssignments(single)).not.toBe(single);
    expect(shuffleAssignments(single)).toEqual(single);
  });
});
