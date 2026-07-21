import { describe, expect, it } from 'vitest';
import { withBasePath } from '../src/lib/base-path';

describe('withBasePath', () => {
  it('prefixes root-relative site paths for a GitHub Pages project site', () => {
    expect(withBasePath('/posts/example', '/postarium/')).toBe('/postarium/posts/example');
    expect(withBasePath('/images/cover.webp', '/postarium/')).toBe('/postarium/images/cover.webp');
  });

  it('keeps hashes and external URLs unchanged', () => {
    expect(withBasePath('#main-content', '/postarium/')).toBe('#main-content');
    expect(withBasePath('https://example.com/image.webp', '/postarium/')).toBe('https://example.com/image.webp');
  });

  it('preserves root deployments', () => {
    expect(withBasePath('/posts', '/')).toBe('/posts');
  });
});
