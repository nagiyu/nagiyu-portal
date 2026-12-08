import AxeBuilder from '@axe-core/playwright';
import { test, expect } from '@playwright/test';

// 横にスクロールする表とコードブロックの両方を含む記事
const ARTICLE_PATH = '/tech/aws-account-restriction-recovery';

test.describe('記事の本文のスクロールする領域', () => {
  test('横にスクロールする表とコードブロックに、キーボードでフォーカスできる', async ({ page }) => {
    await page.goto(ARTICLE_PATH);

    const results = await new AxeBuilder({ page })
      .withRules(['scrollable-region-focusable'])
      .analyze();

    expect(results.violations).toEqual([]);
  });

  test('表とコードブロックが、Tab で止まる要素になっている', async ({ page }) => {
    await page.goto(ARTICLE_PATH);

    const targets = page.locator('main pre, main table');
    const count = await targets.count();
    expect(count).toBeGreaterThan(0);

    for (let i = 0; i < count; i++) {
      await expect(targets.nth(i)).toHaveAttribute('tabindex', '0');
    }
  });
});
