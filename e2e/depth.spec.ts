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

const collectErrors = (page: Page) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
};

const findPlaneHitPoint = (page: Page, index: number) =>
  page.evaluate((targetIndex) => {
    const scene = document.querySelector<HTMLElement>('[data-depth-scene]');
    const plane = document.querySelector<HTMLElement>(`[data-plane-index="${targetIndex}"]`);
    if (!scene || !plane) return null;
    const sceneBox = scene.getBoundingClientRect();
    const planeBox = plane.getBoundingClientRect();
    const left = Math.max(sceneBox.left, planeBox.left);
    const right = Math.min(sceneBox.right, planeBox.right);
    const top = Math.max(sceneBox.top, planeBox.top);
    const bottom = Math.min(sceneBox.bottom, planeBox.bottom);
    for (let row = 1; row < 14; row += 1) {
      for (let column = 1; column < 18; column += 1) {
        const x = left + ((right - left) * column) / 18;
        const y = top + ((bottom - top) * row) / 14;
        const hitPlane = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-plane-index]');
        if (hitPlane === plane) return { x, y };
      }
    }
    return null;
  }, index);

const findEmptyScenePoint = (page: Page) =>
  page.evaluate(() => {
    const scene = document.querySelector<HTMLElement>('[data-depth-scene]');
    if (!scene) return null;
    const box = scene.getBoundingClientRect();
    for (let row = 3; row < 9; row += 1) {
      for (let column = 2; column < 10; column += 1) {
        const x = box.left + (box.width * column) / 11;
        const y = box.top + (box.height * row) / 10;
        const hit = document.elementFromPoint(x, y);
        if (!hit?.closest('[data-plane-index], button, a')) return { x, y };
      }
    }
    return null;
  });

test('articles occupy an invisible sphere inside a nonblank spatial scene', async ({ page }) => {
  const browserErrors = collectErrors(page);
  await page.goto('/');

  const scene = page.locator('[data-depth-scene]');
  await expect(scene).toHaveAttribute('data-scene-state', 'ready');
  await expect(scene).toHaveAttribute('data-layout-variant', 'sphere');
  await expect(scene).toHaveAttribute('data-scene-mode', 'sphere');
  await expect(scene).toHaveAttribute('data-selected-index', '-1');
  const pointCount = await scene.locator('[data-plane-index]').count();
  expect(pointCount).toBeGreaterThan(0);
  expect(pointCount).toBeLessThanOrEqual(32);
  await expect(scene).toHaveAttribute('data-sphere-points', String(pointCount));
  await expect(scene).toHaveAttribute('data-sphere-perspective', 'through');
  await expect(scene).toHaveAttribute('data-sphere-radius', '550');
  await expect(scene).toHaveAttribute('data-star-shell', 'surface');
  await expect(scene).toHaveAttribute('data-sphere-stars', '640');
  await expect(scene).toHaveAttribute('data-star-palette', 'muted-spectrum');
  await expect(scene).toHaveAttribute('data-star-colors', '6');
  await expect(scene).toHaveAttribute('data-star-layers', '2');

  const spherePoints = await scene.locator('[data-sphere-point]').evaluateAll((planes) =>
    planes.map((plane) => (plane as HTMLElement).dataset.spherePoint),
  );
  expect(spherePoints).toHaveLength(pointCount);
  expect(new Set(spherePoints).size).toBe(pointCount);
  const vectors = spherePoints.map((point) => point!.split(',').map(Number));
  for (const vector of vectors) {
    expect(Math.hypot(...vector)).toBeCloseTo(1, 2);
  }
  const nearestAngularDistances = vectors.map((vector, index) =>
    Math.min(
      ...vectors
        .filter((_, candidateIndex) => candidateIndex !== index)
        .map((candidate) =>
          Math.acos(
            Math.max(
              -1,
              Math.min(1, vector.reduce((dot, value, axis) => dot + value * candidate[axis], 0)),
            ),
          ),
        ),
    ),
  );
  expect(Math.min(...nearestAngularDistances)).toBeGreaterThan(0.3);
  await expect(scene.locator('[data-depth-visible="true"]')).toHaveCount(pointCount);
  const frontCount = await scene.locator('[data-sphere-side="front"]').count();
  const backCount = await scene.locator('[data-sphere-side="back"]').count();
  expect(frontCount).toBeGreaterThan(0);
  expect(backCount).toBeGreaterThan(0);
  expect(frontCount + backCount).toBe(pointCount);
  expect(
    await scene.locator('[data-sphere-side="front"]').evaluateAll((planes) =>
      planes.map((plane) => (plane as HTMLElement).dataset.sphereScale),
    ),
  ).toEqual(Array(frontCount).fill('0.64'));
  expect(
    await scene.locator('[data-sphere-side="back"]').evaluateAll((planes) =>
      planes.map((plane) => (plane as HTMLElement).dataset.sphereScale),
    ),
  ).toEqual(Array(backCount).fill('0.42'));
  const backPresentation = await scene.locator('[data-sphere-side="back"]').evaluateAll((planes) =>
    planes.map((plane) => ({
      opacity: Number((plane as HTMLElement).style.opacity),
      pointerEvents: (plane as HTMLElement).style.pointerEvents,
    })),
  );
  expect(backPresentation.every(({ opacity }) => opacity > 0.08 && opacity < 0.5)).toBe(true);
  expect(backPresentation.every(({ pointerEvents }) => pointerEvents === 'none')).toBe(true);

  const canvas = scene.locator('canvas');
  await expect(canvas).toHaveCount(1);
  const pixelVariance = await compositedPixelVariance(page, await canvas.screenshot());
  expect(pixelVariance.uniqueColors).toBeGreaterThan(10);
  expect(pixelVariance.luminanceRange).toBeGreaterThan(5);
  expect(browserErrors).toEqual([]);
});

