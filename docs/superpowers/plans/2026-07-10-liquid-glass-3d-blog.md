# Liquid Glass 3D Blog Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the approved `BLUE•FIELD` Astro blog with a real Three.js content corridor, static article routes, archive filters, local search, responsive behavior, and tested fallbacks.

**Architecture:** Astro statically renders all content and the no-JavaScript fallback. Pure TypeScript modules own sorting, search, and interaction state; a progressively enhanced Three.js/CSS3D renderer owns only spatial presentation. Vitest covers deterministic logic and Playwright covers routes, accessibility contracts, rendering, and responsive behavior.

**Tech Stack:** Astro 7.0.7, TypeScript 6.0.3, Three.js 0.185.1, Vitest 4.1.10, Playwright 1.61.1, `@astrojs/check` 0.9.9.

---

## File Map

- `package.json`, `astro.config.mjs`, `tsconfig.json`, `vitest.config.ts`, `playwright.config.ts`: toolchain and commands.
- `src/content.config.ts`, `src/content/posts/*.md`: validated source content.
- `src/lib/posts.ts`, `src/lib/depth-state.ts`: pure, tested domain logic.
- `src/layouts/BaseLayout.astro`, `src/layouts/ArticleLayout.astro`: metadata and page shells.
- `src/components/SiteHeader.astro`, `SearchDialog.astro`, `DepthScene.astro`, `PostFeed.astro`: focused UI units.
- `src/scripts/search-dialog.ts`, `src/scripts/depth-scene.ts`: browser enhancement only.
- `src/pages/index.astro`, `posts/index.astro`, `posts/[slug].astro`, `about.astro`: public routes.
- `src/styles/tokens.css`, `global.css`, `depth-scene.css`, `article.css`: visual system by responsibility.
- `public/images/*`, `public/image-credits.md`: local visual assets and attribution.
- `tests/*.test.ts`, `e2e/*.spec.ts`: unit and browser acceptance tests.

### Task 1: Scaffold The Static Project

**Files:** Create `package.json`, `astro.config.mjs`, `tsconfig.json`, `vitest.config.ts`, `playwright.config.ts`, `.gitignore`, `src/env.d.ts`, `src/pages/index.astro`.

- [ ] **Step 1: Create the pinned package manifest**

```json
{
  "name": "blue-field-blog",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "astro dev",
    "build": "astro check && astro build",
    "check": "astro check",
    "test": "vitest run",
    "test:e2e": "playwright test"
  },
  "dependencies": { "astro": "7.0.7", "three": "0.185.1" },
  "devDependencies": { "@astrojs/check": "0.9.9", "@playwright/test": "1.61.1", "@types/three": "0.185.1", "typescript": "6.0.3", "vitest": "4.1.10" }
}
```

- [ ] **Step 2: Add minimal configs and a semantic smoke page**

`astro.config.mjs` sets `site: 'https://example.com'`, `output: 'static'`, and Vite source maps off. `playwright.config.ts` starts `npm run dev -- --host 127.0.0.1`, uses `http://127.0.0.1:4321`, and tests Chromium at 1440x900. `.gitignore` includes `node_modules/`, `dist/`, `.astro/`, `test-results/`, `playwright-report/`, and `.superpowers/`.

```astro
---
const title = 'BLUE•FIELD';
---
<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>{title}</title></head><body><main><h1>{title}</h1></main></body></html>
```

- [ ] **Step 3: Install and verify the empty build**

Run: `npm install && npm run build`
Expected: Astro check reports zero errors and `dist/index.html` is generated.

- [ ] **Step 4: Commit**

Run: `git add package.json package-lock.json astro.config.mjs tsconfig.json vitest.config.ts playwright.config.ts .gitignore src && git commit -m "chore: scaffold astro blog"`

### Task 2: Implement The Content Domain With TDD

**Files:** Create `tests/posts.test.ts`, `src/lib/posts.ts`, `src/content.config.ts`, four files under `src/content/posts/`, and four credited images under `public/images/`.

- [ ] **Step 1: Write failing sorting and search tests**

