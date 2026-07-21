import { describe, expect, it } from 'vitest';
import { normalizeSlug, parsePostFile, resolveInside, serializePost, validatePost } from '../scripts/admin-content-server.mjs';

const validPost = {
  slug: 'sample-post', title: '示例文章', description: '用于验证后台内容边界。', date: '2026-07-14',
  type: 'essay', image: '/images/sample.webp', imageAlt: '示例封面', featuredOrder: 32, body: '## 正文\n\n内容。',
};

describe('admin content server helpers', () => {
  it('round-trips the current Markdown contract', () => {
    const source = serializePost(validPost);
    expect(source).toContain("date: '2026-07-14'");
    expect(parsePostFile(source, validPost.slug)).toEqual(validPost);
  });

  it('rejects unsafe slugs and paths before filesystem access', () => {
    expect(() => normalizeSlug('../secret')).toThrow('文章路径');
    expect(() => resolveInside('/tmp/posts', '../secret.md')).toThrow('文件路径');
  });

  it('rejects invalid sphere order and image paths', () => {
    expect(() => validatePost({ ...validPost, featuredOrder: 33 })).toThrow('1 到 32');
    expect(() => validatePost({ ...validPost, image: '../secret.webp' })).toThrow('封面图片路径');
  });
});
