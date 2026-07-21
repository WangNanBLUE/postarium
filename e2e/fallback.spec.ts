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
  await expect(
    scene.getByRole('link', { name: '阅读《在秩序与偶然之间》' }),
  ).toBeVisible();
  await expect(scene.locator('.depth-scene__webgl, .depth-scene__css3d')).toHaveCount(0);
  await expect(scene.locator('canvas')).toHaveCount(0);
  expect(errors.filter((error) => !error.includes('Error creating WebGL context'))).toEqual([]);
});

test('reduced motion changes focus immediately without pointer parallax', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');

  const scene = page.locator('[data-depth-scene]');
  await expect(scene).toHaveAttribute('data-scene-state', 'ready');
  const initialPosition = await scene.getAttribute('data-camera-position');
  await expect(scene).toHaveAttribute('data-camera-offset', '0.00,0.00');
  await scene.dispatchEvent('pointermove', { pointerType: 'mouse', clientX: 10, clientY: 10 });
  await page.waitForTimeout(50);
  await expect(scene).toHaveAttribute('data-camera-position', initialPosition!);
  await expect(scene).toHaveAttribute('data-camera-offset', '0.00,0.00');

  await page.locator('[data-sphere-side="front"]').first().click();
  await expect(scene).toHaveAttribute('data-scene-mode', 'focus');
  await expect(scene).toHaveAttribute('data-camera-position', initialPosition!);
  await expect(scene).toHaveAttribute('data-layout-state', 'settled');
  await expect(scene).toHaveAttribute('data-render-state', 'settled');
});

test('small pointer movement stays below the sphere drag threshold', async ({ page }) => {
  await page.goto('/');
  const scene = page.locator('[data-depth-scene]');
  await expect(scene).toHaveAttribute('data-scene-state', 'ready');
  const initialX = Number((await scene.getAttribute('data-sphere-rotation'))!.split(',')[0]);
  const box = await scene.boundingBox();
  expect(box).not.toBeNull();
  await page.mouse.move(box!.x + 8, box!.y + box!.height / 2);
  await page.mouse.down();
  await page.mouse.move(box!.x + 13, box!.y + box!.height / 2);
  await page.mouse.up();
  const currentX = Number((await scene.getAttribute('data-sphere-rotation'))!.split(',')[0]);
  expect(currentX).toBeCloseTo(initialX, 3);
  await expect(scene).toHaveAttribute('data-selected-index', '-1');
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
  await expect(scene).toHaveAttribute('data-render-state', 'rendering');
});

test('failed local images preserve scene and gallery dimensions', async ({ page }) => {
  await page.route('**/images/**', (route) => route.abort());
  await page.goto('/');

  const frontPlane = page.locator('[data-sphere-side="front"]').first();
  const sceneImageBox = await frontPlane.locator('.depth-plane__image').boundingBox();
  const galleryTile = page.locator('[data-gallery-tile]').first();
  const galleryImageBox = await galleryTile.boundingBox();
  expect(sceneImageBox?.width).toBeGreaterThan(300);
  expect(sceneImageBox?.height).toBeGreaterThan(200);
  expect(galleryImageBox?.width).toBeGreaterThan(100);
  expect(galleryImageBox?.height).toBeGreaterThan(70);
  await expect(frontPlane).toHaveAttribute('data-image-state', 'fallback');
  await expect(galleryTile).toHaveAttribute('data-image-state', 'fallback');
});
