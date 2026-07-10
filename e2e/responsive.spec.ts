import { expect, test, type Page } from '@playwright/test';

const mobileViewports = [
  { width: 390, height: 844 },
  { width: 360, height: 800 },
];

const desktopViewports = [
  { width: 1024, height: 768 },
  { width: 1440, height: 900 },
];

async function expectNoOverflowOrOverlap(page: Page) {
  const metrics = await page.evaluate(() => {
    const header = document.querySelector<HTMLElement>('.site-header__glass');
    const scene = document.querySelector<HTMLElement>('[data-depth-scene]');
    if (!header || !scene) throw new Error('Primary layout is missing');
    const headerBox = header.getBoundingClientRect();
    const sceneBox = scene.getBoundingClientRect();
    return {
      horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      headerOverlapsSceneControls: Array.from(
        document.querySelectorAll<HTMLElement>('[data-scene-controls] button'),
      ).some((control) => {
        const box = control.getBoundingClientRect();
        return box.top < headerBox.bottom && box.bottom > headerBox.top;
      }),
      sceneWidth: sceneBox.width,
    };
  });
  expect(metrics.horizontalOverflow).toBe(false);
  expect(metrics.headerOverlapsSceneControls).toBe(false);
  expect(metrics.sceneWidth).toBeGreaterThan(0);
}

for (const viewport of mobileViewports) {
  test(`${viewport.width}x${viewport.height} keeps depth, touch targets, and document bounds`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto('/');

    const scene = page.locator('[data-depth-scene]');
    await expect(scene).toHaveAttribute('data-scene-state', 'ready');
    await expect(scene.locator('[data-depth-visible="true"]')).toHaveCount(2);
    for (const control of [
      page.getByRole('button', { name: '搜索' }),
      page.getByRole('button', { name: 'Previous', exact: true }),
      page.getByRole('button', { name: 'Next', exact: true }),
    ]) {
      const box = await control.boundingBox();
      expect(box?.width).toBeGreaterThanOrEqual(44);
      expect(box?.height).toBeGreaterThanOrEqual(44);
    }
    await expectNoOverflowOrOverlap(page);
  });
}

for (const viewport of desktopViewports) {
  test(`${viewport.width}x${viewport.height} keeps controls separate and content in bounds`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto('/');
    await expect(page.locator('[data-depth-scene]')).toHaveAttribute('data-scene-state', 'ready');
    await expectNoOverflowOrOverlap(page);
  });
}
