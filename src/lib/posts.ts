export type PostType = 'essay' | 'project' | 'moment';

export interface PostSummary {
  slug: string;
  title: string;
  description: string;
  type: PostType;
  date: string;
  featuredOrder?: number;
}

const compareSlug = (a: PostSummary, b: PostSummary) =>
  a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0;

const normalize = (value: string) =>
  value.normalize('NFKC').toLocaleLowerCase('zh-CN').trim();

export const sortFeatured = <T extends PostSummary>(posts: readonly T[]) =>
  posts
    .filter(
      (post): post is T & { featuredOrder: number } =>
        Number.isInteger(post.featuredOrder) && post.featuredOrder! > 0,
    )
    .toSorted((a, b) => a.featuredOrder - b.featuredOrder || compareSlug(a, b));

export const sortArchive = <T extends PostSummary>(posts: readonly T[]) =>
  posts.toSorted((a, b) => b.date.localeCompare(a.date) || compareSlug(a, b));

export function rankPosts<T extends PostSummary>(
  posts: readonly T[],
  query: string,
  type?: PostType,
) {
  const candidates = type ? posts.filter((post) => post.type === type) : posts;
  const normalizedQuery = normalize(query);

  if (!normalizedQuery) return sortArchive(candidates);

  return candidates
    .map((post) => {
      const title = normalize(post.title);
      const description = normalize(post.description);
      const score =
        title === normalizedQuery
          ? 4
          : title.startsWith(normalizedQuery)
            ? 3
            : title.includes(normalizedQuery)
              ? 2
              : description.includes(normalizedQuery)
                ? 1
                : 0;

      return { post, score };
    })
    .filter(({ score }) => score > 0)
    .toSorted(
      (a, b) =>
        b.score - a.score ||
        b.post.date.localeCompare(a.post.date) ||
        compareSlug(a.post, b.post),
    )
    .map(({ post }) => post);
}

export function deriveReadingMinutes(body: string, wordsPerMinute = 240) {
  if (!Number.isFinite(wordsPerMinute) || wordsPerMinute <= 0) {
    throw new RangeError('wordsPerMinute must be a positive finite number');
  }

  const hanCharacters = body.match(/\p{Script=Han}/gu)?.length ?? 0;
  const nonHanWords =
    body
      .replace(/\p{Script=Han}/gu, ' ')
      .match(/[\p{L}\p{M}\p{N}]+(?:['’][\p{L}\p{M}\p{N}]+)*/gu)?.length ?? 0;

  return Math.max(1, Math.ceil((hanCharacters + nonHanWords) / wordsPerMinute));
}
