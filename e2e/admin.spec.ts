import { expect, test } from '@playwright/test';

test('custom admin creates and deletes a Markdown post', async ({ page }) => {
  const slug = `codex-admin-smoke-${Date.now()}`;
  try {
    await page.goto('/admin');
    await expect(page.getByRole('heading', { name: '文章管理' })).toBeVisible();
    await expect(page.getByText('内容服务已连接')).toBeVisible();

  await page.getByRole('button', { name: '新建文章' }).click();
  await page.getByLabel('文章路径').fill(slug);
  await page.getByLabel('标题').fill('后台闭环验证');
  await page.getByLabel('摘要').fill('验证自定义后台可以创建和删除 Markdown 文章。');
  await page.getByLabel('封面替代文本').fill('后台验证封面');
  await page.getByLabel('正文 / MARKDOWN').fill('## 验证\n\n这篇文章将在测试结束前删除。');
  await page.getByRole('button', { name: '选择图片' }).click();
  await page.locator('[data-media]').first().click();
    await page.getByRole('button', { name: '保存文章' }).click();
    await expect(page.locator('[data-toast]')).toHaveText('文章已保存');

    await page.getByRole('button', { name: '删除' }).click();
    await expect(page.getByRole('heading', { name: '删除这篇文章？' })).toBeVisible();
    await page.getByRole('button', { name: '确认删除' }).click();
    await expect(page.getByRole('heading', { name: '文章管理' })).toBeVisible();
    await expect(page.locator('[data-post-list]')).not.toContainText('后台闭环验证');
  } finally {
    await page.request.delete(`http://127.0.0.1:8081/api/posts/${slug}`).catch(() => undefined);
  }
});

test('custom admin remains usable on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/admin');
  await expect(page.getByRole('heading', { name: '文章管理' })).toBeVisible();
  await expect(page.locator('body')).toHaveJSProperty('scrollWidth', 390);
  await page.locator('[data-slug]').first().click();
  await expect(page.getByLabel('文章路径')).toBeVisible();
  await expect(page.locator('[data-preview]')).toBeHidden();
});
