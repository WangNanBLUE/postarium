import { expect, test } from '@playwright/test';

test('spatial article corridor focuses and navigates its four planes', async ({ page }) => {
  await page.goto('/');

  const scene = page.locator('[data-depth-scene]');
  await expect(scene).toHaveAttribute('data-scene-state', 'ready');

  const canvas = scene.locator('canvas');
  await expect(canvas).toHaveCount(1);
  const canvasBox = await canvas.boundingBox();
  expect(canvasBox?.width).toBeGreaterThan(0);
  expect(canvasBox?.height).toBeGreaterThan(0);

  await expect(scene).toHaveAttribute('data-active-index', '0');
  await expect(page.getByRole('link', { name: '阅读《在秩序与偶然之间》' })).toBeVisible();

  const initialCamera = await scene.getAttribute('data-camera-position');
  const next = page.getByRole('button', { name: 'Next', exact: true });
  await expect(next).toHaveCount(1);
  await next.click();
  await expect(scene).toHaveAttribute('data-active-index', '1');
  await expect(scene).not.toHaveAttribute('data-camera-position', initialCamera!);
  await expect(page.getByRole('link', { name: '阅读《让工具保留人的判断》' })).toBeVisible();

  const urlBeforeFocus = page.url();
  await scene.locator('[data-plane-index="2"]').click();
  await expect(scene).toHaveAttribute('data-active-index', '2');
  expect(page.url()).toBe(urlBeforeFocus);

  await page.evaluate(() => document.body.focus());
  await page.keyboard.press('ArrowLeft');
  await expect(scene).toHaveAttribute('data-active-index', '1');
  await page.keyboard.press('ArrowRight');
  await expect(scene).toHaveAttribute('data-active-index', '2');
});