test('the scene backdrop carries a downward character stream behind article planes', async ({ page }) => {
  await page.goto('/');

  const scene = page.locator('[data-depth-scene]');
  const streams = scene.locator('[data-character-stream]');
  await expect(scene).toHaveAttribute('data-scene-state', 'ready');
  await expect(streams).toHaveCount(1);
  await expect(scene.locator('.depth-plane__image')).toHaveCount(
    await scene.locator('[data-plane-index]').count(),
  );
  await expect(streams.locator('.depth-stream__column')).toHaveCount(36);

  const layers = await scene.evaluate((element) => {
    const stream = element.querySelector<HTMLElement>('[data-character-stream]');
    const webgl = element.querySelector<HTMLElement>('.depth-scene__webgl');
    const cards = element.querySelector<HTMLElement>('.depth-scene__css3d');
    const column = stream?.querySelector<HTMLElement>('.depth-stream__column');
    if (!stream || !webgl || !cards || !column) throw new Error('Scene layers missing');
    const styles = getComputedStyle(column);
    return {
      animationName: styles.animationName,
      direction: Number(styles.getPropertyValue('--stream-direction')),
      stream: Number(getComputedStyle(stream).zIndex),
      webgl: Number(getComputedStyle(webgl).zIndex),
      cards: Number(getComputedStyle(cards).zIndex),
    };
  });
  expect(layers).toEqual({
    animationName: 'character-fall',
    direction: 1,
    webgl: 0,
    stream: 1,
    cards: 3,
  });
});

test('binary waterfall uses vertical single-bit columns and respects reduced motion', async ({ page }) => {
  await page.goto('/');

  const stream = page.locator('[data-character-stream]');
  const columns = stream.locator('[data-code-column]');
  await expect(columns).toHaveCount(36);
  const tokenText = (await columns.allTextContents()).flatMap((column) =>
    column.trim().split(/\s+/),
  );
  expect(tokenText).toHaveLength(36 * 56);
  expect(tokenText.every((token) => /^[01]$/.test(token))).toBe(true);
  const columnWidths = await columns.evaluateAll((elements) =>
    elements.map((element) => element.getBoundingClientRect().width),
  );
  expect(columnWidths.every((width) => width <= 16)).toBe(true);

  const colors = await columns.evaluateAll((elements) =>
    Array.from(new Set(elements.map((element) => getComputedStyle(element).color))),
  );
  expect(colors.length).toBeGreaterThanOrEqual(2);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await expect(page.locator('[data-code-column]').first()).toHaveCSS('animation-name', 'none');
});

