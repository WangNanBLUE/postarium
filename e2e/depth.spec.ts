import { expect, test, type Page } from '@playwright/test';

async function compositedPixelVariance(
  page: Page,
  screenshot: { toString(encoding: 'base64'): string },
) {
  return page.evaluate(async (base64) => {
    const image = new Image();
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = reject;
      image.src = `data:image/png;base64,${base64}`;
    });
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('2D screenshot context missing');
    context.drawImage(image, 0, 0);
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
    const colors = new Set<string>();
    let minimumLuminance = 255;
    let maximumLuminance = 0;
    for (let offset = 0; offset < pixels.length; offset += 4 * 97) {
      const red = pixels[offset];
      const green = pixels[offset + 1];
      const blue = pixels[offset + 2];
      colors.add(`${red},${green},${blue}`);
      const luminance = (red * 2126 + green * 7152 + blue * 722) / 10000;
      minimumLuminance = Math.min(minimumLuminance, luminance);
      maximumLuminance = Math.max(maximumLuminance, luminance);
    }
    return { uniqueColors: colors.size, luminanceRange: maximumLuminance - minimumLuminance };
  }, screenshot.toString('base64'));
}

test('spatial article corridor focuses and navigates its four planes', async ({ page }) => {
  const browserErrors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') browserErrors.push(message.text());
  });
  page.on('pageerror', (error) => browserErrors.push(error.message));
  await page.goto('/');

  const scene = page.locator('[data-depth-scene]');
  await expect(scene).toHaveAttribute('data-scene-state', 'ready');
  await expect(scene).toHaveAttribute('data-corridor-frames', '10');

  const canvas = scene.locator('canvas');
  await expect(canvas).toHaveCount(1);
  const canvasBox = await canvas.boundingBox();
  expect(canvasBox?.width).toBeGreaterThan(0);
  expect(canvasBox?.height).toBeGreaterThan(0);
  const pixelVariance = await compositedPixelVariance(page, await canvas.screenshot());
  expect(pixelVariance.uniqueColors).toBeGreaterThan(10);
  expect(pixelVariance.luminanceRange).toBeGreaterThan(5);

  await expect(scene).toHaveAttribute('data-active-index', '0');
  await expect(page.getByRole('link', { name: '阅读《在秩序与偶然之间》' })).toBeVisible();

  const initialCamera = await scene.getAttribute('data-camera-position');
  const next = page.getByRole('button', { name: 'Next', exact: true });
  await expect(next).toHaveCount(1);
  await next.click();
  await expect(scene).toHaveAttribute('data-active-index', '1');
  await expect(scene).not.toHaveAttribute('data-camera-position', initialCamera!);
  await expect.poll(async () => Number(await scene.getAttribute('data-camera-position'))).toBeLessThan(340);
  await expect(page.getByRole('link', { name: '阅读《让工具保留人的判断》' })).toBeVisible();

  const urlBeforeFocus = page.url();
  await scene.locator('[data-plane-index="2"]').click();
  await expect(scene).toHaveAttribute('data-active-index', '2');
  expect(page.url()).toBe(urlBeforeFocus);

  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await expect.poll(() => page.evaluate(() => document.activeElement === document.body)).toBe(true);
  await page.keyboard.press('ArrowLeft');
  await expect(scene).toHaveAttribute('data-active-index', '1');
  await page.keyboard.press('ArrowRight');
  await expect(scene).toHaveAttribute('data-active-index', '2');
  expect(browserErrors).toEqual([]);
});

test('the active reading link navigates to its article', async ({ page }) => {
  await page.goto('/');
  const scene = page.locator('[data-depth-scene]');
  await expect(scene).toHaveAttribute('data-scene-state', 'ready');
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(scene).toHaveAttribute('data-active-index', '1');

  await page.getByRole('link', { name: '阅读《让工具保留人的判断》' }).click();
  await expect(page).toHaveURL('/posts/human-judgment');
});

test('arrow keys do not move depth while a link or control owns focus', async ({ page }) => {
  await page.goto('/');
  const scene = page.locator('[data-depth-scene]');
  await expect(scene).toHaveAttribute('data-scene-state', 'ready');

  for (const owner of [
    page.getByRole('link', { name: 'Home', exact: true }),
    page.getByRole('link', { name: '阅读《在秩序与偶然之间》' }),
    page.getByRole('button', { name: 'Next', exact: true }),
  ]) {
    await owner.focus();
    await expect(owner).toBeFocused();
    const activeIndex = await scene.getAttribute('data-active-index');
    const cameraPosition = await scene.getAttribute('data-camera-position');
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(100);
    await expect(scene).toHaveAttribute('data-active-index', activeIndex!);
    await expect(scene).toHaveAttribute('data-camera-position', cameraPosition!);
  }
});

test('mobile keeps two meaningful depth planes without overflow', async ({ page }) => {
  const browserErrors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') browserErrors.push(message.text());
  });
  page.on('pageerror', (error) => browserErrors.push(error.message));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');

  const scene = page.locator('[data-depth-scene]');
  await expect(scene).toHaveAttribute('data-scene-state', 'ready');
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(scene).toHaveAttribute('data-active-index', '1');
  await expect.poll(async () => Number(await scene.getAttribute('data-camera-position'))).toBeLessThan(340);

  const layout = await page.evaluate(() => {
    const scene = document.querySelector<HTMLElement>('[data-depth-scene]');
    if (!scene) throw new Error('Depth scene missing');
    const sceneBox = scene.getBoundingClientRect();
    const meaningfulPlanes = Array.from(scene.querySelectorAll<HTMLElement>('[data-plane-index]')).filter(
      (plane) => {
        const box = plane.getBoundingClientRect();
        const intersectionWidth = Math.min(box.right, sceneBox.right) - Math.max(box.left, sceneBox.left);
        const intersectionHeight = Math.min(box.bottom, sceneBox.bottom) - Math.max(box.top, sceneBox.top);
        return intersectionWidth >= sceneBox.width * 0.18 && intersectionHeight >= 96;
      },
    ).length;
    return {
      meaningfulPlanes,
      horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    };
  });

  expect(layout.meaningfulPlanes).toBeGreaterThanOrEqual(2);
  expect(layout.horizontalOverflow).toBe(false);
  expect(browserErrors).toEqual([]);
});
