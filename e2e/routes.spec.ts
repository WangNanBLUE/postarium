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
});

test('article metadata is static and canonical', async ({ page }) => {
  await page.goto('/posts/order-and-chance');

  await expect(page).toHaveTitle(/在秩序与偶然之间/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    'https://example.com/posts/order-and-chance',
  );
});