test('sphere auto-rotates on the y axis, pauses during input, and resumes on release', async ({ page }) => {
  await page.goto('/');
  const scene = page.locator('[data-depth-scene]');
  await expect(scene).toHaveAttribute('data-scene-state', 'ready');
  await expect(scene).toHaveAttribute('data-auto-rotation', 'y');
  await expect(scene).toHaveAttribute('data-auto-rotation-state', 'running');

  const initial = await scene.getAttribute('data-sphere-rotation');
  await expect.poll(async () => scene.getAttribute('data-sphere-rotation')).not.toBe(initial);
  const [initialX, initialY] = initial!.split(',').map(Number);
  const [rotatedX, rotatedY] = (await scene.getAttribute('data-sphere-rotation'))!.split(',').map(Number);
  expect(rotatedX).toBeCloseTo(initialX, 3);
  expect(rotatedY).not.toBeCloseTo(initialY, 3);
  const point = await findEmptyScenePoint(page);
  expect(point).not.toBeNull();
  await page.mouse.move(point!.x, point!.y);
  await page.mouse.down();
  await expect(scene).toHaveAttribute('data-auto-rotation-state', 'paused');
  const paused = await scene.getAttribute('data-sphere-rotation');
  await page.waitForTimeout(160);
  await expect(scene).toHaveAttribute('data-sphere-rotation', paused!);
  await page.mouse.up();
  await expect(scene).toHaveAttribute('data-auto-rotation-state', 'running');
  await expect.poll(async () => scene.getAttribute('data-sphere-rotation')).not.toBe(paused);
});

test('dragging empty space rotates the sphere without selecting an article', async ({ page }) => {
  await page.goto('/');
  const scene = page.locator('[data-depth-scene]');
  await expect(scene).toHaveAttribute('data-scene-state', 'ready');
  const initialRotation = await scene.getAttribute('data-sphere-rotation');
  const point = await findEmptyScenePoint(page);
  expect(point).not.toBeNull();

  await page.mouse.move(point!.x, point!.y);
  await page.mouse.down();
  await page.mouse.move(point!.x + 150, point!.y + 70, { steps: 5 });
  await page.mouse.up();

  await expect(scene).not.toHaveAttribute('data-sphere-rotation', initialRotation!);
  await expect(scene).toHaveAttribute('data-scene-mode', 'sphere');
  await expect(scene).toHaveAttribute('data-selected-index', '-1');
  await expect(scene).toHaveAttribute('data-auto-rotation-state', 'running');
  await expect(scene).toHaveAttribute('data-render-state', 'rendering');
  expect(await page.evaluate(() => scrollY)).toBe(0);
});

test('first click creates a ripple focus and backdrop click restores the sphere', async ({ page }) => {
  await page.goto('/');
  const scene = page.locator('[data-depth-scene]');
  const selected = scene.locator('[data-sphere-side="front"]').first();
  const selectedIndex = await selected.getAttribute('data-plane-index');
  const selectedTitle = await selected.locator('.depth-plane__link').getAttribute('aria-label');
  const pointCount = await scene.locator('[data-plane-index]').count();
  await selected.click({ force: true });
  await expect(scene).toHaveAttribute('data-scene-mode', 'focus');
  await expect(scene).toHaveAttribute('data-selected-index', selectedIndex!);
  await expect(scene.locator('[data-layout-role="selected"]')).toHaveCount(1);
  await expect(scene.locator('[data-layout-role="ring"]')).toHaveCount(pointCount - 1);
  await expect(scene).toHaveAttribute('data-wave-state', /spreading|settled/);
  await expect(scene.getByRole('link', { name: selectedTitle! })).toBeVisible();

  const backdrop = page.getByRole('button', { name: '返回球体视图' });
  await expect(backdrop).toBeVisible();
  const backdropBox = await backdrop.boundingBox();
  expect(backdropBox).not.toBeNull();
  await page.mouse.click(backdropBox!.x + 12, backdropBox!.y + backdropBox!.height / 2);
  await expect(scene).toHaveAttribute('data-scene-mode', 'sphere');
  await expect(scene).toHaveAttribute('data-selected-index', '-1');
  await expect(backdrop).toBeHidden();
  await expect(scene).toHaveAttribute('data-auto-rotation-state', 'running');
});

test('clicking a surrounding article retargets the ripple before second click navigates', async ({ page }) => {
  await page.goto('/');
  const scene = page.locator('[data-depth-scene]');
  const first = scene.locator('[data-sphere-side="front"]').first();
  const firstIndex = await first.getAttribute('data-plane-index');
  await first.click({ force: true });
  await expect(scene).toHaveAttribute('data-selected-index', firstIndex!);
  await expect.poll(async () => scene.getAttribute('data-wave-state')).toBe('settled');

  const surrounding = scene.locator('[data-layout-role="ring"]').first();
  const surroundingIndex = Number(await surrounding.getAttribute('data-plane-index'));
  const destination = await surrounding.locator('.depth-plane__link').getAttribute('href');
  const surroundingPoint = await findPlaneHitPoint(page, surroundingIndex);
  expect(surroundingPoint).not.toBeNull();
  await page.mouse.click(surroundingPoint!.x, surroundingPoint!.y);
  await expect(scene).toHaveAttribute('data-selected-index', String(surroundingIndex));
  expect(page.url()).toBe('http://127.0.0.1:4321/');
  await expect.poll(async () => scene.getAttribute('data-wave-state')).toBe('settled');

  const selectedPoint = await findPlaneHitPoint(page, surroundingIndex);
  expect(selectedPoint).not.toBeNull();
  await page.mouse.click(selectedPoint!.x, selectedPoint!.y);
  await expect(page).toHaveURL(destination!);
});