```ts
import { describe, expect, it } from 'vitest';
import { deriveReadingMinutes, rankPosts, sortArchive, sortFeatured, type PostSummary } from '../src/lib/posts';

const posts: PostSummary[] = [
  { slug: 'city', title: '一座城的步行尺度', description: '城市观察', type: 'moment', date: '2026-06-19', featuredOrder: 3 },
  { slug: 'system', title: '在秩序与偶然之间', description: '构建经得起变化的系统', type: 'essay', date: '2026-07-08', featuredOrder: 1 },
  { slug: 'tool', title: '让工具保留人的判断', description: '无限画布实验', type: 'project', date: '2026-06-28', featuredOrder: 2 }
];

describe('mixed content ordering', () => {
  it('uses featured order only on the spatial home scene', () => expect(sortFeatured(posts).map(p => p.slug)).toEqual(['system', 'tool', 'city']));
  it('keeps the archive chronological', () => expect(sortArchive(posts).map(p => p.slug)).toEqual(['system', 'tool', 'city']));
});

describe('local search intent', () => {
  it('ranks exact and prefix title matches before descriptions', () => expect(rankPosts(posts, '让工具').map(p => p.slug)[0]).toBe('tool'));
  it('filters type before ranking', () => expect(rankPosts(posts, '城市', 'moment').map(p => p.slug)).toEqual(['city']));
});
it('derives reading time instead of storing it in frontmatter', () => expect(deriveReadingMinutes('word '.repeat(401), 200)).toBe(3));
```

- [ ] **Step 2: Run the tests and verify RED**

Run: `npm test -- tests/posts.test.ts`
Expected: FAIL because `src/lib/posts.ts` does not exist.

- [ ] **Step 3: Implement pure deterministic helpers**

```ts
export type PostType = 'essay' | 'project' | 'moment';
export interface PostSummary { slug: string; title: string; description: string; type: PostType; date: string; featuredOrder?: number }
const normalize = (value: string) => value.normalize('NFKC').toLocaleLowerCase('zh-CN').trim();
export const sortFeatured = (posts: PostSummary[]) => posts.filter(p => Number.isInteger(p.featuredOrder) && p.featuredOrder! > 0).toSorted((a, b) => a.featuredOrder! - b.featuredOrder! || a.slug.localeCompare(b.slug));
export const sortArchive = (posts: PostSummary[]) => posts.toSorted((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
export const deriveReadingMinutes = (body: string, wordsPerMinute = 240) => {
  const han = body.match(/\p{Script=Han}/gu)?.length ?? 0;
  const nonHanWords = body.replace(/\p{Script=Han}/gu, ' ').trim().split(/\s+/u).filter(Boolean).length;
  return Math.max(1, Math.ceil((han + nonHanWords) / wordsPerMinute));
};
export function rankPosts(posts: PostSummary[], query: string, type?: PostType) {
  const q = normalize(query);
  if (!q) return sortArchive(type ? posts.filter(p => p.type === type) : posts);
  return posts.filter(p => !type || p.type === type).map(post => {
    const title = normalize(post.title); const description = normalize(post.description);
    const score = title === q ? 4 : title.startsWith(q) ? 3 : title.includes(q) ? 2 : description.includes(q) ? 1 : 0;
    return { post, score };
  }).filter(x => x.score).toSorted((a, b) => b.score - a.score || b.post.date.localeCompare(a.post.date) || a.post.slug.localeCompare(b.post.slug)).map(x => x.post);
}
```

- [ ] **Step 4: Add the Astro schema and complete Markdown entries**

Use `glob({ pattern: '**/*.md', base: './src/content/posts' })`; validate `title`, `description`, `date`, `type`, `image`, `imageAlt`, and optional positive integer `featuredOrder`. Create complete Chinese bodies for `order-and-chance.md`, `human-judgment.md`, `walking-scale.md`, and `before-the-light.md`.

> **Accepted image-source correction (2026-07-10):** Use four relevant, reuse-permitted local images rather than restricting sources to Unsplash. Store fixed-size WebP derivatives in `public/images/` and record each source page URL, photographer, exact license metadata, and derivative disclosure in `public/image-credits.md`.

- [ ] **Step 5: Run GREEN and commit**

Run: `npm test -- tests/posts.test.ts && npm run check`
Expected: all tests pass and Astro reports zero errors.

Run: `git add src/content.config.ts src/content src/lib tests public && git commit -m "feat: add validated mixed blog content"`

### Task 3: Build The Shell And Editorial Pages

**Files:** Create `src/styles/tokens.css`, `global.css`, `article.css`, `src/layouts/BaseLayout.astro`, `ArticleLayout.astro`, `src/components/SiteHeader.astro`, `PostFeed.astro`, `src/pages/posts/index.astro`, `src/pages/posts/[slug].astro`, `src/pages/about.astro`, and `e2e/routes.spec.ts`; modify `src/pages/index.astro`.

- [ ] **Step 1: Write failing route tests**

