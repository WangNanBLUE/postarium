import { expect, test } from '@playwright/test';

test('home exposes featured content and a recent poster gallery', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');

  await expect(
    page.getByRole('heading', { level: 1, name: '在秩序与偶然之间' }),
  ).toBeVisible();
  await expect(page.getByRole('heading', { name: '最近更新' })).toBeVisible();
  const gallery = page.locator('[data-recent-gallery]');
  await expect(gallery).toHaveCount(1);
  await expect(gallery.locator('[data-gallery-tile]')).toHaveCount(19);
  const slugs = await gallery.locator('[data-gallery-tile]').evaluateAll((tiles) =>
    tiles.map((tile) => (tile as HTMLElement).dataset.postSlug),
  );
  expect(new Set(slugs).size).toBeGreaterThan(0);
  expect(new Set(slugs).size).toBeLessThanOrEqual(32);
  await expect(page.getByRole('link', { name: '查看全部' })).toBeVisible();
});

test('archive is a real chronological content page', async ({ page }) => {
  await page.goto('/posts');

  await expect(page.getByRole('heading', { name: '所有内容' })).toBeVisible();
  const articles = page.locator('[data-archive-list] article');
  expect(await articles.count()).toBeGreaterThan(0);
  const dates = await articles.locator('time').evaluateAll((times) =>
    times.map((time) => time.getAttribute('datetime')!),
  );
  expect(dates).toEqual([...dates].sort((a, b) => b.localeCompare(a)));
  const paths = await page.locator('main article > a').evaluateAll((links) =>
    links.map((link) => new URL((link as HTMLAnchorElement).href).pathname),
  );
  expect(paths).toContain('/posts/order-and-chance');
  expect(new Set(paths).size).toBe(paths.length);
});

test('recent gallery shuffles content without changing its fixed cells', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');

  const readState = () => page.locator('[data-gallery-tile]').evaluateAll((tiles) =>
    tiles.map((tile) => {
      const box = tile.getBoundingClientRect();
      return {
        cell: (tile as HTMLElement).dataset.cell,
        slug: (tile as HTMLElement).dataset.postSlug,
        width: Math.round(box.width),
        height: Math.round(box.height),
      };
    }),
  );
  const first = await readState();
  await page.reload();
  const second = await readState();

  expect(second.map(({ cell, width, height }) => ({ cell, width, height }))).toEqual(
    first.map(({ cell, width, height }) => ({ cell, width, height })),
  );
  expect(second.map(({ slug }) => slug)).not.toEqual(first.map(({ slug }) => slug));
});

test('gallery title follows the hovered or focused article and restores afterward', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');

  const title = page.locator('[data-recent-title]');
  const tile = page.locator('[data-gallery-tile][data-post-slug="human-judgment"]').first();
  const articleTitle = await tile.getAttribute('data-post-title');
  expect(articleTitle).toBe('让工具保留人的判断');

  await tile.hover();
  await expect(title).toHaveText(articleTitle!);
  await page.mouse.move(0, 0);
  await expect(title).toHaveText('最近更新');

  await tile.focus();
  await expect(title).toHaveText(articleTitle!);
  await tile.blur();
  await expect(title).toHaveText('最近更新');
});

test('gallery archive action stays at the top-left of the poster', async ({ page }) => {
  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto('/');

    const action = page.locator('[data-gallery-action]');
    await expect(action.getByRole('link', { name: '查看全部' })).toBeVisible();
    const actionBox = await action.boundingBox();
    const titleBox = await page.locator('[data-recent-title]').boundingBox();
    expect(actionBox?.x).toBeLessThan(titleBox!.x);
    expect(actionBox?.y).toBeLessThan(titleBox!.y);
    expect(actionBox?.height).toBeGreaterThanOrEqual(44);
  }
});

test('gallery background follows the active article and restores afterward', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');

  const gallery = page.locator('[data-recent-gallery]');
  const tile = page.locator('[data-gallery-tile][data-post-slug="human-judgment"]').first();
  const imageSource = await tile.locator('img').getAttribute('src');

  await tile.hover();
  await expect(gallery).toHaveAttribute('data-background-active', 'true');
  await expect(gallery).toHaveAttribute('data-background-source', imageSource!);
  await page.mouse.move(0, 0);
  await expect(gallery).not.toHaveAttribute('data-background-active', 'true');

  await tile.focus();
  await expect(gallery).toHaveAttribute('data-background-source', imageSource!);
  await tile.blur();
  await expect(gallery).not.toHaveAttribute('data-background-active', 'true');
});

