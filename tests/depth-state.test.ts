import { describe, expect, it } from 'vitest';

import { moveDepth, shouldHandleArrow, swipeDirection } from '../src/lib/depth-state';

describe('moveDepth', () => {
  it('wraps forward and backward across four planes', () => {
    expect(moveDepth(3, 1, 4)).toBe(0);
    expect(moveDepth(0, -1, 4)).toBe(3);
  });
});

describe('shouldHandleArrow', () => {
  it.each(['INPUT', 'TEXTAREA', 'SELECT'])('leaves arrow keys to a focused %s', (tagName) => {
    expect(shouldHandleArrow({ tagName }, false)).toBe(false);
  });

  it('leaves arrow keys to an open dialog', () => {
    expect(shouldHandleArrow({ tagName: 'BODY' }, true)).toBe(false);
  });

  it('handles arrows when the page body owns focus', () => {
    expect(shouldHandleArrow({ tagName: 'BODY' }, false)).toBe(true);
  });
});

describe('swipeDirection', () => {
  it('ignores travel below 48px', () => {
    expect(swipeDirection(47)).toBe(0);
    expect(swipeDirection(-47)).toBe(0);
  });

  it('returns a signed direction at and above 48px', () => {
    expect(swipeDirection(48)).toBe(1);
    expect(swipeDirection(-48)).toBe(-1);
    expect(swipeDirection(80)).toBe(1);
    expect(swipeDirection(-80)).toBe(-1);
  });
});
