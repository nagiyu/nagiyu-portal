import { test, expect, type Page } from '@playwright/test';

// ドロワーはモバイルの幅でしか出ないため、デスクトップのプロジェクトでも幅を狭めて確かめる
const MOBILE_VIEWPORT = { width: 375, height: 667 };

/**
 * ハンバーガーのボタンからドロワーを開き、ドロワーのナビゲーションを返す。
 */
async function openDrawer(page: Page) {
  await page.getByRole('button', { name: 'メニューを開く' }).click();
  const drawer = page.getByRole('navigation', { name: 'ナビゲーションメニュー' });
  await expect(drawer).toBeVisible();
  return drawer;
}

test.describe('モバイルのナビゲーションのドロワー', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize(MOBILE_VIEWPORT);
  });

  test('ボタンで開き、Escape で閉じる', async ({ page }) => {
    await page.goto('/');

    const drawer = page.getByRole('navigation', { name: 'ナビゲーションメニュー' });
    await expect(drawer).toBeHidden();

    await openDrawer(page);
    await expect(drawer.getByRole('link', { name: 'ホーム' })).toBeVisible();
    await expect(drawer.getByRole('link', { name: '技術記事' })).toBeVisible();
    await expect(drawer.getByRole('link', { name: 'About' })).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();
  });

  test('項目から遷移し、遷移先でドロワーが閉じている', async ({ page }) => {
    await page.goto('/');

    const drawer = await openDrawer(page);
    await drawer.getByRole('link', { name: '技術記事' }).click();

    await expect(page).toHaveURL(/\/tech$/);
    await expect(page.getByRole('navigation', { name: 'ナビゲーションメニュー' })).toBeHidden();
  });

  test('今いるページの項目にだけ aria-current が付く', async ({ page }) => {
    await page.goto('/about');

    const drawer = await openDrawer(page);
    await expect(drawer.getByRole('link', { name: 'About' })).toHaveAttribute(
      'aria-current',
      'page'
    );
    await expect(drawer.locator('[aria-current="page"]')).toHaveCount(1);
  });

  test('記事のページでは、技術記事の項目に aria-current が付く', async ({ page }) => {
    await page.goto('/tech/cdk-cross-stack-ssm-parameter-store');

    const drawer = await openDrawer(page);
    await expect(drawer.getByRole('link', { name: '技術記事' })).toHaveAttribute(
      'aria-current',
      'page'
    );
    await expect(drawer.locator('[aria-current="page"]')).toHaveCount(1);
  });
});
