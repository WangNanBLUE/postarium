import { expect, test } from '@playwright/test';

test('local search finds a post and restores focus after Escape', async ({ page }) => {
  await page.goto('/');

  const trigger = page.getByRole('button', { name: '搜索' });
  await trigger.click();
  await page.getByRole('searchbox', { name: '搜索内容' }).fill('工具');
  await expect(
    page.getByRole('dialog', { name: '搜索内容' }).getByRole('link', { name: /让工具保留人的判断/ }),
  ).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: '搜索内容' })).not.toBeVisible();
  await expect(trigger).toBeFocused();
});

test('search traps Tab and exposes an explicit empty state', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '搜索' }).click();

  const dialog = page.getByRole('dialog', { name: '搜索内容' });
  const searchbox = page.getByRole('searchbox', { name: '搜索内容' });
  const close = page.getByRole('button', { name: '关闭搜索' });
  await close.focus();
  await page.keyboard.press('Tab');
  await expect(searchbox).toBeFocused();

  await searchbox.fill('不存在的内容');
  await expect(dialog.getByText('没有找到匹配内容')).toBeVisible();
  await searchbox.fill('');
  await expect(dialog.getByText('输入关键词开始搜索')).toBeVisible();
});

test('archive filters by type before ranking and reflects state in the URL', async ({ page }) => {
  await page.goto('/posts?type=moment&q=城市');

  await expect(page.getByRole('radio', { name: '随记' })).toBeChecked();
  await expect(page.getByRole('searchbox', { name: '筛选归档' })).toHaveValue('城市');
  await expect(page.locator('[data-post-entry]:not([hidden])')).toHaveCount(1);
  await expect(page.locator('[data-post-entry]:not([hidden]) h2')).toHaveText('一座城的步行尺度');

  await page.getByRole('searchbox', { name: '筛选归档' }).fill('无人匹配');
  await expect(page.getByText('没有符合条件的内容')).toBeVisible();
  await expect(page).toHaveURL(/\/posts\?type=moment&q=/);
});

test('the archive remains reachable when JavaScript is disabled', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/');

  await expect(page.getByRole('button', { name: '搜索' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Archive' })).toBeVisible();
  await page.getByRole('link', { name: 'Archive' }).click();
  await expect(page.getByRole('heading', { name: '所有内容' })).toBeVisible();
  expect(await page.locator('main article').count()).toBeGreaterThan(0);

  await context.close();
});
