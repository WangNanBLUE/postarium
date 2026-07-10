import { expect, test, type Page } from '@playwright/test';

const collectErrors = (page: Page) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
};

test('WebGL failure restores the complete server-rendered fallback', async ({ page }) => {
  const errors = collectErrors(page);
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      configurable: true,
      value(this: HTMLCanvasElement, contextId: string, ...options: unknown[]) {
        if (contextId.startsWith('webgl')) return null;
        return original.call(this, contextId, ...options);
      },
    });
  });
  await page.goto('/');

  const scene = page.locator('[data-depth-scene]');
  await expect(scene).toHaveAttribute('data-scene-state', 'fallback');
  await expect(page.getByRole('link', { name: '阅读《在秩序与偶然之间》' })).toBeVisible();
  await expect(scene.locator('.depth-scene__webgl, .depth-scene__css3d')).toHaveCount(0);
  await expect(scene.locator('canvas')).toHaveCount(0);
  expect(errors.filter((error) => !error.includes('Error creating WebGL context'))).toEqual([]);
});

test('reduced motion changes focus immediately without pointer parallax', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');

  const scene = page.locator('[data-depth-scene]');
  const initialPosition = await scene.getAttribute('data-camera-position');
  await expect(scene).toHaveAttribute('data-camera-offset', '0.00,0.00');
  await scene.dispatchEvent('pointermove', { pointerType: 'mouse', clientX: 10, clientY: 10 });
  await page.waitForTimeout(50);
  await expect(scene).toHaveAttribute('data-camera-position', initialPosition!);
  await expect(scene).toHaveAttribute('data-camera-offset', '0.00,0.00');

  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(scene).toHaveAttribute('data-camera-position', '300.00');
  await expect(scene).toHaveAttribute('data-render-state', 'settled');
});

test('horizontal touch swipe advances only at the 48px threshold', async ({ page }) => {
  await page.goto('/');
  const scene = page.locator('[data-depth-scene]');

  const swipe = (distance: number) =>
    scene.evaluate((element, travel) => {
      const start = new Event('touchstart');
      Object.defineProperty(start, 'touches', { value: [{ clientX: 200 }] });
      element.dispatchEvent(start);
      const end = new Event('touchend');
      Object.defineProperty(end, 'changedTouches', { value: [{ clientX: 200 - travel }] });
      element.dispatchEvent(end);
    }, distance);

  await swipe(47);
  await expect(scene).toHaveAttribute('data-active-index', '0');

  await swipe(48);
  await expect(scene).toHaveAttribute('data-active-index', '1');
});

test('rendering pauses while hidden and resumes when visible', async ({ page }) => {
  await page.goto('/');
  const scene = page.locator('[data-depth-scene]');
  await expect(scene).toHaveAttribute('data-scene-state', 'ready');

  const hiddenState = await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
    return {
      hidden: document.hidden,
      renderState: document.querySelector<HTMLElement>('[data-depth-scene]')?.dataset.renderState,
    };
  });
  expect(hiddenState).toEqual({ hidden: true, renderState: 'paused' });
  await expect(scene).toHaveAttribute('data-render-state', 'paused');

  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: false });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(scene).toHaveAttribute('data-render-state', /rendering|settled/);
  await expect.poll(async () => scene.getAttribute('data-render-state')).toBe('settled');
});

test('failed local images preserve scene and feed dimensions', async ({ page }) => {
  await page.route('**/images/**', (route) => route.abort());
  await page.goto('/');

  const sceneImageBox = await page.locator('[data-plane-index="0"] .depth-plane__image').boundingBox();
  const feedImageBox = await page.locator('.post-feed__media').first().boundingBox();
  expect(sceneImageBox?.width).toBeGreaterThan(300);
  expect(sceneImageBox?.height).toBeGreaterThan(200);
  expect(feedImageBox?.width).toBeGreaterThan(300);
  expect(feedImageBox?.height).toBeGreaterThan(180);
  await expect(page.locator('[data-plane-index="0"]')).toHaveAttribute('data-image-state', 'fallback');
  await expect(page.locator('.post-feed__media').first()).toHaveAttribute('data-image-state', 'fallback');
});
