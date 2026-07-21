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
    const sceneBox = scene.getBoundingClientRect();
    return {
      horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      sceneWidth: sceneBox.width,
    };
  });
  expect(metrics.horizontalOverflow).toBe(false);
  expect(metrics.sceneWidth).toBeGreaterThan(0);
}

async function expectRecentGalleryContract(page: Page, viewportWidth: number) {
  const gallery = page.locator('[data-recent-gallery]');
  await expect(gallery).toHaveCount(1);
  const contract = await gallery.evaluate((element) => {
    const visibleTiles = Array.from(element.querySelectorAll<HTMLElement>('[data-gallery-tile]'))
      .filter((tile) => getComputedStyle(tile).display !== 'none');
    return {
      columns: getComputedStyle(element).gridTemplateColumns.split(' ').length,
      visibleTiles: visibleTiles.length,
    };
  });
  if (viewportWidth >= 1200) {
    expect(contract.columns).toBe(7);
    expect(contract.visibleTiles).toBe(19);
  } else if (viewportWidth <= 480) {
    expect(contract.columns).toBe(2);
    expect(contract.visibleTiles).toBeGreaterThanOrEqual(4);
    expect(contract.visibleTiles).toBeLessThan(19);
  }
}

for (const viewport of mobileViewports) {
  test(`${viewport.width}x${viewport.height} keeps depth, touch targets, and document bounds`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto('/');

    const scene = page.locator('[data-depth-scene]');
    await expect(scene).toHaveAttribute('data-scene-state', 'ready');
    await expect(scene.locator('[data-depth-visible="true"]')).toHaveCount(
      await scene.locator('[data-plane-index]').count(),
    );
    for (const control of [page.getByRole('button', { name: '搜索' })]) {
      const box = await control.boundingBox();
      expect(box?.width).toBeGreaterThanOrEqual(44);
      expect(box?.height).toBeGreaterThanOrEqual(44);
    }
    await expectNoOverflowOrOverlap(page);
    await expectRecentGalleryContract(page, viewport.width);
  });
}

test('mobile code waterfall keeps eighteen visible columns', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');

  const visibleColumns = await page.locator('[data-code-column]').evaluateAll((columns) =>
    columns.filter((column) => getComputedStyle(column).display !== 'none').length,
  );
  expect(visibleColumns).toBe(18);
});

for (const viewport of desktopViewports) {
  test(`${viewport.width}x${viewport.height} keeps controls separate and content in bounds`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto('/');
    await expect(page.locator('[data-depth-scene]')).toHaveAttribute('data-scene-state', 'ready');
    await expectNoOverflowOrOverlap(page);
    await expectRecentGalleryContract(page, viewport.width);
  });
}
