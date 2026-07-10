import { expect, test } from '@playwright/test';

test('home exposes featured content and a recent feed', async ({ page }) => {
  await page.goto('/');

  await expect(
    page.getByRole('heading', { level: 1, name: '在秩序与偶然之间' }),
  ).toBeVisible();
  await expect(page.getByRole('heading', { name: '最近更新' })).toBeVisible();
});

test('archive is a real chronological content page', async ({ page }) => {
  await page.goto('/posts');

  await expect(page.getByRole('heading', { name: '所有内容' })).toBeVisible();
  await expect(page.locator('main article h2')).toHaveText([
    '在秩序与偶然之间',
    '让工具保留人的判断',
    '一座城的步行尺度',
    '光落下来之前',
  ]);
  expect(
    await page.locator('main article > a').evaluateAll((links) =>
      links.map((link) => new URL((link as HTMLAnchorElement).href).pathname),
    ),
  ).toEqual([
    '/posts/order-and-chance',
    '/posts/human-judgment',
    '/posts/walking-scale',
    '/posts/before-the-light',
  ]);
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
    '阅读《在秩序与偶然之间》',
    '查看全部',
  ]) {
    await expectTouchHeight(name);
  }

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