test('arrow keys leave the sphere still while a link or control owns focus', async ({ page }) => {
  await page.goto('/');
  const scene = page.locator('[data-depth-scene]');

  for (const owner of [
    page.getByRole('link', { name: 'Home', exact: true }),
    page.getByRole('button', { name: '搜索' }),
  ]) {
    await owner.focus();
    await expect(owner).toBeFocused();
    const initialY = Number((await scene.getAttribute('data-sphere-rotation'))!.split(',')[1]);
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(100);
    const currentY = Number((await scene.getAttribute('data-sphere-rotation'))!.split(',')[1]);
    expect(Math.abs(currentY - initialY)).toBeLessThan(0.05);
  }
});

test('mobile sphere and focused article remain usable without overflow', async ({ page }) => {
  const browserErrors = collectErrors(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');

  const scene = page.locator('[data-depth-scene]');
  await expect(scene).toHaveAttribute('data-scene-state', 'ready');
  await expect(scene).toHaveAttribute('data-sphere-radius', '300');
  const pointCount = await scene.locator('[data-plane-index]').count();
  await expect(scene.locator('[data-depth-visible="true"]')).toHaveCount(pointCount);
  const frontCount = await scene.locator('[data-sphere-side="front"]').count();
  const backCount = await scene.locator('[data-sphere-side="back"]').count();
  expect(
    await scene.locator('[data-sphere-side="front"]').evaluateAll((planes) =>
      planes.map((plane) => (plane as HTMLElement).dataset.sphereScale),
    ),
  ).toEqual(Array(frontCount).fill('0.62'));
  expect(
    await scene.locator('[data-sphere-side="back"]').evaluateAll((planes) =>
      planes.map((plane) => (plane as HTMLElement).dataset.sphereScale),
    ),
  ).toEqual(Array(backCount).fill('0.32'));
  const compactCardLayout = await scene
    .locator('[data-sphere-side="front"]')
    .evaluateAll((planes) => planes.map((plane) => {
      const card = plane.getBoundingClientRect();
      const copy = plane.querySelector<HTMLElement>('.depth-plane__copy')!.getBoundingClientRect();
      const link = plane.querySelector<HTMLElement>('.depth-plane__link')!;
      return {
        copyInsideTop: copy.top >= card.top,
        copyInsideBottom: copy.bottom <= card.bottom,
        linkDisplay: getComputedStyle(link).display,
      };
    }));
  expect(compactCardLayout.every(({ copyInsideTop }) => copyInsideTop)).toBe(true);
  expect(compactCardLayout.every(({ copyInsideBottom }) => copyInsideBottom)).toBe(true);
  expect(compactCardLayout.every(({ linkDisplay }) => linkDisplay === 'none')).toBe(true);
  const frontIndex = Number(
    await scene.locator('[data-sphere-side="front"]').first().getAttribute('data-plane-index'),
  );
  const point = await findPlaneHitPoint(page, frontIndex);
  expect(point).not.toBeNull();
  await page.mouse.click(point!.x, point!.y);
  await expect(scene).toHaveAttribute('data-scene-mode', 'focus');
  await expect.poll(async () => scene.getAttribute('data-wave-state')).toBe('settled');

  const selectedBox = await scene.locator('[data-layout-role="selected"]').boundingBox();
  const selectedCopyBox = await scene
    .locator('[data-layout-role="selected"] .depth-plane__copy')
    .boundingBox();
  const selectedLinkBox = await scene
    .locator('[data-layout-role="selected"] .depth-plane__link')
    .boundingBox();
  expect(selectedBox?.width).toBeGreaterThan(280);
  expect(selectedBox?.height).toBeGreaterThan(170);
  expect(selectedCopyBox!.y - selectedBox!.y).toBeGreaterThanOrEqual(30);
  expect(selectedCopyBox!.y + selectedCopyBox!.height).toBeLessThanOrEqual(
    selectedBox!.y + selectedBox!.height,
  );
  expect(selectedLinkBox?.height).toBeGreaterThanOrEqual(44);
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
  expect(browserErrors).toEqual([]);
});