```ts
import { expect, test } from '@playwright/test';
test('home exposes featured content and a recent feed', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: '在秩序与偶然之间' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '最近更新' })).toBeVisible();
});
test('archive, article, and about routes are real pages', async ({ page }) => {
  await page.goto('/posts'); await expect(page.getByRole('heading', { name: '所有内容' })).toBeVisible();
  await page.goto('/posts/order-and-chance'); await expect(page.getByRole('heading', { name: '在秩序与偶然之间' })).toBeVisible();
  await page.goto('/about'); await expect(page.getByRole('heading', { name: '关于 BLUE•FIELD' })).toBeVisible();
});
test('article metadata is static and canonical', async ({ page }) => {
  await page.goto('/posts/order-and-chance');
  await expect(page).toHaveTitle(/在秩序与偶然之间/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://example.com/posts/order-and-chance');
});
```

- [ ] **Step 2: Run the browser test and verify RED**

Run: `npx playwright install chromium && npm run test:e2e -- e2e/routes.spec.ts`
Expected: FAIL on missing routes or headings.

- [ ] **Step 3: Implement static pages and tokens**

Define OKLCH tokens for near-black, true off-white, cyan, coral, glass, edges, and text; use 8-12px card radii and a 72ch article measure. `BaseLayout` emits title, description, canonical URL, and Open Graph tags. `SiteHeader` links Home, Archive, and About. `[slug].astro` uses `getStaticPaths()` over the post collection and renders Markdown inside `ArticleLayout`.

- [ ] **Step 4: Run GREEN and commit**

Run: `npm run check && npm run test:e2e -- e2e/routes.spec.ts`
Expected: route tests pass with zero Astro errors.

Run: `git add src e2e/routes.spec.ts && git commit -m "feat: build static blog routes"`

### Task 4: Build The 3D Corridor With TDD

**Files:** Create `tests/depth-state.test.ts`, `src/lib/depth-state.ts`, `src/components/DepthScene.astro`, `src/scripts/depth-scene.ts`, `src/styles/depth-scene.css`, and `e2e/depth.spec.ts`; modify `src/pages/index.astro`.

- [ ] **Step 1: Write failing interaction-state tests**

```ts
import { expect, it } from 'vitest';
import { moveDepth, shouldHandleArrow, swipeDirection } from '../src/lib/depth-state';
it('wraps camera positions', () => { expect(moveDepth(3, 1, 4)).toBe(0); expect(moveDepth(0, -1, 4)).toBe(3); });
it('does not hijack editable controls', () => expect(shouldHandleArrow('INPUT', false)).toBe(false));
it('requires a 48px horizontal swipe', () => { expect(swipeDirection(0, 47)).toBe(0); expect(swipeDirection(0, 49)).toBe(1); });
```

- [ ] **Step 2: Run RED, implement, then run GREEN**

Run: `npm test -- tests/depth-state.test.ts`
Expected: FAIL because the module is missing.

```ts
export const moveDepth = (index: number, delta: number, count: number) => (index + delta + count) % count;
export const shouldHandleArrow = (tagName: string, dialogOpen: boolean) => !dialogOpen && !['INPUT', 'TEXTAREA', 'SELECT'].includes(tagName);
export const swipeDirection = (startX: number, endX: number) => Math.abs(endX - startX) < 48 ? 0 : endX > startX ? 1 : -1;
```

Run: `npm test -- tests/depth-state.test.ts`
Expected: 3 tests pass.

- [ ] **Step 3: Implement progressive 3D enhancement**

`DepthScene.astro` server-renders four article planes with real links. `depth-scene.ts` imports Three.js and `CSS3DRenderer`, creates the fogged grid/corridor, caps DPR at 1.5, focuses inactive planes, exposes the active link, supports buttons/keys/swipes, stops RAF when settled or hidden, and catches initialization failure by adding `data-scene-state="fallback"`. Match the committed visual reference at 694x772 and preserve at least two planes at 390x844.

- [ ] **Step 4: Add and pass the camera contract test**

```ts
test('advances the camera and exposes the active article', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('[data-scene-state]')).toHaveAttribute('data-scene-state', 'ready');
  await page.getByRole('button', { name: '下一篇' }).click();
  await expect(page.locator('[data-active-index]')).toHaveAttribute('data-active-index', '1');
  await expect(page.getByRole('link', { name: '阅读《让工具保留人的判断》' })).toBeVisible();
});
```

Run: `npm run test:e2e -- e2e/depth.spec.ts`
Expected: camera contract passes.

- [ ] **Step 5: Commit**

Run: `git add src tests/depth-state.test.ts e2e/depth.spec.ts && git commit -m "feat: add spatial article corridor"`

### Task 5: Add Deterministic Search And Archive Filters

**Files:** Create `src/components/SearchDialog.astro`, `src/scripts/search-dialog.ts`, `e2e/search.spec.ts`; modify `src/components/SiteHeader.astro`, `src/pages/posts/index.astro`.

- [ ] **Step 1: Write failing accessibility and ranking-flow tests**

