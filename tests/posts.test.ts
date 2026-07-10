import { describe, expect, expectTypeOf, it, vi } from 'vitest';

import {
  deriveReadingMinutes,
  rankPosts,
  sortArchive,
  sortFeatured,
  type PostSummary,
} from '../src/lib/posts';

const post = (overrides: Partial<PostSummary> & Pick<PostSummary, 'slug'>): PostSummary => ({
  title: overrides.slug,
  description: '',
  type: 'essay',
  date: '2026-01-01',
  ...overrides,
});

describe('sortFeatured', () => {
  it('selects only positive integer orders and sorts by order then slug', () => {
    const posts = [
      post({ slug: 'zeta', featuredOrder: 2 }),
      post({ slug: 'beta', featuredOrder: 1 }),
      post({ slug: 'alpha', featuredOrder: 1 }),
      post({ slug: 'zero', featuredOrder: 0 }),
      post({ slug: 'negative', featuredOrder: -1 }),
      post({ slug: 'fraction', featuredOrder: 1.5 }),
      post({ slug: 'missing' }),
    ];

    expect(sortFeatured(posts).map(({ slug }) => slug)).toEqual(['alpha', 'beta', 'zeta']);
  });
});

describe('sortArchive', () => {
  it('sorts by date descending then slug', () => {
    const posts = [
      post({ slug: 'zeta', date: '2026-07-08' }),
      post({ slug: 'older', date: '2026-06-28' }),
      post({ slug: 'alpha', date: '2026-07-08' }),
    ];

    expect(sortArchive(posts).map(({ slug }) => slug)).toEqual(['alpha', 'zeta', 'older']);
  });

  it('preserves fields supplied by richer post subtypes', () => {
    const visualPosts = [
      {
        ...post({ slug: 'visual' }),
        image: '/images/visual.webp',
        imageAlt: 'Visual post',
      },
    ];
    const sorted = sortArchive(visualPosts);

    expectTypeOf(sorted).toEqualTypeOf<typeof visualPosts>();
    expect(sorted[0].image).toBe('/images/visual.webp');
    expect(sorted[0].imageAlt).toBe('Visual post');
  });
});

describe('rankPosts', () => {
  it('normalizes Unicode compatibility forms and letter case', () => {
    const posts = [post({ slug: 'normalized', title: 'ＦＩＥＬＤ Notes' })];

    expect(rankPosts(posts, 'field').map(({ slug }) => slug)).toEqual(['normalized']);
  });

  it('keeps dotted and dotless I behavior independent of the host locale', () => {
    const toLocaleLowerCase = String.prototype.toLocaleLowerCase;
    const localeSpy = vi
      .spyOn(String.prototype, 'toLocaleLowerCase')
      .mockImplementation(function (this: string, locales?: Intl.LocalesArgument) {
        return toLocaleLowerCase.call(this, locales ?? 'tr-TR');
      });
    const posts = [
      post({ slug: 'latin-i', title: 'Istanbul' }),
      post({ slug: 'dotted-i', title: 'İzmir' }),
    ];

    try {
      expect(rankPosts(posts, 'istanbul').map(({ slug }) => slug)).toEqual(['latin-i']);
      expect(rankPosts(posts, 'i\u0307zmir').map(({ slug }) => slug)).toEqual(['dotted-i']);
    } finally {
      localeSpy.mockRestore();
    }
  });

  it('ranks exact title, prefix, title substring, then description matches', () => {
    const posts = [
      post({ slug: 'description', title: 'Elsewhere', description: 'Notes about Field work' }),
      post({ slug: 'substring', title: 'Blue Field Notes' }),
      post({ slug: 'prefix', title: 'Field Notes' }),
      post({ slug: 'exact', title: 'Field' }),
    ];

    expect(rankPosts(posts, '  FIELD  ').map(({ slug }) => slug)).toEqual([
      'exact',
      'prefix',
      'substring',
      'description',
    ]);
  });

  it('applies the optional type filter before ranking', () => {
    const posts = [
      post({ slug: 'essay-exact', title: '城市', type: 'essay' }),
      post({ slug: 'moment-description', title: '步行观察', description: '城市尺度', type: 'moment' }),
      post({ slug: 'moment-miss', title: '光落下来', type: 'moment' }),
    ];

    expect(rankPosts(posts, '城市', 'moment').map(({ slug }) => slug)).toEqual([
      'moment-description',
    ]);
  });

  it('breaks equal-rank ties by date descending then slug', () => {
    const posts = [
      post({ slug: 'zeta', title: 'Field Z', date: '2026-07-08' }),
      post({ slug: 'older', title: 'Field Old', date: '2026-06-28' }),
      post({ slug: 'alpha', title: 'Field A', date: '2026-07-08' }),
    ];

    expect(rankPosts(posts, 'field').map(({ slug }) => slug)).toEqual([
      'alpha',
      'zeta',
      'older',
    ]);
  });
});

describe('deriveReadingMinutes', () => {
  it('counts each Han character and each non-Han word', () => {
    expect(deriveReadingMinutes('秩序，chance and change!', 2)).toBe(3);
  });

  it('rounds up and always returns at least one minute', () => {
    expect(deriveReadingMinutes('word '.repeat(401), 200)).toBe(3);
    expect(deriveReadingMinutes('')).toBe(1);
  });

  it.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY])(
    'rejects an invalid words-per-minute rate of %s',
    (wordsPerMinute) => {
      expect(() => deriveReadingMinutes('word', wordsPerMinute)).toThrow(RangeError);
    },
  );
});
