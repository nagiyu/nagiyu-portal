import fs from 'node:fs';
import path from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// 記事の違反は本文の Markdown から出るため、記事は一部ではなく全件を見る。
// 記事を足したときにテストの書き換えを要らなくするため、一覧は記事のファイルから作る
const articlePaths = fs
  .readdirSync(path.join(process.cwd(), 'src/content/tech'))
  .filter((file) => file.endsWith('.md'))
  .map((file) => `/tech/${file.replace(/\.md$/, '')}`);

const paths = ['/', '/about', '/contact', '/privacy', '/terms', '/tech', ...articlePaths];

test.describe('アクセシビリティ', () => {
  for (const pagePath of paths) {
    test(`axe の違反が無い (${pagePath})`, async ({ page }) => {
      await page.goto(pagePath);

      const results = await new AxeBuilder({ page }).analyze();

      expect(results.violations).toEqual([]);
    });
  }

  test('axe の違反が無い (404)', async ({ page }) => {
    await page.goto('/no-such-page-axe');

    const results = await new AxeBuilder({ page }).analyze();

    expect(results.violations).toEqual([]);
  });
});