test('article route renders its heading and Markdown body', async ({ page }) => {
  await page.goto('/posts/order-and-chance');

  await expect(page.getByRole('heading', { name: '在秩序与偶然之间' })).toBeVisible();
  await expect(
    page.getByText('我们很容易把秩序理解成一种完成状态', { exact: false }),
  ).toBeVisible();
});

test('about is a real profile page', async ({ page }) => {
  await page.goto('/about');

  await expect(page.getByRole('heading', { name: '关于 BLUE•FIELD' })).toBeVisible();
  await expect(page).toHaveTitle('关于 | BLUE•FIELD');
});

test('liquid glass frames structural surfaces across every core route', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.site-header__glass[data-liquid-glass]')).toHaveCount(1);
  await expect(page.locator('.search__dialog[data-liquid-glass]')).toHaveCount(1);
  await expect(page.locator('.depth-plane__copy[data-liquid-glass]')).toHaveCount(
    await page.locator('[data-plane-index]').count(),
  );
  await expect(page.locator('[data-scene-controls]')).toHaveCount(0);

  const material = await page.locator('.site-header__glass').evaluate((header) => {
    const styles = getComputedStyle(header);
    const bodyStyles = getComputedStyle(document.body);
    return {
      blurToken: styles.getPropertyValue('--liquid-blur').trim(),
      bodyBackground: bodyStyles.backgroundImage,
      insetEdge: styles.boxShadow.includes('inset'),
    };
  });
  expect(material.blurToken).toBe('38px');
  expect(material.bodyBackground).toContain('before-the-light.webp');
  expect(material.insetEdge).toBe(true);

  await page.goto('/posts');
  await expect(page.locator('.archive__controls[data-liquid-glass]')).toHaveCount(1);

  await page.goto('/posts/order-and-chance');
  await expect(page.locator('.article-back[data-liquid-glass]')).toHaveCount(1);
  await expect(page.locator('.article-meta[data-liquid-glass]')).toHaveCount(1);
  await expect(page.locator('.article-media[data-liquid-rim]')).toHaveCount(1);

  await page.goto('/about');
  await expect(page.locator('.about__lead figure[data-liquid-rim]')).toHaveCount(1);
  await expect(page.locator('.about__lead figcaption[data-liquid-glass]')).toHaveCount(1);
});

test('article metadata is static and canonical', async ({ page }) => {
  await page.goto('/posts/order-and-chance');

  await expect(page).toHaveTitle(/在秩序与偶然之间/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    'https://example.com/posts/order-and-chance',
  );
});

test('mobile navigation and command links have 44px touch targets', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });

  const expectTouchHeight = async (accessibleName: string, exact = true) => {
    const box = await page.getByRole('link', { name: accessibleName, exact }).boundingBox();
    expect(box, `${accessibleName} should be visible`).not.toBeNull();
    expect(box!.height, `${accessibleName} should be at least 44px tall`).toBeGreaterThanOrEqual(44);
  };

  await page.goto('/');
  for (const name of [
    'BLUE FIELD 首页',
    'Home',
    'Archive',
    'About',
    '查看全部',
  ]) {
    await expectTouchHeight(name);
  }
  const frontPlane = page.locator('[data-sphere-side="front"]').first();
  const sceneLinkName = await frontPlane.locator('.depth-plane__link').getAttribute('aria-label');
  await frontPlane.click({ force: true });
  await expect(page.locator('[data-depth-scene]')).toHaveAttribute('data-wave-state', 'settled');
  const sceneLinkBox = await page
    .locator('[data-depth-scene]')
    .getByRole('link', { name: sceneLinkName! })
    .boundingBox();
  expect(sceneLinkBox?.height).toBeGreaterThanOrEqual(44);

  await page.goto('/posts/order-and-chance');
  await expectTouchHeight('返回所有内容', false);
  await expectTouchHeight('继续浏览所有内容');

  await page.goto('/about');
  await expectTouchHeight('前往所有内容');
});

test('favicon is local and reachable', async ({ page, request }) => {
  await page.goto('/');

  const icon = page.locator('link[rel="icon"]');
  await expect(icon).toHaveAttribute('href', '/favicon.png');
  const response = await request.get(new URL((await icon.getAttribute('href'))!, page.url()).href);
  expect(response.status()).toBe(200);
});
