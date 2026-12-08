import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { test, expect } from '@playwright/test';

test.describe('Portal App - Basic Functionality', () => {
  test('should load the homepage', async ({ page }) => {
    await page.goto('/');

    // Check if the page has a title
    await expect(page).toHaveTitle(/.+/);

    // Check if the main content area is visible
    await expect(page.locator('body')).toBeVisible();
  });

  // 全ページを対象にし、記事は記事のファイルから拾って、足された記事も漏らさない。
  // html/body 側で横はみ出しを切り落とさないため、本文の折り返し・表のスクロール化が崩れると検知できる。
  // 375px で収まっても 320px ではみ出すことがあるため、両方の幅で測る
  const mobileWidths = [320, 375];
  const articlePaths = readdirSync(join(process.cwd(), 'src/content/tech'))
    .filter((file) => file.endsWith('.md'))
    .map((file) => `/tech/${file.replace(/\.md$/, '')}`);
  const mobilePaths = ['/', '/tech', '/about', '/contact', '/privacy', '/terms', ...articlePaths];

  for (const width of mobileWidths) {
    for (const path of mobilePaths) {
      test(`モバイル幅 ${width}px で横スクロールが発生しない (${path})`, async ({ page }) => {
        await page.setViewportSize({ width, height: 667 });
        await page.goto(path);

        await expect(page.locator('body')).toBeVisible();

        const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
        expect(scrollWidth).toBeLessThanOrEqual(width);
      });
    }
  }
});