```ts
test('search traps focus, filters locally, and restores focus', async ({ page }) => {
  await page.goto('/');
  const trigger = page.getByRole('button', { name: '搜索' });
  await trigger.click();
  await page.getByRole('searchbox').fill('工具');
  await expect(page.getByRole('link', { name: /让工具保留人的判断/ })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
});
test('archive type filters precede text ranking', async ({ page }) => {
  await page.goto('/posts?type=moment&q=城市');
  await expect(page.locator('article:not([hidden])')).toHaveCount(1);
});
```

- [ ] **Step 2: Run RED, implement dialog/filtering, run GREEN**

Run: `npm run test:e2e -- e2e/search.spec.ts`
Expected: FAIL because the search UI does not exist.

Implement a native `<dialog>` with a search input and result list, importing `rankPosts`. Trap Tab within dialog controls, close on Escape, restore the trigger, hide the search trigger inside `<noscript>` fallback styling, and keep a visible `/posts` link. On the archive, serialize query and type in URL parameters and render an explicit empty state.

Run: `npm test && npm run test:e2e -- e2e/search.spec.ts`
Expected: unit and search browser tests pass.

- [ ] **Step 3: Commit**

Run: `git add src e2e/search.spec.ts && git commit -m "feat: add local blog search"`

### Task 6: Harden Fallbacks, Responsive Layout, And Performance

**Files:** Create `e2e/fallback.spec.ts`, `e2e/responsive.spec.ts`; modify `src/scripts/depth-scene.ts`, `src/styles/depth-scene.css`, `src/styles/global.css`.

- [ ] **Step 1: Write failing fallback and responsive tests**

```ts
test('keeps server-rendered articles when WebGL fails', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', { value: () => null }));
  await page.goto('/');
  await expect(page.locator('[data-scene-state]')).toHaveAttribute('data-scene-state', 'fallback');
  await expect(page.getByRole('link', { name: '阅读《在秩序与偶然之间》' })).toBeVisible();
});
test('keeps archive navigation when JavaScript is disabled', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/');
  await expect(page.getByRole('link', { name: '浏览全部文章' })).toBeVisible();
  await context.close();
});
test('pauses rendering while the document is hidden', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, value: true }); document.dispatchEvent(new Event('visibilitychange')); });
  await expect(page.locator('[data-render-state]')).toHaveAttribute('data-render-state', 'paused');
});
test('failed images preserve the article plane', async ({ page }) => {
  await page.route('**/images/**', route => route.abort());
  await page.goto('/');
  const box = await page.locator('[data-plane="0"]').boundingBox();
  expect(box?.width).toBeGreaterThan(300); expect(box?.height).toBeGreaterThan(200);
});
test('mobile keeps two depth planes without overflow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.locator('[data-depth-visible="true"]')).toHaveCount(2);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});
```

- [ ] **Step 2: Run RED and implement measured fallbacks**

Run: `npm run test:e2e -- e2e/fallback.spec.ts e2e/responsive.spec.ts`
Expected: FAIL before fallback state and mobile depth attributes are complete.

Catch renderer failures, stop motion under `prefers-reduced-motion`, pause on `visibilitychange`, use fixed image aspect ratios and local fallbacks, cap featured images at 280KB, and make 390x844 and 360x800 show two planes without text overlap.

- [ ] **Step 3: Run GREEN and commit**

Run: `npm run check && npm test && npm run test:e2e -- e2e/fallback.spec.ts e2e/responsive.spec.ts`
Expected: all targeted checks pass.

Run: `git add src e2e && git commit -m "fix: harden spatial blog fallbacks"`

### Task 7: Final Verification And Visual Baseline

**Files:** Modify only files required by observed failures; create `outputs/blog-preview/` from the production build only after checks pass.

- [ ] **Step 1: Run the full non-browser suite**

Run: `npm run check && npm test && npm run build`
Expected: zero Astro errors, no skipped tests, and a successful static build.

- [ ] **Step 2: Run the complete browser suite**

Run: `npm run test:e2e`
Expected: every Chromium test passes with no skipped tests.

- [ ] **Step 3: Inspect 1440x900, 1024x768, 390x844, and 360x800**

Capture screenshots, assert nonblank canvas pixels, verify camera position changes after Next, check console errors, confirm local images load, and compare the 694x772 second-camera state to `docs/superpowers/specs/assets/approved-depth-reference.png`.

- [ ] **Step 4: Verify the final diff and commit**

Run: `git diff --check && git status --short`
Expected: no whitespace errors and only intentional files.

Run: `git add . && git commit -m "feat: complete liquid glass 3d blog"`

- [ ] **Step 5: Start the production preview**

Run: `npm run dev -- --host 127.0.0.1`
Expected: Astro prints a reachable local URL; keep it running for user review.
